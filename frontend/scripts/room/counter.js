// The dashboard: a workshop counter, and one thing for each trade to stand on it. The things are shot one at a time on nothing.
// About 100 units wide each. The counter's top is y=0 and its front edge z=46.
import * as T from "three";
import { RoundedBoxGeometry } from "/addons/geometries/RoundedBoxGeometry.js";
import { scene, rnd, mat, put, box, rod, pipe, lathe, group, paint, crumple, wood, woodDark, woodPale, chrome, steel, white, black, ceramic, face, slab, open } from "/kit.js";

const alone = location.search === "?things";
/** The same counter in a customer's own room: no tools, just the things people keep on a wall. */
const home = location.search === "?home";
const [W, H] = alone ? [900, 900] : [3840, 960];
const aim = alone ? new T.Vector3(0, 46, 0) : new T.Vector3(0, 43, 0);
const tall = alone ? 128 : 150;
const eye = new T.PerspectiveCamera((Math.atan(tall / 2 / 1500) * 360) / Math.PI, W / H, 100, 4000);
eye.position.copy(aim).add(new T.Vector3(0, 0.2, 1).normalize().multiplyScalar(1500));
eye.lookAt(aim);
const blue = mat("#2f54eb", { roughness: 0.35 });
const navy = mat("#22356f", { roughness: 0.4 });
const red = mat("#d9785c", { roughness: 0.6 });
const yellow = mat("#e8b04a", { roughness: 0.45 });
const things = {};
const TAU = Math.PI * 2;
/** How some of them move. Every loop runs from 0 to 1 and ends where it began. */
const moves = {};
const wave = (t, n = 1, at = 0) => Math.sin((t * n + at) * TAU);
/** Built twice: as it came in, and as it goes home. */
const thing = (id, f) => { for (const ok of [false, true]) { const key = ok ? `${id}-fixed` : id, g = group(0, 0, 0); g.visible = false; things[key] = g; f(g, ok, key); } };
/** Copies of a screen with slices knocked sideways, the way a dying one does it. */
const broken = (map, n) => Array.from({ length: n }, (_, k) => paint(map.image.width, map.image.height, (x, w, h) => {
  const any = (i) => Math.abs(Math.sin((k + 1) * 91.7 + i * 47.3) * 9999) % 1;
  x.drawImage(map.image, 0, 0);
  for (let i = 0; i < 9; i++) { const [y, tall] = [any(i) * h, (0.02 + any(i + 20) * 0.1) * h]; x.drawImage(map.image, 0, y, w, tall, (any(i + 40) - 0.5) * w * 0.3, y, w, tall); }
  x.globalAlpha = 0.75;
  for (let i = 0; i < 4; i++) { x.fillStyle = ["#49ffd0", "#ff4fa3", "#ffffff", "#0b0f20"][i]; x.fillRect(0, any(i + 60) * h, w, (0.004 + any(i + 80) * 0.02) * h); }
}));
const glitch = (key, m, bursts) => { const [good, bad] = [m.map, broken(m.map, 6)]; moves[key] = (t) => { t %= 1; const i = bursts.findIndex(([a, b]) => t > a && t < b); m.map = i < 0 ? good : bad[(Math.floor((t - bursts[i][0]) * 24) + i) % 6]; m.color.setScalar(t > 0.9 && t < 0.93 ? 0.1 : 1); }; };

