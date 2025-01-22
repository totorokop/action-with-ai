## 本プロジェクトのコードの書き方

コードを記述するときは、可能な限り TypeScript の型としてそのコメントとして仕様を表現します。

## コード追加方法とその確認

- class より純粋関数を優先してください。
- ユニットテストは Vitest の InSource Testing でテストを書いてください

```ts
// in-source test suites
if (import.meta.vitest) {
  const { it, expect } = import.meta.vitest
  it('add', () => {
    expect(add()).toBe(0)
    expect(add(1)).toBe(1)
    expect(add(1, 2, 3)).toBe(6)
  })
}
```

何かを書き換えるときに、その検証に型チェックとユニットテストを実行して正しいか確認してください。

```bash
npm typecheck # TypeScript による型チェック。
npm test # vitest によるユニットテスト
```

- 仕様を変更するときは docs/overview.md に現在の仕様を記述してください。
- Single Source of Truth を意識してください。可能限りソースコード中のコメントとして仕様を記述し、そこで記述できない振る舞いを

## ブラウザテストの方法

http://localhost:5173 で vite dev server が起動しています。