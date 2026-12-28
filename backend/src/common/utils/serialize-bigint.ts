const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE = BigInt(Number.MIN_SAFE_INTEGER);

/**
 * Deep-converts BigInt values (Prisma money columns) so JSON.stringify
 * never throws. Safe integers become number; larger values become string
 * to avoid silent precision loss.
 */
export function serializeBigInt<T>(value: T): T {
  if (typeof value === 'bigint') {
    return (value <= MAX_SAFE && value >= MIN_SAFE
      ? Number(value)
      : value.toString()) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => serializeBigInt(item)) as T;
  }
  if (value !== null && typeof value === 'object') {
    if (value instanceof Date) return value;
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      result[key] = serializeBigInt(entry);
    }
    return result as T;
  }
  return value;
}

/** Parses durations like `15m`, `7d`, `3600`, `2h`, `30s` to milliseconds. */
export function parseDurationMs(value: string, fallbackMs: number): number {
  const match = /^(\d+)\s*(ms|s|m|h|d)?$/.exec(value.trim());
  if (!match) return fallbackMs;
  const amount = Number(match[1]);
  const unit = match[2] ?? 's';
  const multipliers: Record<string, number> = {
    ms: 1,
    s: 1000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
  };
  return amount * multipliers[unit];
}
