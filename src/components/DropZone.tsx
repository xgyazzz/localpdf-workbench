import {
  FileUp,
  FolderArchive,
  GripHorizontal,
  ShieldCheck,
  Sparkles,
  StickyNote,
} from 'lucide-react';
import { useState, type DragEvent } from 'react';

interface DropZoneProps {
  isLoadingSample: boolean;
  onFilesDropped: (files: File[]) => void;
  onSelectFilesClick: () => void;
  onLoadSample: () => void;
}

export function DropZone({
  isLoadingSample,
  onFilesDropped,
  onSelectFilesClick,
  onLoadSample,
}: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = Array.from(e.dataTransfer.files).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
    if (dropped.length > 0) {
      onFilesDropped(dropped);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      {/* Main Drop Card */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative rounded-3xl border-2 border-dashed p-8 sm:p-14 text-center transition-all duration-200 ${
          isDragging
            ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 scale-[1.01] shadow-xl shadow-indigo-500/10'
            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 hover:border-indigo-400 dark:hover:border-indigo-500/70 shadow-sm'
        }`}
      >
        <div className="mx-auto w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-6">
          <FileUp className="w-8 h-8" />
        </div>

        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-3">
          PDFをここにドラッグ＆ドロップ
        </h2>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto mb-8 leading-relaxed">
          複数のPDFをまとめて読み込み、ページの並び替え・不要ページ削除・回転・付箋メモ書き・一括リネーム保存までを
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            完全オフライン相当のブラウザ内処理
          </span>
          で完結できます。
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={onSelectFilesClick}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-500/20 transition-all cursor-pointer"
          >
            <FileUp className="w-4 h-4" />
            PDFファイルを選択（複数可）
          </button>

          <button
            type="button"
            onClick={onLoadSample}
            disabled={isLoadingSample}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-semibold text-indigo-700 dark:text-indigo-200 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/80 dark:hover:bg-indigo-900/80 border border-indigo-200 dark:border-indigo-800 transition-all cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            {isLoadingSample
              ? 'サンプルPDFを生成中...'
              : 'サンプルPDF（2ファイル・5ページ）で3秒お試し'}
          </button>
        </div>

        <div className="mt-6 inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1 rounded-full border border-emerald-200/70 dark:border-emerald-800/60">
          <ShieldCheck className="w-3.5 h-3.5" />
          アップロード通信ゼロ — 機密資料・履歴書・課題PDFも安全に整理できます
        </div>
      </div>

      {/* Feature Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8">
        <div className="rounded-2xl p-5 bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800">
          <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-3">
            <GripHorizontal className="w-5 h-5" />
          </div>
          <h3 className="font-semibold text-sm mb-1">直感D&D + Undo/Redo</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            サムネイルを掴んで自在に並び替え。Shift範囲選択・Delete削除・Ctrl+Zの取り消しも完全対応。
          </p>
        </div>

        <div className="rounded-2xl p-5 bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800">
          <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3">
            <StickyNote className="w-5 h-5" />
          </div>
          <h3 className="font-semibold text-sm mb-1">日本語OKの付箋メモ焼き込み</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            拡大プレビューから各ページに付箋メモを配置可能。文字化けゼロでPDFに直接書き出せます。
          </p>
        </div>

        <div className="rounded-2xl p-5 bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
            <FolderArchive className="w-5 h-5" />
          </div>
          <h3 className="font-semibold text-sm mb-1">結合・抽出・一括リネームZIP</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            1ファイル結合はもちろん、テンプレート指定の連番リネームでページ分割ZIPを一括生成できます。
          </p>
        </div>
      </div>
    </div>
  );
}
