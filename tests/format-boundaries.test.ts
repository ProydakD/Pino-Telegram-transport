import { expect, it } from 'vitest';
import { capture } from './capture';
it('honours the actual parse_mode when truncating', async () => {
  const { text } = await capture({
    parseMode: 'Markdown',
    maxMessageLength: 12,
    formatMessage: () => ({ text: '<b>abcdefghi</b>', extra: { parse_mode: 'HTML' } }),
  });
  expect(text).toBe('<b>ab...</b>');
});

it('does not widen an empty extras selection', async () => {
  for (const extraKeys of [[], ['msg', 'time']]) {
    expect((await capture({ extraKeys }, [{ level: 30, other: 123 }])).text).not.toContain('other');
  }
});

it.each(['compact', 'verbose'] as const)('renders falsy context in %s', async (formatPreset) => {
  for (const context of [0, false]) {
    const { text } = await capture({ formatPreset }, [{ level: 30, context }]);
    expect(text).toContain('Context');
    expect(text).toContain(String(context));
  }
});

it('does not duplicate context aliases or implicitly re-enable context', async () => {
  const logs = [{ level: 30, ctx: 'MARKER' }];
  expect((await capture({}, logs)).text.match(/MARKER/g)).toHaveLength(1);
  expect((await capture({ includeContext: false }, logs)).text).not.toContain('MARKER');
  expect((await capture({ includeContext: false, extraKeys: ['ctx'] }, logs)).text).toContain(
    'MARKER',
  );
});

it('redacts a sensitive context key before extracting its value', async () => {
  const { text } = await capture({ contextKeys: 'Token' }, [{ level: 30, Token: 'SAMPLE' }]);
  expect(text).toContain('[REDACTED]');
  expect(text).not.toContain('SAMPLE');
});

it('renders a string error without losing redaction', async () => {
  const logs = [{ level: 50, err: 'broken <item>' }];
  expect((await capture({}, logs)).text).toContain('broken &lt;item&gt;');
  expect((await capture({ redactKeys: ['message'] }, logs)).text).not.toContain('broken');
});

it('masks an entire error block', async () => {
  const { text } = await capture({ redactKeys: ['ERR'] }, [
    { level: 50, err: { message: 'MARKER', stack: 'TRACE' } },
  ]);
  expect(text).toContain('[REDACTED]');
  expect(text).not.toMatch(/MARKER|TRACE/);
});

it('handles scalar messages without dumping objects', async () => {
  const { sent, text, errors } = await capture(
    {},
    [0, false, { token: 'MARKER' }].map((msg) => ({ level: 30, msg })),
  );
  expect(errors).toEqual([]);
  expect(sent).toHaveLength(3);
  expect(text).toContain('<b>0</b>');
  expect(text).toContain('<b>false</b>');
  expect(text).not.toContain('MARKER');
});

it.each(['compact', 'verbose'] as const)(
  'renders Pino names, numbers and decimal strings alike in %s',
  async (formatPreset) => {
    const options = { formatPreset, includeTimestamp: false };
    const names = ['trace', 'debug', 'info', 'warn', 'error', 'fatal', '<b>fatal</b>'];
    const numbers = [10, 20, 30, 40, 50, 60, 30];
    const named = await capture(
      options,
      names.map((level) => ({ level })),
    );
    const numeric = await capture(
      options,
      numbers.map((level) => ({ level })),
    );
    const decimal = await capture(
      options,
      numbers.map((level) => ({ level: String(level) })),
    );
    expect(named.sent).toEqual(numeric.sent);
    expect(decimal.sent).toEqual(numeric.sent);
    expect(named.text).toContain('❗ ERROR');
    expect(named.text).toContain('💀 FATAL');
  },
);

it('does not coerce arbitrary strings to Pino levels', async () => {
  const { text } = await capture(
    {},
    ['050', '5e1', '0x32', '50.0', 'constructor'].map((level) => ({ level })),
  );
  expect(text.match(/ℹ️ INFO/g)).toHaveLength(5);
});

it('distinguishes level zero from a missing level', async () => {
  expect((await capture({}, [{ level: 0 }])).text).toContain('LEVEL 0');
  expect((await capture({}, [{}])).text).toContain('INFO');
});

it.each(['compact', 'verbose'] as const)(
  'makes timestamps optional in %s',
  async (formatPreset) => {
    expect((await capture({ formatPreset })).text).toContain('1970-01-01');
    const { text } = await capture({ formatPreset, includeTimestamp: false });
    expect(text).not.toMatch(/1970|Time:|  /);
    expect(text).toContain('ok');
  },
);

it.each(['compact', 'verbose'] as const)('can omit the error stack in %s', async (formatPreset) => {
  const logs = [{ level: 50, err: { message: 'failure', stack: 'TRACE' } }];
  expect((await capture({ formatPreset }, logs)).text).toContain('TRACE');
  const { text } = await capture({ formatPreset, includeErrorStack: false }, logs);
  expect(text).toContain('failure');
  expect(text).not.toContain('TRACE');
  expect(text).not.toContain('stack');
});

it('omits an empty error when only a hidden stack exists', async () => {
  const { text } = await capture({ includeErrorStack: false }, [
    { level: 50, err: { stack: 'TRACE' } },
  ]);
  expect(text).not.toContain('Error:');
});
