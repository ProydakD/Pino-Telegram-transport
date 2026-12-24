import { expect, it } from 'vitest';
import { capture } from './capture';
it('honours silent even for logs without level', async () => {
  const logs = [{ msg: 'missing' }, { level: 60 }];
  expect((await capture({ minLevel: 'silent' }, logs)).sent).toHaveLength(0);
  const { sent } = await capture({ chatId: [{ chatId: 3, minLevel: 'silent' }, 7] }, logs);
  expect(sent.map((p) => p.chat_id)).toEqual([7, 7]);
});
