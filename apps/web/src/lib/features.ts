/**
 * Buyer lifecycle flags, default off. Owner decision 2026-11-30: ship C-B1
 * behind flags until research/council decides whether buyer confirm and
 * seller terms acknowledgment are needed at all.
 */
function isTrue(value: unknown): boolean {
  return value === "true";
}

export function isBuyerConfirmDeliveredEnabled(): boolean {
  return isTrue(import.meta.env.VITE_BUYER_CONFIRM_DELIVERED_ENABLED);
}

export function isManualDeliveryAckEnabled(): boolean {
  return isTrue(import.meta.env.VITE_MANUAL_DELIVERY_ACK_ENABLED);
}

export function isSellerDeliverActionsEnabled(): boolean {
  return isTrue(import.meta.env.VITE_SELLER_DELIVER_ACTIONS_ENABLED);
}

export function isManualEvidenceFilesEnabled(): boolean {
  return isTrue(import.meta.env.VITE_MANUAL_EVIDENCE_FILES_ENABLED);
}
