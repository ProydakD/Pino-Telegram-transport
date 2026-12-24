import { describe, expect, it, vi } from 'vitest';
import {
  escapeHtml,
  formatTimestamp,
  splitHtml,
  splitText,
  truncateHtml,
  truncateText,
  waitForDelay,
} from '../src/utils';

describe('formatTimestamp', () => {
  it('returns the original string for an invalid date string', () => {
    expect(formatTimestamp('not-a-date')).toBe('not-a-date');
  });

  it('returns the original numeric value as a string for an invalid date number', () => {
    expect(formatTimestamp(Number.NaN)).toBe('NaN');
  });

  it('uses the current ISO timestamp only when time is missing', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2024-01-01T12:34:56.789Z'));

      expect(formatTimestamp()).toBe('2024-01-01T12:34:56.789Z');
    } finally {
      vi.useRealTimers();
    }
  });

  it('formats a valid timestamp as ISO 8601', () => {
    expect(formatTimestamp(1700000000000)).toBe('2023-11-14T22:13:20.000Z');
  });
});

describe('truncateHtml', () => {
  it('closes open inline tags after truncation', () => {
    expect(truncateHtml('<b>1234567890</b>', 12)).toEqual({
      text: '<b>12...</b>',
      truncated: true,
    });
  });

  it('does not split HTML entities at the truncation boundary', () => {
    expect(truncateHtml('AAAA &lt; BBBB', 10)).toEqual({
      text: 'AAAA ...',
      truncated: true,
    });
  });

  it('keeps multiline pre blocks valid after truncation', () => {
    expect(truncateHtml('<pre>line 1\nline 2\nline 3</pre>', 24)).toEqual({
      text: '<pre>line 1\nlin...</pre>',
      truncated: true,
    });
  });
});

describe('splitText', () => {
  it('splits a plain-text string into ordered chunks', () => {
    expect(splitText('abcdefgh', 3)).toEqual(['abc', 'def', 'gh']);
  });
});

describe('splitHtml', () => {
  it('splits long HTML into several valid parts without losing content', () => {
    expect(splitHtml('<b>ABCDEFGHIJKL</b>', 12)).toEqual([
      '<b>ABCDE</b>',
      '<b>FGHIJ</b>',
      '<b>KL</b>',
    ]);
  });
});

describe('escapeHtml', () => {
  it('escapes HTML-significant characters and quotes for Telegram HTML mode', () => {
    expect(escapeHtml(`<tag attr="value">'quoted' & text`)).toBe(
      '&lt;tag attr=&quot;value&quot;&gt;&#39;quoted&#39; &amp; text',
    );
  });
});

describe('waitForDelay', () => {
  it('does not shorten a wait beyond the largest Node timer', async () => {
    vi.useFakeTimers();
    try {
      const duration = 2 ** 31 + 5;
      const signal = new AbortController().signal;
      const resume = vi.fn();
      const waiting = waitForDelay(duration, signal).then(resume);
      await vi.advanceTimersByTimeAsync(duration - 1);
      expect(resume).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      await waiting;
      expect(resume).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });
});

it('keeps Unicode scalars intact at plain text boundaries', () => {
  expect(splitText('😀a🚀', 1)).toEqual(['😀', 'a', '🚀']);
  expect(splitText('a😀bc', 2)).toEqual(['a', '😀', 'bc']);
  expect(truncateText('a😀bcdef', 5).text).toBe('a...');
});

it('does not send an empty tag pair before the HTML fallback', () => {
  expect(splitHtml('<b>1234&amp;5678</b>', 7)).toEqual(['...']);
});

it('skips only whitespace-only parts without trimming text or breaking surrogate pairs', () => {
  expect(splitText('abc🚀xy\n', 4)).toEqual(['abc', '🚀xy']);
  expect(splitText('    abc \r\n\t  z', 4)).toEqual(['abc ', ' z']);
  expect(splitHtml('x'.repeat(4096) + '\n', 4096)).toEqual(['x'.repeat(4096)]);
  expect(splitHtml('<b>abcd \n</b>', 12)).toEqual(['<b>abcd </b>']);
  expect(splitHtml('<b>abcde&#10;f</b>', 12)).toEqual(['<b>abcde</b>', '<b>f</b>']);
  expect(splitHtml('&#xA;&amp;', 5)).toEqual(['&amp;']);
  expect(splitHtml('    <b>abc</b>', 10)).toEqual(['<b>abc</b>']);
});

it('preserves adjacent HTML blocks when the closing stack changes', () => {
  const s = '<b>😀abc&amp;def</b><i>abc😀xyz</i>';
  for (let width = 12; width < 26; width++) {
    const parts = splitHtml(s, width);
    for (const part of parts) {
      expect(part.length).toBeLessThanOrEqual(width);
      expect(Buffer.from(part).toString()).toBe(part);
    }
    expect(parts.join('').replace(/<\/i><i>|<\/b><b>/g, '')).toBe(s);
  }
});
