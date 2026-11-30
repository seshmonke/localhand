import { randomUUID } from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { EvidenceStorageSettings } from "../env.js";
import type { ManualEvidenceScanStatus } from "./manual-evidence.files.js";
export const MANUAL_EVIDENCE_UPLOAD_TTL_SECONDS = 600;
export const MANUAL_EVIDENCE_READ_TTL_SECONDS = 300;
export type EvidenceObject = {
  contentType: string;
  sizeBytes: number;
  /** Set by the AV scanner; only `clean` is readable/deliverable. */
  scanStatus: ManualEvidenceScanStatus;
};
/** Private object storage; keys never become public URLs. */
export type EvidenceStorage = {
  createUploadUrl(
    key: string,
    contentType: string,
    sizeBytes: number,
  ): Promise<{ url: string; expiresAt: string }>;
  createReadUrl(key: string): Promise<string>;
  head(key: string): Promise<EvidenceObject | null>;
  delete(key: string): Promise<void>;
};
export function createManualEvidenceStorageKey(orderId: number): string {
  return `manual-evidence/${orderId}/${randomUUID()}`;
}
/**
 * Presigned PUT/GET URLs for the private bucket. Without a complete settings
 * object the storage is `null` and the files contour fails closed.
 */
export function createEvidenceStorage(
  settings: EvidenceStorageSettings | null,
): EvidenceStorage | null {
  if (!settings) {
    return null;
  }
  const client = new S3Client({
    region: settings.region,
    endpoint: settings.endpoint,
    forcePathStyle: settings.forcePathStyle,
    requestChecksumCalculation: "WHEN_REQUIRED",
    credentials: {
      accessKeyId: settings.accessKeyId,
      secretAccessKey: settings.secretAccessKey,
    },
  });
  const Bucket = settings.bucket;
  return {
    async createUploadUrl(key, contentType, sizeBytes) {
      const url = await getSignedUrl(
        client,
        new PutObjectCommand({
          Bucket,
          Key: key,
          ContentType: contentType,
          ContentLength: sizeBytes,
        }),
        { expiresIn: MANUAL_EVIDENCE_UPLOAD_TTL_SECONDS },
      );
      return {
        url,
        expiresAt: new Date(Date.now() + MANUAL_EVIDENCE_UPLOAD_TTL_SECONDS * 1_000).toISOString(),
      };
    },
    createReadUrl(key) {
      return getSignedUrl(client, new GetObjectCommand({ Bucket, Key: key }), {
        expiresIn: MANUAL_EVIDENCE_READ_TTL_SECONDS,
      });
    },
    async head(key) {
      try {
        const result = await client.send(new HeadObjectCommand({ Bucket, Key: key }));
        const scan = result.Metadata?.["scan-status"];
        return {
          contentType: result.ContentType ?? "",
          sizeBytes: result.ContentLength ?? 0,
          scanStatus:
            scan === "clean" || scan === "infected" || scan === "pending" ? scan : "pending",
        };
      } catch {
        return null;
      }
    },
    async delete(key) {
      await client.send(new DeleteObjectCommand({ Bucket, Key: key }));
    },
  };
}
