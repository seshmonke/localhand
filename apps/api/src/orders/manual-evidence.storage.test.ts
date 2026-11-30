import { expect, it } from "vitest";
import { createEvidenceStorage } from "./manual-evidence.storage.js";
it("signs upload ContentLength and short TTLs", async () => {
  const storage = createEvidenceStorage({
    endpoint: "https://s3.example",
    region: "ru-1",
    bucket: "private-evidence",
    accessKeyId: "test-key",
    secretAccessKey: "test-secret",
    forcePathStyle: true,
  });
  const upload = await storage!.createUploadUrl("manual-evidence/1/file", "image/png", 123);
  expect(new URL(upload.url).pathname.startsWith("/private-evidence/")).toBe(true);
  expect(
    decodeURIComponent(new URL(upload.url).searchParams.get("X-Amz-SignedHeaders") ?? ""),
  ).toContain("content-length");
  const read = await storage!.createReadUrl("manual-evidence/1/file");
  expect(new URL(upload.url).searchParams.get("X-Amz-Expires")).toBe("600");
  expect(new URL(read).searchParams.get("X-Amz-Expires")).toBe("300");
});
