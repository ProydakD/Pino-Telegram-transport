import { expect, it, vi } from 'vitest';
import { createMediaFormatter, type TelegramTransportOptions } from '../src';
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

it('retains a caption provided by non-enumerable getters', async () => {
  const extra = Object.defineProperties(
    { photo: 'id' },
    {
      caption: { get: () => 'Report failed' },
      caption_entities: { get: () => [{ type: 'bold', offset: 0, length: 13 }] },
    },
  );
  const { sent } = await capture({
    maxMessageLength: 9,
    formatMessage: () => ({ method: 'sendPhoto', text: 'fallback', extra }),
  });
  expect(sent).toMatchObject([
    { caption: 'Report...', caption_entities: [{ type: 'bold', offset: 0, length: 6 }] },
  ]);
});

it('reads each lazy caption and its entities once per attachment', async () => {
  const captions = ['Report failed', 'Second report'];
  const types = ['bold', 'italic'];
  const { sent } = await capture(
    {
      maxMessageLength: 9,
      formatMessage: () => ({
        method: 'sendDocument',
        text: 'fallback',
        extra: {
          document: 'id',
          get caption() {
            return captions.shift();
          },
          get caption_entities() {
            return [{ type: types.shift(), offset: 0, length: 6 }];
          },
        },
      }),
    },
    [{ level: 30 }, { level: 30 }],
  );
  expect(sent).toMatchObject([
    { caption: 'Report...', caption_entities: [{ type: 'bold', offset: 0, length: 6 }] },
    { caption: 'Second...', caption_entities: [{ type: 'italic', offset: 0, length: 6 }] },
  ]);
});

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

async function requestBody(
  formatMessage: TelegramTransportOptions['formatMessage'],
  maxMessageLength?: number,
) {
  const post = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{"ok":true}'));
  try {
    const { errors } = await capture({ formatMessage, maxMessageLength, send: undefined });
    expect(errors).toEqual([]);
    expect(post).toHaveBeenCalledOnce();
    // Let Node encode the fields, rather than inspecting FormData before serialization.
    return new Response(post.mock.calls[0][1]?.body);
  } finally {
    post.mockRestore();
  }
}

it.each(['sendPhoto', 'sendDocument'] as const)(
  'measures %s entities against the transmitted caption only in multipart',
  async (method) => {
    const field = method === 'sendPhoto' ? 'photo' : 'document';
    const caption = 'OK\n😀 next';
    const entities = [
      { type: 'bold', offset: 0, length: caption.length },
      { type: 'italic', offset: 3, length: 2 },
    ];
    const format = (media: string | Buffer, caption_entities: unknown) => () => ({
      method,
      text: caption,
      extra: { [field]: media, parse_mode: undefined, caption_entities },
    });
    for (const list of [entities, JSON.stringify(entities)]) {
      const body = await requestBody(format(Buffer.from('file'), list), 8);
      const form = await body.formData();
      expect(form.get('caption')).toBe('OK\r\n😀...');
      expect(form.has('parse_mode')).toBe(false);
      expect(JSON.parse(String(form.get('caption_entities')))).toEqual([
        { type: 'bold', offset: 0, length: 6 },
        { type: 'italic', offset: 4, length: 2 },
      ]);
    }
    const json = await requestBody(format('id', entities), 8);
    expect(await json.json()).toMatchObject({
      caption: 'OK\n😀...',
      caption_entities: [{ type: 'bold', offset: 0, length: 5 }, entities[1]],
    });
  },
);

it.each([
  ['Report failed', 40, 13],
  ['Report failed\r\nOK', 40, 13],
  ['Report failed\nOK', 40, 13],
  ['Report failed', 9, 6],
] as const)(
  'keeps serialized entity fields for %j at width %i in JSON and multipart',
  async (caption, limit, length) => {
    class Bold {
      offset = 0;
      length = 13;
      get type() {
        return 'bold';
      }
      toJSON() {
        return { type: this.type, offset: this.offset, length: this.length };
      }
    }

    const bold = Object.freeze(new Bold());
    const expected = [{ type: 'bold', offset: 0, length }];
    for (const entity of [bold.toJSON(), bold]) {
      const format = (document: string | Buffer) => () => ({
        method: 'sendDocument' as const,
        text: caption,
        extra: { document, caption_entities: [entity], parse_mode: undefined },
      });
      const json = await requestBody(format('id'), limit);
      expect(await json.json()).toMatchObject({ caption_entities: expected });
      const upload = await requestBody(format(Buffer.from('file')), limit);
      const form = await upload.formData();
      expect(JSON.parse(String(form.get('caption_entities')))).toEqual(expected);
    }
  },
);

