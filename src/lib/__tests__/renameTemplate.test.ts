import { describe, expect, it } from 'vitest';
import { deduplicateFileNames, renderRenameTemplate } from '../renameTemplate';

describe('renameTemplate', () => {
  it('renders placeholders with zero-padding and date', () => {
    const result = renderRenameTemplate('{prefix}_{date}_{index:02d}_{source}_p{origPage:02d}', {
      index: 3,
      origPage: 7,
      sourceName: '講義ノート.pdf',
      prefix: '提出用',
      date: new Date(2026, 11, 13),
    });
    expect(result).toBe('提出用_20261213_03_講義ノート_p07.pdf');
  });

  it('sanitizes invalid filename characters', () => {
    const result = renderRenameTemplate('{prefix}:{source}/{index}', {
      index: 1,
      origPage: 1,
      sourceName: 'a*b?c.pdf',
      prefix: 'レポート',
    });
    expect(result).toBe('レポート_a_b_c_1.pdf');
  });

  it('deduplicates colliding file names case-insensitively', () => {
    const names = deduplicateFileNames(['page.pdf', 'Page.pdf', 'other.pdf', 'page.pdf']);
    expect(names).toEqual(['page.pdf', 'Page_2.pdf', 'other.pdf', 'page_3.pdf']);
  });
});
