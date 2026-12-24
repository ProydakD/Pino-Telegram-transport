import { expect, it } from 'vitest';
import { createMediaFormatter } from '../src';
import { capture } from './capture';

it.each(['HTML', 'html', 'HtMl'])(
  'honours parse_mode %s when truncating and splitting HTML',
  async (parse_mode) => {
    const options = {
      parseMode: 'Markdown' as const,
      maxMessageLength: 12,
      formatMessage: () => ({ text: '<b>abcdefghi</b>', extra: { parse_mode } }),
    };
    const truncated = await capture(options);
    expect(truncated.sent).toMatchObject([{ text: '<b>ab...</b>', parse_mode }]);

    const split = await capture({ ...options, splitLongMessages: true });
    expect(split.sent).toMatchObject([
      { text: '<b>abcde</b>', parse_mode },
      { text: '<b>fghi</b>', parse_mode },
    ]);
  },
);

it.each(['Markdown', 'mArKdOwN', 'MarkdownV2'])(
  'does not parse a %s span cut by the truncation notice',
  async (parse_mode) => {
    const text = 'Report: *status unavailable* ' + 'x'.repeat(65);
    const formatMessage = () => ({ text, extra: { parse_mode } });
    const short = await capture({ formatMessage, maxMessageLength: 64 });
    expect(short.text).toHaveLength(64);
    expect(short.text).toContain('Report: *');
    expect(short.text).toContain('Сообщение обрезано');
    expect(short.sent).toMatchObject([{ parse_mode: undefined }]);
    const full = await capture({ formatMessage, maxMessageLength: text.length });
    expect(full.sent).toMatchObject([{ text, parse_mode }]);
  },
);

it.each(['markdown', 'MarkdownV2'])('sends split %s spans as plain text', async (parse_mode) => {
  const text = '1234&amp;12345*ok*';
  const { sent } = await capture({
    maxMessageLength: 8,
    splitLongMessages: true,
    formatMessage: () => ({ text, extra: { parse_mode } }),
  });
  expect(sent).toMatchObject([
    { text: '1234&amp', parse_mode: undefined },
    { text: ';12345*o', parse_mode: undefined },
    { text: 'k*', parse_mode: undefined },
  ]);
});

it('does not interpret the truncation suffix as MarkdownV2 markup', async () => {
  const extra = { entities: [{ type: 'bold', offset: 7, length: 6 }] };
  const { sent } = await capture({
    parseMode: 'MarkdownV2',
    maxMessageLength: 9,
    formatMessage: () => ({ text: 'Report failed', extra }),
  });
  expect(sent).toMatchObject([{ text: 'Report...', parse_mode: undefined }]);
  expect(sent[0]).not.toHaveProperty('entities');
  expect(extra.entities).toHaveLength(1);
});

it('truncates and sends with the same formatter-provided parse_mode', async () => {
  const modes = ['HTML', undefined];
  const { sent } = await capture({
    maxMessageLength: 12,
    formatMessage: () => ({
      text: '<b>abcdefghi</b>',
      extra: {
        get parse_mode() {
          return modes.shift();
        },
      },
    }),
  });
  expect(sent).toMatchObject([{ text: '<b>ab...</b>', parse_mode: 'HTML' }]);
});

