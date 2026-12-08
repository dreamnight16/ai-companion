**言語 / Language:** [English](README.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-Hant.md) | [日本語](README.ja.md)

# 夢間 / Yumema

[![Version](https://img.shields.io/badge/version-0.4.1-blue)]()
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Linux%20%7C%20macOS-lightgrey)]()

> 会話、記憶、日々の設定をまとめる静かなデスクトップ空間。

**現在のソースバージョン：v0.4.1** — デスクトップ版とモバイル版は `companion-engine` の公開パッケージ API を直接利用します。

夢間（Yumema）は設定可能な言語モデルを使うデスクトップコンパニオンです。プロフィール、話し方、記憶を設定し、QQ、WeChat、またはアプリ内で会話できます。ウィザードを完了すれば使い始められます。

![夢間デスクトップ会話画面（DNDL 3.0 paper テーマ）](docs/readme/chat.png)

*DNDL 3.0 paper テーマ、1440×900。現在のレンダラービルドから撮影。プロフィールと会話はローカル mock IPC データで、返信はフィクスチャであり実モデルの出力ではありません。*

![夢間デスクトップ会話画面（DNDL 3.0 terminal テーマ）](docs/readme/chat-terminal.png)

*同じシェルの terminal テーマ。テーマ切り替えはトップバーにあります。*

---

## 機能

- **デスクトップアプリ** — macOS / Windows / Linux、インストール可能なビルド、自動更新対応
- **ガイド付きセットアップ** — プロフィール、モデル、接続先を1つのウィザードで設定
- **DNDL 3.0 インターフェース** — Precision Paper シェル：56 px レール、ペルソナ dossier、番号付きメッセージ台帳、共有デザイン言語の 4 つの書体ロール
- **直接チャット** — アプリ内チャット、トークン単位のストリーミング表示、いつでも停止可能
- **失敗が見える** — プロバイダーエラーやブロックされた返信は会話に残り、黙って終了しない
- **QQボット** — QQグループ/個人チャット対応、QRコードでログイン
- **WeChatボット** — WeChat個人/グループチャット対応、アプリ内でDockerサービスをワンクリック起動
- **プロフィール設定** — 年齢、職業、趣味、話し方、生活リズムを設定
- **時間認識** — 朝晩、週末、祝日を把握し、自発的に挨拶
- **記憶スコープ** — 長期記憶を会話スコープごとに保存し、古い事実は時間とともに減衰
- **関係設定** — 初期モードを選び、あとから調整可能
- **安全フィルター** — センシティブな内容をフィルタリング、プライバシー保護
- **テストフィードバック** — 内蔵アンケートで製品の継続的改善を支援

---

## バージョン状況

**v0.4.1** — ソースバージョンです。機能は継続的に改善中です。ご利用後は内蔵アンケートからフィードバックをお寄せください。この番号はストアでリリース済みであることを意味しません。

記憶スコープ API とストリーミングのエラー型は `companion-engine` 側にあります。ビルド時はこれらの変更を含むエンジンに解決される必要があり、本リポジトリは runtime の複製を持ちません。

### エンジン依存（ソースビルド）

`package.json` は引き続き `@sixtdreamnight/companion-engine@^0.5.0` を宣言しています。npm で公開済みの 0.5.0 は、このツリーが使うストリーミングとスコープ付き記憶の API より前のため、`npm install` だけでは互換性のないエンジンが入ります。新しいエンジンが公開されるまでは、隣接ディレクトリでビルドし、インストール済みのコピーを置き換えてください：

```bash
git clone https://github.com/dreamnight16/companion-engine.git ../companion-engine
cd ../companion-engine
npm install
npm run build

cd ../ai-companion
npm install
npm install --no-save ../companion-engine
```

`--no-save` はローカルの checkout を `node_modules` にリンクするだけで、`package.json` と `package-lock.json` は変更しません。npm を使い、pnpm は使わないでください。追跡されているロックファイルは `package-lock.json` です。

---

## クイックスタート

### ダウンロードとインストール

