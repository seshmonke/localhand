import type { ManualEvidenceType, OrderLifecycleErrorCode } from "@localhand/shared";

export type ManualEvidenceGateError = Extract<
  OrderLifecycleErrorCode,
  "manual_evidence_files_disabled" | "manual_evidence_invalid"
>;

export type ManualEvidenceScanStatus = "pending" | "clean" | "infected";

export type ManualEvidenceUploadDecision =
  { allowed: true } | { allowed: false; code: ManualEvidenceGateError };

/**
 * `MANUAL_EVIDENCE_FILES_ENABLED=false` is the default: only track and
 * handover_code are accepted until the private storage/AV contour is on.
 * Unknown runtime types are denied, never allowed by a negated file set.
 *
 * S3 upload + AV quarantine startup gate is B; this module is only the
 * allowlist/scan-state scaffold, not a storage or AV implementation.
 */
export function canRequestManualEvidenceUpload(
  type: ManualEvidenceType,
  filesEnabled: boolean,
): ManualEvidenceUploadDecision {
  if (type === "track" || type === "handover_code") {
    return { allowed: true };
  }
  if (type === "receipt" || type === "photo") {
    return filesEnabled
      ? { allowed: true }
      : { allowed: false, code: "manual_evidence_files_disabled" };
  }
  return { allowed: false, code: "manual_evidence_invalid" };
}

/** A receipt/photo is readable only after the AV scan is clean. */
export function canReadManualEvidence(
  type: ManualEvidenceType,
  filesEnabled: boolean,
  scanStatus: ManualEvidenceScanStatus,
): boolean {
  if (type === "track" || type === "handover_code") {
    return true;
  }
  if (type === "receipt" || type === "photo") {
    return filesEnabled && scanStatus === "clean";
  }
  return false;
}

export type ManualEvidenceScanAction = "quarantine" | "keep" | "delete_and_manual_review";

export function nextManualEvidenceScanAction(
  status: ManualEvidenceScanStatus,
): ManualEvidenceScanAction {
  if (status === "clean") {
    return "keep";
  }
  return status === "infected" ? "delete_and_manual_review" : "quarantine";
}
