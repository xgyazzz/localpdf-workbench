import { PDFDocument } from 'pdf-lib';
import type { PdfPageItem, SourcePdfFile } from '../types/pdf';

interface SampleSlideSpec {
  accent: string;
  tag: string;
  title: string;
  subtitle: string;
  bullets: string[];
  footer: string;
}

async function createSamplePdfBytes(slides: SampleSlideSpec[]): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  // A4 portrait in points: 595 x 842
  const pageW = 595;
  const pageH = 842;
  const scale = 2;

  for (let i = 0; i < slides.length; i++) {
    const s = slides[i];
    const canvas = document.createElement('canvas');
    canvas.width = pageW * scale;
    canvas.height = pageH * scale;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(scale, scale);

    // Paper background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, pageW, pageH);

    // Top accent bar
    ctx.fillStyle = s.accent;
    ctx.fillRect(0, 0, pageW, 14);

    // Subtle header band
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 14, pageW, 150);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 164);
    ctx.lineTo(pageW, 164);
    ctx.stroke();

    // Tag pill
    ctx.fillStyle = s.accent;
    ctx.beginPath();
    ctx.roundRect(48, 42, 165, 28, 14);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 12px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Meiryo", system-ui, sans-serif';
    ctx.fillText(s.tag, 64, 60);

    // Title
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 28px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Meiryo", system-ui, sans-serif';
    ctx.fillText(s.title, 48, 112);

    // Subtitle
    ctx.fillStyle = '#475569';
    ctx.font = '500 14px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Meiryo", system-ui, sans-serif';
    ctx.fillText(s.subtitle, 48, 142);

    // Body cards
    let y = 210;
    s.bullets.forEach((bullet, bIdx) => {
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(48, y, pageW - 96, 86, 12);
      ctx.fill();
      ctx.stroke();

      // Number circle
      ctx.fillStyle = s.accent;
      ctx.beginPath();
      ctx.arc(82, y + 43, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(bIdx + 1), 82, y + 48);
      ctx.textAlign = 'left';

      // Bullet text
      ctx.fillStyle = '#1E293B';
      ctx.font = '600 16px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Meiryo", system-ui, sans-serif';
      ctx.fillText(bullet, 112, y + 48);

      y += 106;
    });

    // Diagram box at bottom
    ctx.fillStyle = '#F1F5F9';
    ctx.beginPath();
    ctx.roundRect(48, y + 12, pageW - 96, 120, 12);
    ctx.fill();
    ctx.fillStyle = '#64748B';
    ctx.font = '600 13px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Meiryo", system-ui, sans-serif';
    ctx.fillText('MEMO / 図解スペース（プレビューから付箋メモを追加できます）', 72, y + 46);
    ctx.strokeStyle = '#CBD5E1';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(72, y + 76);
    ctx.lineTo(pageW - 72, y + 76);
    ctx.moveTo(72, y + 104);
    ctx.lineTo(pageW - 72, y + 104);
    ctx.stroke();
    ctx.setLineDash([]);

    // Footer
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 12px system-ui, sans-serif';
    ctx.fillText(s.footer, 48, pageH - 36);
    ctx.textAlign = 'right';
    ctx.fillText(`Page ${i + 1} / ${slides.length}`, pageW - 48, pageH - 36);
    ctx.textAlign = 'left';

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Sample canvas error'))), 'image/jpeg', 0.92);
    });
    const jpgBytes = new Uint8Array(await blob.arrayBuffer());
    const embedded = await pdfDoc.embedJpg(jpgBytes);
    const page = pdfDoc.addPage([pageW, pageH]);
    page.drawImage(embedded, { x: 0, y: 0, width: pageW, height: pageH });
  }

  return pdfDoc.save();
}

export async function generateSampleBundle(startColorIndex = 0): Promise<{
  files: SourcePdfFile[];
  pages: PdfPageItem[];
}> {
  const bytesA = await createSamplePdfBytes([
    {
      accent: '#4F46E5',
      tag: 'LECTURE NOTE #01',
      title: 'Webフロントエンド設計入門',
      subtitle: '第1章：ブラウザ完結アーキテクチャとプライバシー保護',
      bullets: [
        'ファイルを外部サーバーに送信しない設計',
        '状態管理と Undo / Redo 履歴スタック',
        'ドラッグ＆ドロップによる直感的なUI操作',
      ],
      footer: '講義ノート_Web設計.pdf',
    },
    {
      accent: '#4F46E5',
      tag: 'LECTURE NOTE #02',
      title: 'パフォーマンスとUXの細部',
      subtitle: '第2章：キーボードショートカットと非同期レンダリング',
      bullets: [
        'Ctrl+Z / Shift+Click / Delete での高速編集',
        'PDF.js ワーカーによるサムネイル生成',
        'ダークモード対応とコントラスト設計',
      ],
      footer: '講義ノート_Web設計.pdf',
    },
    {
      accent: '#4F46E5',
      tag: 'LECTURE NOTE #03',
      title: '【不要ページ例】配布連絡事項',
      subtitle: 'このページを削除して提出用PDFを整えてみましょう',
      bullets: [
        '次回の授業はオンライン実施となります',
        'このページは Delete キーで削除できます',
        '誤って消しても Ctrl+Z で即座に戻せます',
      ],
      footer: '講義ノート_Web設計.pdf',
    },
  ]);

  const bytesB = await createSamplePdfBytes([
    {
      accent: '#059669',
      tag: 'WORKSHEET #01',
      title: '演習課題：要件整理シート',
      subtitle: '講義ノートと結合して1つの提出ファイルにまとめる例',
      bullets: [
        '課題1：複数PDFをドラッグで結合する',
        '課題2：表紙と演習ページの順番を入れ替える',
        '課題3：必要なページに確認メモを貼る',
      ],
      footer: '演習プリント_提出用.pdf',
    },
    {
      accent: '#059669',
      tag: 'WORKSHEET #02',
      title: '演習課題：チェックリスト',
      subtitle: '提出前の最終確認項目',
      bullets: [
        '不要な案内ページが除外されているか',
        'ページの向き（回転）が正しく揃っているか',
        '命名規則に沿ってリネーム保存できたか',
      ],
      footer: '演習プリント_提出用.pdf',
    },
  ]);

  const now = Date.now();
  const fileA: SourcePdfFile = {
    id: `sample_a_${now}`,
    name: '講義ノート_Web設計.pdf',
    bytes: bytesA,
    pageCount: 3,
    colorIndex: startColorIndex % 6,
    sizeBytes: bytesA.byteLength,
  };
  const fileB: SourcePdfFile = {
    id: `sample_b_${now}`,
    name: '演習プリント_提出用.pdf',
    bytes: bytesB,
    pageCount: 2,
    colorIndex: (startColorIndex + 1) % 6,
    sizeBytes: bytesB.byteLength,
  };

  const pages: PdfPageItem[] = [
    ...Array.from({ length: 3 }, (_, idx): PdfPageItem => ({
      id: `${fileA.id}_p${idx}`,
      sourceFileId: fileA.id,
      sourcePageIndex: idx,
      rotation: 0,
      annotation:
        idx === 2
          ? {
              text: '提出時はこのページを削除！',
              position: 'top-right',
              color: 'amber',
              fontSize: 'md',
            }
          : undefined,
    })),
    ...Array.from({ length: 2 }, (_, idx): PdfPageItem => ({
      id: `${fileB.id}_p${idx}`,
      sourceFileId: fileB.id,
      sourcePageIndex: idx,
      rotation: 0,
    })),
  ];

  return { files: [fileA, fileB], pages };
}
