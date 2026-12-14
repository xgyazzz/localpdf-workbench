import type { PageAnnotation, PdfPageItem, SourcePdfFile } from '../types/pdf';

export interface WorkbenchState {
  files: Record<string, SourcePdfFile>;
  fileOrder: string[];
  pages: PdfPageItem[];
  selectedIds: string[];
  lastSelectedId: string | null;
  past: PdfPageItem[][];
  future: PdfPageItem[][];
}

export const MAX_HISTORY = 50;

export const initialWorkbenchState: WorkbenchState = {
  files: {},
  fileOrder: [],
  pages: [],
  selectedIds: [],
  lastSelectedId: null,
  past: [],
  future: [],
};

export type WorkbenchAction =
  | { type: 'ADD_FILES'; files: SourcePdfFile[]; newPages: PdfPageItem[] }
  | { type: 'REORDER_PAGES'; activeId: string; overId: string }
  | { type: 'ROTATE_PAGES'; pageIds: string[]; delta: 90 | -90 }
  | { type: 'DELETE_PAGES'; pageIds: string[] }
  | { type: 'DUPLICATE_PAGES'; pageIds: string[]; idGenerator?: () => string }
  | { type: 'SET_ANNOTATION'; pageId: string; annotation: PageAnnotation | undefined }
  | { type: 'SELECT_PAGE'; pageId: string; mode: 'single' | 'toggle' | 'range' }
  | { type: 'SELECT_BY_FILE'; fileId: string }
  | { type: 'SELECT_ALL' }
  | { type: 'CLEAR_SELECTION' }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'RESET_ALL' };

function pushHistory(state: WorkbenchState, nextPages: PdfPageItem[]): Pick<WorkbenchState, 'pages' | 'past' | 'future'> {
  const nextPast = [...state.past, state.pages].slice(-MAX_HISTORY);
  return {
    pages: nextPages,
    past: nextPast,
    future: [],
  };
}

function normalizeRotation(deg: number): 0 | 90 | 180 | 270 {
  const r = ((deg % 360) + 360) % 360;
  return r as 0 | 90 | 180 | 270;
}

