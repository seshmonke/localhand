import { expect, it } from "vitest";
import { createEvidenceStorage } from "./manual-evidence.storage.js";
it("signs upload ContentLength and short TTLs", async () => {
  const storage = createEvidenceStorage({
    endpoint: "https://s3.example",
    region: "ru-1",
    bucket: "private-evidence",
    accessKeyId: "test-key",
    secretAccessKey: "test-secret",
    forcePathStyle: false,
  });
  const upload = await storage!.createUploadUrl("manual-evidence/1/file", "image/png", 123);
  const query = new URL(upload.url).searchParams;
  expect(query.get("X-Amz-Expires")).toBe("600");
  expect(decodeURIComponent(query.get("X-Amz-SignedHeaders") ?? "")).toContain("content-length");
});
