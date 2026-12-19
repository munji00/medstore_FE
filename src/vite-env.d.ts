/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_SHIPROCKET_ENV?: string;
  readonly VITE_SHIPROCKET_STAGING_SCRIPT_URL?: string;
  readonly VITE_SHIPROCKET_STAGING_CSS_URL?: string;
  readonly VITE_SHIPROCKET_PROD_SCRIPT_URL?: string;
  readonly VITE_SHIPROCKET_PROD_CSS_URL?: string;
  readonly VITE_SHIPROCKET_SCRIPT_URL?: string;
  readonly VITE_SHIPROCKET_CSS_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
