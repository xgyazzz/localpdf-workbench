import { PDFDocument, degrees } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import JSZip from 'jszip';
import type {
  AnnotationColor,
  PageAnnotation,
  PdfPageItem,
  SourcePdfFile,
} from '../types/pdf';
import { deduplicateFileNames, renderRenameTemplate } from './renameTemplate';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

// Cache parsed pdfjs documents by sourceFileId for fast rendering
const pdfjsDocCache = new Map<string, Promise<pdfjsLib.PDFDocumentProxy>>();

export function getPdfJsDocument(file: SourcePdfFile): Promise<pdfjsLib.PDFDocumentProxy> {
  const existing = pdfjsDocCache.get(file.id);
  if (existing) return existing;

  // Always pass a copy so worker transfer does not detach the stored Uint8Array
  const loadingTask = pdfjsLib.getDocument({ data: file.bytes.slice() });
  const promise = loadingTask.promise;
  pdfjsDocCache.set(file.id, promise);
  return promise;
}

export function clearPdfJsCache(): void {
  for (const promise of pdfjsDocCache.values()) {
    promise.then((doc) => doc.destroy()).catch(() => {});
  }
  pdfjsDocCache.clear();
}

export async function readPdfPageCount(bytes: Uint8Array): Promise<number> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return doc.getPageCount();
}

export async function renderPageToDataUrl(
  file: SourcePdfFile,
  pageIndex: number,
  scale = 0.55
): Promise<string> {
  const pdfDoc = await getPdfJsDocument(file);
  const page = await pdfDoc.getPage(pageIndex + 1);
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvas,
    canvasContext: ctx,
    viewport,
  }).promise;

  return canvas.toDataURL('image/jpeg', 0.86);
}

const ANNOTATION_PALETTE: Record<
  AnnotationColor,
  { bg: string; border: string; text: string; accent: string }
> = {
  amber: { bg: '#FEF3C7', border: '#F59E0B', text: '#78350F', accent: '#D97706' },
  sky: { bg: '#E0F2FE', border: '#0EA5E9', text: '#0C4A6E', accent: '#0284C7' },
  rose: { bg: '#FFE4E6', border: '#F43F5E', text: '#881337', accent: '#E11D48' },
  emerald: { bg: '#D1FAE5', border: '#10B981', text: '#064E3B', accent: '#059669' },
};

async function renderAnnotationStickerPng(
  annotation: PageAnnotation
): Promise<{ pngBytes: Uint8Array; widthPt: number; heightPt: number }> {
  const palette = ANNOTATION_PALETTE[annotation.color];
  const fontPx = annotation.fontSize === 'sm' ? 12 : annotation.fontSize === 'lg' ? 17 : 14;
  const lineHeight = Math.round(fontPx * 1.45);
  const padX = 14;
  const padY = 10;
  const maxWidth = 240;
  const dpr = 3;

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d')!;
  mCtx.font = `600 ${fontPx}px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Meiryo", system-ui, sans-serif`;

  // Word/character wrapping that handles Japanese cleanly
  const rawLines = annotation.text.split(/\r?\n/);
  const lines: string[] = [];
  for (const rawLine of rawLines) {
    let current = '';
    for (const ch of rawLine) {
      const next = current + ch;
      if (mCtx.measureText(next).width > maxWidth - padX * 2 && current.length > 0) {
        lines.push(current);
        current = ch;
      } else {
        current = next;
      }
    }
    lines.push(current);
  }

  let contentWidth = 0;
  for (const line of lines) {
    contentWidth = Math.max(contentWidth, mCtx.measureText(line).width);
  }
  const widthPt = Math.min(maxWidth, Math.max(88, Math.ceil(contentWidth + padX * 2 + 6)));
  const heightPt = Math.ceil(lines.length * lineHeight + padY * 2);

  const canvas = document.createElement('canvas');
  canvas.width = widthPt * dpr;
  canvas.height = heightPt * dpr;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(dpr, dpr);

  // Rounded sticky card
  const r = 8;
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(widthPt - r, 0);
  ctx.quadraticCurveTo(widthPt, 0, widthPt, r);
  ctx.lineTo(widthPt, heightPt - r);
  ctx.quadraticCurveTo(widthPt, heightPt, widthPt - r, heightPt);
  ctx.lineTo(r, heightPt);
  ctx.quadraticCurveTo(0, heightPt, 0, heightPt - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.closePath();

  ctx.fillStyle = palette.bg;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = palette.border;
  ctx.stroke();

  // Left accent bar
  ctx.fillStyle = palette.accent;
  ctx.fillRect(0, 4, 4, heightPt - 8);

  // Text
  ctx.fillStyle = palette.text;
  ctx.font = `600 ${fontPx}px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Meiryo", system-ui, sans-serif`;
  ctx.textBaseline = 'top';
  lines.forEach((line, idx) => {
    ctx.fillText(line, padX + 2, padY + idx * lineHeight);
  });

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed to encode annotation PNG'))), 'image/png');
  });
  const arrayBuffer = await blob.arrayBuffer();
  return {
    pngBytes: new Uint8Array(arrayBuffer),
    widthPt,
    heightPt,
  };
}

