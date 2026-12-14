import { describe, expect, it } from 'vitest';
import {
  initialWorkbenchState,
  workbenchReducer,
  type WorkbenchState,
} from '../workbenchReducer';
import type { PdfPageItem, SourcePdfFile } from '../../types/pdf';

function createFixture(): { state: WorkbenchState; fileA: SourcePdfFile } {
  const fileA: SourcePdfFile = {
    id: 'f1',
    name: 'lecture.pdf',
    bytes: new Uint8Array([1, 2, 3]),
    pageCount: 3,
    colorIndex: 0,
    sizeBytes: 3,
  };
  const pages: PdfPageItem[] = [
    { id: 'p1', sourceFileId: 'f1', sourcePageIndex: 0, rotation: 0 },
    { id: 'p2', sourceFileId: 'f1', sourcePageIndex: 1, rotation: 0 },
    { id: 'p3', sourceFileId: 'f1', sourcePageIndex: 2, rotation: 0 },
  ];
  const state = workbenchReducer(initialWorkbenchState, {
    type: 'ADD_FILES',
    files: [fileA],
    newPages: pages,
  });
  return { state, fileA };
}

describe('workbenchReducer', () => {
  it('reorders pages and supports undo / redo', () => {
    const { state } = createFixture();
    const reordered = workbenchReducer(state, {
      type: 'REORDER_PAGES',
      activeId: 'p3',
      overId: 'p1',
    });
    expect(reordered.pages.map((p) => p.id)).toEqual(['p3', 'p1', 'p2']);

    const undone = workbenchReducer(reordered, { type: 'UNDO' });
    expect(undone.pages.map((p) => p.id)).toEqual(['p1', 'p2', 'p3']);

    const redone = workbenchReducer(undone, { type: 'REDO' });
    expect(redone.pages.map((p) => p.id)).toEqual(['p3', 'p1', 'p2']);
  });

  it('rotates selected pages with wrap-around normalization', () => {
    const { state } = createFixture();
    const r1 = workbenchReducer(state, {
      type: 'ROTATE_PAGES',
      pageIds: ['p1', 'p2'],
      delta: -90,
    });
    expect(r1.pages[0].rotation).toBe(270);
    expect(r1.pages[1].rotation).toBe(270);
    expect(r1.pages[2].rotation).toBe(0);
  });

  it('duplicates and deletes pages while keeping selection clean', () => {
    const { state } = createFixture();
    let seq = 0;
    const duped = workbenchReducer(state, {
      type: 'DUPLICATE_PAGES',
      pageIds: ['p2'],
      idGenerator: () => `clone_${++seq}`,
    });
    expect(duped.pages.map((p) => p.id)).toEqual(['p1', 'p2', 'clone_1', 'p3']);
    expect(duped.selectedIds).toEqual(['clone_1']);

    const deleted = workbenchReducer(duped, {
      type: 'DELETE_PAGES',
      pageIds: ['clone_1', 'p1'],
    });
    expect(deleted.pages.map((p) => p.id)).toEqual(['p2', 'p3']);
    expect(deleted.selectedIds).toEqual([]);
  });

  it('handles range selection and annotation trimming', () => {
    const { state } = createFixture();
    const s1 = workbenchReducer(state, {
      type: 'SELECT_PAGE',
      pageId: 'p1',
      mode: 'single',
    });
    const s2 = workbenchReducer(s1, {
      type: 'SELECT_PAGE',
      pageId: 'p3',
      mode: 'range',
    });
    expect(s2.selectedIds).toEqual(['p1', 'p2', 'p3']);

    const annotated = workbenchReducer(s2, {
      type: 'SET_ANNOTATION',
      pageId: 'p2',
      annotation: {
        text: '  重要メモ  ',
        position: 'top-right',
        color: 'amber',
        fontSize: 'md',
      },
    });
    expect(annotated.pages[1].annotation?.text).toBe('重要メモ');

    const cleared = workbenchReducer(annotated, {
      type: 'SET_ANNOTATION',
      pageId: 'p2',
      annotation: {
        text: '   ',
        position: 'top-right',
        color: 'amber',
        fontSize: 'md',
      },
    });
    expect(cleared.pages[1].annotation).toBeUndefined();
  });

  it('preserves click order on toggle multi-select and toggles by file additively', () => {
    const { state } = createFixture();
    const fileB: SourcePdfFile = {
      id: 'f2',
      name: 'report.pdf',
      bytes: new Uint8Array([4, 5]),
      pageCount: 2,
      colorIndex: 1,
      sizeBytes: 2,
    };
    const withTwoFiles = workbenchReducer(state, {
      type: 'ADD_FILES',
      files: [fileB],
      newPages: [
        { id: 'b1', sourceFileId: 'f2', sourcePageIndex: 0, rotation: 0 },
        { id: 'b2', sourceFileId: 'f2', sourcePageIndex: 1, rotation: 0 },
      ],
    });

    // Click p3 -> b1 -> p1 in order
    const t1 = workbenchReducer(withTwoFiles, { type: 'SELECT_PAGE', pageId: 'p3', mode: 'toggle' });
    const t2 = workbenchReducer(t1, { type: 'SELECT_PAGE', pageId: 'b1', mode: 'toggle' });
    const t3 = workbenchReducer(t2, { type: 'SELECT_PAGE', pageId: 'p1', mode: 'toggle' });
    expect(t3.selectedIds).toEqual(['p3', 'b1', 'p1']);

    // Deselect middle item keeps remaining order
    const t4 = workbenchReducer(t3, { type: 'SELECT_PAGE', pageId: 'b1', mode: 'toggle' });
    expect(t4.selectedIds).toEqual(['p3', 'p1']);

    // Selecting fileB adds its pages without wiping existing fileA selections
    const byFileAdd = workbenchReducer(t4, { type: 'SELECT_BY_FILE', fileId: 'f2' });
    expect(byFileAdd.selectedIds).toEqual(['p3', 'p1', 'b1', 'b2']);

    // Clicking fileB again only unselects fileB pages
    const byFileRemove = workbenchReducer(byFileAdd, { type: 'SELECT_BY_FILE', fileId: 'f2' });
    expect(byFileRemove.selectedIds).toEqual(['p3', 'p1']);
  });
});
