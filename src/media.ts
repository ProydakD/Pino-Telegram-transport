import type { TelegramInputFile } from './types';

function readBytes(value: unknown): Uint8Array | undefined {
  if (Buffer.isBuffer(value) || value instanceof ArrayBuffer) return new Uint8Array(value);
  if (value instanceof Uint8Array) return value;
  if (
    value &&
    typeof value === 'object' &&
    'type' in value &&
    value.type === 'Buffer' &&
    'data' in value &&
    Array.isArray(value.data)
  ) {
    if (!value.data.every((byte) => Number.isInteger(byte) && byte >= 0 && byte <= 255))
      return undefined;
    return Uint8Array.from(value.data);
  }
  return undefined;
}

export function normalizeBinaryFile(
  value: unknown,
  filename: string,
  contentType: string,
): TelegramInputFile | undefined {
  const bytes = readBytes(value);
  if (bytes) return { data: bytes, filename, contentType };
  if (!value || typeof value !== 'object' || !('data' in value)) return undefined;
  const data = readBytes(value.data);
  if (!data) return undefined;
  return {
    data,
    filename:
      'filename' in value && typeof value.filename === 'string' && value.filename.trim()
        ? value.filename
        : filename,
    contentType:
      'contentType' in value && typeof value.contentType === 'string' && value.contentType.trim()
        ? value.contentType
        : contentType,
  };
}
