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
