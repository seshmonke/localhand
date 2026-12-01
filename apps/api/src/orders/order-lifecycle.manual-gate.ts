export function guardManualDelivery<T>(_enabled: boolean, next: () => T): T {
  return next();
}