it('clips and shifts the serialized link, not the fields of the original instance', async () => {
  const link = {
    toJSON() {
      return { type: 'text_link', url: 'https://example.org', offset: 3, length: 6 };
    },
  };
  const body = await requestBody(
    () => ({
      method: 'sendPhoto',
      text: 'OK\nReport',
      extra: { photo: Buffer.from('file'), caption_entities: [link] },
    }),
    8,
  );
  const form = await body.formData();
  expect(form.get('caption')).toBe('OK\r\nRe...');
  expect(JSON.parse(String(form.get('caption_entities')))).toEqual([
    { type: 'text_link', url: 'https://example.org', offset: 4, length: 2 },
  ]);
});

it('adjusts both ends across mixed line breaks without expanding existing CRLF twice', async () => {
  const body = await requestBody(
    () => ({
      method: 'sendDocument',
      text: 'A\rB\nC\r\n😀 tail',
      extra: {
        document: Buffer.from('file'),
        caption_entities: [{ type: 'bold', offset: 2, length: 7 }],
      },
    }),
    40,
  );
  const form = await body.formData();
  expect(form.get('caption')).toBe('A\r\nB\r\nC\r\n😀 tail');
  expect(JSON.parse(String(form.get('caption_entities')))).toEqual([
    { type: 'bold', offset: 3, length: 8 },
  ]);
});

it.each([
  ['sendPhoto', undefined],
  ['sendPhoto', 'none'],
  ['sendPhoto', 'None'],
  ['sendDocument', undefined],
  ['sendDocument', 'none'],
  ['sendDocument', 'None'],
] as const)(
  'clips %s entities in JSON and multipart with parse_mode %s',
  async (method, parse_mode) => {
    const field = method === 'sendPhoto' ? 'photo' : 'document';
    const link = { type: 'text_link', offset: 0, length: 6, url: 'https://example.org' };
    const entities = [
      link,
      { type: 'bold', offset: 0, length: 13 },
      { type: 'italic', offset: 7, length: 6 },
    ];
    const expected = [link, { type: 'bold', offset: 0, length: 6 }];
    for (const caption_entities of [entities, JSON.stringify(entities)]) {
      const format = (media: string | Buffer) => () => ({
        method,
        text: 'unused',
        extra: {
          [field]: media,
          caption: 'Report failed',
          parse_mode,
          caption_entities,
        },
      });
      const json = await requestBody(format('https://example.org/report'), 9);
      const payload = await json.json();
      expect(payload).toMatchObject({ caption: 'Report...', caption_entities: expected });
      expect(payload.parse_mode).toBe(parse_mode);

      const upload = await requestBody(format(Buffer.from('file')), 9);
      const form = await upload.formData();
      expect(form.get('caption')).toBe('Report...');
      expect(form.get('parse_mode')).toBe(parse_mode ?? null);
      expect(JSON.parse(String(form.get('caption_entities')))).toEqual(expected);
    }
  },
);

it('does not reuse plain text ranges when truncating active HTML', async () => {
  const { sent } = await capture({
    maxMessageLength: 12,
    formatMessage: () => ({
      method: 'sendPhoto',
      text: '<b>Report failed</b>',
      extra: {
        photo: 'id',
        parse_mode: 'hTmL',
        caption_entities: [{ type: 'bold', offset: 0, length: 6 }],
      },
    }),
  });
  expect(sent).toMatchObject([{ caption: '<b>Re...</b>', parse_mode: 'hTmL' }]);
  expect(sent[0]).not.toHaveProperty('caption_entities');
});

it('preserves serialized entities and LF offsets for a custom send', async () => {
  const caption = 'OK\n😀 next';
  const bold = { type: 'bold', offset: 0, length: caption.length };
  const serialized = JSON.stringify([bold], null, 2);
  for (const document of ['id', Buffer.from('file')]) {
    const formatMessage = () => ({
      method: 'sendDocument' as const,
      text: caption,
      extra: { document, caption_entities: serialized },
    });
    const full = await capture({ formatMessage });
    expect(full.sent).toMatchObject([{ caption, caption_entities: serialized }]);
    const short = await capture({ formatMessage, maxMessageLength: 8 });
    expect(short.sent).toMatchObject([
      { caption: 'OK\n😀...', caption_entities: JSON.stringify([{ ...bold, length: 5 }]) },
    ]);
  }
});