[Releases](https://github.com/dreamnight16/ai-companion/releases) から対応プラットフォームのインストールパッケージをダウンロードしてください：

- **macOS**: `.dmg` インストールイメージ (Apple Silicon / Intel)
- **Windows**: `.exe` NSIS インストーラー (x64 / ARM64)
- **Linux**: `.AppImage` 実行ファイル (x64)

### ソースコードから実行

```bash
# 前提条件：Node.js 20+
git clone https://github.com/dreamnight16/ai-companion.git
cd ai-companion
npm install

# テスト
npm test

# 開発モード
npm run dev

# CLI モード（ターミナルチャット）
npm start --terminal

# CLI セットアップウィザード
npm run setup
```

---

## 技術スタック

| レイヤー | 技術 |
|---|---|
| デスクトップフレームワーク | Electron 41 |
| ビルドツール | electron-vite 5 |
| フロントエンド | React 19 + TypeScript + Tailwind CSS 4 |
| UIコンポーネント | shadcn/ui + Radix UI + lucide-react |
| デザイン言語 | DNDL 3.0（CSS・JS・フォントを同梱） |
| ランタイム | companion-engine（公開パッケージ API） |
| AIトランスポート | Vercel AI SDK (Claude / GPT / DeepSeek) |
| QQアダプター | NapCatQQ (OneBot v11) |
| WeChatアダプター | Gewechat HTTP API |
| 自動更新 | electron-updater + GitHub Releases |
| パッケージング | electron-builder (macOS/Windows/Linux デュアルアーキテクチャ) |

---

## ディレクトリ構造

```
ai-companion/
├── src/
│   ├── core/index.ts        # companion-engine への再エクスポートブリッジ
│   ├── shared/
│   │   ├── ipc-channels.ts  # preload とメインプロセスが共有するチャンネル契約
│   │   └── ipc-schemas.ts   # IPC ペイロードの zod スキーマ
│   ├── adapters/            # QQ / WeChat プロトコルアダプター
│   ├── cli/                 # ターミナルエントリーポイント
│   ├── main/
│   │   ├── index.ts         # ウィンドウ管理、記憶移行、自動更新
│   │   ├── preload.ts       # contextBridge API
│   │   ├── handler-utils.ts # チャンネル登録時の契約ガード
│   │   ├── ipc-handlers.ts  # アプリ、設定、アバター、データのハンドラー
│   │   └── handlers/        # chat と setup のハンドラー
│   └── renderer/            # React レンダラー（pages / components / hooks）
│       ├── styles/          # --d3-* トークンを消費するプロダクトレイアウト
│       └── vendor/dndl3/    # DNDL 3.0 の CSS、JS、フォント
├── mobile/                  # React Native クライアント
│   ├── App.tsx
│   └── src/                 # adapters / hooks / screens / lib
├── data/                    # 実行時データ（プロフィール、会話、記憶）
├── dist/                    # ビルド出力
├── docs/                    # プロジェクトドキュメント
└── resources/               # アプリアイコン
```

---

## ランタイム境界

`src/core/index.ts` は `@sixtdreamnight/companion-engine` の再エクスポートだけを行います。デスクトップ版と `mobile/` は、パイプライン、記憶、プロバイダー構築、安全チェックをこのパッケージから直接呼び出します。本リポジトリは実装を複製していません。

`src/shared/ipc-channels.ts` が唯一のチャンネル契約です。`preload.ts` とメインプロセスの登録がこれを読み、契約外のチャンネルは黙って消えるのではなく登録時に例外になります。

長期記憶は `data/memory/<scope>/` に保存されます。デスクトップ版はローカルプロフィール id をスコープにし、起動時に `migrateLegacyMemory` を1回呼びます。移行はコピーのみで旧グローバルファイルを残すため、スコープディレクトリを削除すれば移行前の状態に戻せます。

`chat:send` は `processMessageStream` を開始し、stream id を返します。メインプロセスは `chat:reply-delta`、`chat:reply-done`、`chat:reply-error` を転送し、`chat:cancel` が現在のストリームを中止します。出力チェックで拒否された断片は送信されず、エラーイベントに安全な代替テキストが入ります。

---

## インターフェースデザイン

デスクトップ UI は DNDL 3.0（Precision Paper）を使います。`src/renderer/vendor/dndl3/` に `dreamnight-design` からそのまま複製した `tokens.css`、`dndl.css`、`js/dndl.js`、共有フォントを置いています。ハッシュは `docs/DNDL-DECISIONS.md` に記録しています。プロダクトスタイルは `src/renderer/styles/product.css` にあり、`var(--d3-*)` のみを消費します。2.0 の `compat.css`、`ym-dndl2.css`、vendor コピーは削除しました。固定層の値は編集しません。フォーカス輪郭は `--d3-focus` を使います。

レイアウトはオブジェクトで決まります。`Profile` はペルソナ dossier、`Message` は連番と署名を持つ台帳行、`MemoryFact` は記憶欄、`ChannelState` は QQ／WeChat の状態ラベルを駆動します。`docs/object-model.md` にプロパティ、関係、アクション、コンポーネント境界をまとめています。デスクトップウィンドウは 1440×900 で開きます。角は直角、余白は 4 の倍数、コントロール高は 28/32/40/48、影は階層の説明にのみ使います。

---

## WeChat 連携（オプション）

夢間ではWeChatを介してAIパートナーとチャットすることができます。[Gewechat](https://github.com/Devo919/Gewechat) サービスをベースとしています：

- **アプリ内ワンクリック起動**：セットアップウィザードまたは設定ページで「Gewechatを起動」をクリックすると、アプリが自動的にDocker環境をチェックしてコンテナを起動します
- **事前に [Docker](https://www.docker.com/) のインストールが必要です**

手動でデプロイする場合：

```bash
docker run -itd -p 2531:2531 -p 2532:2532 --name=gewe gewe
```

WeChatとQQは同時に設定可能で、いつでも設定で有効/無効を切り替えられます。

---

## ドキュメント

- [オブジェクトモデル](docs/object-model.md) — Profile、Session、Message、MemoryFact、ChannelState とコンポーネント境界
- [よくある質問](docs/faq.md) — QQのQRコードログイン、APIキー、NapCatQQ
- [変更履歴](docs/CHANGELOG.md) — バージョン変更記録
- [ロードマップ](docs/ROADMAP.md) — バージョン計画とスケジュール

---

## 重要な注意事項

- **AIの内容は作者の立場を代表するものではありません**。本ソフトウェアは学習・娯楽目的のみです
- **QQはサードパーティプロトコルを使用しています**。アカウント停止のリスクがあるため、サブアカウントの使用をお勧めします
- **AI APIは従量課金制です**。頻繁なチャットは費用が発生します
- **彼女は実際の人間関係を代替できません**。現実世界での社交を大切にしてください
- **プライバシーを保護してください**。身分証明書、銀行カード番号などの機密情報を共有しないでください

## 関連プロジェクト

- [companion-engine](https://github.com/dreamnight16/companion-engine) — 本アプリケーションを動かすコアエンジン

## License

[GPL-3.0](LICENSE)

---

<div align="center">

**Language / 言語**

[**English**](README.md) | [**简体中文**](README.zh-CN.md) | [**繁體中文**](README.zh-Hant.md) | [**日本語**](README.ja.md)

</div>
