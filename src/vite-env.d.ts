/// <reference types="vite/client" />

interface ImportMetaEnv {
  /**
   * Origin of the API, e.g. `https://api.example.com`. Leave unset and the app
   * calls `/api/...` on its own origin — right for local dev (the Vite proxy
   * forwards it) and for any deploy that puts a rewrite in front of the API.
   * Set it when the frontend is hosted apart from the backend, as on Vercel.
   */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
