import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  char,
  check,
  customType,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

export const shopStatuses = ["draft", "published", "blocked"] as const;
export const productStatuses = ["draft", "published", "hidden"] as const;
export const orderStatuses = ["new", "payment_pending", "paid", "shipped", "delivered"] as const;
export const orderActorRoles = ["buyer", "seller"] as const;
export const manualEvidenceTypes = ["track", "receipt", "photo", "handover_code"] as const;
export const sellerPaymentAccountStatuses = ["active", "superseded", "disabled", "error"] as const;
export const paymentStatuses = [
  "pending",
  "succeeded",
  "canceled",
  "failed",
  "manual_review",
] as const;
export const deliveryStatuses = [
  "quoted",
  "created",
  "in_transit",
  "seller_reported",
  "delivered",
  "canceled",
  "manual",
  "failed",
] as const;

export const shopStatusEnum = pgEnum("shop_status", shopStatuses);
export const productStatusEnum = pgEnum("product_status", productStatuses);
export const orderStatusEnum = pgEnum("order_status", orderStatuses);
export const orderActorRoleEnum = pgEnum("order_actor_role", orderActorRoles);
export const manualEvidenceTypeEnum = pgEnum("manual_evidence_type", manualEvidenceTypes);
export const sellerPaymentAccountStatusEnum = pgEnum(
  "seller_payment_account_status",
  sellerPaymentAccountStatuses,
);
export const paymentStatusEnum = pgEnum("payment_status", paymentStatuses);
export const deliveryStatusEnum = pgEnum("delivery_status", deliveryStatuses);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  phone: text("phone").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const otpCodes = pgTable(
  "otp_codes",
  {
    id: serial("id").primaryKey(),
    phone: text("phone").notNull(),
    codeHash: text("code_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    attempts: integer("attempts").notNull().default(0),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("otp_codes_phone_created_at_idx").on(table.phone, table.createdAt)],
);

export const sellers = pgTable("sellers", {
  id: serial("id").primaryKey(),
  displayName: text("display_name").notNull(),
  userId: integer("user_id")
    .unique()
    .references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const shops = pgTable("shops", {
  id: serial("id").primaryKey(),
  sellerId: integer("seller_id")
    .notNull()
    .unique()
    .references(() => sellers.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  status: shopStatusEnum("status").notNull().default("draft"),
  cdekCityCode: integer("cdek_city_code"),
  cdekCityName: text("cdek_city_name"),
  cdekShipmentPoint: text("cdek_shipment_point"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    shopId: integer("shop_id")
      .notNull()
      .references(() => shops.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    priceKopecks: integer("price_kopecks").notNull(),
    imageUrl: text("image_url"),
    weightG: integer("weight_g"),
    lengthCm: integer("length_cm"),
    widthCm: integer("width_cm"),
    heightCm: integer("height_cm"),
    status: productStatusEnum("status").notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("products_shop_id_idx").on(table.shopId),
    check("products_weight_g_check", sql`${table.weightG} IS NULL OR ${table.weightG} > 0`),
    check("products_length_cm_check", sql`${table.lengthCm} IS NULL OR ${table.lengthCm} > 0`),
    check("products_width_cm_check", sql`${table.widthCm} IS NULL OR ${table.widthCm} > 0`),
    check("products_height_cm_check", sql`${table.heightCm} IS NULL OR ${table.heightCm} > 0`),
  ],
);

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    buyerUserId: integer("buyer_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    shopId: integer("shop_id")
      .notNull()
      .references(() => shops.id, { onDelete: "restrict" }),
    status: orderStatusEnum("status").notNull().default("new"),
    totalKopecks: bigint("total_kopecks", { mode: "number" }).notNull(),
    deliveryKopecks: bigint("delivery_kopecks", { mode: "number" }).notNull().default(0),
    buyerPhone: text("buyer_phone").notNull(),
    comment: text("comment"),
    clientCheckoutId: uuid("client_checkout_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    shippedAt: timestamp("shipped_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  },
  (table) => [
    unique("orders_buyer_user_id_client_checkout_id_shop_id_unique").on(
      table.buyerUserId,
      table.clientCheckoutId,
      table.shopId,
    ),
    check("orders_total_kopecks_check", sql`${table.totalKopecks} >= 0`),
    check("orders_delivery_kopecks_check", sql`${table.deliveryKopecks} >= 0`),
    check(
      "orders_comment_length_check",
      sql`${table.comment} IS NULL OR char_length(${table.comment}) <= 500`,
    ),
    // PostgreSQL 18 forbids using an enum value added in the same transaction.
    // Comparing status::text keeps this CHECK safe inside the 0007 migration.
    check(
      "orders_lifecycle_timestamps_check",
      sql`(
        (${table.status}::text IN ('new', 'payment_pending', 'paid')
          AND ${table.shippedAt} IS NULL AND ${table.deliveredAt} IS NULL)
        OR (${table.status}::text = 'shipped'
          AND ${table.shippedAt} IS NOT NULL AND ${table.deliveredAt} IS NULL)
        OR (${table.status}::text = 'delivered'
          AND ${table.shippedAt} IS NOT NULL AND ${table.deliveredAt} IS NOT NULL)
      )`,
    ),
    check(
      "orders_lifecycle_time_order_check",
      sql`${table.shippedAt} IS NULL OR ${table.deliveredAt} IS NULL OR ${table.shippedAt} <= ${table.deliveredAt}`,
    ),
    index("orders_buyer_user_id_created_at_idx").on(table.buyerUserId, table.createdAt.desc()),
    index("orders_shop_id_created_at_idx").on(table.shopId, table.createdAt.desc()),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    priceKopecks: integer("price_kopecks").notNull(),
    quantity: integer("quantity").notNull().default(1),
  },
  (table) => [
    check("order_items_price_kopecks_check", sql`${table.priceKopecks} >= 0`),
    check("order_items_quantity_check", sql`${table.quantity} = 1`),
    index("order_items_order_id_idx").on(table.orderId),
  ],
);

export const sellerPaymentAccounts = pgTable(
  "seller_payment_accounts",
  {
    id: serial("id").primaryKey(),
    sellerId: integer("seller_id")
      .notNull()
      .references(() => sellers.id, { onDelete: "restrict" }),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    isTest: boolean("is_test").notNull().default(false),
    tokenCiphertext: bytea("token_ciphertext").notNull(),
    tokenKeyVersion: smallint("token_key_version").notNull(),
    status: sellerPaymentAccountStatusEnum("status").notNull().default("error"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    connectedAt: timestamp("connected_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("seller_payment_accounts_seller_id_active_unique")
      .on(table.sellerId)
      .where(sql`${table.status} = 'active'`),
    index("seller_payment_accounts_seller_id_connected_at_idx").on(
      table.sellerId,
      table.connectedAt.desc(),
    ),
    index("seller_payment_accounts_provider_account_idx").on(
      table.provider,
      table.providerAccountId,
    ),
    check("seller_payment_accounts_token_key_version_check", sql`${table.tokenKeyVersion} > 0`),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "restrict" }),
    sellerAccountId: integer("seller_account_id")
      .notNull()
      .references(() => sellerPaymentAccounts.id, { onDelete: "restrict" }),
    provider: text("provider").notNull(),
    providerPaymentId: text("provider_payment_id"),
    status: paymentStatusEnum("status").notNull().default("pending"),
    amountKopecks: bigint("amount_kopecks", { mode: "number" }).notNull(),
    currency: char("currency", { length: 3 }).notNull().default("RUB"),
    confirmationUrl: text("confirmation_url"),
    idempotencyKey: uuid("idempotency_key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    reconcileAttempts: smallint("reconcile_attempts").notNull().default(0),
    lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
  },
  (table) => [
    unique("payments_order_id_idempotency_key_unique").on(table.orderId, table.idempotencyKey),
    uniqueIndex("payments_order_id_active_unique")
      .on(table.orderId)
      .where(sql`${table.status} IN ('pending', 'manual_review')`),
    uniqueIndex("payments_provider_payment_id_unique")
      .on(table.providerPaymentId)
      .where(sql`${table.providerPaymentId} IS NOT NULL`),
    index("payments_order_id_created_at_idx").on(table.orderId, table.createdAt.desc()),
    index("payments_seller_account_id_idx").on(table.sellerAccountId),
    index("payments_pending_reconcile_idx")
      .on(table.createdAt)
      .where(sql`${table.status} = 'pending'`),
    check("payments_amount_kopecks_check", sql`${table.amountKopecks} >= 0`),
    check("payments_currency_check", sql`${table.currency} = 'RUB'`),
    check("payments_reconcile_attempts_check", sql`${table.reconcileAttempts} >= 0`),
  ],
);

export const orderDeliveries = pgTable(
  "order_deliveries",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .unique()
      .references(() => orders.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    status: deliveryStatusEnum("status").notNull().default("quoted"),
    cityCode: integer("city_code").notNull(),
    cityName: text("city_name").notNull(),
    pointCode: text("point_code").notNull(),
    pointAddress: text("point_address").notNull(),
    recipientName: text("recipient_name").notNull(),
    recipientPhone: text("recipient_phone").notNull(),
    providerTariffCode: text("provider_tariff_code"),
    tariffName: text("tariff_name"),
    priceKopecks: bigint("price_kopecks", { mode: "number" }).notNull(),
    periodMin: smallint("period_min"),
    periodMax: smallint("period_max"),
    providerOrderId: text("provider_order_id"),
    providerNumber: text("provider_number"),
    carrier: text("carrier"),
    trackNumber: text("track_number"),
    lastStatusCode: text("last_status_code"),
    lastStatusAt: timestamp("last_status_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("order_deliveries_provider_order_id_unique")
      .on(table.providerOrderId)
      .where(sql`${table.providerOrderId} IS NOT NULL`),
    uniqueIndex("order_deliveries_provider_number_unique")
      .on(table.providerNumber)
      .where(sql`${table.providerNumber} IS NOT NULL`),
    index("order_deliveries_status_updated_at_idx").on(table.status, table.updatedAt),
    check("order_deliveries_provider_check", sql`${table.provider} IN ('cdek', 'manual', 'fake')`),
    check(
      "order_deliveries_seller_reported_provider_check",
      sql`${table.status}::text <> 'seller_reported' OR ${table.provider} = 'manual'`,
    ),
    check("order_deliveries_price_kopecks_check", sql`${table.priceKopecks} >= 0`),
    check(
      "order_deliveries_period_min_check",
      sql`${table.periodMin} IS NULL OR ${table.periodMin} >= 0`,
    ),
    check(
      "order_deliveries_period_max_check",
      sql`${table.periodMax} IS NULL OR ${table.periodMax} >= 0`,
    ),
  ],
);

export const deliveryEvents = pgTable(
  "delivery_events",
  {
    id: serial("id").primaryKey(),
    deliveryId: integer("delivery_id")
      .notNull()
      .references(() => orderDeliveries.id, { onDelete: "cascade" }),
    statusCode: text("status_code").notNull(),
    statusName: text("status_name").notNull(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
    payloadHash: text("payload_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("delivery_events_delivery_status_occurred_unique").on(
      table.deliveryId,
      table.statusCode,
      table.occurredAt,
    ),
    index("delivery_events_delivery_id_occurred_at_idx").on(table.deliveryId, table.occurredAt),
  ],
);

export const orderStatusEvents = pgTable(
  "order_status_events",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "restrict" }),
    fromStatus: orderStatusEnum("from_status").notNull(),
    toStatus: orderStatusEnum("to_status").notNull(),
    actorRole: orderActorRoleEnum("actor_role").notNull(),
    actorUserId: integer("actor_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("order_status_events_order_id_to_status_unique").on(table.orderId, table.toStatus),
    index("order_status_events_order_id_occurred_at_idx").on(
      table.orderId,
      table.occurredAt,
      table.id,
    ),
    check(
      "order_status_events_transition_check",
      sql`(
        (${table.fromStatus}::text = 'paid' AND ${table.toStatus}::text = 'shipped')
        OR (${table.fromStatus}::text = 'shipped' AND ${table.toStatus}::text = 'delivered')
      )`,
    ),
  ],
);

export const orderManualEvidence = pgTable(
  "order_manual_evidence",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "restrict" }),
    deliveryId: integer("delivery_id")
      .notNull()
      .references(() => orderDeliveries.id, { onDelete: "cascade" }),
    type: manualEvidenceTypeEnum("type").notNull(),
    storageKey: text("storage_key"),
    contentType: text("content_type"),
    sizeBytes: integer("size_bytes"),
    sha256: text("sha256").notNull(),
    actorUserId: integer("actor_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    retentionUntil: timestamp("retention_until", { withTimezone: true }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    unique("order_manual_evidence_order_id_type_sha256_unique").on(
      table.orderId,
      table.type,
      table.sha256,
    ),
    index("order_manual_evidence_order_id_created_at_idx").on(table.orderId, table.createdAt),
    check("order_manual_evidence_sha256_check", sql`${table.sha256} ~ '^[0-9a-f]{64}$'`),
    check(
      "order_manual_evidence_size_bytes_check",
      sql`${table.sizeBytes} IS NULL OR ${table.sizeBytes} > 0`,
    ),
    check(
      "order_manual_evidence_content_type_check",
      sql`${table.contentType} IS NULL OR ${table.contentType} IN ('image/jpeg', 'image/png', 'application/pdf')`,
    ),
    check(
      "order_manual_evidence_storage_key_check",
      sql`(
        (${table.type}::text IN ('track', 'handover_code') AND ${table.storageKey} IS NULL)
        OR (
          ${table.type}::text IN ('receipt', 'photo')
          AND ${table.storageKey} IS NOT NULL
          AND ${table.contentType} IS NOT NULL
          AND ${table.sizeBytes} IS NOT NULL
          AND ${table.storageKey} ~ ('^manual-evidence/' || ${table.orderId}::text || '/[A-Za-z0-9._-]+$')
          AND position('://' in ${table.storageKey}) = 0
          AND position('..' in ${table.storageKey}) = 0
        )
      )`,
    ),
  ],
);

export const orderTermsAcknowledgments = pgTable(
  "order_terms_acknowledgments",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "restrict" }),
    party: text("party").notNull(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    scope: text("scope").notNull(),
    termsVersion: text("terms_version").notNull(),
    termsHash: text("terms_hash").notNull(),
    returnPolicyVersion: text("return_policy_version"),
    acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("order_terms_acknowledgments_order_party_scope_version_unique").on(
      table.orderId,
      table.party,
      table.scope,
      table.termsVersion,
    ),
    index("order_terms_acknowledgments_order_id_party_idx").on(table.orderId, table.party),
    check("order_terms_acknowledgments_party_check", sql`${table.party} IN ('buyer', 'seller')`),
    check(
      "order_terms_acknowledgments_scope_check",
      sql`${table.scope} IN ('platform_role', 'seller_terms', 'pii_transfer', 'return_policy', 'manual_delivery')`,
    ),
    check(
      "order_terms_acknowledgments_terms_hash_check",
      sql`${table.termsHash} ~ '^[0-9a-f]{64}$'`,
    ),
  ],
);

export const appMeta = pgTable("app_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
