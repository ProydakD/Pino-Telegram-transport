const assert = require('node:assert/strict');
const { join } = require('node:path');
const test = require('node:test');
const { run, token } = require('./run.cjs');
const { startApi, startConnect } = require('./servers.cjs');

const client = join(__dirname, 'legacy-direct-client.cjs');
const apiHost = { FIXTURE_API_HOST: '127.0.0.1' };

for (const category of ['http', 'https']) {
  test(`direct POSTs reuse TLS and do not expose credentials in NODE_DEBUG=${category}`, async (t) => {
    const api = await startApi(t);
    const env = { ...apiHost, NODE_DEBUG: category };
    const control = await run(api, undefined, [client, 'debug-control'], { env });
    assert.equal(control.code, 0);
    assert.match(control.stderr, new RegExp(`^${category.toUpperCase()} \\d+:`, 'm'));
    const controlHandshakes = api.handshakes;

    const result = await run(api, undefined, [client], { env });
    assert.equal(result.code, 0, 'direct delivery process failed');
    assert.ok(
      !result.stdout.includes(token) && !result.stderr.includes(token),
      'fixture marker present in process output',
    );
    assert.deepEqual(
      api.requests.slice(1).map(({ verb, method }) => `${verb} ${method}`),
      Array(10).fill('POST sendMessage'),
    );
    const handshakes = api.handshakes - controlHandshakes;
    assert.ok(handshakes > 0 && handshakes <= 2, `TLS handshakes for 10 POSTs: ${handshakes}`);
    t.diagnostic(`10 POSTs; TLS handshakes: ${handshakes}; token marker in stdout/stderr: absent`);
  });
}

test('the application owns the direct route and its pool; explicit proxy remains independent', async (t) => {
  // Разные приёмники доказывают маршрут каждого запроса, даже если CONNECT переиспользован.
  const direct = await startApi(t);
  const application = await startApi(t);
  const explicit = await startApi(t);
  const appProxy = await startConnect(t, application.port, 'http', false);
  const explicitProxy = await startConnect(t, explicit.port, 'http', false);
  const result = await run(direct, explicitProxy.url, [client, 'dispatcher'], {
    env: { ...apiHost, FIXTURE_DISPATCHER: appProxy.url },
  });
  assert.equal(result.code, 0, result.output);
  assert.equal(direct.requests.length, 0);
  assert.equal(direct.connections, 0);
  assert.deepEqual(
    application.requests.map(({ method }) => method),
    [...Array(9).fill('sendMessage'), 'getMe', 'getChat', 'sendMessage', 'getMe', 'getChat'],
  );
  assert.ok(appProxy.targets.length > 0 && appProxy.targets.length <= 2);
  assert.deepEqual(
    explicit.requests.map(({ method }) => method),
    ['sendMessage'],
  );
  assert.deepEqual(explicitProxy.targets, [`127.0.0.1:${direct.port}`]);
  t.diagnostic(
    `${appProxy.targets.length} application CONNECTs, 10 routed POSTs, 0 direct connections`,
  );
});

test('an unavailable application proxy does not fall back to the direct route', async (t) => {
  const api = await startApi(t);
  const proxy = await startConnect(t, api.port, 'http', false);
  // TLS к HTTP-стенду даёт наблюдаемую ошибку подключения до CONNECT.
  const result = await run(api, undefined, [client, 'unavailable-dispatcher'], {
    env: { ...apiHost, FIXTURE_DISPATCHER: proxy.url.replace('http:', 'https:') },
  });
  assert.equal(result.code, 0, result.output);
  assert.equal(proxy.connections, 1);
  assert.deepEqual(proxy.targets, []);
  assert.equal(api.connections, 0);
  assert.equal(api.requests.length, 0);
});

test('without fetch only explicit proxies and custom send work; CLI check never publishes', async (t) => {
  const direct = await startApi(t);
  const routed = await startApi(t);
  const proxy = await startConnect(t, routed.port, 'http', false);
  const result = await run(direct, proxy.url, ['--no-experimental-fetch', client, 'no-fetch'], {
    env: apiHost,
  });
  assert.equal(result.code, 0, result.output);
  assert.match(result.stderr, /требуется доступный fetch/);
  assert.equal(direct.connections, 0);
  assert.equal(direct.requests.length, 0);
  assert.deepEqual(
    routed.requests.map(({ verb, method }) => `${verb} ${method}`),
    ['GET getMe', 'GET getChat', 'POST sendMessage'],
  );
});

test('a direct deadline during the HTTP 200 body does not repeat the POST', async (t) => {
  const api = await startApi(t, [
    (res) => {
      res.writeHead(200, { 'content-type': 'application/json', 'content-length': 100 });
      res.write('{"ok":');
    },
  ]);
  const result = await run(api, undefined, [client, 'body-deadline'], { env: apiHost });
  assert.equal(result.code, 0, result.output);
  assert.deepEqual(
    api.requests.map(({ method }) => method),
    ['sendMessage'],
  );
});
