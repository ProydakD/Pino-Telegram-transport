const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const https = require('node:https');
const test = require('node:test');
const { run } = require('./run.cjs');
const { listen, startApi } = require('./servers.cjs');

test('HTTPS proxy: weak certificate key is permanent without relaxing client TLS', async (t) => {
  const api = await startApi(t);
  const read = (name) => readFileSync(join(__dirname, `weak-tls-${name}.pem`));
  // Только сервер стенда допускает слабый ключ. Клиент проверяет цепочку и имя;
  // SECLEVEL=2 делает порог ключа одинаковым на Node 18, 20 и 24, не ослабляя TLS.
  const server = https.createServer({
    key: read('leaf-key'),
    cert: read('leaf'),
    ciphers: 'DEFAULT@SECLEVEL=0',
  });
  let connections = 0;
  let connects = 0;
  server.on('connection', () => connections++);
  server.on('connect', (_, socket) => {
    connects++;
    socket.destroy();
  });
  const port = await listen(t, server);
  const result = await run(
    api,
    `https://127.0.0.1:${port}`,
    [
      '--tls-cipher-list=DEFAULT@SECLEVEL=2',
      '-e',
      `
    const { TelegramClient } = require('./dist/telegram-client');
    const { normalizeOptions } = require('./dist/utils');
    const client = new TelegramClient(normalizeOptions({
      botToken: process.env.TELEGRAM_BOT_TOKEN, chatId: 42,
      proxyUrl: process.env.TELEGRAM_PROXY_URL, retryAttempts: 3, retryInitialDelay: 1,
    }));
    client.send({method: 'sendMessage', payload: {chat_id: 42, text: 'fixture'}})
      .then(() => { process.exitCode = 1; }, (error) => console.log(error.cause?.code))
      .finally(() => client.close());
  `,
    ],
    { env: { NODE_EXTRA_CA_CERTS: join(__dirname, 'weak-tls-ca.pem') } },
  );
  assert.equal(result.code, 0, result.output);
  assert.equal(result.stdout.trim(), 'CERT_KEY_TOO_WEAK');
  assert.equal(connections, 1);
  assert.equal(connects, 0);
  assert.equal(api.connections, 0);
  assert.deepEqual(api.requests, []);
  t.diagnostic('CERT_KEY_TOO_WEAK; 1 TCP connection, 0 CONNECT, 0 POST');
});
