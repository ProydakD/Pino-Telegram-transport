import { once } from 'node:events';
import pino from 'pino';
import { expect, it } from 'vitest';
import telegramTransport, {
  type FormatMessageInput,
  type TelegramSendPayload,
  type TelegramTransportOptions,
} from '../src';
import { capture } from './capture';

const formatMessage = ({ log }: FormatMessageInput) => ({ text: String(log.msg) });

for (const [mode, level] of [
  ['numbers', undefined],
  ['names', (label: string) => ({ level: label })],
  ['numeric strings', (_: string, value: number) => ({ level: String(value) })],
] as const) {
  async function sendLogs(chatId: TelegramTransportOptions['chatId']) {
    const sent: TelegramSendPayload[] = [];
    const stream = telegramTransport({
      botToken: '0:fixture',
      chatId,
      minLevel: 'warn',
      minDelayBetweenMessages: 0,
      formatMessage,
      send: async (payload) => {
        sent.push(payload);
      },
    });
    const logger = pino({ level: 'info', formatters: level ? { level } : undefined }, stream);
    const done = once(stream, 'finish');
    logger.info('info');
    logger.warn('warn');
    logger.error('error');
    logger.fatal('fatal');
    stream.end();
    await done;
    return sent;
  }

  it(`filters Pino ${mode} by the global threshold`, async () => {
    expect(await sendLogs(1)).toMatchObject([
      { text: 'warn' },
      { text: 'error' },
      { text: 'fatal' },
    ]);
  });

  it(`filters Pino ${mode} by each chat threshold`, async () => {
    const sent = await sendLogs([
      { chatId: 1, minLevel: 'error' },
      { chatId: 2, minLevel: 'fatal' },
    ]);
    expect(sent).toMatchObject([
      { chat_id: 1, text: 'error' },
      { chat_id: 1, text: 'fatal' },
      { chat_id: 2, text: 'fatal' },
    ]);
  });
}

it('keeps the global threshold for mixed-case names and custom numeric levels', async () => {
  const levels = [0, '0', 'trace', 'DeBuG', 'INFO', ' WARN ', 'error', '54.5', 55, '55', 'FATAL'];
  const { sent, errors } = await capture(
    {
      minLevel: 'warn',
      chatId: [
        { chatId: 1, minLevel: 'info' },
        { chatId: 2, minLevel: 55 },
        { chatId: 3, minLevel: 61 },
      ],
      formatMessage,
    },
    levels.map((level) => ({ level, msg: String(level) })),
  );
  expect(errors).toEqual([]);
  const messages = (id: number) =>
    sent.filter((p) => p.chat_id === id).map((p) => ('text' in p ? p.text : null));
  expect(messages(1)).toEqual([' WARN ', 'error', '54.5', '55', '55', 'FATAL']);
  expect(messages(2)).toEqual(['55', '55', 'FATAL']);
  expect(messages(3)).toEqual([]);
});

it('passes unknown levels through finite thresholds but never through silent', async () => {
  const logs = [
    undefined,
    null,
    false,
    {},
    [50],
    '',
    'critical',
    'silent',
    '050',
    '5e1',
    '0x32',
    '50.0',
    ' 50 ',
    'constructor',
    'NaN',
    'Infinity',
  ].map((level, index) => ({ level, msg: String(index) }));
  const { sent, errors } = await capture(
    {
      minLevel: 'fatal',
      chatId: [
        { chatId: 1, minLevel: 'fatal' },
        { chatId: 2, minLevel: 'silent' },
      ],
      formatMessage,
    },
    logs,
  );
  expect(errors).toEqual([]);
  expect(sent).toMatchObject(logs.map(({ msg }) => ({ chat_id: 1, text: msg })));
  const muted = await capture({ minLevel: 'silent', formatMessage }, [...logs, { level: 'fatal' }]);
  expect(muted.sent).toEqual([]);
  expect(muted.errors).toEqual([]);
});

it('keeps the original level for formatting and deduplication', async () => {
  const seen: unknown[] = [];
  const { sent, errors } = await capture(
    {
      minLevel: 'error',
      dedupWindowMs: 60000,
      formatMessage: ({ log }) => {
        seen.push(log.level);
        return { text: 'same' };
      },
    },
    ['info', '50', 50, 'ERROR', 'ERROR'].map((level) => ({ level })),
  );
  expect(errors).toEqual([]);
  expect(seen).toEqual(['50', 50, 'ERROR', 'ERROR']);
  expect(sent).toHaveLength(3);
});
