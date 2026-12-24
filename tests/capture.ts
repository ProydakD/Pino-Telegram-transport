import { once } from 'node:events';
import telegramTransport, { type TelegramSendPayload, type TelegramTransportOptions } from '../src';

export async function capture(
  options: Partial<TelegramTransportOptions>,
  lines: unknown[] | string = [{ level: 30, time: 0, msg: 'ok' }],
) {
  const sent: TelegramSendPayload[] = [];
  const errors: unknown[] = [];
  const stream = telegramTransport({
    botToken: '0:fixture',
    chatId: 7,
    minDelayBetweenMessages: 0,
    send: async (payload) => {
      sent.push(payload);
    },
    onDeliveryError: (error) => {
      errors.push(error);
    },
    ...options,
  });
  const done = once(stream, 'finish');
  stream.end(
    typeof lines === 'string' ? lines : lines.map((line) => JSON.stringify(line)).join('\n') + '\n',
  );
  await done;
  return { sent, errors, text: sent.map((p) => ('text' in p ? p.text : p.caption)).join('') };
}
