import { expect, it } from 'vitest';
import { capture } from './capture';
it('keeps bytes out of generated captions', async () => {
  const { text, sent } = await capture({}, [
    { level: 40, messageType: 'document', mediaBuffer: Buffer.alloc(500, 3), job: 'marker' },
  ]);
  expect(text).not.toContain('mediaBuffer');
  expect(text).toContain('marker');
  expect(sent[0]).toMatchObject({ document: { data: new Uint8Array(500).fill(3) } });
});

it.each(['sendPhoto', 'sendDocument'] as const)(
  'limits explicit captions for %s',
  async (method) => {
    const extra = {
      [method === 'sendPhoto' ? 'photo' : 'document']: 'id',
      caption: 'ABCDEFGHIJKLM',
    };
    const { text } = await capture({
      maxMessageLength: 9,
      formatMessage: () => ({ method, text: 'unused', extra }),
    });
    expect(text).toBe('ABCDEF...');
    expect(extra.caption).toBe('ABCDEFGHIJKLM');
  },
);

it('truncates rich media instead of splitting it', async () => {
  const { sent, text } = await capture({
    splitLongMessages: true,
    formatMessage: () => ({
      method: 'sendDocument',
      text: '<b>' + 'a'.repeat(1400) + '</b>',
      extra: { document: 'id' },
    }),
  });
  expect(sent).toHaveLength(1);
  expect(text).toHaveLength(1024);
  expect(text.endsWith('...</b>')).toBe(true);
});

it('avoids silently coercing invalid bytes', async () => {
  const { sent, text } = await capture(
    {},
    [[0, 255], [256], [-1], [3.5], ['4']].map((data) => ({
      level: 30,
      messageType: 'photo',
      mediaBuffer: { type: 'Buffer', data },
    })),
  );
  expect(sent.map((p) => 'photo' in p)).toEqual([true, false, false, false, false]);
  expect(text).not.toContain('mediaBuffer');
});

it('uses log metadata for wrapped bytes', async () => {
  const { sent } = await capture({}, [
    {
      level: 30,
      messageType: 'document',
      mediaFilename: 'log.csv',
      mediaContentType: 'text/csv',
      mediaBuffer: { data: Buffer.from('x') },
    },
  ]);
  expect(sent[0]).toMatchObject({ document: { filename: 'log.csv', contentType: 'text/csv' } });
});
