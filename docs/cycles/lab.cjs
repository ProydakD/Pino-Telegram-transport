// Из корня рабочей копии после npm run build. Никаких запросов к Telegram.
const { once } = require('node:events');
const { default: transport, createMediaFormatter } = require('../../dist');
const u = require('../../dist/utils');
const { TaskQueue, RateLimiter } = require('../../dist/rate-limiter');
const { TextMessageDeduper, createTextMessageDedupKey } = require('../../dist/text-message-deduper');

const defaults = { botToken: '0:fixture', chatId: 7, minDelayBetweenMessages: 0 };
const normalize = options => u.normalizeOptions({ ...defaults, ...options });

async function run(options = {}, lines = [{ level: 30, time: 0, msg: 'ok' }]) {
  const sent = [];
  const errors = [];
  const stream = transport({
    ...defaults,
    send: async payload => { sent.push(payload); },
    onDeliveryError: error => errors.push(error.message),
    ...options,
  });
  const done = once(stream, 'finish');
  stream.end(typeof lines === 'string' ? lines : lines.map(line => JSON.stringify(line)).join('\n') + '\n');
  await done;
  return { sent, errors, text: sent[0]?.text };
}

module.exports = {
  once, transport, createMediaFormatter, u, defaults, normalize, run,
  TaskQueue, RateLimiter, TextMessageDeduper, createTextMessageDedupKey,
};
