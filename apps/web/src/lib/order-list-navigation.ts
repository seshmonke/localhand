import type { OrderListScope } from "./queries.js";

export type OrderListTrail = {
  current: string | null;
  previous: Array<string | null>;
};

const emptyTrail = (): OrderListTrail => ({ current: null, previous: [] });
const isCursor = (value: unknown): value is string | null =>
  value === null || typeof value === "string";

export function orderListTrailStorageKey(scope: OrderListScope): string {
  return `localhand.orders.cursorTrail.${scope}`;
}

export function readOrderListUrlCursor(search: string): string | null {
  const cursor = new URLSearchParams(search).get("cursor");
  return cursor === null || cursor === "" ? null : cursor;
}

export function buildOrderListSearch(search: string, cursor: string | null): string {
  const params = new URLSearchParams(search);
  params.delete("limit");
  if (cursor === null) params.delete("cursor");
  else params.set("cursor", cursor);
  const value = params.toString();
  return value ? `?${value}` : "";
}

/** `limit` never lives in the URL, and an empty cursor means "first page". */
export function hasStrayOrderListParams(search: string): boolean {
  const params = new URLSearchParams(search);
  return params.has("limit") || params.get("cursor") === "";
}

export function readOrderListTrail(scope: OrderListScope): OrderListTrail {
  try {
    const raw = window.sessionStorage.getItem(orderListTrailStorageKey(scope));
    const parsed =
      raw === null ? null : (JSON.parse(raw) as { current?: unknown; previous?: unknown });
    if (
      parsed === null ||
      !isCursor(parsed.current) ||
      !Array.isArray(parsed.previous) ||
      !parsed.previous.every(isCursor)
    ) {
      return emptyTrail();
    }
    return { current: parsed.current, previous: [...parsed.previous] };
  } catch {
    return emptyTrail();
  }
}

export function writeOrderListTrail(scope: OrderListScope, trail: OrderListTrail): void {
  try {
    window.sessionStorage.setItem(orderListTrailStorageKey(scope), JSON.stringify(trail));
  } catch {
    // Storage is a convenience: a denied/full quota keeps the page usable.
  }
}

export function clearOrderListTrail(scope: OrderListScope): void {
  try {
    window.sessionStorage.removeItem(orderListTrailStorageKey(scope));
  } catch {
    // Ignore storage failures.
  }
}

/** A deep link or a new page resets history; back from a card keeps it. */
export function syncOrderListTrail(
  scope: OrderListScope,
  urlCursor: string | null,
): OrderListTrail {
  const stored = readOrderListTrail(scope);
  if (stored.current === urlCursor) return stored;
  const trail = { current: urlCursor, previous: [] };
  writeOrderListTrail(scope, trail);
  return trail;
}

export function nextOrderListTrail(
  scope: OrderListScope,
  currentCursor: string | null,
  nextCursor: string,
): OrderListTrail {
  const stored = readOrderListTrail(scope);
  const base = stored.current === currentCursor ? stored : { current: currentCursor, previous: [] };
  const trail = { current: nextCursor, previous: [...base.previous, currentCursor] };
  writeOrderListTrail(scope, trail);
  return trail;
}

export function previousOrderListTrail(
  scope: OrderListScope,
): { cursor: string | null; trail: OrderListTrail } | null {
  const stored = readOrderListTrail(scope);
  if (stored.previous.length === 0) return null;
  const cursor = stored.previous[stored.previous.length - 1] ?? null;
  const trail = { current: cursor, previous: stored.previous.slice(0, -1) };
  writeOrderListTrail(scope, trail);
  return { cursor, trail };
}

export function ordersBackPath(base: "/orders" | "/admin/orders", state: unknown): string {
  const cursor =
    typeof state === "object" && state !== null
      ? (state as { ordersCursor?: unknown }).ordersCursor
      : undefined;
  return typeof cursor === "string" && cursor.length > 0
    ? `${base}?cursor=${encodeURIComponent(cursor)}`
    : base;
}
