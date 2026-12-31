// Renders the campus model behind the home page from OpenStreetMap data, and works out where the pins and
// street routes land on it. See README.md for how to run it.
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

const [dataFile, puppeteerFile, threeDir, chrome, outImages, outJson, only, passes = "40"] = process.argv.slice(2);
const puppeteer = (await import(pathToFileURL(puppeteerFile).href)).default;
const els = JSON.parse(readFileSync(dataFile, "utf8")).elements;

// ---- Camera: above Yaba, looking east over the campus to the lagoon.
const W = 3200, H = 1900;
const AIM = { lat: 6.5172, lon: 3.3925 };
const BEARING = 84, PITCH = 33, DIST = 2600, SCALE = 1.36; // px per metre at AIM
const AIM_Y = 1120;
const rad = Math.PI / 180, MX = 111320 * Math.cos(6.518 * rad), MY = 110574;
const f = [Math.sin(BEARING * rad), Math.cos(BEARING * rad)], sp = Math.sin(PITCH * rad), cp = Math.cos(PITCH * rad);
const flat = ({ lat, lon }) => {
  const e = (lon - AIM.lon) * MX, n = (lat - AIM.lat) * MY;
  return [e * f[1] - n * f[0], e * f[0] + n * f[1]]; // [right, forward]
};
const view = ([s, d], z = 0) => {
  const depth = DIST + d * cp - z * sp, k = (SCALE * DIST) / depth;
  return [W / 2 + s * k, AIM_Y - (d * sp + z * cp) * k];
};

// ---- Sort the data
const ROAD = { motorway: 22, trunk: 20, primary: 16, secondary: 13, tertiary: 11, unclassified: 8, residential: 7, living_street: 6, service: 5, trunk_link: 10, primary_link: 9, secondary_link: 9, tertiary_link: 8 };
const seeded = (n) => ((Math.sin(n * 12.9898) * 43758.5453) % 1 + 1) % 1;
const campus = els.find((e) => e.tags?.name === "University of Lagos" && e.tags.amenity === "university").geometry.map(flat);
const inside = ([x, y], ring) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
};
const area = (r) => Math.abs(r.reduce((t, [x, y], i) => t + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * y, 0) / 2);
const buildings = [], roads = [], greens = [], wet = [];
for (const e of els) {
  const t = e.tags ?? {};
  if (e.type !== "way" || !e.geometry) continue;
  const g = e.geometry.map(flat);
  if (t.building) {
    g.pop();
    if (g.length < 3) continue;
    const size = area(g), uni = inside(g[0], campus);
    const floors = +t["building:levels"] || (/high rise/i.test(t.name ?? "") ? 11 : /senate/i.test(t.name ?? "") ? 12 : uni ? (size > 350 ? 3 + Math.floor(seeded(e.id) * 3) : 2) : 1 + Math.floor(seeded(e.id) * 3));
    buildings.push({ g, h: floors * 3.3 + 0.4, uni, far: Math.max(...g.map((p) => p[1])) });
  } else if (ROAD[t.highway]) roads.push({ g, w: ROAD[t.highway], kind: t.highway, name: t.name, bridge: !!t.bridge, ids: e.nodes });
  else if (t.natural === "wetland") wet.push(g);
  else if (t.leisure === "pitch" || t.leisure === "park" || t.natural === "wood") greens.push(g);
}
buildings.sort((a, b) => b.far - a.far);

// The lagoon's edge comes in pieces. Join them, keep the stretch in view, and close it far out east.
const lagoon = els.find((e) => e.type === "relation" && e.tags?.natural === "water");
const key = (p) => `${p.lat},${p.lon}`;
const bits = lagoon.members.filter((m) => m.role === "outer" && m.geometry).map((m) => m.geometry.filter(Boolean));
const rings = [];
while (bits.length) {
  let ring = bits.pop(), grew = true;
  while (grew && key(ring[0]) !== key(ring.at(-1))) {
    grew = false;
    for (let i = 0; i < bits.length; i++) {
      const b = bits[i], end = key(ring.at(-1));
      if (key(b[0]) === end || key(b.at(-1)) === end) {
        ring = ring.concat((key(b[0]) === end ? b : [...b].reverse()).slice(1));
        bits.splice(i, 1);
        grew = true;
        break;
      }
    }
  }
  rings.push(ring.map(flat));
}

