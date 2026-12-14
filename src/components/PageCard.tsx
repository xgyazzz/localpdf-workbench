import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Check,
  Expand,
  GripVertical,
  RotateCw,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { useEffect, useState, type MouseEvent } from 'react';
import { renderPageToDataUrl } from '../lib/pdfService';
import { SOURCE_COLORS, type PdfPageItem, type SourcePdfFile } from '../types/pdf';

// In-memory thumbnail cache keyed by `${sourceFileId}:${sourcePageIndex}`
const thumbCache = new Map<string, string>();

interface PageCardProps {
  page: PdfPageItem;
  outputIndex: number; // 1-based
  sourceFile: SourcePdfFile;
  isSelected: boolean;
  selectionOrder?: number; // 1-based order in selectedIds
  onSelect: (pageId: string, mode: 'single' | 'toggle' | 'range') => void;
  onPreview: (pageId: string) => void;
  onRotate: (pageId: string) => void;
  onDelete: (pageId: string) => void;
}

export function PageCard({
  page,
  outputIndex,
  sourceFile,
  isSelected,
  selectionOrder,
  onSelect,
  onPreview,
  onRotate,
  onDelete,
}: PageCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: page.id });

  const cacheKey = `${page.sourceFileId}:${page.sourcePageIndex}`;
  const [thumbUrl, setThumbUrl] = useState<string | null>(() => thumbCache.get(cacheKey) ?? null);
  const [renderError, setRenderError] = useState(false);

  useEffect(() => {
    let active = true;
    const cached = thumbCache.get(cacheKey);
    if (cached) {
      setThumbUrl(cached);
      return;
    }
    renderPageToDataUrl(sourceFile, page.sourcePageIndex, 0.5)
      .then((url) => {
        thumbCache.set(cacheKey, url);
        if (active) setThumbUrl(url);
      })
      .catch(() => {
        if (active) setRenderError(true);
      });
    return () => {
      active = false;
    };
  }, [cacheKey, sourceFile, page.sourcePageIndex]);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const color = SOURCE_COLORS[sourceFile.colorIndex % SOURCE_COLORS.length];

  const handleCardClick = (e: MouseEvent) => {
    if (e.shiftKey) {
      onSelect(page.id, 'range');
    } else {
      onSelect(page.id, 'toggle');
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={handleCardClick}
      onDoubleClick={() => onPreview(page.id)}
      className={`group relative rounded-2xl border bg-white dark:bg-slate-900 p-2.5 select-none cursor-pointer transition-all duration-150 ${
        isDragging
          ? 'z-40 opacity-90 scale-[1.03] shadow-2xl border-indigo-500 ring-2 ring-indigo-500/40'
          : isSelected
            ? 'border-indigo-500 ring-2 ring-indigo-500/30 shadow-md bg-indigo-50/30 dark:bg-indigo-950/20'
            : 'border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md'
      }`}
    >
      {/* Top Row: Output Index + Drag Handle + Quick Checkbox */}
      <div className="flex items-center justify-between gap-1 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            {...attributes}
            {...listeners}
            onClick={(e) => e.stopPropagation()}
            title="ドラッグして並び替え"
            className="p-1 -ml-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-grab active:cursor-grabbing"
          >
            <GripVertical className="w-4 h-4" />
          </button>
          <span className="inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full text-xs font-bold bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900">
            {outputIndex}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(page.id, 'toggle');
          }}
          title={isSelected ? `選択中（${selectionOrder}番目）・クリックで解除` : 'クリックで選択'}
          className={`min-w-6 h-6 px-1 rounded-md border flex items-center justify-center text-xs font-bold transition-colors cursor-pointer ${
            isSelected
              ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-transparent group-hover:border-indigo-400'
          }`}
        >
          {isSelected && selectionOrder ? selectionOrder : <Check className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Thumbnail Stage */}
      <div className="relative aspect-[1/1.38] w-full rounded-xl bg-slate-100 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 overflow-hidden flex items-center justify-center">
        {thumbUrl ? (
          <img
            src={thumbUrl}
            alt={`${sourceFile.name} ページ ${page.sourcePageIndex + 1}`}
            draggable={false}
            style={{ transform: `rotate(${page.rotation}deg)` }}
            className={`max-w-full max-h-full object-contain transition-transform duration-200 ${
              page.rotation === 90 || page.rotation === 270 ? 'scale-[0.72]' : ''
            }`}
          />
        ) : renderError ? (
          <span className="text-xs text-rose-500 px-2 text-center">描画エラー</span>
        ) : (
          <div className="w-full h-full animate-pulse bg-slate-200/70 dark:bg-slate-800/70" />
        )}

        {/* Annotation badge */}
        {page.annotation && (
          <div
            title={`メモ: ${page.annotation.text}`}
            className="absolute top-2 left-2 max-w-[85%] inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-100/95 text-amber-900 border border-amber-300 shadow-sm truncate"
          >
            <StickyNote className="w-3 h-3 shrink-0 text-amber-600" />
            <span className="truncate">{page.annotation.text}</span>
          </div>
        )}

        {/* Hover Quick Actions */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-x-2 bottom-2 flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity"
        >
          <button
            type="button"
            onClick={() => onPreview(page.id)}
            title="拡大プレビュー・メモ書き"
            className="p-1.5 rounded-lg bg-slate-900/85 hover:bg-slate-900 text-white shadow-sm backdrop-blur-sm cursor-pointer"
          >
            <Expand className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onRotate(page.id)}
            title="右90°回転"
            className="p-1.5 rounded-lg bg-slate-900/85 hover:bg-slate-900 text-white shadow-sm backdrop-blur-sm cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(page.id)}
            title="このページを削除"
            className="p-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-600 text-white shadow-sm backdrop-blur-sm cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Footer: Source File Color Pill */}
      <div className="mt-2 flex items-center justify-between gap-1.5">
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border truncate max-w-full ${color.badge}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${color.dot}`} />
          <span className="truncate">{sourceFile.name}</span>
          <span className="opacity-75 shrink-0">p.{page.sourcePageIndex + 1}</span>
        </span>
      </div>
    </div>
  );
}
