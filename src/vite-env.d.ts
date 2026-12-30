/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CIPHERA2A_TRANSPORT?: string
  readonly VITE_CIPHERA2A_LEDGER?: string
  readonly VITE_CIPHERA2A_PROVIDER?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
