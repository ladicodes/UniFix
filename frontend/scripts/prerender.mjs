// Last step of `npm run build`: writes every page out as finished HTML in dist/.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

process.env.NODE_ENV = "production";
const root = join(import.meta.dirname, "..");
const { PATHS, render, titleOf } = await import(join(root, "dist-ssr/entry-server.js"));
const shell = await readFile(join(root, "dist/index.html"), "utf8");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

for (const path of [...PATHS, "/404"]) {
  let body = await render(path);
  // React puts its preload tags first; they belong in <head>.
  const head = body.match(/^(?:<link[^>]*>)+/)?.[0] ?? "";
  body = body.slice(head.length);
  const html = shell
    .replace(/<title>.*?<\/title>/, () => `<title>${esc(titleOf(path))}</title>`)
    .replace("<!--head-->", () => head)
    .replace("<!--app-->", () => body);
  const file = join(root, "dist", path === "/404" ? "404.html" : join(path, "index.html"));
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}
await rm(join(root, "dist-ssr"), { recursive: true });
console.log(`${PATHS.length + 1} pages written to dist/`);
