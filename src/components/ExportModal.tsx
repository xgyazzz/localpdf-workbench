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
  isExporting,
  onClose,
  onExportMerged,
  onExportSplitZip,
}: ExportModalProps) {
  const [mode, setMode] = useState<ExportMode>('merged');
  const today = useMemo(() => formatDateYYYYMMDD(new Date()), []);
  const [mergedName, setMergedName] = useState(`整理済み資料_${today}`);
  const [prefix, setPrefix] = useState('資料');
  const [template, setTemplate] = useState('{prefix}_{index:02d}_{source}');

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedPages = useMemo(
    () => pages.filter((p) => selectedSet.has(p.id)),
    [pages, selectedSet]
  );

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

  const handleSubmit = async () => {
    if (mode === 'merged') {
      const safe = `${sanitizeFileName(stripPdfExtension(mergedName))}.pdf`;
      await onExportMerged(pages, safe);
    } else if (mode === 'selected') {
      if (selectedPages.length === 0) return;
      const safe = `${sanitizeFileName(stripPdfExtension(mergedName))}_抽出.pdf`;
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
              onClick={() => setMode('merged')}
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
              onClick={() => setMode('selected')}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                mode === 'selected'
                  ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50 ring-2 ring-indigo-500/20'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <FileCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mb-1.5" />
              <div className="font-semibold text-sm">選択ページを抽出</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {selectedPages.length > 0
                  ? `選択中の ${selectedPages.length} ページのみ`
                  : 'ページを選択すると利用可能'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode('split-zip')}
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
