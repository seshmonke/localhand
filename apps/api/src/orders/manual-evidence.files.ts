import type { ManualEvidenceType } from "@localhand/shared";

const FILE_TYPES: ReadonlySet<ManualEvidenceType> = new Set(["receipt", "photo"]);

export type ManualEvidenceScanStatus = "pending" | "clean" | "infected";

export type ManualEvidenceUploadDecision =
  { allowed: true } | { allowed: false; code: "manual_evidence_files_disabled" };

/**
 * `MANUAL_EVIDENCE_FILES_ENABLED=false` is the default: only track and
 * handover_code are accepted until the private storage/AV contour is on.
 */
export function canRequestManualEvidenceUpload(
  type: ManualEvidenceType,
  filesEnabled: boolean,
): ManualEvidenceUploadDecision {
  if (!FILE_TYPES.has(type) || filesEnabled) {
    return { allowed: true };
  }
  return { allowed: false, code: "manual_evidence_files_disabled" };
}

/** A receipt/photo is readable only after the AV scan is clean. */
export function canReadManualEvidence(
  type: ManualEvidenceType,
  filesEnabled: boolean,
  scanStatus: ManualEvidenceScanStatus,
): boolean {
  if (!FILE_TYPES.has(type)) {
    return true;
  }
  return filesEnabled && scanStatus === "clean";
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
