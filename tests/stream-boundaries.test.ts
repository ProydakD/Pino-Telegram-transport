import { expect, it, vi } from 'vitest';
import { once } from 'node:events';
import telegramTransport from '../src';
import { capture } from './capture';
it('honours silent even for logs without level', async () => {
  const logs = [{ msg: 'missing' }, { level: 60 }];
  expect((await capture({ minLevel: 'silent' }, logs)).sent).toHaveLength(0);
  const { sent } = await capture({ chatId: [{ chatId: 3, minLevel: 'silent' }, 7] }, logs);
  expect(sent.map((p) => p.chat_id)).toEqual([7, 7]);
});

it('continues broadcasting after formatter failure', async () => {
  const { sent, errors } = await capture({
    chatId: [7, 8],
    formatMessage: ({ target }) => {
      if (target.chatId === 7) throw Error('format');
      return { text: 'ok' };
    },
  });
  expect(sent.map((p) => p.chat_id)).toEqual([8]);
  expect(errors).toHaveLength(1);
});

it('skips scalar and array lines without losing the next record', async () => {
  const { sent, text } = await capture({}, [
    true,
    12,
    'text',
    [],
    null,
    { level: 40, msg: 'useful' },
  ]);
  expect(sent).toHaveLength(1);
  expect(text).toContain('useful');
});

it('does not recurse on failed delivery observers', async () => {
  const stderr = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    for (const observer of [
      () => {
        throw Error('sync');
      },
      async () => {
        throw Error('async');
      },
    ]) {
      const { sent } = await capture({
        chatId: [7, 8],
        onDeliveryError: observer,
        formatMessage: ({ target }) => {
          if (target.chatId === 7) throw Error('bad');
          return { text: 'ok' };
        },
      });
      expect(sent).toHaveLength(1);
    }
    expect(stderr).toHaveBeenCalledTimes(2);
  } finally {
    stderr.mockRestore();
  }
});

it.each(['dropOldest', 'dropNewest'] as const)(
  'reports every %s overflow',
  async (overflowStrategy) => {
    const { sent, errors } = await capture(
      {
        overflowStrategy,
        maxQueueSize: 1,
        formatMessage: ({ log }) => ({ text: String(log.msg) }),
      },
      ['a', 'b', 'c', 'd', 'e'].map((msg) => ({ level: 30, msg })),
    );
    expect(errors).toHaveLength(3);
    for (const error of errors) expect(error).toMatchObject({ code: 'QUEUE_OVERFLOW' });
    expect(sent.map((p) => ('text' in p ? p.text : null))).toEqual([
      'a',
      overflowStrategy === 'dropNewest' ? 'b' : 'e',
    ]);
  },
);

it('drains a multi-line block write in order', async () => {
  const logs = Array.from({ length: 80 }, (_, i) => ({ level: 30, msg: String(i) }));
  const { sent, errors } = await capture(
    {
      maxQueueSize: 1,
      overflowStrategy: 'block',
      formatMessage: ({ log }) => ({ text: String(log.msg) }),
    },
    logs,
  );
  expect(errors).toEqual([]);
  expect(sent.map((p) => ('text' in p ? p.text : null))).toEqual(logs.map((l) => l.msg));
});

it('notifies concurrent flushes once after buffered writes', async () => {
  let release!: () => void;
  const gate = new Promise<void>((r) => {
    release = r;
  });
  const events: string[] = [];
  const stream = telegramTransport({
    botToken: '0:fixture',
    chatId: 7,
    minDelayBetweenMessages: 0,
    send: async () => {
      await gate;
      events.push('sent');
    },
  });
  stream.write('{}\n');
  stream.write('{}\n');
  const waits = ['a', 'b'].map(
    (id) =>
      new Promise<void>((r) =>
        stream.flush(() => {
          events.push(id);
          r();
        }),
      ),
  );
  await new Promise<void>((r) => setImmediate(r));
  expect(events).toEqual([]);
  release();
  await Promise.all(waits);
  stream.end();
  expect(events).toEqual(['sent', 'sent', 'a', 'b']);
});

it('reports only malformed records and omits the input', async () => {
  const stderr = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const { sent } = await capture({}, ' \t\r\nMARKER invalid\n{}\n');
    expect(sent).toHaveLength(1);
    expect(stderr).toHaveBeenCalledTimes(1);
    expect(stderr.mock.calls[0].join(' ')).not.toContain('MARKER');
  } finally {
    stderr.mockRestore();
  }
});

it('preserves byte fragments and the final record without LF', async () => {
  const out: string[] = [];
  const stream = telegramTransport({
    botToken: '0:fixture',
    chatId: 7,
    minDelayBetweenMessages: 0,
    overflowStrategy: 'block',
    formatMessage: ({ log }) => ({ text: String(log.msg) }),
    send: async (p) => {
      if ('text' in p) out.push(p.text);
    },
  });
  const done = once(stream, 'finish');
  for (const byte of Buffer.from('{"msg":"я😀"}\r\n{"msg":"尾"}'))
    stream.write(Buffer.from([byte]));
  stream.end();
  await done;
  expect(out).toEqual(['я😀', '尾']);
});
