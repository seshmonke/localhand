/**
 * The draft policy pairs live in @localhand/shared so the server rules and the
 * web copy cannot drift. This module keeps the established import names only;
 * it is not a second source of truth.
 */
export { BUYER_TERMS_HASH, BUYER_TERMS_VERSION, SELLER_ACK_POLICY } from "@localhand/shared";
