/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DATA_SOURCE?: 'mock' | 'comicvine';
  readonly VITE_COMICVINE_PROXY_URL?: string;
  readonly VITE_USE_COVER_IMAGES?: 'true' | 'false';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