if (alone) {
  const glowing = (map) => new T.MeshBasicMaterial({ map });
  thing("phone-repair", (g, ok, key) => {
    const p = group(0, 3, 6, -0.24, g);
    p.rotation.order = "YXZ"; p.rotation.x = -0.24;
    box(44, 88, 5, 0, 0, 0, mat("#15181f", { metalness: 0.5, roughness: 0.25, envMapIntensity: 3 }), 2.4, p).geometry = new RoundedBoxGeometry(44, 88, 5, 8, 2.4);
    const glass = paint(720, 1500, (x) => {
      const f = x.createLinearGradient(0, 0, 500, 1500); f.addColorStop(0, "#5f86ff"); f.addColorStop(1, "#142769"); x.fillStyle = f; x.fillRect(0, 0, 720, 1500);
      x.fillStyle = "white"; x.textAlign = "center"; x.font = "300 190px sans-serif"; x.fillText("14:20", 360, 340); x.font = "400 44px sans-serif"; x.fillText(ok ? "Battery 86%" : "Battery 3%", 360, 420);
      if (ok) { x.fillStyle = "rgb(255 255 255 / .16)"; x.beginPath(); x.roundRect(60, 1130, 600, 190, 44); x.fill(); x.fillStyle = "white"; x.textAlign = "left"; x.font = "500 46px sans-serif"; x.fillText("Repair finished", 110, 1210); x.font = "400 42px sans-serif"; x.fillText("Try the touch in every corner.", 110, 1270); return; }
      const [cx, cy] = [500, 960], arms = Array.from({ length: 23 }, (_, i) => (i / 23) * 6.283 + rnd() * 0.22), at = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
      for (let ring = 0; ring < 6; ring++) { const r = 34 * 1.75 ** ring; arms.forEach((a, i) => { if (rnd() < 0.25) return; x.fillStyle = `rgb(255 255 255 / ${0.03 + rnd() * 0.2})`; x.beginPath(); x.moveTo(...at(a, r * (0.8 + rnd() * 0.3))); x.lineTo(...at(arms[(i + 1) % 23], r * (0.8 + rnd() * 0.3))); x.lineTo(...at(arms[(i + 1) % 23], r * 1.7)); x.fill(); x.strokeStyle = `rgb(255 255 255 / ${0.4 + rnd() * 0.5})`; x.lineWidth = 1 + rnd() * 2; x.stroke(); }); }
      for (const a of arms) { x.strokeStyle = "rgb(255 255 255 / .92)"; x.lineWidth = 1.5 + rnd() * 3; x.beginPath(); x.moveTo(cx, cy); const end = 300 + rnd() * 1000; for (let r = 60; r < end; r += 90) x.lineTo(...at(a + (rnd() - 0.5) * 0.09, r)); x.stroke(); }
      x.fillStyle = "#04060c"; x.beginPath(); x.arc(cx, cy, 24, 0, 7); x.fill();
    });
    const lit = glowing(glass); put(new T.PlaneGeometry(40.5, 84), lit, 0, 44, 2.56, p).castShadow = false;
    if (!ok) glitch(key, lit, [[0.05, 0.16], [0.4, 0.5], [0.72, 0.8]]);
    for (const x of [-15, 15]) { const b = group(x, 0, 6, -0.24, g); box(6, 3, 34, 0, 0, 0, woodPale, 0.8, b); box(6, 7, 4, 0, 0, 9, woodPale, 0.8, b); box(6, 34, 4, 0, 0, -13, woodPale, 0.8, b).rotation.x = -0.3; }
    // The tray its screws are kept in
    lathe([[0, 0], [11, 0], [13, 3], [12, 3], [10.4, 1], [0, 1]], steel, 42, 0, 20, g);
    for (let i = 0; i < 9; i++) { const s = rod(0.6, 3.4, 42 + (rnd() - 0.5) * 13, 1, 20 + (rnd() - 0.5) * 13, chrome, g); s.rotation.set(1.4, rnd() * 6, rnd()); }
  });
  thing("laptop-repair", (g, ok, key) => {
    const l = group(0, 0, 4, 0.2, g), alu = mat("#b9bec8", { metalness: 0.65, roughness: 0.42, envMapIntensity: 3 });
    box(104, 4.4, 70, 0, 0, 0, alu, 2, l);
    const keys = paint(1000, 420, (x) => { x.fillStyle = "#b4b9c3"; x.fillRect(0, 0, 1000, 420); for (let r = 0; r < 5; r++) for (let k = 0; k < 13; k++) { const space = r === 4 && k > 3 && k < 9; x.fillStyle = "#1c1f27"; x.beginPath(); x.roundRect(space ? 316 : 14 + k * 75.6, 12 + r * 80, space ? 364 : 64, 68, 9); x.fill(); } });
    put(new T.PlaneGeometry(90, 36).rotateX(-Math.PI / 2), mat("#ffffff", { map: keys }), 0, 4.5, -9, l).castShadow = false;
    box(30, 0.3, 16, 0, 4.3, 22, mat("#a5abb7", { roughness: 0.3 }), 0.1, l);
    const lid = group(0, 4, -34, 0, l); lid.rotation.set(-0.22, ok ? 0 : -0.05, ok ? 0 : 0.075);
    box(104, 68, 2.4, 1, 3, 0, alu, 1.1, lid);
    const screen = paint(1024, 660, (x) => {
      const f = x.createLinearGradient(0, 0, 1024, 640); f.addColorStop(0, "#1b2f86"); f.addColorStop(1, "#4b78ff"); x.fillStyle = f; x.fillRect(0, 0, 1024, 660);
      if (ok) {
        x.fillStyle = "white"; x.beginPath(); x.roundRect(130, 70, 640, 470, 16); x.fill(); x.fillStyle = "#dfe6fb"; x.beginPath(); x.roundRect(130, 70, 640, 54, [16, 16, 0, 0]); x.fill();
        x.fillStyle = "#0b1230"; x.font = "600 40px sans-serif"; x.fillText("Chapter 3: Results", 180, 200); x.fillStyle = "#aab4cf"; for (let i = 0; i < 9; i++) x.fillRect(180, 236 + i * 30, i % 4 === 3 ? 330 : 540, 11);
        x.fillStyle = "rgb(8 14 50 / .55)"; x.fillRect(0, 610, 1024, 50); for (let i = 0; i < 6; i++) { x.fillStyle = ["#fff", "#ffd968", "#9fc0ff", "#d9785c", "#fff", "#8fabff"][i]; x.beginPath(); x.roundRect(390 + i * 42, 621, 28, 28, 7); x.fill(); }
        return;
      }
      x.fillStyle = "white"; x.font = "600 150px sans-serif"; x.fillText(":(", 90, 220); x.font = "500 38px sans-serif"; x.fillText("Your device ran into a problem.", 90, 310); x.globalAlpha = 0.6; x.fillRect(90, 360, 420, 14); x.fillRect(90, 396, 300, 14); x.globalAlpha = 1;
      for (let i = 0; i < 9; i++) { x.fillStyle = ["#ff4fa3", "#49ffd0", "#ffffff", "#0b0f20"][i % 4]; x.fillRect(800 + i * 13 + rnd() * 8, 0, 1 + rnd() * 4, 660); }
    });
    const lit = glowing(screen); put(new T.PlaneGeometry(97, 61), lit, 1, 37.5, 1.3, lid).castShadow = false;
    if (ok) return;
    glitch(key, lit, [[0.1, 0.24], [0.45, 0.5], [0.72, 0.88]]);
    pipe([[-44, 3, -34], [-49, 8, -32], [-46, 12, -33]], 0.7, black, l); box(11, 3.4, 6, -43, 4, -33, steel, 0.8, l);
    // Its screwdriver
    const d = group(38, 2.6, 46, 0.3, g); const h = rod(2.8, 20, 0, -10, 0, blue, d, 2.2); h.rotation.z = 1.57; h.position.set(0, 0, 0); const s = rod(0.8, 22, 0, 0, 0, chrome, d); s.rotation.z = 1.57; s.position.set(-20, 0, 0);
  });
  thing("laundry", (g, ok, key) => {
    const cols = ["#7f95c9", "#f1ede2", "#22356f", "#d9785c", "#a9bbe8", "#fbfbf8"];
    let y = 0;
    if (!ok) {
      // Two weeks of it, in a heap
      const heap = (x, h, z, a, b, c, col, k) => { const m = put(crumple(new T.IcosahedronGeometry(1, 28).scale(a, b, c), k, (p, q, w, n) => { const e = 1 + n * 0.16 + 0.07 * Math.sin(p * 0.5 + q * 0.4); return [p * e, Math.max(q * e, -h), w * e]; }), mat(col, { roughness: 1 }), x, h, z, g); return m; };
      heap(-16, 13, 2, 33, 17, 25, cols[0], 0.11); heap(20, 12, -2, 31, 15, 24, cols[2], 0.12); heap(4, 30, -4, 28, 14, 22, cols[1], 0.12); heap(-14, 42, 2, 20, 12, 17, cols[3], 0.15); heap(13, 46, 0, 18, 11, 15, cols[4], 0.14); heap(-1, 58, -2, 15, 8, 12, "#fbfbf8", 0.16); heap(-38, 5, 22, 17, 6, 12, "#fbfbf8", 0.16); heap(39, 5, 20, 15, 6, 12, cols[3], 0.17);
      return;
    }
    cols.forEach((c, i) => {
      const m = group((i % 2) * 3 - 1.5, y, 0, (i % 2 ? 1 : -1) * 0.035, g), w = 80 - ((i * 5) % 9), cloth = mat(c, { roughness: 1 });
      // Each shirt is three thin folds of the same cloth, rounded where it turns
      for (let k = 0; k < 3; k++) put(crumple(new RoundedBoxGeometry(w - k * 1.2, 4, 52 - k * 1.5, 10, 1.9), 0.11, (x, q, z, n) => [x + n * 0.7, q + n * 0.45, z + n * 0.7]), cloth, (k - 1) * 0.7, 2 + k * 3.3, 0, m);
      y += 10.6;
    });
    const top = mat("#ffffff", { roughness: 1 }), under = mat("#dfe4ee", { roughness: 1 });
    // Collar, placket and buttons, lying flat on the one on top
    put(new T.TorusGeometry(9, 2.3, 14, 40).rotateX(-1.571).scale(1, 0.75, 0.75), top, 0, y + 0.8, -9, g);
    put(new T.CircleGeometry(8, 40).rotateX(-1.571).scale(1, 1, 0.75), under, 0, y + 0.9, -9, g);
    for (const s of [-1, 1]) { const c = put(slab(face([[0.4, 0], [13, 8], [15, -3], [6, -13]]), 1), top, 0, y + 1.6, -4, g); c.rotation.x = -1.5; c.scale.x = s; }
    box(5, 0.5, 26, 0, y + 0.3, 13, top, 0.2, g);
    for (let i = 0; i < 3; i++) lathe([[0, 0], [1.2, 0], [1.2, 0.6], [0, 0.6]], mat("#8fa3cf"), 0, y + 0.9, 6 + i * 7, g);
  });
  thing("electrician", (g, ok, key) => {
    const f = group(0, 0, 0, -0.22, g);
    lathe([[0, 0], [25, 0], [26, 1.4], [22, 5], [7, 7.5], [0, 8]], blue, 0, 0, 0, f); rod(3, 26, 0, 6, 0, white, f); box(13, 13, 24, 0, 42, -10, blue, 5, f);
    const c = group(0, 54, 0, 0, f); c.rotation.set(ok ? -0.08 : 0.1, 0, ok ? 0 : -0.09);
    const blades = group(0, 0, 0, 0, c);
    moves[key] = ok ? (t) => (blades.rotation.z = -t * TAU * 2) : (t) => { const go = (a) => Math.max(0, 1 - Math.abs((t % 1) - a) / 0.09); blades.rotation.z = -0.5 * (go(0.2) + 0.7 * go(0.42) + 0.4 * go(0.6)) + 0.02 * wave(t, 16) * (go(0.2) + go(0.42)); };
    for (let i = 0; i < 4; i++) { const s = new T.Shape(); s.moveTo(0, -3); s.bezierCurveTo(12, -14, 30, -12, 32, 2); s.bezierCurveTo(30, 14, 12, 9, 0, 3); const b = put(new T.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.3 }), mat("#8fabff", { roughness: 0.3, transparent: true, opacity: 0.9 }), 0, 0, 2, blades); b.rotation.order = "ZXY"; b.rotation.set(0.35, 0, i * 1.571 + 0.35); }
    put(new T.SphereGeometry(5.5, 32, 20).scale(1, 1, 0.6), white, 0, 0, 5, c);
    for (const [r, z, w] of [[38, 2, 1.3], [35, 8, 0.5], [27, 10.6, 0.5], [18, 11.6, 0.5], [10, 12, 0.9], [36, -5, 0.6]]) put(new T.TorusGeometry(r, w, 10, 90), chrome, 0, 0, z, c);
    for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283; pipe([[Math.cos(a) * 10, Math.sin(a) * 10, 12], [Math.cos(a) * 27, Math.sin(a) * 27, 10.6], [Math.cos(a) * 36, Math.sin(a) * 36, 7], [Math.cos(a) * 38, Math.sin(a) * 38, 2]], 0.28, chrome, c, 14); }
    pipe([[10, 3, -16], [32, 1, -10], [44, 1, 8], [36, 1, 24], [46, 1, 34]], 0.9, black, f); box(8, 5, 6, 47, 0, 37, black, 1.2, f);
  });
  thing("plumber", (g, ok, key) => {
    box(74, 9, 44, 0, 0, 0, wood, 1.4, g); rod(11, 3, -10, 9, 0, chrome, g);
    pipe([[-10, 10, 0], [-10, 50, 0], [-6, 68, 0], [10, 75, 0], [25, 66, 0], [28, 50, 0]], 5.4, chrome, g); lathe([[4, 0], [6.6, 0], [6.8, 6], [6, 7], [4, 7]], chrome, 28, 45, 0, g);
    rod(5, 14, -10, 34, 12, chrome, g).rotation.x = 1.57; for (const a of [0, 1.571]) { const s = rod(2, 30, 0, 0, 0, chrome, g); s.position.set(-10, 41, 22); s.rotation.z = a + 0.4; for (const e of [-1, 1]) put(new T.SphereGeometry(3.1, 20, 16), chrome, -10 - Math.sin(a + 0.4) * 15 * e, 41 + Math.cos(a + 0.4) * 15 * e, 22, g); }
    put(new T.SphereGeometry(4.2, 24, 20), blue, -10, 41, 23, g);
    const w = mat("#bfe0ff", { roughness: 0.02, transparent: true, opacity: 0.8, envMapIntensity: 8 }); if (!ok) {
      const d = put(new T.SphereGeometry(2.4, 20, 16), w, 28, 41.5, 0, g); d.scale.y = 1.4; put(new T.CylinderGeometry(12, 12.6, 0.8, 50).scale(1, 1, 0.7), w, 27, 9.4, 0, g).castShadow = false;
      const ring = put(new T.TorusGeometry(1, 0.06, 8, 50).rotateX(1.571).scale(1, 1, 0.7), new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0 }), 27, 10, 0, g); ring.castShadow = ring.receiveShadow = false;
      moves[key] = (t) => { const a = (t * 2) % 1, f = Math.max(0, a - 0.55) / 0.45, k = Math.min(1, a / 0.45), b = ((t * 2) % 1) / 0.6; d.position.y = 43 - k * 1.5 - f * f * 31; d.scale.set(k, k * (1.4 + f * 0.6), k); ring.scale.setScalar(1 + b * 10); ring.material.opacity = b < 1 ? 0.9 * (1 - b) : 0; };
    }
    for (const [x, z] of [[-32, 17], [32, 17], [-32, -17]]) lathe([[0, 0], [2.4, 0], [2, 1.3], [0, 1.6]], steel, x, 9, z, g);
    const sp = group(20, 1.6, 40, 0.12, g); box(52, 2.4, 6, 0, 0, 0, steel, 0.8, sp); put(new T.TorusGeometry(6, 2.6, 12, 30, 4.6).rotateX(1.57).rotateY(0.8), steel, 29, 1.2, 0, sp);
  });
  thing("tailor", (g, ok, key) => {
    rod(17, 3, 0, 0, -4, woodDark, g); rod(1.7, 92, 0, 2, -4, woodPale, g);
    const s = new T.Shape(); [[-10, 0], [-24, -5], [-40, -27], [-28, -36], [-21, -25], [-22, -66], [22, -66], ...(ok ? [] : [[23, -50], [15, -47], [21, -43], [13, -39], [20, -36], [16, -32]]), [21, -25], [28, -36], [40, -27], [24, -5], [10, 0]].forEach(([x, y], i) => s[i ? "lineTo" : "moveTo"](x, y)); s.quadraticCurveTo(0, -11, -10, 0);
    put(new T.ExtrudeGeometry(s, { depth: 3, bevelEnabled: true, bevelSize: 1, bevelThickness: 1.4, bevelSegments: 4, curveSegments: 20 }), mat("#d9785c", { roughness: 1 }), 0, 84, 0, g);
    const folds = paint(512, 512, (x) => { for (let i = 0; i < 13; i++) { const a = rnd() * 512, f = x.createLinearGradient(a, 0, a + 50, 0); f.addColorStop(0, "rgb(80 20 10 / 0)"); f.addColorStop(0.5, "rgb(80 20 10 / .28)"); f.addColorStop(1, "rgb(80 20 10 / 0)"); x.fillStyle = f; x.fillRect(a, 0, 50, 512); } const up = x.createLinearGradient(0, 0, 0, 512); up.addColorStop(0, "#000"); up.addColorStop(0.5, "transparent"); x.globalCompositeOperation = "destination-out"; x.fillStyle = up; x.fillRect(0, 0, 512, 512); });
    put(new T.PlaneGeometry(35, 42), mat("#ffffff", { map: folds, transparent: true, depthWrite: false }), -4, 40, 4.6, g).castShadow = false;
    pipe([[-24, 82, 1], [-12, 87, 1], [0, 91, 1], [12, 87, 1], [24, 82, 1]], 1.5, woodPale, g); pipe([[0, 91, 1], [0, 97, 0], [2, 100, -2], [0, 102, -4], [-2, 99, -4]], 0.7, chrome, g);
    lathe([[0, 0], [7, 0], [7, 2], [4.6, 3], [5.4, 5], [5.4, 13], [4.6, 15], [7, 16], [7, 18], [0, 18]], blue, 36, 0, 14, g); lathe([[0, 0], [6, 0], [6, 1.6], [4, 2.4], [4.8, 4], [4.8, 11], [4, 12], [6, 13], [6, 14.6], [0, 14.6]], yellow, 50, 0, 20, g);
  });
  thing("cleaner", (g, ok, key) => {
    lathe([[0, 0], [24, 0], [25, 2], [33, 50], [35, 51], [35, 54], [31, 54], [23, 3], [0, 3]], blue, -10, 0, 0, g); pipe([[-43, 51, 0], [-44, 36, 18], [-28, 26, 32], [-10, 23, 36], [8, 26, 32], [24, 36, 18], [23, 51, 0]], 0.9, steel, g);
    if (ok) for (let i = 0; i < 26; i++) { const a = rnd() * 6.3, r = rnd() * 25; put(new T.SphereGeometry(4 + rnd() * 5, 20, 16), mat("#f6fbff", { roughness: 0.08, transparent: true, opacity: 0.78, envMapIntensity: 5 }), -10 + Math.cos(a) * r, 52 + rnd() * 5, Math.sin(a) * r, g); }
    if (!ok) { put(new T.CircleGeometry(30, 50).rotateX(-1.571), mat("#6d5b44", { roughness: 0.08, envMapIntensity: 3 }), -10, 46, 0, g); for (let i = 0; i < 16; i++) { const m = put(new T.CircleGeometry(1.5 + rnd() * 4, 16), mat("#5b4632", { roughness: 0.9, transparent: true, opacity: 0.6 }), 0, 0, 0, g), a = (rnd() - 0.5) * 1.8 + 1.571, y = 8 + rnd() * 34, r = 24.6 + y * 0.165; m.position.set(-10 + Math.cos(a) * r, y, Math.sin(a) * r); m.rotation.y = 1.571 - a; m.castShadow = false; } }
    const br = group(-24, 50, -4, 0, g); br.rotation.z = 0.42; rod(2, 54, 0, -8, 0, woodPale, br);
    lathe([[0, 0], [10, 0], [11, 1.5], [11, 26], [8, 33], [4, 37], [4, 41], [0, 41]], mat("#9fc0ff", { roughness: 0.1, transparent: true, opacity: 0.85, envMapIntensity: 4 }), 40, 0, 12, g); box(9, 8, 8, 40, 41, 12, white, 1.6, g); box(15, 4, 5, 34, 47, 12, white, 1.4, g); pipe([[34, 45, 12], [32, 40, 12], [35, 36, 12]], 1.1, red, g); box(16, 13, 0.4, 40, 9, 23, white, 0.3, g);
    const cloth = crumple(new T.PlaneGeometry(40, 28, 40, 30).rotateX(-1.57), 0.22, (x, y, z, n) => [x, 2 + n * 1.5, z]); put(cloth, yellow, 22, 0.4, 36, g).rotation.y = 0.2;
  });
  thing("carpenter", (g, ok, key) => {
    const c = group(0, 0, 0, -0.5, g); box(50, 4.5, 48, 0, 42, 0, woodPale, 1.6, c);
    for (const [x, z] of [[-21, -20], [21, -20], [-21, 20], ...(ok ? [[21, 20]] : [])]) box(5, z < 0 ? 100 : 42, 5, x, 0, z, woodPale, 0.9, c);
    for (const y of [60, 74, 88]) box(40, 8, 2.4, 0, y, -20, woodPale, 0.9, c); box(38, 3, 3, 0, 18, -20, woodPale, 0.8, c); box(3, 3, 38, -21, 18, 0, woodPale, 0.8, c);
    if (ok) return;
    // The fourth leg came off, and is propped on a block
    box(20, 30, 14, 21, 0, 18, mat("#c79a68"), 0.8, c); box(16, 11.6, 12, 21, 30, 18, wood, 0.8, c); const leg = box(5, 42, 5, 0, 0, 0, woodPale, 0.9, g); leg.position.set(24, 2.6, 42); leg.rotation.set(0, 0.2, 1.571);
    const h = group(-36, 2, 42, -0.3, g); const hd = rod(2, 40, 0, 0, 0, wood, h); hd.rotation.z = 1.571; hd.position.set(8, 0.4, 0); box(7, 7, 18, -14, -1.6, 0, steel, 1.6, h);
  });
  thing("ac-technician", (g, ok, key) => {
    for (const x of [-34, 34]) box(9, 12, 32, x, 0, 0, wood, 1, g);
    const a = group(0, 12, 0, -0.12, g); box(104, 36, 27, 0, 0, 0, white, 6, a); box(94, 9, 3, 0, 3, 12.4, mat("#343a46"), 1.4, a); for (let i = 0; i < 3; i++) box(92, 1, 6, 0, 4 + i * 2.8, 13, mat("#e8e9ea"), 0.3, a).rotation.x = 0.5;
    box(100, 0.6, 0.8, 0, 14, 13.4, mat("#c9ccd1"), 0.2, a); box(9, 3, 0.8, 38, 21, 13.4, mat("#13182a"), 0.4, a);
    if (ok) { const n = paint(200, 90, (x) => { x.fillStyle = "#13182a"; x.fillRect(0, 0, 200, 90); x.fillStyle = "#bfe0ff"; x.font = "600 70px sans-serif"; x.fillText("22°", 46, 70); }); put(new T.PlaneGeometry(13, 5.4), glowing(n), 37, 23, 14, a).castShadow = false; return; }
    const ice = mat("#d8ecff", { roughness: 0.2, transparent: true, opacity: 0.92, envMapIntensity: 3 }); for (let i = 0; i < 24; i++) { const x = -44 + i * 2 + rnd() * 2, h = 4 + rnd() * 10 * Math.sin((i / 24) * Math.PI); put(new T.ConeGeometry(1 + rnd(), h, 10).rotateX(Math.PI), ice, x, 5 - h / 2, 14 + rnd() * 2, a); put(new T.SphereGeometry(1.8 + rnd() * 2, 12, 10), ice, x, 5 + rnd() * 3, 14, a); }
    rod(9, 34, 40, 0, 32, mat("#7f95c9", { roughness: 0.3 }), g); rod(4, 5, 40, 34, 32, steel, g); pipe([[40, 39, 32], [34, 46, 34], [22, 38, 36], [16, 14, 38], [4, 2, 40], [-14, 1.4, 38]], 1.2, blue, g); put(new T.CylinderGeometry(6, 6, 3, 40).rotateX(1.57), white, 40, 43, 34, g);
  });
  thing("generator", (g, ok, key) => {
    const f = group(0, 0, 0, -0.42, g), fr = mat("#20242e", { roughness: 0.4 }); f.scale.setScalar(1.18);
    for (const z of [-28, 28]) pipe([[-36, 3, z], [-37, 26, z], [-35, 48, z], [-26, 53, z], [26, 53, z], [35, 48, z], [37, 26, z], [36, 3, z], [20, 2, z], [-20, 2, z], [-34, 2.4, z]], 1.9, fr, f, 160);
    for (const [x, y] of [[-34, 50], [34, 50], [-34, 4], [34, 4]]) { const r = rod(1.7, 56, 0, 0, 0, fr, f); r.position.set(x, y, 0); r.rotation.x = Math.PI / 2; }
    box(52, 16, 44, 0, 36, 0, mat("#2f54eb", { roughness: 0.28, envMapIntensity: 2 }), 6, f); lathe([[0, 0], [5, 0], [5.4, 1], [5.4, 3], [4, 4], [0, 4]], black, -8, 52, 0, f);
    box(26, 25, 28, -13, 5, 0, mat("#969ca8", { metalness: 0.6, roughness: 0.5, envMapIntensity: 2 }), 2.5, f); for (let i = 0; i < 7; i++) box(27.5, 1, 30, -13, 8 + i * 3, 0, steel, 0.3, f);
    put(new T.CylinderGeometry(13, 13, 25, 48).rotateZ(Math.PI / 2), mat("#c8ccd4", { metalness: 0.5, roughness: 0.4, envMapIntensity: 2 }), 14, 18, 0, f); put(new T.CylinderGeometry(12, 13, 4, 48).rotateZ(-Math.PI / 2), black, 28, 18, 0, f);
    const panel = paint(512, 300, (x) => { x.fillStyle = "#171a22"; x.fillRect(0, 0, 512, 300); for (const a of [120, 260]) { x.fillStyle = "#e6e8ec"; x.beginPath(); x.arc(a, 170, 52, 0, 7); x.fill(); x.fillStyle = "#171a22"; for (const [p, q] of [[-20, 8], [20, 8], [0, -24]]) x.fillRect(a + p - 5, 170 + q - 12, 10, 24); } x.fillStyle = "#c23b2a"; x.fillRect(370, 120, 80, 100); x.fillStyle = "#fff"; x.font = "600 44px sans-serif"; x.fillText("950W", 60, 74); });
    box(30, 19, 3, 13, 12, 28.5, black, 0.8, f); put(new T.PlaneGeometry(27, 16), mat("#ffffff", { map: panel }), 13, 21.5, 30.1, f).castShadow = false;
    const pull = lathe([[0, 0], [10.5, 0], [11, 1], [10, 3.4], [3, 4.6], [0, 4.6]], black, -13, 18, 16, f); pull.rotation.x = Math.PI / 2; pipe([[-13, 20, 21], [-15, 12, 27], [-19, 1.6, 35], [-28, 0.6, 42], [-20, 0.6, 48]], 0.45, mat("#e8e4d8"), f);
    if (!ok) return;
    // Running, with a bulb on it
    pipe([[18, 22, 31], [22, 14, 40], [34, 2, 46], [44, 2, 40]], 0.7, black, f); rod(3, 9, 46, 0, 38, white, f); put(new T.SphereGeometry(6.4, 30, 24), new T.MeshBasicMaterial({ color: "#fff3c4" }), 46, 14, 38, f);
    const halo = put(new T.PlaneGeometry(46, 46), new T.MeshBasicMaterial({ color: "#ffe08a", transparent: true, depthWrite: false, map: paint(128, 128, (x) => { const h = x.createRadialGradient(64, 64, 8, 64, 64, 64); h.addColorStop(0, "rgb(255 255 255 / .75)"); h.addColorStop(1, "rgb(255 255 255 / 0)"); x.fillStyle = h; x.fillRect(0, 0, 128, 128); }) }), 46, 14, 44.6, f); halo.castShadow = halo.receiveShadow = false; halo.rotation.y = 0.42;
    moves[key] = (t) => { f.position.y = 0.35 * Math.abs(wave(t, 9)); f.rotation.z = 0.004 * wave(t, 11); halo.material.opacity = 0.9 + 0.1 * wave(t, 7); };
  });
  // ---- The locked box your money waits in, at four levels
  for (const n of [0, 1, 2, 3]) {
    const g = group(0, 0, 0, 0.2); g.visible = false; things[`cash-${n}`] = g;
    const tin = mat("#2747cf", { metalness: 0.25, roughness: 0.36, envMapIntensity: 2 });
    box(98, 5, 56, 0, 0, 0, tin, 1.5, g); box(98, 60, 3, 0, 0, -26.5, tin, 1, g); for (const x of [-47.5, 47.5]) box(3, 60, 56, x, 0, 0, tin, 1, g); box(98, 8, 3, 0, 0, 26.5, tin, 1, g); box(100, 9, 58, 0, 58, 0, tin, 2.4, g);
    const pane = put(new T.PlaneGeometry(92, 50), mat("#dcebff", { roughness: 0.04, transparent: true, opacity: 0.07, envMapIntensity: 4 }), 0, 33, 27, g); pane.castShadow = false;
    pipe([[-15, 67, 0], [-14, 77, 0], [0, 79, 0], [14, 77, 0], [15, 67, 0]], 2.2, steel, g);
    // Bundles of notes, in paper bands. Their own design, not real money's
    const note = paint(420, 200, (x) => { x.fillStyle = "#a9beff"; x.fillRect(0, 0, 420, 200); x.strokeStyle = "#6f8de8"; x.lineWidth = 5; x.strokeRect(14, 14, 392, 172); x.fillStyle = "#8aa4f2"; x.beginPath(); x.arc(210, 100, 62, 0, 7); x.fill(); });
    const edge = paint(64, 128, (x) => { x.fillStyle = "#b3c4f7"; x.fillRect(0, 0, 64, 128); x.fillStyle = "#5f78c4"; for (let i = 0; i < 21; i++) x.fillRect(0, i * 6, 64, 1.6); });
    const paper = mat("#ffffff", { map: edge }), top = mat("#ffffff", { map: note });
    const lots = [0, 3, 6, 10][n];
    for (let i = 0; i < lots; i++) { const [c, r] = i < 4 ? [i % 2, Math.floor(i / 2)] : i < 8 ? [i % 2, Math.floor(i / 2)] : [i % 2, Math.floor(i / 2)]; const b = group(c ? 21 : -21, 5 + r * 9.4, 2 + (rnd() - 0.5) * 4, (rnd() - 0.5) * 0.1, g); put(new T.BoxGeometry(40, 9, 25), [paper, paper, top, top, paper, paper], 0, 4.5, 0, b); box(9, 9.3, 25.5, 0, -0.1, 0, mat(["#ffd968", "#d9785c", "#ffffff"][i % 3], { roughness: 0.9 }), 0.1, b); }
    // Padlock
    const p = group(0, 49, 29, 0, g); box(3.4, 9, 2, 0, 5, 0, steel, 0.6, p); pipe([[-4, 0, 2], [-4, 6, 2], [0, 9.6, 2], [4, 6, 2], [4, 0, 2]], 1.2, chrome, p); box(15, 13, 6, 0, -12, 2, yellow, 2, p); put(new T.CylinderGeometry(1.6, 1.6, 0.6, 20).rotateX(1.571), black, 0, -4.6, 5.2, p); box(1.2, 4, 0.6, 0, -9, 5.1, black, 0.2, p);
  }
  // ---- Things the app shows by name. Only the app uses these, so mobile/scripts/vault.py turns them into files.
  const enamel = mat("#f3f5f9", { roughness: 0.28, envMapIntensity: 1.7 }), water = mat("#a9c6ff", { roughness: 0.05, transparent: true, opacity: 0.62, envMapIntensity: 5 });
  const puddle = (g, x, z, w, d) => { const q = new T.Shape(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU, r = 1 + 0.16 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5); q[i ? "lineTo" : "moveTo"](Math.cos(a) * w * r, Math.sin(a) * d * r); } const p = put(new T.ExtrudeGeometry(q, { depth: 0.5, bevelEnabled: true, bevelSize: 0.8, bevelThickness: 0.5, bevelSegments: 4 }).rotateX(-Math.PI / 2), water, x, 0.1, z, g); p.castShadow = false; };
  thing("washer", (g0, ok) => {
    const g = group(0, 0, -4, -0.3, g0);
    box(66, 82, 56, 0, 3, 0, enamel, 3, g); for (const x of [-26, 26]) for (const z of [-20, 20]) rod(3, 4, x, 0, z, black, g);
    box(64, 0.5, 0.6, 0, 69, 28, mat("#c9cfdb"), 0.1, g); box(20, 9, 1.4, -20, 72.5, 27.8, mat("#e4e8f0"), 1, g); box(12, 1.4, 1.2, -20, 74, 28.8, steel, 0.5, g);
    const k = put(new T.CylinderGeometry(4.4, 4.8, 4, 48).rotateX(Math.PI / 2), chrome, 4, 77, 29.5, g); box(0.9, 3.4, 0.6, 4, 77.4, 31.4, black, 0.2, g); k.castShadow = true;
    const panel = paint(300, 130, (x) => { x.fillStyle = "#101a3c"; x.fillRect(0, 0, 300, 130); x.fillStyle = ok ? "#8fb0ff" : "#ff9c86"; x.font = "600 84px monospace"; x.fillText(ok ? "0:45" : "E 21", 40, 94); });
    put(new T.PlaneGeometry(16, 7), new T.MeshBasicMaterial({ map: panel }), 21, 77, 28.25, g).castShadow = false;
    const d = group(0, 37, 28, 0, g);
    put(new T.TorusGeometry(21, 3.6, 24, 90), chrome, 0, 0, 1.2, d); put(new T.TorusGeometry(17.4, 1.8, 20, 80), mat("#39435f", { roughness: 0.5 }), 0, 0, 1.4, d);
    put(new T.CircleGeometry(18, 70), mat("#1b2748", { roughness: 0.5 }), 0, 0, 0.4, d).castShadow = false;
    // What's in the drum, behind the glass
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.4, r = 5 + (i % 3) * 3; const c = put(crumple(new T.SphereGeometry(6 + (i % 2) * 1.6, 30, 22), 0.3, (x, y, z, n) => [x * (1 + n * 0.16), y * (1 + n * 0.16), z * 0.35]), mat(["#2f54eb", "#ffffff", "#d9785c", "#a9beff"][i % 4], { roughness: 0.9 }), Math.cos(a) * r, Math.sin(a) * r * 0.7 - 5, 1.2, d); c.castShadow = false; }
    if (!ok) { const w = put(new T.CircleGeometry(17.2, 60, Math.PI + 0.1, Math.PI - 0.2), mat("#7fa6f7", { transparent: true, opacity: 0.55, roughness: 0.1 }), 0, 1, 3.4, d); w.castShadow = false; }
    const glass = put(new T.SphereGeometry(18, 48, 24, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2), mat("#dcebff", { roughness: 0.03, transparent: true, opacity: 0.16, envMapIntensity: 5 }), 0, 0, 2.4, d); glass.scale.z = 0.3; glass.castShadow = false;
    box(4, 11, 3, 21, -5.5, 4, steel, 1.2, d);
    if (ok) return;
    puddle(g, 12, 36, 24, 9); for (let i = 0; i < 10; i++) { const b = put(new T.SphereGeometry(0.9 + rnd() * 1.5, 20, 14), mat("#ffffff", { roughness: 0.1, transparent: true, opacity: 0.75 }), 2 + rnd() * 22, 1.4, 32 + rnd() * 9, g); b.castShadow = false; }
    pipe([[6, 18, 31], [7, 10, 32.4], [8, 1, 33.4]], 0.8, water, g);
  });
  thing("fridge", (g0, ok) => {
    const g = group(0, 0, -6, -0.34, g0), skin = mat("#cdd3de", { metalness: 0.45, roughness: 0.33, envMapIntensity: 2.4 });
    const hollow = (y, h) => { box(54, h, 3, 0, y, -23, skin, 1, g); for (const x of [-25.5, 25.5]) box(3, h, 46, x, y, -1, skin, 1, g); box(54, 3, 46, 0, y, -1, skin, 1, g); box(54, 3, 46, 0, y + h - 3, -1, skin, 1, g); put(new T.PlaneGeometry(48, h - 6), mat("#f2f6ff", { emissive: "#dfe9ff", emissiveIntensity: ok ? 0.3 : 0.05 }), 0, y + h / 2, -21.3, g).castShadow = false; };
    hollow(3, 60); box(54, 32, 46, 0, 63.5, -1, skin, 2, g); for (const x of [-21, 21]) rod(2.6, 3.4, x, 0, 16, black, g);
    box(54, 31.6, 4, 0, 63.7, 24.4, skin, 2, g); box(2.4, 15, 3, 21, 69, 27.6, chrome, 1, g);
    for (const y of [20, 38]) { box(48, 1, 36, 0, y, -2, mat("#dcebff", { transparent: true, opacity: 0.5, roughness: 0.05 }), 0.2, g); }
    for (const [x, y, c, r, h] of [[-15, 21, "#d9785c", 4.6, 12], [-4, 21, "#2f54eb", 4, 14], [9, 21, "#e8b04a", 5, 9], [-12, 39, "#ffffff", 5, 13], [4, 39, "#a9beff", 5.4, 10], [-8, 6, "#8aa88f", 6, 9], [8, 6, "#d9785c", 6, 8]]) lathe([[0, 0], [r, 0], [r, h * 0.7], [r * 0.5, h], [0, h]], mat(c, { roughness: 0.4 }), x, y, 2, g);
    const door = group(-26, 0, 22.5, ok ? 0 : -0.95, g); box(54, 59.6, 4, 26, 3.2, 2, skin, 2, door); box(2.4, 22, 3, 47, 32, 5.2, chrome, 1, door);
    if (ok) { box(8, 8, 0.6, 14, 40, 4.2, mat("#ffd968"), 0.3, door); box(6, 6, 0.6, 26, 47, 4.2, blue, 0.3, door); }
    else { puddle(g, 8, 38, 22, 8); for (const x of [-8, 2, 10]) pipe([[x, 6, 22], [x + 0.4, 3, 23.4], [x + 1, 0.8, 26]], 0.7, water, g); }
  });
  thing("tv", (g0, ok, key) => {
    const g = group(0, 2, 2, -0.16, g0);
    box(112, 66, 3.4, 0, 9, 0, black, 1.6, g); for (const x of [-34, 34]) { const l = box(3, 12, 3, x, -2, 1, black, 1, g); l.rotation.z = x > 0 ? 0.3 : -0.3; box(4, 1.6, 26, x * 1.05, -2, 2, black, 0.7, g); }
    const picture = paint(1200, 690, (x, w, h) => {
      const s = x.createLinearGradient(0, 0, 0, h); s.addColorStop(0, "#3b66f5"); s.addColorStop(1, "#bcd0ff"); x.fillStyle = s; x.fillRect(0, 0, w, h);
      x.fillStyle = "#ffe08a"; x.beginPath(); x.arc(880, 210, 84, 0, 7); x.fill();
      for (const [c, y, a] of [["#7f9cf7", 0.58, 60], ["#2f54eb", 0.72, 44], ["#16235c", 0.86, 30]]) { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 10) x.lineTo(i, h * y + Math.sin(i / 130 + y * 20) * a); x.lineTo(w, h); x.fill(); }
      if (ok) return;
      x.fillStyle = "rgb(8 12 30 / .5)"; x.fillRect(0, 0, w, h); x.fillStyle = "#05070f"; x.beginPath(); x.moveTo(0, 0); x.lineTo(430, 0); x.lineTo(300, 250); x.lineTo(360, 420); x.lineTo(0, 560); x.fill();
      for (let i = 0; i < 24; i++) { x.fillStyle = ["#49ffd0", "#ff4fa3", "#ffffff", "#5f86ff"][i % 4]; x.globalAlpha = 0.35 + rnd() * 0.6; x.fillRect(430 + rnd() * 740, 0, 1 + rnd() * 7, h); } x.globalAlpha = 1;
      for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU + rnd() * 0.2; x.strokeStyle = "rgb(255 255 255 / .8)"; x.lineWidth = 1 + rnd() * 3; x.beginPath(); x.moveTo(330, 270); for (let r = 50; r < 180 + rnd() * 520; r += 70) x.lineTo(330 + Math.cos(a + (rnd() - 0.5) * 0.1) * r, 270 + Math.sin(a + (rnd() - 0.5) * 0.1) * r); x.stroke(); }
    });
    put(new T.PlaneGeometry(108, 61.5), new T.MeshBasicMaterial({ map: picture }), 0, 42.4, 1.78, g).castShadow = false;
  });
  // ---- The app's vault, in two layers: the safe with its money, and the door on its own, which the app lays over it and swings
  {
    const R = 35, CY = 50, CX = 17, YAW = -0.17, BY = 0.86;
    const shell = mat("#2747cf", { metalness: 0.3, roughness: 0.34, envMapIntensity: 2 }), dark = mat("#18244f", { metalness: 0.3, roughness: 0.55 });
    const bright = mat("#c3c8d2", { metalness: 0.85, roughness: 0.27, envMapIntensity: 4 }), brushed = mat("#a4abb9", { metalness: 0.75, roughness: 0.42, envMapIntensity: 3.4 });
    // Turned on a lathe, so the light runs round it in spokes
    const turned = paint(1024, 1024, (x) => { const c = x.createConicGradient(0.5, 512, 512); [[0, "#8d95a6"], [0.09, "#f4f6fa"], [0.2, "#9aa2b2"], [0.33, "#dfe3ea"], [0.45, "#868e9f"], [0.58, "#fbfcfe"], [0.7, "#98a0b0"], [0.84, "#d6dae3"], [1, "#8d95a6"]].forEach((q) => c.addColorStop(...q)); x.fillStyle = c; x.fillRect(0, 0, 1024, 1024); x.lineWidth = 1; for (let i = 0; i < 250; i++) { x.strokeStyle = `rgb(${i % 2 ? "255 255 255" : "40 48 70"} / ${rnd() * 0.12})`; x.beginPath(); x.arc(512, 512, 6 + i * 2.02, 0, 7); x.stroke(); } });
    const spun = mat("#ffffff", { map: turned, metalness: 0.35, roughness: 0.36, envMapIntensity: 2 });
    const ring = (r0, r1, d) => { const q = new T.Shape().absarc(0, 0, r1, 0, TAU); q.holes.push(new T.Path().absarc(0, 0, r0, 0, TAU, true)); return new T.ExtrudeGeometry(q, { depth: d, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 3, curveSegments: 96 }); };
    const disc = (r, d, m, z, g, r2 = r) => put(new T.CylinderGeometry(r2, r, d, 96).rotateX(Math.PI / 2), m, 0, 0, z + d / 2, g);
    for (const n of [0, 1, 2, 3]) {
      const g = group(CX, 0, 0, YAW); g.scale.setScalar(BY); g.visible = false; things[`vault-${n}`] = g;
      const q = new T.Shape(), a = 43, c = 6; q.moveTo(-a + c, -43); q.lineTo(a - c, -43); q.quadraticCurveTo(a, -43, a, -43 + c); q.lineTo(a, a - c); q.quadraticCurveTo(a, a, a - c, a); q.lineTo(-a + c, a); q.quadraticCurveTo(-a, a, -a, a - c); q.lineTo(-a, -43 + c); q.quadraticCurveTo(-a, -43, -a + c, -43);
      q.holes.push(new T.Path().absarc(0, 0, R, 0, TAU, true));
      put(new T.ExtrudeGeometry(q, { depth: 48, bevelEnabled: true, bevelSize: 1.4, bevelThickness: 1.4, bevelSegments: 5, curveSegments: 72 }), shell, 0, CY, -26, g);
      for (const x of [-32, 32]) for (const z of [-18, 16]) rod(5, 7, x, 0, z, dark, g, 6);
      const f = group(0, CY, 23.2, 0, g);
      put(ring(R, R + 4.4, 1.4), bright, 0, 0, 0, f); put(new T.RingGeometry(R + 0.2, R + 4.2, 96), spun, 0, 0, 2, f).castShadow = false;
      for (let i = 0; i < 16; i++) put(new T.SphereGeometry(0.85, 16, 12), brushed, Math.cos((i / 16) * TAU) * (R + 2.2), Math.sin((i / 16) * TAU) * (R + 2.2), 1.9, f);
      // Hinge knuckles the door turns on
      for (const y of [-15, 15]) { rod(2.5, 9, -40.5, y - 4.5, 3.6, bright, f); box(5, 6, 3, -41, y - 3, 0.6, bright, 0.8, f); }
      // Inside: a lit back, a steel floor, and the notes
      const back = put(new T.CircleGeometry(R + 1, 72), mat("#3550b8", { roughness: 0.8, emissive: "#22368c", emissiveIntensity: 0.55 }), 0, CY, -20, g); back.castShadow = false;
      const tube = put(new T.CylinderGeometry(R - 0.1, R - 0.1, 42, 96, 1, true).rotateX(Math.PI / 2), mat("#2c419b", { roughness: 0.6, metalness: 0.3, emissive: "#1c2d78", emissiveIntensity: 0.5 }), 0, CY, 1, g); tube.castShadow = false;
      box(60, 1.6, 40, 0, CY - 21.6, 0, brushed, 0.3, g);
      const note = paint(420, 200, (x) => { x.fillStyle = "#a9beff"; x.fillRect(0, 0, 420, 200); x.strokeStyle = "#6f8de8"; x.lineWidth = 5; x.strokeRect(14, 14, 392, 172); x.fillStyle = "#8aa4f2"; x.beginPath(); x.arc(210, 100, 62, 0, 7); x.fill(); });
      const edge = paint(64, 128, (x) => { x.fillStyle = "#b3c4f7"; x.fillRect(0, 0, 64, 128); x.fillStyle = "#6c84cd"; for (let i = 0; i < 16; i++) x.fillRect(0, i * 8, 64, 2); });
      const paper = mat("#ffffff", { map: edge }), top = mat("#ffffff", { map: note });
      for (let i = 0; i < [0, 3, 6, 10][n]; i++) { const b = group((i % 2 ? 13.4 : -13.4) + (rnd() - 0.5), CY - 20 + Math.floor(i / 2) * 7.1, 3 + (rnd() - 0.5) * 4, (rnd() - 0.5) * 0.1, g); put(new T.BoxGeometry(25, 7, 17), [paper, paper, top, top, paper, paper], 0, 3.5, 0, b); box(6.4, 7.2, 17.4, 0, -0.1, 0, mat(["#ffd968", "#d9785c", "#ffffff"][i % 3], { roughness: 0.9 }), 0.1, b); }
    }
    const g = group(CX, 0, 0, YAW); g.scale.setScalar(BY); g.visible = false; things["vault-door"] = g;
    const hinge = group(-40.5, CY, 26.8, 0, g), d = group(40.5, 0, -1.6, 0, hinge);
    // The plug goes into the safe; the plate closes over its rim
    disc(R - 2.4, 9, brushed, -9, d, R - 1); disc(R - 5, 1.2, spun, -10.2, d); disc(R + 3.4, 4.6, spun, 0, d); put(ring(R - 6, R - 3.4, 0.6), brushed, 0, 0, 4.6, d); disc(R - 6, 1.1, shell, 4.4, d);
    for (let i = 0; i < 12; i++) put(new T.SphereGeometry(1, 16, 12), brushed, Math.cos(((i + 0.5) / 12) * TAU) * (R - 0.4), Math.sin(((i + 0.5) / 12) * TAU) * (R - 0.4), 4.9, d);
    for (const y of [-15, 15]) box(9, 5, 3.4, -38, y - 2.5, 2.3, bright, 1, d);
    // Seen once it's open: the bars that hold the bolts
    disc(9, 2.4, brushed, -12.4, d); for (let i = 0; i < 4; i++) { const b = box(4, 44, 1.6, 0, -22, -11.6, bright, 0.5, d); b.rotation.z = (i / 4) * Math.PI; }
    const bolts = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * TAU, b = group(0, 0, -5, 0, d); b.rotation.z = a; const p = put(new T.CylinderGeometry(2.3, 2.3, 9, 32).rotateZ(Math.PI / 2), chrome, R - 3, 0, 0, b); return p; });
    // The wheel
    const w = group(0, 0, 5.5, 0, d); disc(6.6, 3, bright, 0, w); disc(4.6, 6, chrome, 2, w, 3.8); put(new T.SphereGeometry(3.8, 40, 24), chrome, 0, 0, 8, w).scale.z = 0.5;
    put(new T.TorusGeometry(15, 1.5, 20, 96), chrome, 0, 0, 6, w);
    for (let i = 0; i < 5; i++) { const s = group(0, 0, 6, 0, w); s.rotation.z = (i / 5) * TAU; put(new T.CylinderGeometry(1.1, 1.1, 21, 24), chrome, 0, 10.5, 0, s); put(new T.SphereGeometry(2, 24, 18), black, 0, 21.5, 0, s); }
    const ease = (a) => { a = Math.min(1, Math.max(0, a)); return a * a * (3 - 2 * a); };
    /** From shut to wide open. The wheel turns and the bolts draw back before the door moves. */
    moves["vault-door"] = (t) => { const k = ease(t / 0.45); w.rotation.z = k * 2.6; bolts.forEach((b) => (b.position.x = R - 3 - k * 5)); hinge.rotation.y = -1.98 * ease((t - 0.38) / 0.62); };
  }
} else {
  // ---- Pegboard wall
  const peg = paint(512, 512, (x) => { x.fillStyle = "#d3def8"; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 2500; i++) { x.fillStyle = `rgb(${190 + rnd() * 40} ${200 + rnd() * 30} 235 / .16)`; x.fillRect(rnd() * 512, rnd() * 512, 3, 1); } for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const [a, b] = [32 + i * 64, 32 + j * 64]; x.fillStyle = "#fff"; x.beginPath(); x.arc(a, b + 1.6, 6.4, 0, 7); x.fill(); x.fillStyle = "#8b97b8"; x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); x.fillStyle = "#59668c"; x.beginPath(); x.arc(a, b - 1.4, 4.6, 0, 7); x.fill(); } });
  peg.repeat.set(20, 5);
  if (home) {
    put(new T.PlaneGeometry(800, 200), mat("#e6ecfb", { roughness: 0.95 }), 0, 70, -30);
    box(800, 9, 1.6, 0, 0, -29.4, white, 0.4);
  } else put(new T.PlaneGeometry(800, 200), mat("#ffffff", { map: peg, roughness: 0.8 }), 0, 70, -30);
  if (!home) for (const x of [-200, 0, 200]) box(0.5, 200, 0.3, x, -30, -30, mat("#b6c1dc"), 0.1);
  // ---- Counter: a worn wooden top over painted drawers
  const top = wood.clone(); top.map = wood.map.clone(); top.map.rotation = 1.571; top.map.repeat.set(1, 3.5); top.map.needsUpdate = true;
  box(800, 7, 84, 0, -7, 4, top, 1.4);
  box(800, 4, 1.4, 0, 0, -29, woodDark, 0.4);
  for (let i = -5; i <= 5; i++) { box(70, 40, 4, i * 72, -49, 38, mat("#3f62e0", { roughness: 0.42 }), 1); lathe([[0, 0], [2.6, 0], [3, 2], [2, 4], [0, 4.4]], chrome, i * 72, -26, 40).rotation.x = 1.571; }
  box(800, 60, 2, 0, -67, 35, mat("#1f3590"), 0.1);
  // Scratches and dropped solder
  for (let i = 0; i < 26; i++) { const s = put(new T.PlaneGeometry(3 + rnd() * 12, 0.25).rotateX(-1.571), mat("#8a5c38", { transparent: true, opacity: 0.55 }), (rnd() - 0.5) * 620, 0.03, -20 + rnd() * 58); s.rotation.y = (rnd() - 0.5) * 0.9; s.castShadow = false; }
  if (home) {
    // Your note hangs on the left and your alerts on the right, so those parts of the wall stay plain.
    const Z = -29;
    { // Window: louvres, a bit of sky, and curtains
      const g = group(-41, 53, Z); const sky = paint(256, 256, (x) => { const s = x.createLinearGradient(0, 0, 0, 256); s.addColorStop(0, "#7fb2ee"); s.addColorStop(1, "#dcecfb"); x.fillStyle = s; x.fillRect(0, 0, 256, 256); x.fillStyle = "rgb(255 255 255 / .8)"; for (const [a, b, q] of [[70, 80, 26], [98, 72, 34], [130, 84, 24], [190, 150, 20], [212, 146, 26]]) { x.beginPath(); x.ellipse(a, b, q * 1.5, q * 0.6, 0, 0, 7); x.fill(); } });
      const glass = put(new T.PlaneGeometry(82, 54), new T.MeshBasicMaterial({ map: sky }), 0, 27, 0.4, g); glass.castShadow = false;
      for (const [w, h, x, y] of [[90, 4, 0, -4], [90, 4, 0, 54], [4, 62, -43, -4], [4, 62, 43, -4], [2.6, 54, 0, 0]]) box(w, h, 4, x, y, 2, white, 0.6, g);
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const l = box(38, 7.6, 0.4, s * 20.6, 1 + i * 8.8, 2.6, mat("#e4f0ff", { roughness: 0.08, transparent: true, opacity: 0.34, envMapIntensity: 4 }), 0.1, g); l.rotation.x = -0.5; }
      rod(1, 118, 0, 0, 7, steel, g).rotation.z = 1.571; g.children.at(-1).position.y = 61;
      for (const s of [-1, 1]) { const w = 17, cloth = new T.PlaneGeometry(w, 68, 70, 8), v = cloth.attributes.position; for (let i = 0; i < v.count; i++) v.setZ(i, Math.sin(v.getX(i) * 2.1) * 1.5 * (1.1 - v.getY(i) / 110)); cloth.computeVertexNormals(); put(cloth, mat("#4a6bea", { roughness: 0.9 }), s * 50, 27, 7.4, g); }
    }
    const frame = (x, y, w, h, m, art) => { const g = group(x, y, Z); box(w, h, 2, 0, 0, 0.6, m, 0.5, g); put(new T.PlaneGeometry(w - 3, h - 3), mat("#ffffff", { map: paint(400, Math.round((400 * (h - 3)) / (w - 3)), art), roughness: 0.6 }), 0, h / 2, 1.8, g).castShadow = false; };
    // A print: hills and a sun
    frame(-276, 60, 34, 44, woodPale, (x, w, h) => { x.fillStyle = "#f6f1e4"; x.fillRect(0, 0, w, h); x.fillStyle = "#e8b04a"; x.beginPath(); x.arc(w * 0.62, h * 0.34, 58, 0, 7); x.fill(); for (const [c, y, a] of [["#8fa7f7", 0.56, 34], ["#2f54eb", 0.68, 26], ["#16235c", 0.82, 20]]) { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 8) x.lineTo(i, h * y + Math.sin(i / 62 + y * 20) * a); x.lineTo(w, h); x.fill(); } });
    { // Clock
      const g = group(270, 80, Z); put(new T.CylinderGeometry(13, 13, 3, 70).rotateX(1.571), blue, 0, 0, 2, g); put(new T.CircleGeometry(11.4, 60), white, 0, 0, 3.7, g).castShadow = false;
      for (let i = 0; i < 12; i++) { const m = put(new T.PlaneGeometry(i % 3 ? 0.6 : 1, i % 3 ? 1.6 : 2.6), black, Math.sin((i / 12) * TAU) * 9.4, Math.cos((i / 12) * TAU) * 9.4, 3.9, g); m.rotation.z = (-i / 12) * TAU; m.castShadow = false; }
      for (const [a, l, w] of [[-0.86, 5.6, 1.1], [0.96, 8.2, 0.8]]) { const m = box(w, l, 0.4, 0, 0, 4.4, black, 0.15, g); m.geometry.translate(0, l / 2, 0); m.position.y = 0; m.rotation.z = a; }
      put(new T.SphereGeometry(0.9, 20, 16), red, 0, 0, 4.8, g);
    }
    { // A shelf: books and a plant
      const g = group(39, 64, -23); box(40, 2.6, 13, 0, 0, 0, wood, 0.5, g); for (const s of [-14, 14]) box(1.6, 8, 10, s, -8, -1, steel, 0.4, g);
      let x = -18; for (const [w, h, m] of [[4, 22, blue], [5.4, 19, white], [3.6, 24, navy], [4.4, 20, yellow]]) { box(w, h, 10, x + w / 2, 2.6, 0, m, 0.5, g); x += w + 0.3; }
      lathe([[0, 0], [5.4, 0], [6.8, 11], [6.2, 11], [5.6, 9.4], [0, 9.4]], ceramic, 9, 2.6, 0, g);
      for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU, t = 7 + (i % 4) * 3; const leaf = put(slab(face([[0, 0], [1.7, 5], [1.5, 9], [0, 14], [-1.5, 9], [-1.7, 5]]), 0.15), mat(["#7d9a86", "#5f7f74", "#94ad97"][i % 3], { roughness: 0.6 }), 9, 11, 0, g); leaf.scale.setScalar(0.55 + t / 22); leaf.rotation.set(Math.cos(a) * 0.5, a, Math.sin(a) * 0.75); }
    }
    { // Photos on a string
      pipe([[-172, 85, Z + 1], [-138, 79, Z + 1], [-104, 85, Z + 1]], 0.25, mat("#8a7a5c")); const shades = [["#a9c4f5", "#2f54eb"], ["#f1d9b0", "#d9785c"], ["#c9d6ff", "#16235c"]];
      shades.forEach(([a, b], i) => { const x = -159 + i * 21, y = 81.5 - Math.sin(((i + 0.6) / 3.2) * Math.PI) * 2, g = group(x, y, Z + 1.4); g.rotation.z = (i % 2 ? 1 : -1) * 0.05; box(15, 18, 0.3, 0, -18, 0, white, 0.1, g); put(new T.PlaneGeometry(12.6, 12), mat("#ffffff", { map: paint(200, 190, (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; c.beginPath(); c.moveTo(0, h); c.lineTo(w * 0.3, h * (0.4 + (i % 3) * 0.1)); c.lineTo(w * 0.55, h * 0.72); c.lineTo(w * 0.75, h * 0.5); c.lineTo(w, h * 0.8); c.lineTo(w, h); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(w * 0.76, h * 0.24, 17, 0, 7); c.fill(); }) }), 0, -7.6, 0.3, g).castShadow = false; box(1.4, 4, 1.4, 0, -1.6, 0.5, woodPale, 0.3, g); });
    }
  } else {
  // ---- Tools, each on its hook
  const Z = -27, tools = new Set(scene.children);
  const hook = (x, y) => pipe([[x, y, -30], [x, y, -25], [x, y + 1.6, -24]], 0.45, chrome, scene, 12);
  const driver = (x, y, m, l = 22) => { hook(x, y - 3); lathe([[0, 0], [1.6, 0], [2.5, 2], [2.5, 11], [1.8, 13], [2.2, 14], [0, 14]], m, x, y - 4, Z + 1); rod(0.55, l, x, y - 4 - l, Z + 1, chrome); };
  [blue, red, navy, yellow, blue, black].forEach((m, i) => driver(-268 + i * 9, 92, m, 16 + (i % 3) * 5));
  const spanner = (x, y, k) => { const g = group(x, y, Z); g.scale.setScalar(k); hook(x, y + 1); box(3.4, 30, 1.4, 0, -34, 0, steel, 0.6, g); put(new T.TorusGeometry(3.4, 1.5, 10, 30), steel, 0, -1, 0, g); put(new T.TorusGeometry(4, 1.8, 10, 30, 4.4), steel, 0, -37, 0, g).rotation.z = -0.65; };
  [1.15, 1, 0.88, 0.76, 0.66].forEach((k, i) => spanner(-196 + i * 11, 96, k));
  { const g = group(-122, 92, Z); hook(-126, 91); hook(-118, 91); const h = rod(1.9, 40, 0, -44, 0, wood, g, 1.5); h.position.y = -22; box(26, 7.5, 6.5, 2, -2, 0, steel, 1.4, g); const c = pipe([[-10, 2, 0], [-17, 3, 0], [-22, -1, 0]], 1.8, steel, g); c.position.x = -1; box(5.4, 14, 5, 0, -44, 0, blue, 1.4, g); }
  { const g = group(-78, 88, Z); hook(-78, 89); for (const s of [-1, 1]) { pipe([[s * 0.5, 0, 0], [s * 5, -11, 0], [s * 5.6, -22, 0], [s * 4, -32, 0]], 1.9, blue, g); pipe([[s * 0.8, 0, 0], [s * 2.6, 5, 0], [s * 0.7, 14, 0]], 1.5, steel, g); } put(new T.CylinderGeometry(2.6, 2.6, 2.4, 24).rotateX(1.571), steel, 0, 1, 0, g); }
  { hook(-36, 94); for (let i = 0; i < 6; i++) put(new T.TorusGeometry(12 + i * 0.55, 0.9, 10, 70), [navy, red][i % 2 ? 1 : 0], -36 + (i % 2) * 0.7, 81.5 - i * 0.6, Z + i * 0.7); }
  { const g = group(14, 84, Z); hook(14, 95); put(new T.TorusGeometry(8.4, 3.4, 16, 60), yellow, 0, 0, 1, g); hook(42, 95); put(new T.TorusGeometry(7, 3.2, 16, 60), black, 28, 1.5, 1, g); hook(64, 95); put(new T.TorusGeometry(5.6, 2.8, 16, 60), white, 50, 3, 1, g); }
  { // Meter
    const g = group(100, 60, Z + 1); hook(100, 96); box(23, 36, 6, 0, 0, 0, yellow, 3, g); box(18, 31, 1, 0, 2.5, 3, black, 1.4, g);
    const read = paint(260, 130, (x) => { x.fillStyle = "#cbd8c4"; x.fillRect(0, 0, 260, 130); x.fillStyle = "#18221a"; x.font = "600 84px monospace"; x.fillText("12.6", 26, 94); }); put(new T.PlaneGeometry(14.5, 7.4), mat("#ffffff", { map: read }), 0, 27, 3.6, g).castShadow = false;
    put(new T.CylinderGeometry(5, 5, 1.6, 40).rotateX(1.571), navy, 0, 14, 4, g); box(1, 7, 0.6, 0, 10.6, 4.7, white, 0.2, g); pipe([[-5, 4, 4], [-8, -8, 6], [-18, -18, 4], [-22, 0, 2], [-20, 20, 1]], 0.6, red, g); pipe([[5, 4, 4], [8, -10, 6], [20, -20, 4], [23, -2, 2], [21, 18, 1]], 0.6, black, g); pipe([[0, 36, 0], [-5, 41, 0], [0, 45, -1], [5, 41, 0], [0, 36, 0]], 0.6, black, g);
  }
  { // Saw
    const g = group(172, 74, Z); hook(148, 82); hook(190, 78); const b = put(slab(face([[0, 9], [56, 2], [56, -4], ...Array.from({ length: 56 }, (_, i) => [56 - i, -4 - (i % 2) * 1.3 - i * 0.11])]), 0.6), steel, -16, 0, 0, g); b.position.z = 0; put(slab(face([[0, 13], [-16, 11], [-20, 2], [-17, -13], [-2, -12], [3, 0]], [[[-5, 7], [-12, 6], [-13, -7], [-6, -7]]]), 2.4), wood, -14, 0, -0.8, g);
  }
  { const g = group(244, 90, Z); hook(240, 88); hook(248, 88); for (const s of [-1, 1]) { put(new T.TorusGeometry(5, 1.4, 12, 40), blue, s * 5.4, -2, 0, g); const b = put(slab(face([[-1.6, 0], [1.8, 0], [0.6, -30], [0, -31]]), 0.6), steel, s * 2, -7, s * 0.4, g); b.rotation.z = s * -0.13; } }
  { hook(290, 96); const s = box(11, 70, 0.8, 290, 28, Z, woodPale, 0.2); s.position.y = 62; const m = paint(110, 700, (x) => { x.fillStyle = "#ddbb8c"; x.fillRect(0, 0, 110, 700); x.fillStyle = "#3a2a18"; for (let i = 0; i < 70; i++) x.fillRect(0, i * 10, i % 5 ? 22 : 44, 1.8); }); put(new T.PlaneGeometry(10.6, 69), mat("#ffffff", { map: m }), 290, 62, Z + 0.5).castShadow = false; }
  // Low enough to clear the bar at the top of the page
  for (const o of scene.children) if (!tools.has(o)) o.position.y -= 9;
  // Jars of small parts against the wall, out at the ends
  for (const [x, c] of [[-306, "#d9785c"], [-286, "#e8b04a"], [286, "#7f95c9"], [306, "#d9785c"]]) { lathe([[0, 0], [7.6, 0], [8, 1], [8, 15], [6.6, 18], [6.6, 19]], mat("#e8f1fb", { roughness: 0.05, transparent: true, opacity: 0.38, envMapIntensity: 5 }), x, 0, -18); rod(7.2, 3.4, x, 18.6, -18, blue); for (let i = 0; i < 46; i++) { const a = rnd() * 6.3, r = rnd() * 6; const b = put(new T.CylinderGeometry(1, 1, 1.2, 8), i % 3 ? steel : mat(c), x + Math.cos(a) * r, 1.4 + rnd() * 10, -18 + Math.sin(a) * r); b.rotation.set(rnd() * 3, rnd() * 3, 0); } }
  }
}

let ground;
if (alone) { ground = put(new T.PlaneGeometry(600, 300).rotateX(-Math.PI / 2), new T.ShadowMaterial({ color: "#2a1508", opacity: 0.5 }), 0, -0.05, 0); ground.castShadow = false; }
window.only = (id) => Object.entries(things).forEach(([k, g]) => (g.visible = k === id));
window.things = Object.keys(things);
window.moves = Object.keys(moves);
open({ pose: (id, t) => moves[id](t), W, H, eye, aim: new T.Vector3(0, 40, 0), key: new T.Vector3(-0.55, 1.25, 0.95), front: { x: 0, z: 1 }, ground, strength: alone ? 0.92 : 0.86 });
