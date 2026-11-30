import { BUYER_TERMS_POLICY, SELLER_ACK_POLICY } from "@localhand/shared";

/** DRAFT — legal OPEN. Canonical values live in shared terms-policy. */
export const BUYER_TERMS_VERSION = BUYER_TERMS_POLICY.version;
export const BUYER_TERMS_HASH = BUYER_TERMS_POLICY.hash;

/** SELLER acknowledgment draft: independent from buyer terms. */
export const SELLER_ACK_VERSION = SELLER_ACK_POLICY.version;
export const SELLER_ACK_HASH = SELLER_ACK_POLICY.hash;