// ---- Routes along real streets
const nodes = new Map();
const id = ([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`;
for (const r of roads.filter((r) => !/motorway/.test(r.kind)))
  for (let i = 0; i < r.g.length; i++) {
    const k = id(r.g[i]);
    if (!nodes.has(k)) nodes.set(k, { p: r.g[i], to: [] });
    if (i) {
      const j = id(r.g[i - 1]), len = Math.hypot(r.g[i][0] - r.g[i - 1][0], r.g[i][1] - r.g[i - 1][1]);
      nodes.get(k).to.push([j, len]);
      nodes.get(j).to.push([k, len]);
    }
  }
const nearest = (p, among) => [...among].reduce((a, k) => (Math.hypot(nodes.get(k).p[0] - p[0], nodes.get(k).p[1] - p[1]) < Math.hypot(nodes.get(a).p[0] - p[0], nodes.get(a).p[1] - p[1]) ? k : a));
const reach = (start) => {
  const dist = new Map([[start, 0]]), back = new Map(), todo = new Set([start]);
  while (todo.size) {
    const k = [...todo].reduce((a, b) => (dist.get(b) < dist.get(a) ? b : a));
    todo.delete(k);
    for (const [n, len] of nodes.get(k).to)
      if (dist.get(k) + len < (dist.get(n) ?? Infinity)) {
        dist.set(n, dist.get(k) + len);
        back.set(n, k);
        todo.add(n);
      }
  }
  return { dist, back };
};
// The middle of a named street, or the building itself. Where each person starts from is made up.
const middle = (name) => {
  const ps = roads.filter((r) => r.name === name).flatMap((r) => r.g);
  if (!ps.length) throw new Error(`No street called ${name}`);
  const c = [0, 1].map((i) => ps.reduce((t, p) => t + p[i], 0) / ps.length);
  return ps.reduce((a, p) => (Math.hypot(p[0] - c[0], p[1] - c[1]) < Math.hypot(a[0] - c[0], a[1] - c[1]) ? p : a));
};
const pct = ([x, y]) => [+((x / W) * 100).toFixed(2), +((y / H) * 100).toFixed(2)];
const CLOSE = 0.42; // how much of the picture's width a close-up covers
const stops = JSON.parse(readFileSync(new URL("./places.json", import.meta.url), "utf8")).map((p) => {
  const spot = p.street ? middle(p.street) : flat(p.at);
  // Only streets that reach the place count, so the route always arrives.
  let start = nearest(spot, nodes.keys()), found = reach(start);
  if (found.dist.size < nodes.size / 2) {
    const main = reach(nearest(flat(AIM), nodes.keys())).dist;
    start = nearest(spot, main.keys());
    found = reach(start);
  }
  let k = nearest(flat(p.from), found.dist.keys());
  const metres = Math.round(found.dist.get(k)), path = [];
  for (; k; k = found.back.get(k)) path.push(pct(view(nodes.get(k).p)));
  const at = pct(view(spot, p.street ? 0 : 14));
  const box = [Math.min(Math.max(at[0] - CLOSE * 50, 0), 100 - CLOSE * 100), Math.min(Math.max(at[1] - CLOSE * 50, 0), 100 - CLOSE * 100)];
  console.log(p.name, at, `${metres}m`, path.length);
  return { id: p.id, name: p.name, pro: p.pro, at, box, path };
});
writeFileSync(outJson, JSON.stringify({ width: W, height: H, close: CLOSE, stops }));

// ---- Render. model.js builds and lights the scene; this only hands it the data and saves what comes back.
const near = (g) => g.some((p) => { const depth = DIST + p[1] * cp, [x, y] = view(p); return depth > DIST * 0.25 && x > -500 && x < W + 500 && y > -200 && y < H + 700; });
const round = (g) => g.map((p) => p.map((n) => +n.toFixed(2)));
const scene = {
  W, H, DIST, PITCH, AIM_Y, FOCAL: SCALE * DIST,
  buildings: buildings.filter((b) => near(b.g)).map((b) => ({ g: round(b.g), h: +b.h.toFixed(1), uni: b.uni })),
  roads: roads.filter((r) => near(r.g)).map((r) => ({ g: round(r.g), w: r.w, bridge: r.bridge, big: /motorway|trunk|primary|secondary|tertiary/.test(r.kind) })),
  greens: greens.filter(near).map(round),
  wet: wet.filter(near).map(round),
  campus: round(campus),
  water: rings.filter((r) => r.length > 2).map((r) => round(r.map(([s, d]) => [s, Math.max(-3000, Math.min(d, 12000))]))),
};
const files = { "/scene.json": JSON.stringify(scene), "/model.js": readFileSync(new URL("./model.js", import.meta.url)), "/": `<!doctype html><script type="importmap">{"imports":{"three":"/three.module.js"}}</script><script type="module" src="/model.js"></script>` };
const server = createServer((q, a) => {
  const body = files[q.url] ?? (/^\/three\.[a-z.]+$/.test(q.url) ? readFileSync(threeDir + q.url) : null);
  a.writeHead(body ? 200 : 404, { "content-type": q.url === "/" ? "text/html" : q.url.endsWith("json") ? "application/json" : "text/javascript" }).end(body ?? "");
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const b = await puppeteer.launch({ executablePath: chrome, protocolTimeout: 600000, args: ["--no-sandbox", "--ignore-gpu-blocklist", "--use-angle=gl-egl"] });
const page = await b.newPage();
page.on("console", (m) => console.log(m.text()));
page.on("pageerror", (e) => console.log(String(e)));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction("window.shoot", { timeout: 60000 });
const K = 2.1;
const shots = [{ id: "campus", x: 0, y: 0, w: W, h: H, k: 1 }, ...stops.map((s) => ({ id: s.id, x: (s.box[0] / 100) * W, y: (s.box[1] / 100) * H, w: W * CLOSE, h: H * CLOSE, k: K }))];
for (const shot of shots.filter((s) => !only || only === "all" || only.split(",").includes(s.id))) {
  const t = Date.now();
  const url = await page.evaluate((s, n) => window.shoot(s, n), shot, +passes);
  writeFileSync(`${outImages}/${shot.id}.png`, Buffer.from(url.split(",")[1], "base64"));
  console.log(shot.id, `${((Date.now() - t) / 1000).toFixed(1)}s`);
}
await b.close();
server.close();
