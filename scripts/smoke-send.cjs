const { finished } = require('node:stream/promises');
const pino = require('pino');
const telegramTransport = require('..').default;

require('dotenv').config({ quiet: true });

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Set ${name} before running the smoke test`);
  return value;
}

async function main(mode) {
  if (mode !== 'direct' && mode !== 'proxy') throw new Error('Expected mode: direct or proxy');
  const botToken = required('TELEGRAM_BOT_TOKEN');
  const chatId = required('TELEGRAM_CHAT_ID');
  const proxyUrl = mode === 'proxy' ? required('TELEGRAM_PROXY_URL') : undefined;
  const thread = process.env.TELEGRAM_THREAD_ID?.trim();
  const threadId = thread ? Number(thread) : undefined;
  if (thread && (!Number.isSafeInteger(threadId) || threadId <= 0)) {
    throw new Error('TELEGRAM_THREAD_ID must be a positive integer');
  }

  if (mode === 'direct') {
    // Не используем прокси процесса, даже если Node запущен с NODE_USE_ENV_PROXY=1.
    const { Agent, setGlobalDispatcher } = require('undici');
    setGlobalDispatcher(new Agent());
  }

  let deliveryError;
  const stream = telegramTransport({
    botToken,
    chatId,
    threadId,
    proxyUrl,
    minLevel: 'info',
    disableNotification: true,
    failOnInitError: true,
    retryAttempts: 1,
    requestTimeoutMs: 10000,
    onDeliveryError(error) {
      // Тело ответа может содержать URL с токеном; выводим только статус.
      const reason = error?.isTimeout
        ? 'timeout'
        : error?.status
          ? `HTTP ${error.status}`
          : 'network or transport error';
      deliveryError = new Error(`Telegram smoke (${mode}): ${reason}`);
    },
  });
  const done = finished(stream);
  pino({ base: null }, stream).info(`pino-telegram smoke: ${mode}`);
  stream.end();
  await done;
  if (deliveryError) throw deliveryError;
  console.log(`Telegram smoke (${mode}): sent`);
}

main(process.argv[2]).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