it.each(['not JSON', '{}', 'null'])(
  'drops %s rather than retaining stale coordinates',
  async (caption_entities) => {
    const body = await requestBody(
      () => ({
        method: 'sendPhoto',
        text: 'Report failed',
        extra: { photo: Buffer.from('file'), parse_mode: undefined, caption_entities },
      }),
      9,
    );
    const form = await body.formData();
    expect(form.get('caption')).toBe('Report...');
    expect(form.has('caption_entities')).toBe(false);
  },
);

it.each([
  [20, '<worker-7> upload...'],
  [23, '<worker-7> upload fa...'],
  [40, '<worker-7> upload failed'],
] as const)(
  'honours an explicit parse_mode reset at width %i',
  async (maxMessageLength, expected) => {
    const caption = '<worker-7> upload failed';
    for (const extra of [{}, { caption_entities: [] }]) {
      const { sent } = await capture({
        maxMessageLength,
        formatMessage: () => ({
          method: 'sendPhoto',
          text: 'unused',
          extra: { photo: 'id', caption, parse_mode: undefined, ...extra },
        }),
      });
      expect(sent).toMatchObject([{ caption: expected, parse_mode: undefined }]);
    }
  },
);

it.each(['sendPhoto', 'sendDocument'] as const)(
  'sends a cut MarkdownV2 span as plain text but keeps an intact %s caption formatted',
  async (method) => {
    const field = method === 'sendPhoto' ? 'photo' : 'document';
    const upload = async (caption: string, limit?: number) => {
      const body = await requestBody(
        () => ({
          method,
          text: 'unused',
          extra: { [field]: Buffer.from('file'), parse_mode: 'MarkdownV2', caption },
        }),
        limit,
      );
      return body.formData();
    };

    const short = await upload('*Report failed*', 9);
    expect(short.get('caption')).toBe('*Report …');
    expect(short.has('parse_mode')).toBe(false);
    const capped = await upload('*' + 'a'.repeat(1023) + '*');
    expect(capped.get('caption')).toBe('*' + 'a'.repeat(1022) + '…');
    expect(capped.has('parse_mode')).toBe(false);
    const full = await upload('*Report failed*', 40);
    expect(full.get('caption')).toBe('*Report failed*');
    expect(full.get('parse_mode')).toBe('MarkdownV2');
  },
);

it('omits parse_mode in JSON when the cut ends on a MarkdownV2 escape', async () => {
  const body = await requestBody(
    () => ({
      method: 'sendPhoto',
      text: 'OK\\! next',
      extra: { photo: 'id', parse_mode: 'MarkdownV2' },
    }),
    4,
  );
  const payload = await body.json();
  expect(payload).toMatchObject({ caption: 'OK\\…' });
  expect(payload).not.toHaveProperty('parse_mode');
});

it.each(['Markdown', 'MarkdownV2'] as const)(
  'disables inherited %s for markup cut by the media preset',
  async (parseMode) => {
    const { sent } = await capture(
      { parseMode, formatMessage: createMediaFormatter({ captionMaxLength: 9 }) },
      [{ messageType: 'document', mediaUrl: 'id', caption: '*Report failed*' }],
    );
    expect(sent).toMatchObject([
      { caption: parseMode === 'MarkdownV2' ? '*Report …' : '*Repor...', parse_mode: undefined },
    ]);
  },
);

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

it.each([
  ['MarkdownV2', 'ABCDE', 3, 'AB…', 'MarkdownV2'],
  ['html', '<b>abcdefghi</b>', 12, '<b>ab...</b>', 'html'],
  ['markdown', '*Report failed*', 9, '*Repor...', undefined],
  ['MarkDownV2', '*Report failed*', 9, '*Report …', undefined],
] as const)(
  'uses the formatter parse_mode %s for explicit captions',
  async (parse_mode, caption, maxMessageLength, expected, expectedMode) => {
    const { sent } = await capture({
      maxMessageLength,
      formatMessage: () => ({
        method: 'sendPhoto',
        text: 'unused',
        extra: { photo: 'id', parse_mode, caption },
      }),
    });
    expect(sent).toMatchObject([{ caption: expected, parse_mode: expectedMode }]);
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
