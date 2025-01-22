interface ImportMetaEnv {
  readonly VITE_APP_TITLE: string;
  // ここに他の環境変数を追加
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
  readonly vitest: typeof import("vitest");
}
