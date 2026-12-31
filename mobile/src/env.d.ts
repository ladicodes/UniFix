// The website's code is checked along with the app's, and it reads its settings from Vite.
interface ImportMeta {
  readonly env: { readonly VITE_API_URL?: string };
}
