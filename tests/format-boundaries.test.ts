import { expect, it } from 'vitest';
import { capture } from './capture';
it('honours the actual parse_mode when truncating', async () => {
  const { text } = await capture({
    parseMode: 'Markdown',
    maxMessageLength: 12,
    formatMessage: () => ({ text: '<b>abcdefghi</b>', extra: { parse_mode: 'HTML' } }),
  });
  expect(text).toBe('<b>ab...</b>');
});
