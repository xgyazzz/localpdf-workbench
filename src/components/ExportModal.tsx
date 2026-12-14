import { Download, FileCheck2, FolderArchive, Layers, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  deduplicateFileNames,
  formatDateYYYYMMDD,
  renderRenameTemplate,
  sanitizeFileName,
  stripPdfExtension,
} from '../lib/renameTemplate';
import type { ExportMode, PdfPageItem, SourcePdfFile } from '../types/pdf';

interface ExportModalProps {
  pages: PdfPageItem[];
  selectedIds: string[];
  files: Record<string, SourcePdfFile>;
  initialMode?: ExportMode;
  isExporting: boolean;
  onClose: () => void;
  onExportMerged: (targetPages: PdfPageItem[], fileName: string) => Promise<void>;
  onExportSplitZip: (
    targetPages: PdfPageItem[],
    template: string,
    prefix: string,
    zipName: string
  ) => Promise<void>;
}

const TEMPLATE_PRESETS = [
  { label: '連番＋元ファイル名', value: '{prefix}_{index:02d}_{source}' },
  { label: '日付＋連番', value: '{date}_{prefix}_{index:02d}' },
  { label: '元ファイル＋元ページ', value: '{source}_p{origPage:02d}' },
];

export function ExportModal({
  pages,
  selectedIds,
  files,
  initialMode,
  isExporting,
  onClose,
  onExportMerged,
  onExportSplitZip,
}: ExportModalProps) {
  const defaultMode: ExportMode =
    initialMode === 'selected' && selectedIds.length > 0
      ? 'selected'
      : initialMode ?? (selectedIds.length > 0 ? 'selected' : 'merged');

  const [mode, setMode] = useState<ExportMode>(defaultMode);
  const [selectedOrder, setSelectedOrder] = useState<'selection' | 'workbench'>('selection');
  const today = useMemo(() => formatDateYYYYMMDD(new Date()), []);
  const [mergedName, setMergedName] = useState(
    defaultMode === 'selected' ? `組み合わせPDF_${today}` : `整理済み資料_${today}`
  );
  const [prefix, setPrefix] = useState('資料');
  const [template, setTemplate] = useState('{prefix}_{index:02d}_{source}');

  const pageById = useMemo(() => {
    const map = new Map<string, PdfPageItem>();
    for (const p of pages) map.set(p.id, p);
    return map;
  }, [pages]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedPages = useMemo(() => {
    if (selectedOrder === 'selection') {
      return selectedIds
        .map((id) => pageById.get(id))
        .filter((p): p is PdfPageItem => Boolean(p));
    }
    return pages.filter((p) => selectedSet.has(p.id));
  }, [pages, selectedIds, selectedOrder, pageById, selectedSet]);

  const splitTargetPages = selectedPages.length > 0 ? selectedPages : pages;

  const previewNames = useMemo(() => {
    const now = new Date();
    const raw = splitTargetPages.map((item, idx) =>
      renderRenameTemplate(template, {
        index: idx + 1,
        origPage: item.sourcePageIndex + 1,
        sourceName: files[item.sourceFileId]?.name ?? 'document',
        prefix,
        date: now,
      })
    );
    return deduplicateFileNames(raw);
  }, [splitTargetPages, template, files, prefix]);

  const handleModeChange = (nextMode: ExportMode) => {
    setMode(nextMode);
    if (nextMode === 'selected' && mergedName === `整理済み資料_${today}`) {
      setMergedName(`組み合わせPDF_${today}`);
    } else if (nextMode === 'merged' && mergedName === `組み合わせPDF_${today}`) {
      setMergedName(`整理済み資料_${today}`);
    }
  };

  const handleSubmit = async () => {
    if (mode === 'merged') {
      const safe = `${sanitizeFileName(stripPdfExtension(mergedName))}.pdf`;
      await onExportMerged(pages, safe);
    } else if (mode === 'selected') {
      if (selectedPages.length === 0) return;
      const safe = `${sanitizeFileName(stripPdfExtension(mergedName))}.pdf`;
      await onExportMerged(selectedPages, safe);
    } else {
      const zipSafe = `${sanitizeFileName(prefix || 'split')}_${today}.zip`;
      await onExportSplitZip(splitTargetPages, template, prefix, zipSafe);
    }
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-lg">書き出し・一括リネーム保存</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              回転・並び替え・付箋メモが反映されたPDFをローカル生成します
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Selector */}
        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => handleModeChange('merged')}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                mode === 'merged'
                  ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50 ring-2 ring-indigo-500/20'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400 mb-1.5" />
              <div className="font-semibold text-sm">全ページを結合</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                全 {pages.length} ページを1つのPDFへ
              </div>
            </button>

            <button
              type="button"
              disabled={selectedPages.length === 0}
              onClick={() => handleModeChange('selected')}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                mode === 'selected'
                  ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50 ring-2 ring-indigo-500/20'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <FileCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mb-1.5" />
              <div className="font-semibold text-sm">選択ページを組み合わせ</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {selectedPages.length > 0
                  ? `選択中の ${selectedPages.length} ページを1つのPDFへ`
                  : 'ページを選択すると利用可能'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleModeChange('split-zip')}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                mode === 'split-zip'
                  ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50 ring-2 ring-indigo-500/20'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <FolderArchive className="w-4 h-4 text-amber-600 dark:text-amber-400 mb-1.5" />
              <div className="font-semibold text-sm">分割＆一括リネーム</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                1ページずつ命名してZIP保存
              </div>
            </button>
          </div>

          {/* Options per mode */}
          {mode !== 'split-zip' ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">出力ファイル名</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={mergedName}
                    onChange={(e) => setMergedName(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <span className="text-sm font-mono text-slate-500">.pdf</span>
                </div>
              </div>

              {mode === 'selected' && selectedPages.length > 0 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold">組み合わせる順番</span>
                    <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-950">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder('selection')}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                          selectedOrder === 'selection'
                            ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        選択した順（番号順）
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedOrder('workbench')}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                          selectedOrder === 'workbench'
                            ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        画面の表示順
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                      結合されるページ順（全 {selectedPages.length} ページ）
                    </div>
                    <ol className="max-h-32 overflow-y-auto space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      {selectedPages.slice(0, 10).map((item, i) => (
                        <li key={item.id} className="truncate">
                          <span className="font-mono text-indigo-600 dark:text-indigo-400 mr-1.5">
                            {i + 1}.
                          </span>
                          {files[item.sourceFileId]?.name ?? 'document'}（元 p.{item.sourcePageIndex + 1}）
                        </li>
                      ))}
                      {selectedPages.length > 10 && (
                        <li className="text-slate-400">...他 {selectedPages.length - 10} ページ</li>
                      )}
                    </ol>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">プレフィックス (`{'{prefix}'}`)</label>
                  <input
                    type="text"
                    value={prefix}
                    onChange={(e) => setPrefix(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">命名テンプレート</label>
                  <input
                    type="text"
                    value={template}
                    onChange={(e) => setTemplate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">プリセット:</span>
                {TEMPLATE_PRESETS.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setTemplate(p.value)}
                    className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Live Preview of Renamed Output Files */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  出力ファイル名プレビュー（全 {previewNames.length} 件 /{' '}
                  {selectedPages.length > 0 ? '選択中ページ対象' : '全ページ対象'}）
                </div>
                <ul className="max-h-36 overflow-y-auto space-y-1 text-xs font-mono text-slate-700 dark:text-slate-300">
                  {previewNames.slice(0, 8).map((name, i) => (
                    <li key={`${name}-${i}`} className="truncate">
                      {i + 1}. {name}
                    </li>
                  ))}
                  {previewNames.length > 8 && (
                    <li className="text-slate-400">...他 {previewNames.length - 8} ファイル</li>
                  )}
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            キャンセル
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={handleSubmit}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {isExporting ? '生成中...' : 'ダウンロード'}
          </button>
        </div>
      </div>
    </div>
  );
}
