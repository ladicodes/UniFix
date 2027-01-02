// Renders the hostel room on the home page, the shelf behind sign in and sign up, and the noticeboard jobs are posted on. See README.md.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [puppeteerFile, chrome, out, only = "all", passes = "150", size = "1"] = process.argv.slice(2);
const puppeteer = (await import(pathToFileURL(puppeteerFile).href)).default;
const root = join(import.meta.dirname, "../..");
const three = join(root, "node_modules/three");
const W = 2400, H = 1700;

// One for each trade: what the camera looks at, how much of the picture's width it takes in, and where the pin sits.
const SPOTS = {
  "phone-repair": { look: [262, 90, 48], wide: 0.14, pin: [264, 104, 48] },
  "laptop-repair": { look: [186, 92, 36], wide: 0.2, pin: [186, 108, 36] },
  electrician: { look: [10, 218, 228], wide: 0.28, pin: [8, 238, 226] },
  plumber: { look: [30, 80, 60], wide: 0.26, pin: [22, 106, 66] },
  laundry: { look: [322, 32, 268], wide: 0.24, pin: [322, 66, 262] },
  tailor: { look: [5, 174, 134], wide: 0.2, pin: [5, 190, 134] },
  cleaner: { look: [206, 14, 244], wide: 0.27, pin: [186, 4, 238] },
  carpenter: { look: [384, 104, 66], wide: 0.42, pin: [400, 178, 66] },
  "ac-technician": { look: [216, 222, 20], wide: 0.25, pin: [216, 238, 24] },
  generator: { look: [502, 20, 78], wide: 0.27, pin: [502, 50, 74] },
};
/** The loops on the shelf: what each is centred on, its size in px, and how many frames at 24 a second. */
const LOOPS = {
  fan: { look: [134, 252, 30], w: 330, h: 400, frames: 24 },
  blender: { look: [135, 166, 26], w: 250, h: 330, frames: 24 },
  kettle: { look: [-42, 174, 26], w: 310, h: 440, frames: 40 },
  iron: { look: [-112, 158, 30], w: 420, h: 290, frames: 48 },
  radio: { look: [-118, 236, 32], w: 340, h: 230, frames: 60 },
  microwave: { look: [-34, 237, 40], w: 370, h: 230, frames: 72 },
  phone: { look: [22, 153, 27], w: 170, h: 160, frames: 48 },
  sewing: { look: [142, 92, 30], w: 470, h: 370, frames: 24 },
};
/** The television's screen, corner by corner. The page draws what's on it. */
const SCREEN = [[-68, 120.9, 23.1], [24, 120.9, 23.1], [24, 69.9, 23.1], [-68, 69.9, 23.1]];
/** The loops in the room: the part of the picture each covers [x, y, w, h], what it's centred on, how sharp, how many frames, and how much further to look for things that show or cast a shadow. */
const ROOM = {
  wall: { box: [375, 285, 515, 340], look: [6, 212, 200], k: 2, frames: 72 },
  ac: { box: [1190, 290, 450, 460], look: [200, 190, 12], k: 2, frames: 72 },
  desk: { box: [1235, 640, 355, 250], look: [225, 88, 40], k: 3, frames: 60 },
  door: { box: [1570, 570, 390, 690], look: [380, 95, 50], k: 1.2, frames: 84 },
  tap: { box: [845, 545, 290, 400], look: [32, 60, 62], k: 2, frames: 36, more: 140 },
  spill: { box: [775, 830, 320, 465], look: [215, 45, 245], k: 1.9, frames: 84, more: 170 },
  basket: { box: [1040, 1050, 320, 385], look: [324, 40, 268], k: 2, frames: 72, more: 140 },
  engine: { box: [1740, 960, 510, 510], look: [500, 30, 74], k: 1.8, frames: 84, more: 200 },
};

