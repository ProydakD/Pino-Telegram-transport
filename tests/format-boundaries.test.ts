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

it('does not widen an empty extras selection', async () => {
  for (const extraKeys of [[], ['msg', 'time']]) {
    expect((await capture({ extraKeys }, [{ level: 30, other: 123 }])).text).not.toContain('other');
  }
});

it.each(['compact', 'verbose'] as const)('renders falsy context in %s', async (formatPreset) => {
  for (const context of [0, false]) {
    const { text } = await capture({ formatPreset }, [{ level: 30, context }]);
    expect(text).toContain('Context');
    expect(text).toContain(String(context));
  }
});