it('treats a parse_mode reset as plain text when truncating or splitting', async () => {
  const text = '<worker-7> upload failed';
  const formatMessage = () => ({ text, extra: { parse_mode: undefined } });
  const options = { maxMessageLength: 20, formatMessage };
  const truncated = await capture(options);
  expect(truncated.text).toBe('<worker-7> upload...');
  const split = await capture({ ...options, splitLongMessages: true });
  expect(split.sent).toHaveLength(2);
  expect(split.text).toBe(text);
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

it.each(['default', 'compact', 'verbose'] as const)(
  'keeps the unused context alias in Extras in %s',
  async (formatPreset) => {
    const { text } = await capture({ formatPreset }, [
      {
        level: 50,
        msg: 'Ошибка оплаты',
        context: 'PaymentService',
        ctx: { requestId: 'REQ-42', orderId: 12345, token: 'HIDDEN' },
        jobId: 'JOB-7',
      },
    ]);
    const [main, extras] = text.split('Extras');
    expect(main).toMatch(/Context[\s\S]*PaymentService/);
    expect(extras).toContain('&quot;ctx&quot;');
    expect(extras).toContain('[REDACTED]');
    expect(text).not.toContain('HIDDEN');
    for (const marker of ['REQ-42', '12345', 'JOB-7']) {
      expect(extras).toContain(marker);
      expect(text.split(marker)).toHaveLength(2);
    }
    expect(text.match(/PaymentService/g)).toHaveLength(1);
  },
);

it.each(['default', 'compact', 'verbose'] as const)(
  'uses the next context alias after null in %s without duplicating Extras',
  async (formatPreset) => {
    const logs = [{ level: 30, context: null, ctx: { job: 'J42' } }];
    const { text } = await capture({ formatPreset }, logs);
    expect(text).toContain('Context');
    expect(text.match(/J42/g)).toHaveLength(1);
    expect(text).not.toContain('Extras');
    for (const context of [false, 0, '']) {
      const first = await capture({ formatPreset }, [{ ...logs[0], context }]);
      expect(first.text).toContain('Context');
      const [main, extras] = first.text.replace(/&quot;/g, '"').split('Extras');
      expect(main.split('Context')[1]).toContain(JSON.stringify(context));
      expect(main).not.toContain('J42');
      expect(extras).toContain('J42');
      expect(first.text.match(/J42/g)).toHaveLength(1);
    }
    const masked = await capture({ formatPreset, redactKeys: ['ctx'] }, logs);
    expect(masked.text).toContain('[REDACTED]');
    expect(masked.text).not.toContain('J42');
    const hidden = await capture({ formatPreset, redactKeys: ['context'] }, logs);
    expect(hidden.text).not.toContain('J42');
  },
);

it('selects the first own context key by name even when values match', async () => {
  const format = createMediaFormatter();
  let reads = 0;
  const log = Object.freeze({
    level: 30,
    trace: '[REDACTED]',
    get service() {
      reads++;
      return '[REDACTED]';
    },
  });
  const { text } = await capture({
    contextKeys: ['toString', 'service', 'trace'],
    formatMessage: (input) => format({ ...input, log }),
  });
  const [main, extras] = text.split('Extras');
  expect(main).toMatch(/Context[\s\S]*\[REDACTED\]/);
  expect(extras).toMatch(/trace[\s\S]*\[REDACTED\]/);
  expect(extras).not.toContain('service');
  expect(reads).toBe(1);
});

it('honours Extras selection and root redaction for unused context aliases', async () => {
  const logs = [{ level: 30, context: 'SVC', ctx: 'HIDDEN', job: 'JOB-7' }];
  for (const options of [{ includeExtras: false }, { extraKeys: [] }, { extraKeys: ['context'] }]) {
    expect((await capture(options, logs)).text).not.toMatch(/Extras|HIDDEN|JOB-7/);
  }
  const masked = await capture({ redactKeys: ['CONTEXT'] }, logs);
  expect(masked.text).toMatch(/Context[\s\S]*\[REDACTED\][\s\S]*Extras[\s\S]*JOB-7/);
  expect(masked.text).not.toMatch(/SVC|HIDDEN/);
  for (const extraKeys of [undefined, ['ctx']]) {
    const { text } = await capture({ extraKeys, redactKeys: ['CTX'] }, logs);
    expect(text).toMatch(/Extras[\s\S]*\[REDACTED\]/);
    expect(text).not.toContain('HIDDEN');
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

it.each(['compact', 'verbose'] as const)(
  'preserves custom Pino numbers and names in %s',
  async (formatPreset) => {
    const options = { formatPreset, includeTimestamp: false };
    const numeric = await capture(options, [{ level: 55 }, { level: 0 }]);
    const decimal = await capture(options, [{ level: '55' }, { level: '0' }]);
    expect(decimal.sent).toEqual(numeric.sent);
    expect(decimal.text).toContain('LEVEL 55');
    const named = await capture(options, [{ level: 'critical' }]);
    expect(named.text).toContain('LEVEL critical');
  },
);

it('does not coerce arbitrary strings to Pino levels', async () => {
  const invalid = [
    '050',
    '5e1',
    '0x32',
    '50.0',
    'constructor',
    'NaN',
    'Infinity',
    '<b>critical</b>',
  ];
  const { text } = await capture(
    {},
    invalid.map((level) => ({ level })),
  );
  expect(text.match(/ℹ️ INFO/g)).toHaveLength(invalid.length);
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

it.each([
  ['compact', 140],
  ['verbose', 180],
] as const)(
  'does not reintroduce a disabled stack when redacting in %s',
  async (formatPreset, maxMessageLength) => {
    const logs = [
      { level: 50, msg: 'fail', err: { message: 'offline', stack: 'TRACE' }, job: 'JOB-42' },
    ];
    const options = {
      formatPreset,
      includeTimestamp: false,
      includeErrorStack: false,
      maxMessageLength,
    };
    const plain = await capture(options, logs);
    const masked = await capture({ ...options, redactKeys: ['stack'] }, logs);
    expect(masked.text).toBe(plain.text);
    expect(masked.text).not.toMatch(/stack|TRACE|REDACTED/);
    expect(masked.text).toContain('offline');
    expect(masked.text).toContain('JOB-42');

    const enabled = await capture({ formatPreset, redactKeys: ['stack'] }, logs);
    expect(enabled.text).toContain('stack');
    expect(enabled.text).toContain('[REDACTED]');
    expect(enabled.text).not.toContain('TRACE');
  },
);

it('omits an empty error when only a hidden stack exists', async () => {
  const { text } = await capture({ includeErrorStack: false }, [
    { level: 50, err: { stack: 'TRACE' } },
  ]);
  expect(text).not.toContain('Error:');
});
