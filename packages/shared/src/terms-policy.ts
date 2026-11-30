/**
 * Canonical draft terms policies. Legal OPEN: hashes are drafts, not
 * published offers. Server checks must use these values; changing them
 * requires re-acknowledgment.
 */
export const BUYER_TERMS_POLICY = Object.freeze({
  version: "2026-11-30-draft",
  hash: "020817b9e5c196fdcb36965af0577b9a5c8e9fb0d3e8e6182179240e485c7bd8",
});

export const SELLER_ACK_POLICY = Object.freeze({
  version: "2026-12-01-draft",
  hash: "9c194d2af831eb6152926005b67e3d4241ee925048b15dd1ce12593fdd3fd042",
});
