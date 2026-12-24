import { expect, it } from 'vitest';
import { normalizeOptions } from '../src/utils';
const base = { botToken: '0:fixture', chatId: 7 };
it.each([0, -1, 0.1, NaN, Infinity])('rejects invalid maxMessageLength %s', (maxMessageLength) => {
  expect(() => normalizeOptions({ ...base, maxMessageLength })).toThrow('maxMessageLength');
});
