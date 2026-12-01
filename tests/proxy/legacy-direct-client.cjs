const assert = require('node:assert/strict');
const { once } = require('node:events');
const { get } = require('node:https');
const { ProxyAgent, setGlobalDispatcher } = require('undici');
const telegramTransport = require('../../dist').default;
const { runCli } = require('../../dist/cli');
const { buildTelegramUrl } = require('../../dist/utils');

const { FIXTURE_DISPATCHER, TELEGRAM_BOT_TOKEN: token, TELEGRAM_PROXY_URL: proxyUrl } = process.env;
const url = buildTelegramUrl(token, 'getMe');

async function send(count, options = {}, destroy = false) {
  const errors = [];
  const stream = telegramTransport({
    botToken: token,
    chatId: 42,
    retryAttempts: 1,
    minDelayBetweenMessages: 0,
    onDeliveryError: (error) => errors.push(error),
    ...options,
  });
  const closed = once(stream, 'close');
  for (let i = 0; i < count; i++)
    stream.write(`${JSON.stringify({ level: 30, msg: `fixture ${i}` })}\n`);
  if (destroy) {
    await new Promise((resolve, reject) =>
      stream.flush((error) => (error ? reject(error) : resolve())),
    );
    stream.destroy();
  } else {
    stream.end();
  }
  await closed;
  return errors;
}

async function main(mode) {
  if (mode === 'debug-control') {
    // Включение нужной категории проверяем независимым запросом без маркера токена.
    const control = new URL('/debug-control', url);
    const [response] = await once(get(control), 'response');
    response.resume();
    await once(response, 'end');
    return;
  }

  const dispatcher = FIXTURE_DISPATCHER && new ProxyAgent(FIXTURE_DISPATCHER);
  if (dispatcher) setGlobalDispatcher(dispatcher);
  delete process.env.TELEGRAM_PROXY_URL;
  try {
    if (mode === 'unavailable-dispatcher') {
      const failures = await send(1, { requestTimeoutMs: 1000 });
      assert.equal(failures.length, 1);
      assert.equal(failures[0].isTimeout, false);
    } else if (mode === 'body-deadline') {
      const failures = await send(1, { retryAttempts: 2, requestTimeoutMs: 500 });
      assert.equal(failures.length, 1);
      assert.equal(failures[0].status, 200);
      assert.equal(failures[0].isTimeout, true);
    } else if (mode === 'dispatcher') {
      assert.deepEqual(await send(9), []);
      assert.equal(await runCli(['check']), 0);
      assert.deepEqual(await send(1, {}, true), []);
      assert.equal(await runCli(['check']), 0);
      assert.deepEqual(await send(1, { proxyUrl }), []);
    } else if (mode === 'no-fetch') {
      assert.equal(typeof fetch, 'undefined');
      assert.equal(await runCli(['check', '--proxy-url', proxyUrl]), 0);
      assert.deepEqual(await send(1, { proxyUrl }), []);

      const failures = await send(1);
      assert.equal(failures.length, 1);
      assert.match(failures[0].message, /требуется доступный fetch/);
      assert.equal(await runCli(['check']), 1);

      let customCalls = 0;
      assert.deepEqual(
        await send(1, {
          send: () => {
            customCalls++;
          },
        }),
        [],
      );
      assert.equal(customCalls, 1);
    } else {
      assert.deepEqual(await send(10), []);
    }
  } finally {
    if (mode === 'unavailable-dispatcher') await dispatcher?.destroy();
    else await dispatcher?.close();
  }
}

main(process.argv[2]).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
