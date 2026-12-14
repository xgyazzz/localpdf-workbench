# LocalPDF Workbench

> **ファイルを外部サーバーへ一切送信せず、ブラウザ内だけでPDFの結合・分割・並び替え・付箋メモ書き・一括リネーム保存まで完結できるPDF整理ワークベンチ**

![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Local First](https://img.shields.io/badge/Privacy-100%25_Local_Processing-10B981)

**Live Demo:** https://xgyazzz.github.io/localpdf-workbench/  
*(初回画面の「サンプルPDFで3秒お試し」ボタンから、ファイルを用意せずすぐ全機能を体験できます)*

---

## 解決する課題（Why）

大学の課題・講義資料・履歴書・業務PDFを「数ページだけ消したい」「2つのPDFを結合して順番を入れ替えたい」「提出用に命名規則どおりリネームしたい」といった日常作業のたびに、**外部サーバーへアップロードする無料オンラインPDFツールへ機密ファイルや個人情報を含むPDFを渡す心理的ハードル**がありました。

そこで、**通信ゼロ（ブラウザ内メモリ完結）** で安心して毎日使え、かつデスクトップアプリ並みの操作感（D&D・Undo/Redo・ショートカット）を備えた整理ツールを設計・実装しました。

---

## 主な機能

| 機能 | 内容 |
| --- | --- |
| **複数PDFのドラッグ＆ドロップ読み込み** | 複数ファイルを同時読込。ファイルごとに色分けバッジを付与し、結合後も元のファイルとページ番号が一目で判別可能 |
| **直感的なページ並び替え** | `@dnd-kit` による滑らかなサムネイルD&D。クリック選択と干渉しないドラッグ閾値設定 |
| **直感的な複数選択＆一括編集** | クリックだけで何ページでも複数選択（選択順バッジ表示）・`Shift+Click` で範囲選択・ファイル単位の加算選択に対応。90°回転・複製・削除および最大50ステップの Undo / Redo に対応 |
| **日本語対応の付箋メモ焼き込み** | 拡大プレビュー画面から付箋メモ（位置5箇所・4色・3サイズ）を配置。文字化けゼロでPDFに直接書き出し可能 |
| **3パターンの書き出し＆一括リネーム** | ①全ページ結合PDF ②**選択ページを組み合わせた新規PDF作成**（クリックした選択順／表示順の切替＋結合順プレビュー付き） ③命名テンプレート（`{prefix}_{index:02d}_{source}` 等）による1ページ分割＆ZIP一括保存 |
| **3秒デモ体験（サンプルPDF生成）** | `pdf-lib` と Canvas で2ファイル・5ページのサンプル資料をブラウザ内で動的生成し、ログイン不要で即試用可能 |

---

## 設計・UXのこだわり

1. **完全クライアントサイド＆プライバシー設計**
   - `pdfjs-dist`（描画）と `pdf-lib`（再構築）をすべてブラウザ内で実行。外部API通信を一切発生させない構成にしています。
   - `pdfjs-dist` の Worker 転送時に `ArrayBuffer` が detach されないよう `Uint8Array.slice()` で防御し、ドキュメントインスタンスとサムネイルをキャッシュして再描画負荷を抑えています。
2. **日本語メモ注釈の文字化け解消**
   - 標準PDFフォントでは日本語が描画できない課題を、Canvas（3x DPR）で角丸付箋カードをレンダリングしてPNG埋め込みする方式で解決しました。プレビューと出力結果の見た目が一致します。
3. **テスタブルな状態管理（Pure Reducer + 履歴スタック）**
   - ページ操作・選択・Undo/Redoロジックを純粋関数 `workbenchReducer` に切り出し、リネームテンプレート展開とあわせて **Vitest** でユニットテストを自動化しています。
4. **キーボードファーストUX & ダークモード**
   - `Ctrl+Z / Y`（Undo/Redo）、`Ctrl+A`（全選択）、`R`（回転）、`Delete`（削除）、`?`（ショートカット一覧）などに対応し、入力欄フォーカス時は誤爆を防ぐガードを入れています。

---

## 技術スタック

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4
- **PDF & Archive:** `pdf-lib`, `pdfjs-dist`, `jszip`
- **Interaction & Icons:** `@dnd-kit/core`, `@dnd-kit/sortable`, `lucide-react`
- **Testing & CI/CD:** Vitest, GitHub Actions → GitHub Pages 自動デプロイ

---

## ローカルでの起動・テスト

```bash
npm install
npm run dev      # 開発サーバー起動
npm test         # Vitest ユニットテスト実行
npm run build    # TypeScript 型チェック + 本番ビルド
```
