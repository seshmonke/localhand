/**
 * The buyer draft pair lives in @localhand/shared so the server policy and the
 * web copy cannot drift. This module keeps the established import names only;
 * it is not a second source of truth.
 */
export { BUYER_TERMS_HASH, BUYER_TERMS_VERSION } from "@localhand/shared";
