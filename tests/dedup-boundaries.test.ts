import { expect, it } from 'vitest';
import { TextMessageDeduper } from '../src/text-message-deduper';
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

it('compares inline keyboard URLs by the value sent in JSON', async () => {
  const { sent } = await capture(
    {
      dedupWindowMs: 60000,
      formatMessage: ({ log }) => {
        const url = new URL('https://example.org/jobs?at=' + log.time);
        const button = { text: 'Open', url };
        return { text: 'Job', extra: { reply_markup: { inline_keyboard: [[button]] } } };
      },
    },
    [1, 2, 2].map((time) => ({ level: 40, msg: 'Job', time })),
  );
  expect(JSON.parse(JSON.stringify(sent))).toMatchObject(
    [1, 2].map((time) => ({
      reply_markup: { inline_keyboard: [[{ url: 'https://example.org/jobs?at=' + time }]] },
    })),
  );
});

it('expires in order after refreshing a key and resets after clock rollback', () => {
  let t = 0;
  const d = new TextMessageDeduper({ windowMs: 10, now: () => t });
  d.remember('a');
  t = 2;
  d.remember('b');
  t = 4;
  d.remember('a');
  t = 12;
  expect(d.shouldSuppress('b')).toBe(false);
  expect(d.shouldSuppress('a')).toBe(true);
  t = 3;
  expect(d.shouldSuppress('a')).toBe(false);
});

it('evicts by delivery order without refreshing suppressed events', async () => {
  const logs = ['a', 'b', 'a', 'c', 'b', 'a'].map((msg) => ({ level: 30, msg }));
  const { sent } = await capture(
    {
      dedupWindowMs: 60000,
      dedupMaxEntries: 2,
      formatMessage: ({ log }) => ({ text: String(log.msg) }),
    },
    logs,
  );
  expect(sent.map((p) => ('text' in p ? p.text : null))).toEqual(['a', 'b', 'c', 'a']);
});

it('deduplicates a full compact message followed by an isolated line break', async () => {
  const log = { level: 'error', time: 0, msg: 'Job failed: database is offline\n' };
  const { sent, errors } = await capture(
    {
      formatPreset: 'compact',
      splitLongMessages: true,
      maxMessageLength: 64,
      dedupWindowMs: 60000,
    },
    [log, log],
  );
  expect(errors).toEqual([]);
  expect(sent).toMatchObject([
    { text: '❗ ERROR 1970-01-01T00:00:00.000Z Job failed: database is offline' },
  ]);
});

it('does not remember a partial delivery', async () => {
  const calls: string[] = [];
  const { errors } = await capture(
    {
      dedupWindowMs: 5000,
      maxMessageLength: 3,
      splitLongMessages: true,
      retryAttempts: 1,
      formatMessage: () => ({ text: 'abcdef' }),
      send: async (p) => {
        if ('text' in p) calls.push(p.text);
        if (calls.length === 2) throw Error('part');
      },
    },
    Array(3).fill({ level: 30 }),
  );
  expect(calls).toEqual(['abc', 'def', 'abc', 'def']);
  expect(errors).toHaveLength(1);
});
