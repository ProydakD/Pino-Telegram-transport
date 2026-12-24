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
