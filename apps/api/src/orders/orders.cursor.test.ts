import { describe, expect, it } from "vitest";
import { decodeOrderCursor, encodeOrderCursor } from "./orders.cursor.js";

const createdAt = "2026-12-01T12:00:00.123456Z";
const encoded = (payload: string) => Buffer.from(payload, "utf8").toString("base64url");

describe("order cursor codec", () => {
  it("round-trips canonical createdAt/id as unpadded base64url", () => {
    const cursor = encodeOrderCursor({ createdAt, id: 42 });
    expect([cursor, cursor.includes("=")]).toEqual([encoded(`${createdAt}|42`), false]);
    expect(decodeOrderCursor(cursor)).toEqual({ createdAt, id: 42 });
    expect(
      decodeOrderCursor(encodeOrderCursor({ createdAt: "2024-02-29T00:00:00.000001Z", id: 1 })),
    ).toEqual({ createdAt: "2024-02-29T00:00:00.000001Z", id: 1 });
  });

  it("rejects malformed, non-canonical and unsafe cursors", () => {
    const invalid = [
      "",
      "=",
      `${encodeOrderCursor({ createdAt, id: 42 })}=`,
      "a".repeat(129),
      "AB",
      Buffer.from([0xff, 0xfe]).toString("base64url"),
      encoded("2026-12-01T12:00:00.123456Z"),
      encoded("2026-12-01T12:00:00.123456Z|42|7"),
      encoded("2026-12-01T12:00:00.123Z|42"),
      encoded("2026-12-01T12:00:00.123456+00:00|42"),
      encoded("2026-02-30T12:00:00.123456Z|42"),
      encoded("2026-13-01T12:00:00.123456Z|42"),
      encoded("2026-12-01T24:00:00.123456Z|42"),
      encoded("2026-12-01T12:00:00.123456z|42"),
      encoded("2026-12-01T12:00:00.123456Z|0"),
      encoded("2026-12-01T12:00:00.123456Z|-1"),
      encoded("2026-12-01T12:00:00.123456Z|01"),
      encoded("2026-12-01T12:00:00.123456Z|1e3"),
      encoded("2026-12-01T12:00:00.123456Z|1.0"),
      encoded("2026-12-01T12:00:00.123456Z|9007199254740992"),
    ];
    for (const value of invalid) {
      expect(decodeOrderCursor(value), value).toBeNull();
    }
  });
});
