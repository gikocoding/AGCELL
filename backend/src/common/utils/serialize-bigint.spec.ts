import { parseDurationMs, serializeBigInt } from './serialize-bigint';

describe('serializeBigInt', () => {
  it('converts safe BigInt money values to number', () => {
    expect(serializeBigInt({ amount: 5700000n })).toEqual({ amount: 5700000 });
  });

  it('keeps unsafe BigInt as string to avoid precision loss', () => {
    expect(serializeBigInt({ amount: 9007199254740993n })).toEqual({
      amount: '9007199254740993',
    });
  });

  it('recurses into arrays and nested objects, leaves Date untouched', () => {
    const date = new Date('2026-01-01T00:00:00.000Z');
    const result = serializeBigInt({ rows: [{ total: 100n }], at: date });
    expect(result.rows).toEqual([{ total: 100 }]);
    expect(result.at).toBe(date);
  });
});

describe('parseDurationMs', () => {
  it('parses supported units', () => {
    expect(parseDurationMs('15m', 0)).toBe(15 * 60_000);
    expect(parseDurationMs('7d', 0)).toBe(7 * 86_400_000);
    expect(parseDurationMs('3600', 0)).toBe(3600 * 1000);
  });

  it('falls back on invalid input', () => {
    expect(parseDurationMs('soon', 1234)).toBe(1234);
  });
});
