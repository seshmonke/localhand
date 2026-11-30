CREATE TYPE "public"."manual_evidence_type" AS ENUM('track', 'receipt', 'photo', 'handover_code');--> statement-breakpoint
CREATE TYPE "public"."order_actor_role" AS ENUM('buyer', 'seller');--> statement-breakpoint
ALTER TYPE "public"."delivery_status" ADD VALUE 'seller_reported' BEFORE 'delivered';--> statement-breakpoint
ALTER TYPE "public"."order_status" ADD VALUE 'shipped';--> statement-breakpoint
ALTER TYPE "public"."order_status" ADD VALUE 'delivered';--> statement-breakpoint
CREATE TABLE "order_manual_evidence" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_id" integer NOT NULL,
	"delivery_id" integer NOT NULL,
	"type" "manual_evidence_type" NOT NULL,
	"storage_key" text,
	"content_type" text,
	"size_bytes" integer,
	"sha256" text NOT NULL,
	"actor_user_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"retention_until" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "order_manual_evidence_order_id_type_sha256_unique" UNIQUE("order_id","type","sha256"),
	CONSTRAINT "order_manual_evidence_sha256_check" CHECK ("order_manual_evidence"."sha256" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "order_manual_evidence_size_bytes_check" CHECK ("order_manual_evidence"."size_bytes" IS NULL OR "order_manual_evidence"."size_bytes" > 0),
	CONSTRAINT "order_manual_evidence_content_type_check" CHECK ("order_manual_evidence"."content_type" IS NULL OR "order_manual_evidence"."content_type" IN ('image/jpeg', 'image/png', 'application/pdf')),
	CONSTRAINT "order_manual_evidence_storage_key_check" CHECK ((
        ("order_manual_evidence"."type"::text IN ('track', 'handover_code') AND "order_manual_evidence"."storage_key" IS NULL)
        OR (
          "order_manual_evidence"."type"::text IN ('receipt', 'photo')
          AND "order_manual_evidence"."storage_key" IS NOT NULL
          AND "order_manual_evidence"."content_type" IS NOT NULL
          AND "order_manual_evidence"."size_bytes" IS NOT NULL
          AND "order_manual_evidence"."storage_key" ~ ('^manual-evidence/' || "order_manual_evidence"."order_id"::text || '/[A-Za-z0-9._-]+$')
          AND position('://' in "order_manual_evidence"."storage_key") = 0
          AND position('..' in "order_manual_evidence"."storage_key") = 0
        )
      ))
);
--> statement-breakpoint
CREATE TABLE "order_status_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_id" integer NOT NULL,
	"from_status" "order_status" NOT NULL,
	"to_status" "order_status" NOT NULL,
	"actor_role" "order_actor_role" NOT NULL,
	"actor_user_id" integer NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "order_status_events_order_id_to_status_unique" UNIQUE("order_id","to_status"),
	CONSTRAINT "order_status_events_transition_check" CHECK ((
        ("order_status_events"."from_status"::text = 'paid' AND "order_status_events"."to_status"::text = 'shipped')
        OR ("order_status_events"."from_status"::text = 'shipped' AND "order_status_events"."to_status"::text = 'delivered')
      ))
);
--> statement-breakpoint
CREATE TABLE "order_terms_acknowledgments" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_id" integer NOT NULL,
	"party" text NOT NULL,
	"user_id" integer NOT NULL,
	"scope" text NOT NULL,
	"terms_version" text NOT NULL,
	"terms_hash" text NOT NULL,
	"return_policy_version" text,
	"acknowledged_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "order_terms_acknowledgments_order_party_scope_version_unique" UNIQUE("order_id","party","scope","terms_version"),
	CONSTRAINT "order_terms_acknowledgments_party_check" CHECK ("order_terms_acknowledgments"."party" IN ('buyer', 'seller')),
	CONSTRAINT "order_terms_acknowledgments_scope_check" CHECK ("order_terms_acknowledgments"."scope" IN ('platform_role', 'seller_terms', 'pii_transfer', 'return_policy', 'manual_delivery')),
	CONSTRAINT "order_terms_acknowledgments_terms_hash_check" CHECK ("order_terms_acknowledgments"."terms_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "shipped_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "delivered_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "order_manual_evidence" ADD CONSTRAINT "order_manual_evidence_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_manual_evidence" ADD CONSTRAINT "order_manual_evidence_delivery_id_order_deliveries_id_fk" FOREIGN KEY ("delivery_id") REFERENCES "public"."order_deliveries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_manual_evidence" ADD CONSTRAINT "order_manual_evidence_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_status_events" ADD CONSTRAINT "order_status_events_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_status_events" ADD CONSTRAINT "order_status_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_terms_acknowledgments" ADD CONSTRAINT "order_terms_acknowledgments_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_terms_acknowledgments" ADD CONSTRAINT "order_terms_acknowledgments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "order_manual_evidence_order_id_created_at_idx" ON "order_manual_evidence" USING btree ("order_id","created_at");--> statement-breakpoint
CREATE INDEX "order_status_events_order_id_occurred_at_idx" ON "order_status_events" USING btree ("order_id","occurred_at","id");--> statement-breakpoint
CREATE INDEX "order_terms_acknowledgments_order_id_party_idx" ON "order_terms_acknowledgments" USING btree ("order_id","party");--> statement-breakpoint
ALTER TABLE "order_deliveries" ADD CONSTRAINT "order_deliveries_seller_reported_provider_check" CHECK ("order_deliveries"."status"::text <> 'seller_reported' OR "order_deliveries"."provider" = 'manual');--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_lifecycle_timestamps_check" CHECK ((
        ("orders"."status"::text IN ('new', 'payment_pending', 'paid')
          AND "orders"."shipped_at" IS NULL AND "orders"."delivered_at" IS NULL)
        OR ("orders"."status"::text = 'shipped'
          AND "orders"."shipped_at" IS NOT NULL AND "orders"."delivered_at" IS NULL)
        OR ("orders"."status"::text = 'delivered'
          AND "orders"."shipped_at" IS NOT NULL AND "orders"."delivered_at" IS NOT NULL)
      ));--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_lifecycle_time_order_check" CHECK ("orders"."shipped_at" IS NULL OR "orders"."delivered_at" IS NULL OR "orders"."shipped_at" <= "orders"."delivered_at");