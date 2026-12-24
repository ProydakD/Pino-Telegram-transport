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
