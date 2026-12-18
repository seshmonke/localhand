/**
 * Server-side source of truth for acknowledgment policies.
 *
 * Both pairs are DRAFT placeholders, not a published offer or final consumer
 * terms. Legal review and the final document bytes are OPEN. Replacing either
 * pair is a policy rotation: the new version requires a fresh explicit
 * acknowledgment and must never rewrite or backfill existing rows.
 */
export type TermsPolicy = {
  readonly version: string;
  readonly hash: string;
};

/** Buyer acknowledgment pair: moved unchanged from the former web draft. */
export const BUYER_TERMS_POLICY = {
  version: "2026-11-30-draft",
  hash: "020817b9e5c196fdcb36965af0577b9a5c8e9fb0d3e8e6182179240e485c7bd8",
} as const satisfies TermsPolicy;

/**
 * Seller deliver acknowledgment pair. Owner-approved wording of 2026-12-18;
 * the hash is the SHA-256 of the agreed acknowledgment string. Legal review
 * is tracked in backlog D5 and the final document/source is OPEN. This is not
 * a published offer; never present this pair as an offer.
 */
export const SELLER_ACK_POLICY = {
  version: "2026-12-18-seller-ack",
  hash: "20c02673d2fba4f9be35737189e051591ab6a3e9de5896791e279ada17de8ae1",
} as const satisfies TermsPolicy;

/** Compatibility names for the existing web imports. */
export const BUYER_TERMS_VERSION = BUYER_TERMS_POLICY.version;
export const BUYER_TERMS_HASH = BUYER_TERMS_POLICY.hash;

/** Exact, case-sensitive match: a policy pair is never normalized or aliased. */
export function matchesTermsPolicy(
  policy: TermsPolicy,
  termsVersion: string | null | undefined,
  termsHash: string | null | undefined,
): boolean {
  return termsVersion === policy.version && termsHash === policy.hash;
}

/** An absent optional return policy version is stored and compared as null. */
export function normalizeReturnPolicyVersion(value: string | null | undefined): string | null {
  return value ?? null;
}