export function workbenchReducer(state: WorkbenchState, action: WorkbenchAction): WorkbenchState {
  switch (action.type) {
    case 'ADD_FILES': {
      const nextFiles = { ...state.files };
      const nextFileOrder = [...state.fileOrder];
      for (const file of action.files) {
        nextFiles[file.id] = file;
        if (!nextFileOrder.includes(file.id)) {
          nextFileOrder.push(file.id);
        }
      }
      const nextPages = [...state.pages, ...action.newPages];
      return {
        ...state,
        files: nextFiles,
        fileOrder: nextFileOrder,
        ...pushHistory(state, nextPages),
      };
    }

    case 'REORDER_PAGES': {
      const { activeId, overId } = action;
      if (activeId === overId) return state;
      const oldIndex = state.pages.findIndex((p) => p.id === activeId);
      const newIndex = state.pages.findIndex((p) => p.id === overId);
      if (oldIndex === -1 || newIndex === -1) return state;

      const nextPages = [...state.pages];
      const [moved] = nextPages.splice(oldIndex, 1);
      nextPages.splice(newIndex, 0, moved);
      return {
        ...state,
        ...pushHistory(state, nextPages),
      };
    }

    case 'ROTATE_PAGES': {
      if (action.pageIds.length === 0) return state;
      const targetSet = new Set(action.pageIds);
      const nextPages = state.pages.map((p) =>
        targetSet.has(p.id)
          ? { ...p, rotation: normalizeRotation(p.rotation + action.delta) }
          : p
      );
      return {
        ...state,
        ...pushHistory(state, nextPages),
      };
    }

    case 'DELETE_PAGES': {
      if (action.pageIds.length === 0) return state;
      const targetSet = new Set(action.pageIds);
      const nextPages = state.pages.filter((p) => !targetSet.has(p.id));
      if (nextPages.length === state.pages.length) return state;
      return {
        ...state,
        ...pushHistory(state, nextPages),
        selectedIds: state.selectedIds.filter((id) => !targetSet.has(id)),
        lastSelectedId:
          state.lastSelectedId && targetSet.has(state.lastSelectedId)
            ? null
            : state.lastSelectedId,
      };
    }

    case 'DUPLICATE_PAGES': {
      if (action.pageIds.length === 0) return state;
      const targetSet = new Set(action.pageIds);
      const makeId =
        action.idGenerator ??
        (() => `page_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`);

      const nextPages: PdfPageItem[] = [];
      const duplicatedIds: string[] = [];
      for (const page of state.pages) {
        nextPages.push(page);
        if (targetSet.has(page.id)) {
          const cloneId = makeId();
          duplicatedIds.push(cloneId);
          nextPages.push({
            ...page,
            id: cloneId,
            annotation: page.annotation ? { ...page.annotation } : undefined,
          });
        }
      }
      return {
        ...state,
        ...pushHistory(state, nextPages),
        selectedIds: duplicatedIds,
        lastSelectedId: duplicatedIds[duplicatedIds.length - 1] ?? state.lastSelectedId,
      };
    }

    case 'SET_ANNOTATION': {
      const idx = state.pages.findIndex((p) => p.id === action.pageId);
      if (idx === -1) return state;
      const trimmed = action.annotation?.text.trim();
      const normalized = trimmed
        ? { ...action.annotation!, text: trimmed }
        : undefined;
      const nextPages = state.pages.map((p) =>
        p.id === action.pageId ? { ...p, annotation: normalized } : p
      );
      return {
        ...state,
        ...pushHistory(state, nextPages),
      };
    }

    case 'SELECT_PAGE': {
      const { pageId, mode } = action;
      if (mode === 'single') {
        const isOnlySelected =
          state.selectedIds.length === 1 && state.selectedIds[0] === pageId;
        return {
          ...state,
          selectedIds: isOnlySelected ? [] : [pageId],
          lastSelectedId: isOnlySelected ? null : pageId,
        };
      }
      if (mode === 'toggle') {
        const exists = state.selectedIds.includes(pageId);
        const nextSelected = exists
          ? state.selectedIds.filter((id) => id !== pageId)
          : [...state.selectedIds, pageId];
        return {
          ...state,
          selectedIds: nextSelected,
          lastSelectedId: pageId,
        };
      }
      // range selection
      if (!state.lastSelectedId) {
        return {
          ...state,
          selectedIds: [pageId],
          lastSelectedId: pageId,
        };
      }
      const start = state.pages.findIndex((p) => p.id === state.lastSelectedId);
      const end = state.pages.findIndex((p) => p.id === pageId);
      if (start === -1 || end === -1) {
        return { ...state, selectedIds: [pageId], lastSelectedId: pageId };
      }
      const [lo, hi] = start < end ? [start, end] : [end, start];
      const rangeIds = state.pages.slice(lo, hi + 1).map((p) => p.id);
      const merged = Array.from(new Set([...state.selectedIds, ...rangeIds]));
      return {
        ...state,
        selectedIds: merged,
        lastSelectedId: pageId,
      };
    }

    case 'SELECT_BY_FILE': {
      const ids = state.pages
        .filter((p) => p.sourceFileId === action.fileId)
        .map((p) => p.id);
      if (ids.length === 0) return state;
      const idSet = new Set(ids);
      const allAlreadySelected = ids.every((id) => state.selectedIds.includes(id));
      const nextSelected = allAlreadySelected
        ? state.selectedIds.filter((id) => !idSet.has(id))
        : Array.from(new Set([...state.selectedIds, ...ids]));
      return {
        ...state,
        selectedIds: nextSelected,
        lastSelectedId: allAlreadySelected
          ? (nextSelected[nextSelected.length - 1] ?? null)
          : ids[ids.length - 1],
      };
    }

    case 'SELECT_ALL':
      return {
        ...state,
        selectedIds: state.pages.map((p) => p.id),
        lastSelectedId: state.pages[state.pages.length - 1]?.id ?? null,
      };

    case 'CLEAR_SELECTION':
      return {
        ...state,
        selectedIds: [],
        lastSelectedId: null,
      };

    case 'UNDO': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      const remainingIds = new Set(previous.map((p) => p.id));
      return {
        ...state,
        pages: previous,
        past: state.past.slice(0, -1),
        future: [state.pages, ...state.future].slice(0, MAX_HISTORY),
        selectedIds: state.selectedIds.filter((id) => remainingIds.has(id)),
      };
    }

    case 'REDO': {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      const remainingIds = new Set(next.map((p) => p.id));
      return {
        ...state,
        pages: next,
        past: [...state.past, state.pages].slice(-MAX_HISTORY),
        future: state.future.slice(1),
        selectedIds: state.selectedIds.filter((id) => remainingIds.has(id)),
      };
    }

    case 'RESET_ALL':
      return initialWorkbenchState;

    default:
      return state;
  }
}
