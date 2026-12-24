import { expect, it } from 'vitest';
import { capture } from './capture';
it('skips dedup serialization when disabled', async () => {
  let reads = 0;
  const { sent } = await capture({
    formatMessage: () => ({
      text: 'ok',
      extra: {
        meta: {
          get label() {
            reads++;
            return 'custom';
          },
        },
      },
    }),
  });
  expect(sent).toHaveLength(1);
  expect(reads).toBe(0);
});

it('ignores metadata insertion order but not a changed value', async () => {
  const meta = [
    { a: 1, b: 2 },
    { b: 2, a: 1 },
    { b: 3, a: 1 },
  ];
  const { sent } = await capture(
    { dedupWindowMs: 5000, formatMessage: () => ({ text: 'x', extra: { meta: meta.shift() } }) },
    Array(3).fill({ level: 30 }),
  );
  expect(sent).toHaveLength(2);
});
