// Works out the walkable streets behind the dashboard's map, from the same OpenStreetMap file as render.mjs:
// node streets.mjs map.json src/lib/streets.json src/lib/landmarks.json
import { readFileSync, writeFileSync } from "node:fs";

const [dataFile, out, outPlaces] = process.argv.slice(2);
const els = JSON.parse(readFileSync(dataFile, "utf8")).elements;
// The camera in render.mjs.
const W = 3200, H = 1900, AIM = { lat: 6.5172, lon: 3.3925 }, DIST = 2600, SCALE = 1.36, AIM_Y = 1120;
const rad = Math.PI / 180, MX = 111320 * Math.cos(6.518 * rad), MY = 110574;
const f = [Math.sin(84 * rad), Math.cos(84 * rad)], sp = Math.sin(33 * rad), cp = Math.cos(33 * rad);
const flat = ({ lat, lon }) => {
  const e = (lon - AIM.lon) * MX, n = (lat - AIM.lat) * MY;
  return [e * f[1] - n * f[0], e * f[0] + n * f[1]];
};
const view = ([s, d]) => {
  const k = (SCALE * DIST) / (DIST + d * cp);
  return [Math.round(((W / 2 + s * k) / W) * 10000) / 100, Math.round(((AIM_Y - d * sp * k) / H) * 10000) / 100];
};
const seen = ([s, d]) => { const [x, y] = view([s, d]); return DIST + d * cp > 700 && x > -2 && x < 102 && y > 8 && y < 104; };

const nodes = new Map();
const link = (a, b, m, name) => { nodes.get(a).to.set(b, { m, name, mid: [] }); nodes.get(b).to.set(a, { m, name, mid: [] }); };
for (const e of els) {
  if (e.type !== "way" || !e.geometry || !/^(trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|footway|path|pedestrian)/.test(e.tags?.highway ?? "")) continue;
  let was = null;
  for (const at of e.geometry) {
    const p = flat(at), k = `${at.lat},${at.lon}`;
    if (!seen(p)) { was = null; continue; }
    if (!nodes.has(k)) nodes.set(k, { p, to: new Map() });
    if (was && was !== k) { const q = nodes.get(was).p; link(was, k, Math.hypot(p[0] - q[0], p[1] - q[1]), e.tags.name ?? ""); }
    was = k;
  }
}
// The one network that joins up; bits you can't walk to are dropped.
let main = new Set();
for (const k of nodes.keys()) {
  if (main.has(k)) continue;
  const group = new Set([k]), todo = [k];
  while (todo.length) for (const n of nodes.get(todo.pop()).to.keys()) if (!group.has(n)) { group.add(n); todo.push(n); }
  if (group.size > main.size) main = group;
}
for (const k of nodes.keys()) if (!main.has(k)) nodes.delete(k);
// Bends become part of the street between two corners.
for (const [k, n] of nodes) {
  if (n.to.size !== 2) continue;
  const [[a, ea], [b, eb]] = [...n.to];
  if (ea.name !== eb.name || nodes.get(a).to.has(b) || ea.m + eb.m > 160) continue;
  const mid = [...nodes.get(a).to.get(k).mid, n.p, ...eb.mid], m = ea.m + eb.m;
  nodes.get(a).to.delete(k); nodes.get(b).to.delete(k);
  nodes.get(a).to.set(b, { m, name: ea.name, mid });
  nodes.get(b).to.set(a, { m, name: ea.name, mid: [...mid].reverse() });
  nodes.delete(k);
}
const index = new Map([...nodes.keys()].map((k, i) => [k, i])), names = [""], ways = [];
for (const [k, n] of nodes) for (const [j, e] of n.to) {
  if (index.get(k) >= index.get(j)) continue;
  if (!names.includes(e.name)) names.push(e.name);
  ways.push([index.get(k), index.get(j), Math.round(e.m), names.indexOf(e.name), ...e.mid.flatMap(view)]);
}
writeFileSync(out, JSON.stringify({ names, corners: [...nodes.values()].map((n) => view(n.p)), ways }));
console.log(nodes.size, "corners", ways.length, "ways", names.length, "names");

// Named buildings you can tap. OpenStreetMap's names are tidied; the kind says what goes on there.
const PLACES = {
  "Multipurpose Hall": ["Multipurpose Hall", "Sport and events"], "ALiyu Makama Bida Hostel": ["Aliyu Makama Bida Hall", "Hall of residence"],
  "Centre for Information Technology and Systems, University of Lagos": ["CITS", "Computer centre"], "Access Bank": ["Access Bank", "Bank"],
  "Chapel of Christ Our Light": ["Chapel of Christ Our Light", "Chapel"], "Dept. of Mass Communication": ["Mass Communication", "Department"],
  "University of Lagos Bookshop": ["University Bookshop", "Shop"], "Guest House": ["Guest House", "Rooms"], "Faculty of Science Hall": ["Faculty of Science", "Faculty"],
  "Shopping Complex": ["Shopping Complex", "Shops"], "Swimming Pool Facility": ["Swimming pool", "Sport"], "Amphi Theatre": ["Amphitheatre", "Events"],
  "Main Auditorium": ["Main Auditorium", "Events"], GTbank: ["GTBank", "Bank"], "Queen Amina hall": ["Queen Amina Hall", "Hall of residence"],
  "University of Lagos Cricket Oval": ["Cricket Oval", "Sport"], "Unilag Pharmacy": ["UNILAG Pharmacy", "Pharmacy"], "Unilag Islamic Center": ["Islamic Centre", "Mosque"],
  "faculty of Arts": ["Faculty of Arts", "Faculty"],
};
const found = new Map();
for (const e of els) {
  const [name, kind] = PLACES[e.tags?.name] ?? [];
  if (!name || !e.geometry || found.has(name)) continue;
  const g = e.geometry.map(flat), mid = [0, 1].map((i) => g.reduce((t, p) => t + p[i], 0) / g.length), at = view(mid);
  if (seen(mid)) found.set(name, { id: name.toLowerCase().replace(/[^a-z]+/g, "-"), name, kind, at });
}
writeFileSync(outPlaces, JSON.stringify([...found.values()]));
console.log(found.size, "places");
