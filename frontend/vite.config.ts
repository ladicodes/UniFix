import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/** Makes `npm start` answer like a static host: /jobs gives dist/jobs/index.html, unknown pages give 404.html. */
const staticPages: Plugin = {
  name: "static-pages",
  configurePreviewServer(server) {
    const dist = join(import.meta.dirname, "dist");
    server.middlewares.use(async (req, res, next) => {
      const path = new URL(req.url ?? "/", "http://x").pathname.replace(/\/$/, "");
      if (/\.\w+$/.test(path) || path.startsWith("/@") || path.includes("..")) return next();
      const file = join(dist, path, "index.html");
      const found = existsSync(file);
      res.statusCode = found ? 200 : 404;
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(await readFile(found ? file : join(dist, "404.html")));
    });
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), staticPages],
  resolve: { alias: { "@": join(import.meta.dirname, "src") } },
  // Port 3000 is the one the backend allows. `host` lets phones on the same network open the site.
  server: { host: true, port: 3000, strictPort: true, allowedHosts: [".local"] },
  preview: { port: 3000, strictPort: true },
  ssr: { noExternal: ["gsap", "@gsap/react"] },
});
