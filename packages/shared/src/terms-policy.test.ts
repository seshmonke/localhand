import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  BUYER_TERMS_HASH,
  BUYER_TERMS_POLICY,
  BUYER_TERMS_VERSION,
  SELLER_ACK_POLICY,
  matchesTermsPolicy,
  normalizeReturnPolicyVersion,
} from "./terms-policy.js";

/**
 * Independent literals: the policy module must stay pinned to the draft pair
 * that already ships in the web and to the owner-approved seller pair
 * (wording agreed 2026-12-18; legal review remains in backlog D5). Changing
 * either value is a policy rotation, not a refactor.
 */
const BUYER_POLICY_LITERAL = {
  version: "2026-11-30-draft",
  hash: "020817b9e5c196fdcb36965af0577b9a5c8e9fb0d3e8e6182179240e485c7bd8",
};
const SELLER_POLICY_LITERAL = {
  version: "2026-12-18-seller-ack",
  hash: "20c02673d2fba4f9be35737189e051591ab6a3e9de5896791e279ada17de8ae1",
};
const PREVIOUS_SELLER_POLICY_LITERAL = {
  version: "2026-12-01-synthetic-seller-ack-draft",
  hash: "0".repeat(64),
};

describe("terms policies", () => {
  it("pins the buyer draft pair moved from the web", () => {
    expect(BUYER_TERMS_POLICY).toStrictEqual(BUYER_POLICY_LITERAL);
    expect(BUYER_TERMS_VERSION).toBe(BUYER_POLICY_LITERAL.version);
    expect(BUYER_TERMS_HASH).toBe(BUYER_POLICY_LITERAL.hash);
  });

  it("pins the owner-approved seller acknowledgment pair", () => {
    expect(SELLER_ACK_POLICY).toStrictEqual(SELLER_POLICY_LITERAL);
  });

  it("does not accept the previous synthetic seller pair as current", () => {
    expect(
      matchesTermsPolicy(
        SELLER_ACK_POLICY,
        PREVIOUS_SELLER_POLICY_LITERAL.version,
        PREVIOUS_SELLER_POLICY_LITERAL.hash,
      ),
    ).toBe(false);
    expect(
      matchesTermsPolicy(
        SELLER_ACK_POLICY,
        PREVIOUS_SELLER_POLICY_LITERAL.version,
        SELLER_ACK_POLICY.hash,
      ),
    ).toBe(false);
    expect(
      matchesTermsPolicy(
        SELLER_ACK_POLICY,
        SELLER_ACK_POLICY.version,
        PREVIOUS_SELLER_POLICY_LITERAL.hash,
      ),
    ).toBe(false);
  });

  it("keeps the buyer and seller policies independent", () => {
    expect(SELLER_ACK_POLICY.version).not.toBe(BUYER_TERMS_POLICY.version);
    expect(SELLER_ACK_POLICY.hash).not.toBe(BUYER_TERMS_POLICY.hash);
  });

  it("matches only the exact version and hash pair", () => {
    expect(
      matchesTermsPolicy(BUYER_TERMS_POLICY, BUYER_TERMS_POLICY.version, BUYER_TERMS_POLICY.hash),
    ).toBe(true);
    expect(
      matchesTermsPolicy(
        BUYER_TERMS_POLICY,
        BUYER_TERMS_POLICY.version.toUpperCase(),
        BUYER_TERMS_POLICY.hash,
      ),
    ).toBe(false);
    expect(
      matchesTermsPolicy(
        BUYER_TERMS_POLICY,
        BUYER_TERMS_POLICY.version,
        BUYER_TERMS_POLICY.hash.toUpperCase(),
      ),
    ).toBe(false);
    expect(matchesTermsPolicy(BUYER_TERMS_POLICY, null, BUYER_TERMS_POLICY.hash)).toBe(false);
    expect(matchesTermsPolicy(BUYER_TERMS_POLICY, BUYER_TERMS_POLICY.version, undefined)).toBe(
      false,
    );
  });

  it("normalizes an absent return policy version to null", () => {
    expect(normalizeReturnPolicyVersion(undefined)).toBeNull();
    expect(normalizeReturnPolicyVersion(null)).toBeNull();
    expect(normalizeReturnPolicyVersion("return-2026-11")).toBe("return-2026-11");
  });

  it("property: accepts only the exact pair and never normalizes a candidate", () => {
    fc.assert(
      fc.property(
        fc.string(),
        fc.string(),
        fc.string(),
        fc.string(),
        (version, hash, candidateVersion, candidateHash) => {
          const policy = { version, hash };
          expect(matchesTermsPolicy(policy, version, hash)).toBe(true);
          expect(matchesTermsPolicy(policy, candidateVersion, candidateHash)).toBe(
            candidateVersion === version && candidateHash === hash,
          );
          expect(matchesTermsPolicy(policy, null, hash)).toBe(false);
          expect(matchesTermsPolicy(policy, version, null)).toBe(false);
        },
      ),
      { seed: 5122026, numRuns: 200 },
    );
  });

  it("property: return policy normalization is idempotent and preserves present values", () => {
    fc.assert(
      fc.property(fc.option(fc.string(), { nil: null }), (value) => {
        const normalized = normalizeReturnPolicyVersion(value);
        expect(normalized).toBe(value ?? null);
        expect(normalizeReturnPolicyVersion(normalized)).toBe(normalized);
      }),
      { seed: 5122026, numRuns: 100 },
    );
  });
});
