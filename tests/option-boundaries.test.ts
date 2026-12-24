import { expect, it } from 'vitest';
import { normalizeOptions } from '../src/utils';
const base = { botToken: '0:fixture', chatId: 7 };
it.each([0, -1, 0.1, NaN, Infinity])('rejects invalid maxMessageLength %s', (maxMessageLength) => {
  expect(() => normalizeOptions({ ...base, maxMessageLength })).toThrow('maxMessageLength');
});

it('normalizes scalar and object targets alike', () => {
  expect(
    normalizeOptions({ ...base, chatId: [' ', NaN, 1.3, -17, { chatId: ' @room ' }] }).targets.map(
      (t) => t.chatId,
    ),
  ).toEqual([-17, '@room']);
  expect(() => normalizeOptions({ ...base, chatId: [' '] })).toThrow('чата');
});

it('treats a blank token as missing', () => {
  expect(() => normalizeOptions({ ...base, botToken: ' ' })).toThrow('botToken');
});

it('rejects a non-finite attempt budget', () => {
  for (const retryAttempts of [NaN, Infinity, -Infinity])
    expect(() => normalizeOptions({ ...base, retryAttempts })).toThrow('retryAttempts');
});

it.each([
  'retryInitialDelay',
  'retryMaxDelay',
  'retryBackoffFactor',
  'minDelayBetweenMessages',
] as const)('rejects invalid %s', (key) => {
  for (const value of [NaN, Infinity])
    expect(() => normalizeOptions({ ...base, [key]: value })).toThrow(key);
});

it('guards the request timer boundary', () => {
  expect(() => normalizeOptions({ ...base, requestTimeoutMs: 2 ** 31 })).toThrow(
    'requestTimeoutMs',
  );
  expect(normalizeOptions({ ...base, requestTimeoutMs: 0 }).requestTimeoutMs).toBe(0);
});

it('isolates formatter key lists', () => {
  const keys = ['job'];
  const opts = normalizeOptions({ ...base, contextKeys: keys, extraKeys: keys });
  keys.push('meta');
  expect(opts.contextKeys).toEqual(['job']);
  expect(opts.extraKeys).toEqual(['job']);
  expect(opts.contextKeys).not.toBe(opts.extraKeys);
});

it.each([0, -1, 1.3, NaN, Infinity])('rejects invalid dedup budget %s', (dedupMaxEntries) => {
  expect(() => normalizeOptions({ ...base, dedupMaxEntries })).toThrow('dedupMaxEntries');
});

it.each([NaN, Infinity, -Infinity])(
  'does not silently disable the deadline for %s',
  (requestTimeoutMs) => {
    expect(() => normalizeOptions({ ...base, requestTimeoutMs })).toThrow('requestTimeoutMs');
  },
);
