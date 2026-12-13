import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  onClose: () => void;
}

const SHORTCUTS = [
  { keys: ['Ctrl / ⌘', 'Z'], desc: '直前の操作を元に戻す（Undo）' },
  { keys: ['Ctrl / ⌘', 'Y'], desc: 'やり直す（Redo / Shift+Z も可）' },
  { keys: ['Ctrl / ⌘', 'A'], desc: 'すべてのページを選択' },
  { keys: ['Shift', 'Click'], desc: 'クリックした範囲のページを一括選択' },
  { keys: ['Ctrl / ⌘', 'Click'], desc: 'ページの選択を個別トグル' },
  { keys: ['R'], desc: '選択中のページを右90°回転' },
  { keys: ['Delete / Backspace'], desc: '選択中のページを削除' },
  { keys: ['Double Click'], desc: 'ページの拡大プレビュー＆付箋メモ編集' },
  { keys: ['Esc'], desc: '選択解除 / モーダルを閉じる' },
  { keys: ['?'], desc: 'このショートカット一覧を開く' },
];

export function ShortcutsModal({ onClose }: ShortcutsModalProps) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="font-bold text-base">キーボードショートカット</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 divide-y divide-slate-100 dark:divide-slate-800/80">
          {SHORTCUTS.map((s) => (
            <div key={s.desc} className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-sm text-slate-700 dark:text-slate-300">{s.desc}</span>
              <div className="flex items-center gap-1 shrink-0">
                {s.keys.map((k) => (
                  <kbd
                    key={k}
                    className="px-2 py-0.5 rounded-md text-xs font-mono font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
