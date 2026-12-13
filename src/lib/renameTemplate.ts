export interface RenameContext {
  index: number; // 1-based output page index
  origPage: number; // 1-based original page number
  sourceName: string; // original file name (with or without .pdf)
  prefix: string;
  date?: Date;
}

export function stripPdfExtension(fileName: string): string {
  return fileName.replace(/\.pdf$/i, '');
}

export function sanitizeFileName(raw: string): string {
  return raw
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '') || 'document';
}

export function formatDateYYYYMMDD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

/**
 * Supports placeholders:
 * - {prefix}
 * - {index} or {index:02d} / {index:03d}
 * - {origPage} or {origPage:02d}
 * - {source}
 * - {date} (YYYYMMDD)
 */
export function renderRenameTemplate(template: string, ctx: RenameContext): string {
  const dateStr = formatDateYYYYMMDD(ctx.date ?? new Date());
  const sourceBase = stripPdfExtension(ctx.sourceName);

  const replaced = template.replace(
    /\{(prefix|index|origPage|source|date)(?::0(\d+)d)?\}/g,
    (_, key: string, padWidth?: string) => {
      const width = padWidth ? Number(padWidth) : 0;
      switch (key) {
        case 'prefix':
          return ctx.prefix;
        case 'index':
          return width > 0 ? String(ctx.index).padStart(width, '0') : String(ctx.index);
        case 'origPage':
          return width > 0 ? String(ctx.origPage).padStart(width, '0') : String(ctx.origPage);
        case 'source':
          return sourceBase;
        case 'date':
          return dateStr;
        default:
          return '';
      }
    }
  );

  const cleaned = sanitizeFileName(stripPdfExtension(replaced));
  return `${cleaned}.pdf`;
}

export function deduplicateFileNames(names: string[]): string[] {
  const counts = new Map<string, number>();
  return names.map((name) => {
    const lower = name.toLowerCase();
    const seen = counts.get(lower) ?? 0;
    counts.set(lower, seen + 1);
    if (seen === 0) return name;
    const base = stripPdfExtension(name);
    return `${base}_${seen + 1}.pdf`;
  });
}
