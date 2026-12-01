export function guardManualDelivery<T>(
  enabled: boolean,
  next: () => T,
): T | { ok: false; code: "manual_delivery_disabled" } {
  if (enabled !== true) return { ok: false, code: "manual_delivery_disabled" };
  return next();
}
