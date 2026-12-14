import {
  CheckSquare,
  Copy,
  Download,
  FilePlus2,
  RotateCcw,
  RotateCw,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { SOURCE_COLORS, type SourcePdfFile } from '../types/pdf';

interface ToolbarProps {
  files: SourcePdfFile[];
  pageCountsByFile: Record<string, number>;
  totalPages: number;
  selectedCount: number;
  onSelectByFile: (fileId: string) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onRotateSelected: (delta: 90 | -90) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onOpenExport: (mode?: 'merged' | 'selected') => void;
}

export function Toolbar({
  files,
  pageCountsByFile,
  totalPages,
  selectedCount,
  onSelectByFile,
  onSelectAll,
  onClearSelection,
  onRotateSelected,
  onDuplicateSelected,
  onDeleteSelected,
  onOpenExport,
}: ToolbarProps) {
  const allSelected = totalPages > 0 && selectedCount === totalPages;

  return (
    <div className="sticky top-16 z-20 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 space-y-2.5">
        {/* Source files chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">
            読み込み済み ({files.length}):
          </span>
          {files.map((file) => {
            const color = SOURCE_COLORS[file.colorIndex % SOURCE_COLORS.length];
            const activePages = pageCountsByFile[file.id] ?? 0;
            return (
              <button
                key={file.id}
                type="button"
                onClick={() => onSelectByFile(file.id)}
                title="クリックでこのファイルのページを一括選択"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border shrink-0 transition-transform active:scale-95 cursor-pointer ${color.badge}`}
              >
                <span className={`w-2 h-2 rounded-full ${color.dot}`} />
                <span className="max-w-[180px] truncate">{file.name}</span>
                <span className="opacity-75">({activePages}p)</span>
              </button>
            );
          })}
        </div>

        {/* Action bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={allSelected ? onClearSelection : onSelectAll}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {allSelected ? (
                <CheckSquare className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              ) : (
                <Square className="w-3.5 h-3.5 text-slate-400" />
              )}
              {allSelected ? 'すべて解除' : 'すべて選択'}
            </button>

            {selectedCount > 0 && !allSelected && (
              <button
                type="button"
                onClick={onClearSelection}
                title="選択をすべて解除 (Esc)"
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                選択解除
              </button>
            )}

            <span className="text-xs text-slate-500 dark:text-slate-400 px-1.5">
              全 <strong className="text-slate-800 dark:text-slate-200">{totalPages}</strong> ページ
              {selectedCount > 0 && (
                <>
                  {' '}
                  / <strong className="text-indigo-600 dark:text-indigo-400">{selectedCount}</strong> 選択中
                </>
              )}
            </span>

            {selectedCount > 0 && (
              <div className="flex items-center gap-1 pl-2 border-l border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onRotateSelected(-90)}
                  title="選択ページを左90°回転"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">左回転</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRotateSelected(90)}
                  title="選択ページを右90°回転 (R)"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">右回転</span>
                </button>
                <button
                  type="button"
                  onClick={onDuplicateSelected}
                  title="選択ページを複製"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">複製</span>
                </button>
                <button
                  type="button"
                  onClick={onDeleteSelected}
                  title="選択ページを削除 (Delete)"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800 dark:hover:bg-rose-900/60 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">削除</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedCount > 0 && (
              <button
                type="button"
                onClick={() => onOpenExport('selected')}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-sm shadow-emerald-500/25 transition-all cursor-pointer"
              >
                <FilePlus2 className="w-4 h-4" />
                選択した {selectedCount} ページでPDF作成
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenExport()}
              disabled={totalPages === 0}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 shadow-sm shadow-indigo-500/25 disabled:opacity-40 transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              書き出し・リネーム保存
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