const server = createServer((q, a) => {
  const file = /^\/(kit|room|shelf|board|counter)\.js$/.test(q.url) ? join(import.meta.dirname, q.url) : q.url.startsWith("/addons/") ? join(three, "examples/jsm", q.url.slice(8)) : /^\/three\.[a-z.]+$/.test(q.url) ? join(three, "build", q.url) : null;
  a.writeHead(file || /^\/(\?\w+)?$/.test(q.url) ? 200 : 404, { "content-type": file ? "text/javascript" : "text/html" });
  a.end(file ? readFileSync(file) : `<!doctype html><script type="importmap">{"imports":{"three":"/three.module.js"}}</script><script type="module" src="/${{ things: "counter", home: "counter" }[q.url.slice(2)] || q.url.slice(2) || "room"}.js"></script>`);
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const b = await puppeteer.launch({ timeout: 120000, executablePath: chrome, protocolTimeout: 600000, args: ["--no-sandbox", "--ignore-gpu-blocklist", "--use-angle=gl-egl"] });
const page = await b.newPage();
page.setDefaultNavigationTimeout(120000);
page.on("console", (m) => /error|warn/.test(m.type()) && console.log(m.text().slice(0, 300)));
page.on("pageerror", (e) => console.log(String(e)));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction("window.shoot", { timeout: 120000 });
const save = async (shot) => {
  const t = Date.now();
  const url = await page.evaluate((s, n) => window.shoot(s, n), shot, +passes);
  writeFileSync(join(out, `${shot.id}.png`), Buffer.from(url.split(",")[1], "base64"));
  console.log(shot.id, `${((Date.now() - t) / 1000).toFixed(1)}s`);
};
const where = (p) => page.evaluate((p) => window.where(p), p);
const spots = {};
for (const [id, s] of Object.entries(SPOTS)) {
  const [x, y] = await where(s.look), w = s.wide * 100;
  spots[id] = { box: [+(x - w / 2).toFixed(2), +(y - w / 2).toFixed(2), +w.toFixed(2)], pin: await where(s.pin) };
}
const live = Object.fromEntries(Object.entries(ROOM).map(([id, { box: [x, y, w, h] }]) => [id, [x / W, y / H, w / W, h / H].map((n) => +(n * 100).toFixed(3))]));
writeFileSync(join(root, "src/components/home/room.json"), JSON.stringify({ width: W, height: H, spots, live }));

// Close-ups have the same proportions as the whole picture, and are 1500px wide.
const shots = [{ id: "room", x: 0, y: 0, w: W, h: H, k: +size }, ...Object.entries(spots).map(([id, { box: [x, y, w] }]) => ({ id, x: (x / 100) * W, y: (y / 100) * H, w: (w / 100) * W, h: (w / 100) * H, k: 1500 / ((w / 100) * W) }))];
for (const shot of shots) if (only === "all" || only.split(",").includes(shot.id)) await save(shot);
/** Every frame of one loop, saved as a folder of pictures. */
const film = async (id, { frames, look, still }, box, reach) => {
  const t = Date.now(), list = still ? [0, 0.12, 0.4, 0.7].map((f) => Math.floor(f * frames)) : [...Array(frames).keys()];
  mkdirSync(join(out, id), { recursive: true });
  for (const i of list) {
    const url = await page.evaluate((s, n) => window.shoot(s, n), { ...box, near: [...look, reach], move: id, t: i / frames, shutter: 0.6 / frames }, Math.min(+passes, 48));
    writeFileSync(join(out, id, `${String(i).padStart(3, "0")}.png`), Buffer.from(url.split(",")[1], "base64"));
  }
  console.log(id, list.length, `${((Date.now() - t) / 1000).toFixed(1)}s`);
};
for (const [id, l] of Object.entries(ROOM)) {
  if (!["all", "loops"].includes(only) && !only.split(",").includes(id)) continue;
  const [x, y, w, h] = l.box;
  await film(id, { ...l, still: process.env.TASTE }, { x, y, w, h, k: l.k * +size }, Math.hypot(w, h) / 5.9 + 45 + (l.more ?? 0));
}
for (const [id, w, h] of [["shelf", 1800, 1700], ["board", 2400, 1500], ["counter", 3840, 960], ["home", 3840, 960]]) {
  if (only !== "all" && !only.split(",").includes(id)) continue;
  await page.goto(`http://127.0.0.1:${server.address().port}/?${id}`);
  await page.waitForFunction("window.shoot", { timeout: 120000 });
  await save({ id, x: 0, y: 0, w, h, k: +size });
}
if (only === "all" || only === "things" || only.startsWith("thing-")) {
  await page.goto(`http://127.0.0.1:${server.address().port}/?things`);
  await page.waitForFunction("window.things", { timeout: 120000 });
  for (const id of await page.evaluate(() => window.things)) {
    if (only.startsWith("thing-") && !only.split(",").includes(`thing-${id}`)) continue;
    await page.evaluate((id) => window.only(id), id);
    await save({ id: `thing-${id}`, x: 0, y: 0, w: 900, h: 900, k: 0.8 * +size });
  }
  // The ones that move, as see-through loops
  for (const id of await page.evaluate(() => window.moves)) {
    if (only.startsWith("thing-") && !only.split(",").includes(`thing-${id}`)) continue;
    await page.evaluate((id) => window.only(id), id);
    // The vault's door goes one way, so its last frame is the end and not the start again.
    const once = id === "vault-door", n = process.env.TASTE ? 3 : once ? 20 : id === "electrician-fixed" ? 12 : 48;
    mkdirSync(join(out, `move-${id}`), { recursive: true });
    for (let i = 0; i < n; i++) {
      const url = await page.evaluate((s, p) => window.shoot(s, p), { x: 0, y: 0, w: 900, h: 900, k: (once ? 0.6 : 0.5) * +size, move: id, t: i / (once ? n - 1 : n), shutter: 0.6 / n }, Math.min(+passes, 24));
      writeFileSync(join(out, `move-${id}`, `${String(i).padStart(3, "0")}.png`), Buffer.from(url.split(",")[1], "base64"));
    }
    if (once) await save({ id: "thing-vault-open", x: 0, y: 0, w: 900, h: 900, k: 0.8 * +size, move: id, t: 1, shutter: 0 });
    console.log(`move-${id}`, n);
  }
}
const loops = Object.keys(LOOPS).filter((id) => only === "all" || only.split(",").some((o) => o === id || o === "loops"));
if (loops.length) {
  await page.goto(`http://127.0.0.1:${server.address().port}/?shelf`);
  await page.waitForFunction("window.ready", { timeout: 120000 });
  const [SW, SH] = [1800, 1700], boxes = {};
  for (const [id, { look, w, h }] of Object.entries(LOOPS)) {
    const [x, y] = await where(look);
    boxes[id] = { x: Math.round((x / 100) * SW - w / 2), y: Math.round((y / 100) * SH - h / 2), w, h };
  }
  const pct = ({ x, y, w, h }) => [x / SW, y / SH, w / SW, h / SH].map((n) => +(n * 100).toFixed(3));
  writeFileSync(join(root, "src/components/account/shelf.json"), JSON.stringify({ loops: Object.fromEntries(Object.entries(boxes).map(([id, b]) => [id, pct(b)])), screen: await Promise.all(SCREEN.map(where)) }));
  for (const id of loops) await film(id, LOOPS[id], { ...boxes[id], k: 1 }, Math.hypot(LOOPS[id].w, LOOPS[id].h) / 10.4 + 45);
}
await b.close();
server.close();
