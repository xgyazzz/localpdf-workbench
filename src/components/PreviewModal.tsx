import {
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Save,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { renderPageToDataUrl } from '../lib/pdfService';
import type {
  AnnotationColor,
  AnnotationPosition,
  PageAnnotation,
  PdfPageItem,
  SourcePdfFile,
} from '../types/pdf';

interface PreviewModalProps {
  page: PdfPageItem;
  pageIndex: number; // 0-based in workbench
  totalPages: number;
  sourceFile: SourcePdfFile;
  onClose: () => void;
  onNavigate: (delta: -1 | 1) => void;
  onRotate: (pageId: string) => void;
  onSaveAnnotation: (pageId: string, annotation: PageAnnotation | undefined) => void;
}

const POSITION_OPTIONS: { value: AnnotationPosition; label: string }[] = [
  { value: 'top-left', label: '左上' },
  { value: 'top-right', label: '右上' },
  { value: 'bottom-left', label: '左下' },
  { value: 'bottom-center', label: '中央下' },
  { value: 'bottom-right', label: '右下' },
];

const COLOR_OPTIONS: {
  value: AnnotationColor;
  label: string;
  swatch: string;
  previewClass: string;
}[] = [
  {
    value: 'amber',
    label: '黄',
    swatch: 'bg-amber-400',
    previewClass: 'bg-amber-100/95 border-amber-400 text-amber-950 border-l-amber-600',
  },
  {
    value: 'sky',
    label: '青',
    swatch: 'bg-sky-400',
    previewClass: 'bg-sky-100/95 border-sky-400 text-sky-950 border-l-sky-600',
  },
  {
    value: 'rose',
    label: '赤',
    swatch: 'bg-rose-400',
    previewClass: 'bg-rose-100/95 border-rose-400 text-rose-950 border-l-rose-600',
  },
  {
    value: 'emerald',
    label: '緑',
    swatch: 'bg-emerald-400',
    previewClass: 'bg-emerald-100/95 border-emerald-400 text-emerald-950 border-l-emerald-600',
  },
];

const POSITION_CLASSES: Record<AnnotationPosition, string> = {
  'top-left': 'top-4 left-4',
  'top-right': 'top-4 right-4',
  'bottom-left': 'bottom-4 left-4',
  'bottom-right': 'bottom-4 right-4',
  'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2',
};

export function PreviewModal({
  page,
  pageIndex,
  totalPages,
  sourceFile,
  onClose,
  onNavigate,
  onRotate,
  onSaveAnnotation,
}: PreviewModalProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [text, setText] = useState(page.annotation?.text ?? '');
  const [position, setPosition] = useState<AnnotationPosition>(
    page.annotation?.position ?? 'top-right'
  );
  const [color, setColor] = useState<AnnotationColor>(page.annotation?.color ?? 'amber');
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>(
    page.annotation?.fontSize ?? 'md'
  );

  useEffect(() => {
    setText(page.annotation?.text ?? '');
    setPosition(page.annotation?.position ?? 'top-right');
    setColor(page.annotation?.color ?? 'amber');
    setFontSize(page.annotation?.fontSize ?? 'md');
  }, [page.id, page.annotation]);

  useEffect(() => {
    let active = true;
    setImageUrl(null);
    renderPageToDataUrl(sourceFile, page.sourcePageIndex, 1.5)
      .then((url) => {
        if (active) setImageUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [sourceFile, page.sourcePageIndex]);

  const activeColor = COLOR_OPTIONS.find((c) => c.value === color) ?? COLOR_OPTIONS[0];

  const handleSave = () => {
    const trimmed = text.trim();
    if (!trimmed) {
      onSaveAnnotation(page.id, undefined);
    } else {
      onSaveAnnotation(page.id, { text: trimmed, position, color, fontSize });
    }
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-bold text-sm sm:text-base truncate">
              ページ {pageIndex + 1} / {totalPages} — {sourceFile.name} (元 p.{page.sourcePageIndex + 1})
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(-1)}
              disabled={pageIndex <= 0}
              title="前のページ"
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate(1)}
              disabled={pageIndex >= totalPages - 1}
              title="次のページ"
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onRotate(page.id)}
              title="右90°回転"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              回転
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body: Preview + Memo Side Panel */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_320px] overflow-hidden">
          {/* High-res Preview Canvas */}
          <div className="bg-slate-100 dark:bg-slate-950 p-4 sm:p-6 overflow-auto flex items-center justify-center">
            <div className="relative inline-block shadow-xl rounded-lg overflow-hidden bg-white">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt="拡大プレビュー"
                  style={{ transform: `rotate(${page.rotation}deg)` }}
                  className="max-h-[70vh] max-w-full object-contain transition-transform duration-200"
                />
              ) : (
                <div className="w-[360px] h-[500px] animate-pulse bg-slate-200 dark:bg-slate-800" />
              )}

              {/* Live Sticker Preview */}
              {text.trim() && (
                <div
                  className={`absolute ${POSITION_CLASSES[position]} max-w-[240px] px-3 py-2 rounded-lg border border-l-4 shadow-md whitespace-pre-wrap break-words font-semibold pointer-events-none ${activeColor.previewClass} ${
                    fontSize === 'sm'
                      ? 'text-xs'
                      : fontSize === 'lg'
                        ? 'text-base'
                        : 'text-sm'
                  }`}
                >
                  {text}
                </div>
              )}
            </div>
          </div>

          {/* Annotation Editor */}
          <div className="p-5 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 flex flex-col gap-4 overflow-y-auto">
            <div className="flex items-center gap-2">
              <StickyNote className="w-4 h-4 text-amber-500" />
              <h3 className="font-bold text-sm">簡易付箋メモ（PDFに焼き込み）</h3>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              日本語メモも文字化けせず高解像度でPDFに埋め込まれます。提出前の注意書きやチェックメモに便利です。
            </p>

            <div>
              <label className="block text-xs font-semibold mb-1.5">メモ内容</label>
              <textarea
                rows={4}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="例：要確認・第2問の補足資料&#10;提出前に再チェック"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">配置位置</label>
              <div className="grid grid-cols-3 gap-1.5">
                {POSITION_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPosition(opt.value)}
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      position === opt.value
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">付箋カラー</label>
                <div className="flex items-center gap-2">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setColor(c.value)}
                      title={c.label}
                      className={`w-7 h-7 rounded-full ${c.swatch} cursor-pointer transition-transform ${
                        color === c.value
                          ? 'ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-slate-900 scale-110'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">文字サイズ</label>
                <div className="flex items-center gap-1">
                  {(['sm', 'md', 'lg'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setFontSize(sz)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                        fontSize === sz
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {sz === 'sm' ? '小' : sz === 'md' ? '中' : '大'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-auto pt-3 flex items-center gap-2 border-t border-slate-200 dark:border-slate-800">
              {page.annotation && (
                <button
                  type="button"
                  onClick={() => {
                    onSaveAnnotation(page.id, undefined);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  メモ削除
                </button>
              )}
              <button
                type="button"
                onClick={handleSave}
                className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm cursor-pointer"
              >
                <Save className="w-4 h-4" />
                メモを反映
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
