import {
  FileStack,
  Keyboard,
  Moon,
  Plus,
  Redo2,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
} from 'lucide-react';

interface HeaderProps {
  pageCount: number;
  canUndo: boolean;
  canRedo: boolean;
  darkMode: boolean;
  isLoadingSample: boolean;
  onAddFilesClick: () => void;
  onLoadSample: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onResetAll: () => void;
  onToggleDarkMode: () => void;
  onOpenShortcuts: () => void;
}

export function Header({
  pageCount,
  canUndo,
  canRedo,
  darkMode,
  isLoadingSample,
  onAddFilesClick,
  onLoadSample,
  onUndo,
  onRedo,
  onResetAll,
  onToggleDarkMode,
  onOpenShortcuts,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand + Privacy Badge */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm shadow-indigo-500/20 shrink-0">
            <FileStack className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-base sm:text-lg tracking-tight truncate">
                LocalPDF Workbench
              </h1>
              <span
                title="すべてのPDF解析・編集・書き出しはブラウザ内メモリのみで完結し、外部サーバーへの送信は一切行われません。"
                className="hidden md:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                100% ローカル処理・通信ゼロ
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
              結合・分割・並び替え・メモ書き・一括リネームをブラウザだけで
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {pageCount > 0 && (
            <>
              <button
                type="button"
                onClick={onAddFilesClick}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">PDFを追加</span>
              </button>

              <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 mx-0.5 hidden sm:block" />

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onUndo}
                  disabled={!canUndo}
                  title="元に戻す (Ctrl+Z)"
                  className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
                >
                  <Undo2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onRedo}
                  disabled={!canRedo}
                  title="やり直す (Ctrl+Y)"
                  className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
                >
                  <Redo2 className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={onResetAll}
                title="ワークベンチをクリア"
                className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-400 dark:hover:text-rose-400 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}

          {pageCount === 0 && (
            <button
              type="button"
              onClick={onLoadSample}
              disabled={isLoadingSample}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/70 dark:text-indigo-200 dark:hover:bg-indigo-900/70 border border-indigo-200 dark:border-indigo-800 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isLoadingSample ? '生成中...' : 'サンプルで試す'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenShortcuts}
            title="キーボードショートカット (?)"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Keyboard className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleDarkMode}
            title={darkMode ? 'ライトモードに切替' : 'ダークモードに切替'}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
