# Action with AI

ゲームエンジンを使用したReactアプリケーション

## 必要要件

- Node.js (v18以上推奨)
- pnpm

## セットアップ

```bash
# 依存関係のインストール
pnpm install
```

## 開発用コマンド

```bash
# 開発サーバーの起動
pnpm dev

# ビルド
pnpm build

# ビルドしたアプリケーションのプレビュー
pnpm preview

# テストの実行
pnpm test

# 型チェック
pnpm typecheck

# リント
pnpm lint
```

## プロジェクト構成

```
src/
├── game/          # ゲームエンジン関連のコード
│   └── core/      # コアロジック（衝突判定、戦闘、移動など）
├── renderer/      # Reactコンポーネント
└── types/         # 型定義
```

## 技術スタック

- React
- TypeScript
- Vite
- Vitest (テストフレームワーク)

## コミット

コミットする前に、以下のチェックを実行することを推奨します：

```bash
# 型チェックとテストを実行
pnpm typecheck && pnpm test

# リントチェック
pnpm lint
```

すべてのチェックが通過したら、コミットしてください：

```bash
git add .
git commit -m "コミットメッセージ"
