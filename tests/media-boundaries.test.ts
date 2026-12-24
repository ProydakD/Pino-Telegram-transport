import { expect, it, vi } from 'vitest';
import { createMediaFormatter } from '../src';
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

it.each(['sendPhoto', 'sendDocument'] as const)(
  'preserves a %s getter for short and truncated captions',
  async (method) => {
    const media = method === 'sendPhoto' ? { photo: 'photo-id' } : { document: 'report-id' };
    class Attachment {
      text = 'Report failed';
      extra = media;
      get method() {
        return method;
      }
    }

    for (const [maxMessageLength, caption] of [
      [40, 'Report failed'],
      [9, 'Report...'],
    ] as const) {
      const send = vi.fn().mockResolvedValue(undefined);
      await capture({ maxMessageLength, formatMessage: () => new Attachment(), send });
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({ chat_id: 7, ...media, caption }),
        method,
      );
    }
  },
);

it.each(['sendPhoto', 'sendDocument'] as const)(
  'keeps %s caption entities on the retained UTF-16 prefix only',
  async (method) => {
    const caption = 'A😀BC🚀 tail';
    const link = { type: 'text_link', offset: 1, length: 2, url: 'https://example.org' };
    const entities = [
      { type: 'bold', offset: 0, length: caption.length },
      link,
      { type: 'italic', offset: 5, length: 2 },
      { type: 'underline', offset: 8, length: 4 },
    ];
    const extra = {
      [method === 'sendPhoto' ? 'photo' : 'document']: 'id',
      caption,
      parse_mode: undefined,
      caption_entities: entities,
    };
    const original = structuredClone(extra);
    const formatMessage = () => ({ method, text: 'unused', extra });
    const short = await capture({ maxMessageLength: 9, formatMessage });
    expect(short.sent).toMatchObject([
      {
        caption: 'A😀BC...',
        caption_entities: [{ type: 'bold', offset: 0, length: 5 }, link],
      },
    ]);
    expect(extra).toEqual(original);
    const full = await capture({ maxMessageLength: caption.length, formatMessage });
    expect(full.sent).toMatchObject([original]);
  },
);

it('treats a caption with entities as plain text and never styles the suffix', async () => {
  const text = '<b>Report failed';
  const formatMessage = () => ({
    method: 'sendPhoto' as const,
    text,
    extra: { photo: 'id', caption_entities: [{ type: 'bold', offset: 0, length: text.length }] },
  });
  const short = await capture({ maxMessageLength: 9, formatMessage });
  expect(short.sent).toMatchObject([
    {
      caption: '<b>Rep...',
      parse_mode: undefined,
      caption_entities: [{ type: 'bold', offset: 0, length: 6 }],
    },
  ]);
  const tiny = await capture({ maxMessageLength: 2, formatMessage });
  expect(tiny.sent).toMatchObject([{ caption: '..', caption_entities: [] }]);
});

it('caps document entities at the media limit and skips ranges inside a surrogate pair', async () => {
  const text = '😀' + 'x'.repeat(1023);
  const { sent } = await capture({
    formatMessage: () => ({
      method: 'sendDocument',
      text,
      extra: {
        document: 'id',
        caption_entities: [
          { type: 'italic', offset: 0, length: 1 },
          { type: 'bold', offset: 1, length: 2 },
          { type: 'underline', offset: 2, length: 1023 },
        ],
      },
    }),
  });
  expect(sent).toMatchObject([
    {
      caption: text.slice(0, 1021) + '...',
      caption_entities: [{ type: 'underline', offset: 2, length: 1019 }],
    },
  ]);
});

it.each(['photo', 'document'])(
  'truncates MarkdownV2 %s captions within the limit',
  async (messageType) => {
    const media = { messageType, mediaUrl: 'id', caption: 'ABCDEFGHIJKLM' };
    for (const [maxMessageLength, caption] of [
      [1, '…'],
      [3, 'AB…'],
      [9, 'ABCDEFGH…'],
    ] as const) {
      const { sent } = await capture({ parseMode: 'MarkdownV2', maxMessageLength }, [media]);
      expect(sent).toMatchObject([{ [messageType]: 'id', parse_mode: 'MarkdownV2', caption }]);
    }
  },
);

it('respects MarkdownV2 in the media preset before the transport applies its limit', async () => {
  const media = { messageType: 'document', mediaBuffer: Buffer.from('Report') };
  const { sent } = await capture(
    { parseMode: 'MarkdownV2', formatMessage: createMediaFormatter({ captionMaxLength: 3 }) },
    [
      { ...media, caption: 'A😀BC' },
      { ...media, caption: 'ABC' },
    ],
  );
  expect(sent).toMatchObject([{ caption: 'A…' }, { caption: 'ABC' }]);
});

it('uses the formatter parse_mode for explicit captions', async () => {
  const { text } = await capture({
    maxMessageLength: 3,
    formatMessage: () => ({
      method: 'sendPhoto',
      text: 'unused',
      extra: { photo: 'id', parse_mode: 'MarkdownV2', caption: 'ABCDE' },
    }),
  });
  expect(text).toBe('AB…');
});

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
