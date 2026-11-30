import { describe, expect, it } from "vitest";
import {
  canReadManualEvidence,
  canRequestManualEvidenceUpload,
  nextManualEvidenceScanAction,
} from "./manual-evidence.files.js";

describe("manual evidence files gate", () => {
  it("keeps track and handover_code available while files are disabled", () => {
    for (const type of ["track", "handover_code"] as const) {
      expect(canRequestManualEvidenceUpload(type, false)).toEqual({ allowed: true });
      expect(canReadManualEvidence(type, false, "pending")).toBe(true);
    }
  });

  it("returns 409 for receipt/photo upload-url while MANUAL_EVIDENCE_FILES_ENABLED=false", () => {
    for (const type of ["receipt", "photo"] as const) {
      expect(canRequestManualEvidenceUpload(type, false)).toEqual({
        allowed: false,
        code: "manual_evidence_files_disabled",
      });
      expect(canRequestManualEvidenceUpload(type, true)).toEqual({ allowed: true });
    }
  });

  it("serves a file only after the AV scan is clean and the flag is on", () => {
    expect(canReadManualEvidence("receipt", true, "clean")).toBe(true);
    expect(canReadManualEvidence("receipt", true, "pending")).toBe(false);
    expect(canReadManualEvidence("photo", true, "infected")).toBe(false);
    expect(canReadManualEvidence("photo", false, "clean")).toBe(false);
  });

  it("quarantines pending objects and deletes infected ones for manual review", () => {
    expect(nextManualEvidenceScanAction("pending")).toBe("quarantine");
    expect(nextManualEvidenceScanAction("clean")).toBe("keep");
    expect(nextManualEvidenceScanAction("infected")).toBe("delete_and_manual_review");
  });
});
