export type AnnotationPosition =
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'bottom-center';

export type AnnotationColor = 'amber' | 'sky' | 'rose' | 'emerald';

export interface PageAnnotation {
  text: string;
  position: AnnotationPosition;
  color: AnnotationColor;
  fontSize: 'sm' | 'md' | 'lg';
}

export interface SourcePdfFile {
  id: string;
  name: string;
  bytes: Uint8Array;
  pageCount: number;
  colorIndex: number;
  sizeBytes: number;
}

export interface PdfPageItem {
  id: string;
  sourceFileId: string;
  sourcePageIndex: number; // 0-based index in the source PDF
  rotation: 0 | 90 | 180 | 270;
  annotation?: PageAnnotation;
}

export type ExportMode = 'merged' | 'selected' | 'split-zip';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'info' | 'success' | 'warning';
}

export const SOURCE_COLORS = [
  {
    name: 'Indigo',
    badge: 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-200 dark:border-indigo-800',
    dot: 'bg-indigo-500',
    ring: 'ring-indigo-500/40',
  },
  {
    name: 'Emerald',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-800',
    dot: 'bg-emerald-500',
    ring: 'ring-emerald-500/40',
  },
  {
    name: 'Amber',
    badge: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-800',
    dot: 'bg-amber-500',
    ring: 'ring-amber-500/40',
  },
  {
    name: 'Rose',
    badge: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/70 dark:text-rose-200 dark:border-rose-800',
    dot: 'bg-rose-500',
    ring: 'ring-rose-500/40',
  },
  {
    name: 'Cyan',
    badge: 'bg-cyan-100 text-cyan-800 border-cyan-200 dark:bg-cyan-950/70 dark:text-cyan-200 dark:border-cyan-800',
    dot: 'bg-cyan-500',
    ring: 'ring-cyan-500/40',
  },
  {
    name: 'Violet',
    badge: 'bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-950/70 dark:text-violet-200 dark:border-violet-800',
    dot: 'bg-violet-500',
    ring: 'ring-violet-500/40',
  },
] as const;