async function appendPageToDocument(
  outDoc: PDFDocument,
  sourceDocs: Map<string, PDFDocument>,
  files: Record<string, SourcePdfFile>,
  item: PdfPageItem
): Promise<void> {
  let srcDoc = sourceDocs.get(item.sourceFileId);
  if (!srcDoc) {
    const srcFile = files[item.sourceFileId];
    if (!srcFile) throw new Error(`Missing source file: ${item.sourceFileId}`);
    srcDoc = await PDFDocument.load(srcFile.bytes, { ignoreEncryption: true });
    sourceDocs.set(item.sourceFileId, srcDoc);
  }

  const [copiedPage] = await outDoc.copyPages(srcDoc, [item.sourcePageIndex]);
  const existingRotation = copiedPage.getRotation().angle;
  const totalRotation = (existingRotation + item.rotation) % 360;
  copiedPage.setRotation(degrees(totalRotation));
  outDoc.addPage(copiedPage);

  if (item.annotation && item.annotation.text.trim()) {
    const { pngBytes, widthPt, heightPt } = await renderAnnotationStickerPng(item.annotation);
    const pngImage = await outDoc.embedPng(pngBytes);
    const { width, height } = copiedPage.getSize();
    const margin = 20;

    let x = margin;
    let y = height - heightPt - margin;

    switch (item.annotation.position) {
      case 'top-left':
        x = margin;
        y = height - heightPt - margin;
        break;
      case 'top-right':
        x = Math.max(margin, width - widthPt - margin);
        y = height - heightPt - margin;
        break;
      case 'bottom-left':
        x = margin;
        y = margin;
        break;
      case 'bottom-right':
        x = Math.max(margin, width - widthPt - margin);
        y = margin;
        break;
      case 'bottom-center':
        x = Math.max(margin, (width - widthPt) / 2);
        y = margin;
        break;
    }

    copiedPage.drawImage(pngImage, {
      x,
      y,
      width: Math.min(widthPt, width - margin * 2),
      height: heightPt,
    });
  }
}

export async function exportMergedPdf(
  pages: PdfPageItem[],
  files: Record<string, SourcePdfFile>
): Promise<Uint8Array> {
  const outDoc = await PDFDocument.create();
  const sourceDocs = new Map<string, PDFDocument>();

  for (const item of pages) {
    await appendPageToDocument(outDoc, sourceDocs, files, item);
  }

  return outDoc.save();
}

export async function exportSplitZip(
  pages: PdfPageItem[],
  files: Record<string, SourcePdfFile>,
  template: string,
  prefix: string
): Promise<Blob> {
  const zip = new JSZip();
  const sourceDocs = new Map<string, PDFDocument>();
  const now = new Date();

  const rawNames = pages.map((item, idx) =>
    renderRenameTemplate(template, {
      index: idx + 1,
      origPage: item.sourcePageIndex + 1,
      sourceName: files[item.sourceFileId]?.name ?? 'document',
      prefix,
      date: now,
    })
  );
  const uniqueNames = deduplicateFileNames(rawNames);

  for (let i = 0; i < pages.length; i++) {
    const singleDoc = await PDFDocument.create();
    await appendPageToDocument(singleDoc, sourceDocs, files, pages[i]);
    const pdfBytes = await singleDoc.save();
    zip.file(uniqueNames[i], pdfBytes);
  }

  return zip.generateAsync({ type: 'blob' });
}

export function triggerDownload(data: Blob | Uint8Array, fileName: string): void {
  const blob =
    data instanceof Blob
      ? data
      : new Blob([data.slice().buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
