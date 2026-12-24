const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const source = `
import assert from 'node:assert/strict';
import transport, { createMediaFormatter, TelegramDeliveryError } from 'pino-telegram-logger-transport';
import type { FormatMessageInput, PinoLog, TelegramChatTarget, MediaFormatterOptions } from 'pino-telegram-logger-transport';

transport({ botToken: '0:fixture', chatId: 42 }).destroy();
transport({
  botToken: '0:fixture', chatId: 42,
  includeTimestamp: false, includeErrorStack: false,
  dedupWindowMs: 1000, dedupMaxEntries: 100,
}).destroy();
new TelegramDeliveryError('fixture');

const legacyInput: FormatMessageInput = {
  log: { level: 30, time: 0, msg: 'legacy formatter fixture' },
  target: { chatId: 42 },
  options: {
    botToken: '0:fixture',
    targets: [{ chatId: 42 }],
    parseMode: 'HTML',
    disableNotification: false,
    disableWebPagePreview: false,
    includeContext: false,
    contextKeys: [],
    includeExtras: false,
    redactKeys: [],
    maxMessageLength: 4096,
    splitLongMessages: true,
    dedupWindowMs: 0,
    minDelayBetweenMessages: 0,
    minLevel: 30,
    maxQueueSize: 10,
    overflowStrategy: 'dropOldest',
    retryAttempts: 1,
    retryInitialDelay: 500,
    retryBackoffFactor: 2,
    retryMaxDelay: 10000,
    requestTimeoutMs: 10000,
    headings: { time: 'Time', context: 'Context', error: 'Error', extras: 'Extras' },
  },
};
const message: string | undefined = legacyInput.log.err?.message;
assert.equal(message, undefined);
const withThreshold: FormatMessageInput = {
  ...legacyInput,
  options: { ...legacyInput.options, proxyRetryAfterLimit: 10000 },
};

async function main() {
  const media: MediaFormatterOptions = { captionMaxLength: 100 };
  const record: PinoLog = legacyInput.log;
  const target: TelegramChatTarget = legacyInput.target;
  assert.equal(target.chatId, 42);
  assert.equal(record.level, 30);
  const format = createMediaFormatter(media);
  const before = await format(legacyInput);
  const withNewOption = await format(withThreshold);
  assert.ok(before.text.includes('<b>legacy formatter fixture</b>'));
  assert.deepEqual(withNewOption, before);
}
main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
`;

// Родительский node_modules предоставляет установленные peer-типы Pino без сети.
const consumer = fs.mkdtempSync(path.join(root, 'node_modules', '.pino-telegram-types-'));
try {
  const pkg = path.join(consumer, 'node_modules', 'pino-telegram-logger-transport');
  fs.mkdirSync(pkg, { recursive: true });
  fs.copyFileSync(path.join(root, 'package.json'), path.join(pkg, 'package.json'));
  fs.cpSync(path.join(root, 'dist'), path.join(pkg, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(consumer, 'consumer.ts'), source);
  const env = { cwd: consumer, encoding: 'utf8' };
  const compilation = spawnSync(
    process.execPath,
    [
      require.resolve('typescript/bin/tsc'),
      '--noEmitOnError',
      '--strict',
      '--esModuleInterop',
      '--skipLibCheck',
      'false',
      '--typeRoots',
      path.join(root, 'node_modules/@types'),
      '--types',
      'node',
      '--lib',
      'ES2022',
      '--module',
      'commonjs',
      '--target',
      'ES5',
      'consumer.ts',
    ],
    env,
  );
  if (compilation.error) throw compilation.error;
  assert.equal(compilation.status, 0, compilation.stdout + compilation.stderr);
  const execution = spawnSync(process.execPath, ['consumer.js'], env);
  if (execution.error) throw execution.error;
  assert.equal(execution.status, 0, execution.stdout + execution.stderr);
  console.log('Public package: target ES5, skipLibCheck=false; both formatter inputs passed');
} finally {
  fs.rmSync(consumer, { recursive: true, force: true });
}
