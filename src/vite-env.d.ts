/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string
  readonly VITE_GRID_DATA_SOURCE?: 'api' | 'json'
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
