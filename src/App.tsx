import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { FileUp } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import { DropZone } from './components/DropZone';
import { ExportModal } from './components/ExportModal';
import { Header } from './components/Header';
import { PageCard } from './components/PageCard';
import { PreviewModal } from './components/PreviewModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { ToastContainer } from './components/Toast';
import { Toolbar } from './components/Toolbar';
import {
  clearPdfJsCache,
  exportMergedPdf,
  exportSplitZip,
  readPdfPageCount,
  triggerDownload,
} from './lib/pdfService';
import { generateSampleBundle } from './lib/samplePdf';
import { initialWorkbenchState, workbenchReducer } from './lib/workbenchReducer';
import type {
  ExportMode,
  PageAnnotation,
  PdfPageItem,
  SourcePdfFile,
  ToastMessage,
} from './types/pdf';

export function App() {
  const [state, dispatch] = useReducer(workbenchReducer, initialWorkbenchState);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('localpdf-theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  const [previewPageId, setPreviewPageId] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportInitialMode, setExportInitialMode] = useState<ExportMode | undefined>(undefined);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isWindowDragOver, setIsWindowDragOver] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('localpdf-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleLoadFiles = useCallback(
    async (incoming: File[]) => {
      const pdfs = incoming.filter(
        (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
      );
      if (pdfs.length === 0) {
        pushToast('PDFファイルを選択してください', 'warning');
        return;
      }

      const loadedFiles: SourcePdfFile[] = [];
      const newPages: PdfPageItem[] = [];
      let colorOffset = state.fileOrder.length;

      for (const file of pdfs) {
        try {
          const buffer = await file.arrayBuffer();
          const bytes = new Uint8Array(buffer);
          const pageCount = await readPdfPageCount(bytes);
          const fileId = `file_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

          loadedFiles.push({
            id: fileId,
            name: file.name,
            bytes,
            pageCount,
            colorIndex: colorOffset % 6,
            sizeBytes: bytes.byteLength,
          });
          colorOffset += 1;

          for (let i = 0; i < pageCount; i++) {
            newPages.push({
              id: `${fileId}_p${i}_${Math.random().toString(36).slice(2, 6)}`,
              sourceFileId: fileId,
              sourcePageIndex: i,
              rotation: 0,
            });
          }
        } catch {
          pushToast(`${file.name} の読み込みに失敗しました`, 'warning');
        }
      }

      if (loadedFiles.length > 0) {
        dispatch({ type: 'ADD_FILES', files: loadedFiles, newPages });
        pushToast(
          `${loadedFiles.length}ファイル（計${newPages.length}ページ）を読み込みました`,
          'success'
        );
      }
    },
    [state.fileOrder.length, pushToast]
  );

  const handleLoadSample = useCallback(async () => {
    if (isLoadingSample) return;
    setIsLoadingSample(true);
    try {
      const { files, pages } = await generateSampleBundle(state.fileOrder.length);
      dispatch({ type: 'ADD_FILES', files, newPages: pages });
      pushToast('サンプルPDF（2ファイル・5ページ）を読み込みました', 'success');
    } catch {
      pushToast('サンプルPDFの生成に失敗しました', 'warning');
    } finally {
      setIsLoadingSample(false);
    }
  }, [isLoadingSample, state.fileOrder.length, pushToast]);

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files ? Array.from(e.target.files) : [];
    if (list.length > 0) {
      void handleLoadFiles(list);
    }
    e.target.value = '';
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      dispatch({
        type: 'REORDER_PAGES',
        activeId: String(active.id),
        overId: String(over.id),
      });
    }
  };

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (previewPageId) setPreviewPageId(null);
        else if (exportOpen) setExportOpen(false);
        else if (shortcutsOpen) setShortcutsOpen(false);
        else dispatch({ type: 'CLEAR_SELECTION' });
        return;
      }

      if (isEditable) return;

      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        if (state.past.length > 0) {
          dispatch({ type: 'UNDO' });
          pushToast('操作を元に戻しました');
        }
        return;
      }
      if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        e.preventDefault();
        if (state.future.length > 0) {
          dispatch({ type: 'REDO' });
          pushToast('操作をやり直しました');
        }
        return;
      }
      if (mod && e.key.toLowerCase() === 'a' && state.pages.length > 0) {
        e.preventDefault();
        dispatch({ type: 'SELECT_ALL' });
        return;
      }
      if (e.key === '?' && !previewPageId && !exportOpen) {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }
      if (previewPageId || exportOpen || shortcutsOpen) return;

      if ((e.key === 'Delete' || e.key === 'Backspace') && state.selectedIds.length > 0) {
        e.preventDefault();
        const count = state.selectedIds.length;
        dispatch({ type: 'DELETE_PAGES', pageIds: state.selectedIds });
        pushToast(`${count}ページを削除しました（Ctrl+Zで復元）`);
        return;
      }
      if (e.key.toLowerCase() === 'r' && !mod && state.selectedIds.length > 0) {
        e.preventDefault();
        dispatch({ type: 'ROTATE_PAGES', pageIds: state.selectedIds, delta: 90 });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    state.past.length,
    state.future.length,
    state.pages.length,
    state.selectedIds,
    previewPageId,
    exportOpen,
    shortcutsOpen,
    pushToast,
  ]);

  // Derived data
  const orderedFiles = useMemo(
    () => state.fileOrder.map((id) => state.files[id]).filter(Boolean),
    [state.fileOrder, state.files]
  );

  const pageCountsByFile = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of state.pages) {
      map[p.sourceFileId] = (map[p.sourceFileId] ?? 0) + 1;
    }
    return map;
  }, [state.pages]);

  const selectedOrderMap = useMemo(() => {
    const map = new Map<string, number>();
    state.selectedIds.forEach((id, idx) => map.set(id, idx + 1));
    return map;
  }, [state.selectedIds]);

  const previewIndex = useMemo(
    () => (previewPageId ? state.pages.findIndex((p) => p.id === previewPageId) : -1),
    [previewPageId, state.pages]
  );
  const previewPage = previewIndex >= 0 ? state.pages[previewIndex] : null;

  // Export handlers
  const handleExportMerged = async (targetPages: PdfPageItem[], fileName: string) => {
    setIsExporting(true);
    try {
      const bytes = await exportMergedPdf(targetPages, state.files);
      triggerDownload(bytes, fileName);
      pushToast(`${fileName} を保存しました`, 'success');
    } catch {
      pushToast('PDFの書き出しに失敗しました', 'warning');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportSplitZip = async (
    targetPages: PdfPageItem[],
    template: string,
    prefix: string,
    zipName: string
  ) => {
    setIsExporting(true);
    try {
      const blob = await exportSplitZip(targetPages, state.files, template, prefix);
      triggerDownload(blob, zipName);
      pushToast(`${zipName}（${targetPages.length}ファイル）を保存しました`, 'success');
    } catch {
      pushToast('ZIPの生成に失敗しました', 'warning');
    } finally {
      setIsExporting(false);
    }
  };

  // Window-level file drop when workbench is active
  const handleMainDragOver = (e: DragEvent) => {
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      setIsWindowDragOver(true);
    }
  };

  const handleMainDrop = (e: DragEvent) => {
    if (e.dataTransfer.files.length > 0) {
      e.preventDefault();
      setIsWindowDragOver(false);
      void handleLoadFiles(Array.from(e.dataTransfer.files));
    }
  };

  return (
    <div
      onDragOver={state.pages.length > 0 ? handleMainDragOver : undefined}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsWindowDragOver(false);
      }}
      onDrop={state.pages.length > 0 ? handleMainDrop : undefined}
      className="min-h-screen flex flex-col"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        onChange={handleFileInputChange}
        className="hidden"
      />

      <Header
        pageCount={state.pages.length}
        canUndo={state.past.length > 0}
        canRedo={state.future.length > 0}
        darkMode={darkMode}
        isLoadingSample={isLoadingSample}
        onAddFilesClick={() => fileInputRef.current?.click()}
        onLoadSample={() => void handleLoadSample()}
        onUndo={() => {
          dispatch({ type: 'UNDO' });
          pushToast('操作を元に戻しました');
        }}
        onRedo={() => {
          dispatch({ type: 'REDO' });
          pushToast('操作をやり直しました');
        }}
        onResetAll={() => {
          clearPdfJsCache();
          dispatch({ type: 'RESET_ALL' });
          pushToast('ワークベンチをクリアしました');
        }}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      {state.pages.length === 0 ? (
        <main className="flex-1">
          <DropZone
            isLoadingSample={isLoadingSample}
            onFilesDropped={(files) => void handleLoadFiles(files)}
            onSelectFilesClick={() => fileInputRef.current?.click()}
            onLoadSample={() => void handleLoadSample()}
          />
        </main>
      ) : (
        <>
          <Toolbar
            files={orderedFiles}
            pageCountsByFile={pageCountsByFile}
            totalPages={state.pages.length}
            selectedCount={state.selectedIds.length}
            onSelectByFile={(fileId) => dispatch({ type: 'SELECT_BY_FILE', fileId })}
            onSelectAll={() => dispatch({ type: 'SELECT_ALL' })}
            onClearSelection={() => dispatch({ type: 'CLEAR_SELECTION' })}
            onRotateSelected={(delta) =>
              dispatch({ type: 'ROTATE_PAGES', pageIds: state.selectedIds, delta })
            }
            onDuplicateSelected={() => {
              const count = state.selectedIds.length;
              dispatch({ type: 'DUPLICATE_PAGES', pageIds: state.selectedIds });
              pushToast(`${count}ページを複製しました`);
            }}
            onDeleteSelected={() => {
              const count = state.selectedIds.length;
              dispatch({ type: 'DELETE_PAGES', pageIds: state.selectedIds });
              pushToast(`${count}ページを削除しました（Ctrl+Zで復元）`);
            }}
            onOpenExport={(mode) => {
              setExportInitialMode(mode);
              setExportOpen(true);
            }}
          />

          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={state.pages.map((p) => p.id)}
                strategy={rectSortingStrategy}
              >
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {state.pages.map((page, index) => {
                    const sourceFile = state.files[page.sourceFileId];
                    if (!sourceFile) return null;
                    const selectionOrder = selectedOrderMap.get(page.id);
                    return (
                      <PageCard
                        key={page.id}
                        page={page}
                        outputIndex={index + 1}
                        sourceFile={sourceFile}
                        isSelected={selectionOrder !== undefined}
                        selectionOrder={selectionOrder}
                        onSelect={(pageId, mode) =>
                          dispatch({ type: 'SELECT_PAGE', pageId, mode })
                        }
                        onPreview={(pageId) => setPreviewPageId(pageId)}
                        onRotate={(pageId) =>
                          dispatch({ type: 'ROTATE_PAGES', pageIds: [pageId], delta: 90 })
                        }
                        onDelete={(pageId) => {
                          dispatch({ type: 'DELETE_PAGES', pageIds: [pageId] });
                          pushToast('1ページを削除しました（Ctrl+Zで復元）');
                        }}
                      />
                    );
                  })}
                </div>
              </SortableContext>
            </DndContext>

            <p className="mt-8 text-center text-xs text-slate-400 dark:text-slate-500">
              ヒント：クリックで複数選択（選択した順でPDF作成OK） / Shift+クリックで範囲選択 / ドラッグで並び替え / ダブルクリックで拡大＆メモ書き /{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 font-mono">
                ?
              </kbd>{' '}
              でショートカット一覧
            </p>
          </main>
        </>
      )}

      {/* Window File Drop Overlay */}
      {isWindowDragOver && (
        <div
          onDragLeave={() => setIsWindowDragOver(false)}
          className="fixed inset-0 z-50 bg-indigo-950/60 backdrop-blur-sm flex items-center justify-center p-6 pointer-events-none"
        >
          <div className="rounded-3xl border-2 border-dashed border-indigo-300 bg-white/95 dark:bg-slate-900/95 px-12 py-10 text-center shadow-2xl">
            <FileUp className="w-12 h-12 mx-auto text-indigo-600 dark:text-indigo-400 mb-3" />
            <p className="text-lg font-bold">ドロップしてPDFをワークベンチに追加</p>
          </div>
        </div>
      )}

      {/* Modals */}
      {previewPage && state.files[previewPage.sourceFileId] && (
        <PreviewModal
          page={previewPage}
          pageIndex={previewIndex}
          totalPages={state.pages.length}
          sourceFile={state.files[previewPage.sourceFileId]}
          onClose={() => setPreviewPageId(null)}
          onNavigate={(delta) => {
            const next = state.pages[previewIndex + delta];
            if (next) setPreviewPageId(next.id);
          }}
          onRotate={(pageId) =>
            dispatch({ type: 'ROTATE_PAGES', pageIds: [pageId], delta: 90 })
          }
          onSaveAnnotation={(pageId: string, annotation: PageAnnotation | undefined) => {
            dispatch({ type: 'SET_ANNOTATION', pageId, annotation });
            pushToast(annotation ? '付箋メモを保存しました' : '付箋メモを削除しました', 'success');
          }}
        />
      )}

      {exportOpen && (
        <ExportModal
          pages={state.pages}
          selectedIds={state.selectedIds}
          files={state.files}
          initialMode={exportInitialMode}
          isExporting={isExporting}
          onClose={() => setExportOpen(false)}
          onExportMerged={handleExportMerged}
          onExportSplitZip={handleExportSplitZip}
        />
      )}

      {shortcutsOpen && <ShortcutsModal onClose={() => setShortcutsOpen(false)} />}

      <ToastContainer toasts={toasts} />
    </div>
  );
}

export default App;
