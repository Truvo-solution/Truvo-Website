/// <reference types="astro/client" />

interface ImportMetaEnv {
  /** Legacy client-side form endpoint. Replaced by the server-side contact API in P4. */
  readonly VITE_CONTACT_ENDPOINT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
