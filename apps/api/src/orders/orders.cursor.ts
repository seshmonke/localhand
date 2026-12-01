import { ORDER_LIST_CURSOR_MAX_LENGTH } from "@localhand/shared";

export type OrderCursor = {
  /** UTC ISO-8601 with six microsecond digits, taken from the database. */
  createdAt: string;
  id: number;
};

const CURSOR_PATTERN = new RegExp(`^[A-Za-z0-9_-]{1,${ORDER_LIST_CURSOR_MAX_LENGTH}}$`);
const TIMESTAMP_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})\.(\d{6})Z$/;

function daysInMonth(year: number, month: number): number {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 0;
}

function isCanonicalTimestamp(value: string): boolean {
  const match = TIMESTAMP_PATTERN.exec(value);
  if (!match) return false;
  const [year = 0, month = 0, day = 0, hour = 0, minute = 0, second = 0] = match
    .slice(1, 7)
    .map(Number);
  return (
    year >= 1 &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(year, month) &&
    hour <= 23 &&
    minute <= 59 &&
    second <= 59
  );
}

/** Canonical, unpadded base64url only: the decoder re-encodes and compares. */
function decodePayload(raw: string): string | null {
  if (!CURSOR_PATTERN.test(raw)) return null;
  const bytes = Buffer.from(raw, "base64url");
  if (bytes.toString("base64url") !== raw) return null;
  const payload = bytes.toString("utf8");
  return Buffer.from(payload, "utf8").toString("base64url") === raw ? payload : null;
}

export function encodeOrderCursor(cursor: OrderCursor): string {
  return Buffer.from(`${cursor.createdAt}|${cursor.id}`, "utf8").toString("base64url");
}

export function decodeOrderCursor(raw: string): OrderCursor | null {
  const payload = decodePayload(raw);
  if (!payload) return null;
  const separator = payload.indexOf("|");
  if (separator < 1 || payload.indexOf("|", separator + 1) !== -1) return null;

  const createdAt = payload.slice(0, separator);
  const rawId = payload.slice(separator + 1);
  if (!isCanonicalTimestamp(createdAt) || !/^[1-9]\d*$/.test(rawId)) return null;
  const id = Number(rawId);
  return Number.isSafeInteger(id) && String(id) === rawId ? { createdAt, id } : null;
}
