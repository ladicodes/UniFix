// A hostel room with one broken thing for each trade. The two walls are at x=0 and z=0.
import * as T from "three";
import { RoundedBoxGeometry } from "/addons/geometries/RoundedBoxGeometry.js";
import { scene, rnd, mat, put, box, rod, pipe, lathe, group, paint, crumple, wood, woodDark, woodPale, terrazzo, wall, chrome, steel, white, black, ceramic, face, slab, open } from "/kit.js";

const W = 2400, H = 1700;
const TAU = Math.PI * 2;
/** What moves, kept as each thing is built. The moves themselves are at the end. */
const live = { slats: [], clothes: [], heaps: [] };
const eye = new T.PerspectiveCamera(21, W / H, 100, 4000);
const AIM = new T.Vector3(222, 98, 142);
eye.position.copy(AIM).add(new T.Vector3(1, 0.68, 1.08).normalize().multiplyScalar(1560));
eye.lookAt(AIM);

const gloss = mat("#4f74cf", { roughness: 0.38 });
// ---- Shell
const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
const [L, D, TALL] = [430, 345, 262];
const WIN = [150, 122, 282, 200];
put(slab(face(rect(-10, 0, L, TALL), [rect(...WIN)]), 10), wall, 0, 0, -10);
put(slab(face(rect(0, 0, D, TALL)), 10), wall, 0, 0, 0).rotation.y = -Math.PI / 2;
const floor = put(slab(face(rect(-10, -10, L, D)), 12), [mat("#ffffff", { map: terrazzo, roughness: 0.32 }), mat("#c3c4c4", { roughness: 0.9 })], 0, 0, 0);
floor.rotation.x = Math.PI / 2;
// Gloss paint on the lower half, the way every hostel has it
box(L, 108, 0.6, L / 2, 0, 0.3, gloss, 0.1);
box(0.6, 108, D, 0.3, 0, D / 2, gloss, 0.1);
box(L, 2.2, 0.9, L / 2, 108, 0.4, mat("#22356f", { roughness: 0.4 }), 0.1);
box(0.9, 2.2, D, 0.4, 108, D / 2, mat("#22356f", { roughness: 0.4 }), 0.1);
box(L, 9, 1.6, L / 2, 0, 0.9, mat("#26304f", { roughness: 0.4 }), 0.4);
box(1.6, 9, D, 0.9, 0, D / 2, mat("#26304f", { roughness: 0.4 }), 0.4);

// ---- Louvre window
{
  const [a, b, c, d] = WIN, m = (a + c) / 2;
  put(new T.PlaneGeometry(c - a, d - b), new T.MeshBasicMaterial({ color: "#d5e6f7" }), m, (b + d) / 2, -9.5).castShadow = false;
  for (const x of [a, m, c]) box(4, d - b, 11, x, b, -4.5, white, 0.5);
  for (const y of [b - 2, d - 2]) box(c - a + 6, 4, 13, m, y, -4, white, 0.5);
  const glass = mat("#bcd8ea", { roughness: 0.08, transparent: true, opacity: 0.62, envMapIntensity: 4 });
  for (let i = 0; i < 9; i++) for (const s of [0, 1]) {
    const w = (c - a) / 2 - 5;
    const p = box(w, 0.6, 9, a + 2.5 + w / 2 + s * (w + 5), b + 5 + i * 8, -3, glass, 0.2);
    p.rotation.x = 0.75;
    live.slats.push(p);
    p.castShadow = false;
  }
}

// ---- AC, with ice on its grille and a stain down the wall
{
  const g = group(216, 214, 0);
  box(98, 31, 23, 0, 0, 12, white, 5, g);
  box(90, 5.5, 2, 0, 3, 22.6, mat("#343a46"), 0.8, g);
  for (let i = 0; i < 3; i++) box(88, 0.7, 5, 0, 3.6 + i * 1.7, 23, mat("#e8e9ea"), 0.2, g).rotation.x = 0.5;
  box(94, 0.5, 0.6, 0, 12, 23.4, mat("#c9ccd1"), 0.1, g);
  box(7, 2, 0.6, 36, 17, 23.5, mat("#13182a"), 0.3, g);
  const ice = mat("#e9f5ff", { roughness: 0.25, transparent: true, opacity: 0.92, envMapIntensity: 2 });
  for (let i = 0; i < 24; i++) {
    const x = -40 + i * 1.5 + rnd() * 2, h = 3 + rnd() * 9 * Math.sin((i / 24) * Math.PI);
    put(new T.ConeGeometry(0.7 + rnd() * 0.7, h, 10).rotateX(Math.PI), ice, x, 4 - h / 2, 23.5 + rnd() * 1.5, g);
    put(new T.SphereGeometry(1.2 + rnd() * 1.4, 12, 10), ice, x, 4 + rnd() * 2, 23.4, g);
  }
  pipe([[49, 12, 8], [62, 12, 5], [66, 4, 3], [66, -60, 2.5], [67, -104, 2.5]], 1.7, mat("#eceae4"), g);
}

// ---- Desk and chair, laptop with a broken hinge, phone with a broken screen
{
  const g = group(214, 0, 36);
  box(156, 4, 64, 0, 71, 0, wood, 0.8, g);
  for (const x of [-73, 73]) for (const z of [-27, 27]) box(5, 71, 5, x, 0, z, woodDark, 0.6, g);
  box(141, 10, 2, 0, 61, 27, woodDark, 0.4, g);
  const c = group(196, 0, 122, 0.35);
  box(40, 3.5, 40, 0, 43, 0, woodPale, 1.4, c);
  for (const x of [-17, 17]) {
    box(3.6, 43, 3.6, x, 0, -17, woodPale, 0.5, c);
    box(3.6, 88, 3.6, x, 0, 17, woodPale, 0.5, c);
  }
  for (const y of [58, 68, 78]) box(34, 6, 1.8, 0, y, 17, woodPale, 0.6, c);

  const lap = group(-28, 75, 1, 0.3, g);
  lap.scale.setScalar(1.35);
  const alu = mat("#b9bec8", { metalness: 0.65, roughness: 0.42, envMapIntensity: 3 });
  box(35, 1.7, 24.5, 0, 0, 0, alu, 0.8, lap);
  const keys = paint(700, 300, (x) => {
    x.fillStyle = "#b4b9c3";
    x.fillRect(0, 0, 700, 300);
    for (let r = 0; r < 5; r++) for (let k = 0; k < 13; k++) {
      if (r === 2 && (k === 4 || k === 5)) { x.fillStyle = "#7c818b"; x.fillRect(12 + k * 52, 10 + r * 57, 44, 48); continue; }
      x.fillStyle = "#1c1f27";
      x.beginPath();
      x.roundRect(r === 4 && k > 3 && k < 9 ? 12 + 4 * 52 : 12 + k * 52, 10 + r * 57, r === 4 && k > 3 && k < 9 ? 252 : 44, 48, 7);
      x.fill();
    }
  });
  put(new T.PlaneGeometry(30, 12.5).rotateX(-Math.PI / 2), mat("#ffffff", { map: keys }), 0, 1.76, -3.4, lap).castShadow = false;
  box(10, 0.1, 5.5, 0, 1.7, 7.7, mat("#a5abb7", { roughness: 0.3 }), 0.05, lap);
  const lid = group(0, 1.5, -12, 0, lap);
  lid.rotation.set(-0.3, -0.07, 0.11);
  box(35, 23.5, 0.9, 0.6, 0.9, 0, alu, 0.4, lid);
  live.lid = lid;
  const screen = paint(1024, 640, (x) => {
    const f = x.createLinearGradient(0, 0, 1024, 640);
    f.addColorStop(0, "#1b2f86");
    f.addColorStop(1, "#4b78ff");
    x.fillStyle = f;
    x.fillRect(0, 0, 1024, 640);
    x.fillStyle = "white";
    x.font = "600 150px sans-serif";
    x.fillText(":(", 90, 220);
    x.font = "500 38px sans-serif";
    x.fillText("Your device ran into a problem.", 90, 310);
    x.globalAlpha = 0.6;
    x.fillRect(90, 360, 420, 16);
    x.fillRect(90, 396, 300, 16);
    x.globalAlpha = 1;
    for (let i = 0; i < 9; i++) { x.fillStyle = ["#ff4fa3", "#49ffd0", "#ffffff", "#0b0f20"][i % 4]; x.fillRect(790 + i * 13 + rnd() * 8, 0, 1 + rnd() * 5, 640); }
    x.fillStyle = "#05070f";
    x.beginPath();
    x.moveTo(1024, 640);
    x.lineTo(1024, 330);
    x.quadraticCurveTo(910, 420, 880, 520);
    x.quadraticCurveTo(840, 600, 760, 640);
    x.fill();
  });
  live.screen = put(new T.PlaneGeometry(32.5, 20.3), new T.MeshBasicMaterial({ map: screen }), 0.6, 13, 0.55, lid);
  live.screen.castShadow = false;
  // Loose hinge
  pipe([[-14, 1, -12], [-15.5, 2.8, -11.4], [-14.6, 4, -11.8]], 0.28, black, lap);
  box(3.4, 1.1, 1.8, -14.2, 1.7, -11.6, steel, 0.3, lap);

  const books = [["#b9472f", 27, 4.2, 20], ["#e9e3d3", 25, 3.2, 18.5], ["#22356f", 26, 5, 19.5]];
  let y = 75;
  books.forEach(([col, w, h, d], i) => {
    const b = group(43, y, -11, 0.5 + i * 0.09, g);
    box(w, h, d, 0, 0, 0, mat(col, { roughness: 0.6 }), 0.5, b);
    box(w - 1, h - 1.2, d, 0, 0.6, 0.35, mat("#f4efe2"), 0.1, b);
    y += h;
  });
  const ph = group(50, 75, 12, 0.72, g);
  ph.scale.setScalar(1.5);
  ph.rotation.order = "YXZ";
  ph.rotation.x = -0.42;
  box(8, 17, 0.9, 0, 0.2, 0, mat("#15181f", { metalness: 0.5, roughness: 0.25, envMapIntensity: 3 }), 0.45, ph).geometry = new RoundedBoxGeometry(8, 17, 0.9, 6, 0.44);
  const crack = paint(720, 1530, (x) => {
    const f = x.createLinearGradient(0, 0, 500, 1530);
    f.addColorStop(0, "#5f86ff");
    f.addColorStop(1, "#142769");
    x.fillStyle = f;
    x.fillRect(0, 0, 720, 1530);
    x.fillStyle = "white";
    x.font = "300 190px sans-serif";
    x.textAlign = "center";
    x.fillText("14:20", 360, 340);
    x.font = "400 44px sans-serif";
    x.fillText("Battery 3%", 360, 420);
    const [cx, cy] = [500, 980];
    const arms = Array.from({ length: 23 }, (_, i) => (i / 23) * 6.283 + rnd() * 0.22);
    x.lineJoin = "round";
    const at = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    for (let ring = 0; ring < 6; ring++) {
      const r = 34 * 1.75 ** ring;
      for (let i = 0; i < arms.length; i++) {
        if (rnd() < 0.25) continue;
        x.fillStyle = `rgb(255 255 255 / ${0.03 + rnd() * 0.2})`;
        x.beginPath();
        x.moveTo(...at(arms[i], r * (0.8 + rnd() * 0.3)));
        x.lineTo(...at(arms[(i + 1) % 23], r * (0.8 + rnd() * 0.3)));
        x.lineTo(...at(arms[(i + 1) % 23], r * 1.7));
        x.fill();
        x.strokeStyle = `rgb(255 255 255 / ${0.4 + rnd() * 0.5})`;
        x.lineWidth = 1.5 + rnd() * 3;
        x.stroke();
      }
    }
    for (const a of arms) {
      x.strokeStyle = "rgb(255 255 255 / .92)";
      x.lineWidth = 2 + rnd() * 4;
      x.beginPath();
      x.moveTo(cx, cy);
      const end = 300 + rnd() * 1000;
      for (let r = 60; r < end; r += 90) x.lineTo(...at(a + (rnd() - 0.5) * 0.09, r));
      x.stroke();
    }
    x.fillStyle = "#04060c";
    x.beginPath();
    x.arc(cx, cy, 26, 0, 7);
    x.fill();
  });
  live.phone = ph;
  live.glass = put(new T.PlaneGeometry(7.3, 16), new T.MeshBasicMaterial({ map: crack }), 0, 8.7, 0.47, ph);
  live.glass.castShadow = false;
  // Mug of pens
  lathe([[0, 0], [4, 0], [4.2, 1], [4.2, 10], [3.8, 10], [3.8, 1], [0, 1]], mat("#f0d9c8", { roughness: 0.3 }), 66, 75, -16, g);
  for (let i = 0; i < 4; i++) { const p = rod(0.4, 15, 65 + i * 0.9, 77, -16 + (i % 2), mat(["#2f54eb", "#b9472f", "#1a1c22", "#e8b04a"][i]), g); p.rotation.set((i - 1.5) * 0.12, 0, (i - 1.5) * -0.13); }
  pipe([[-55, 76, -4], [-66, 75.7, -14], [-70, 74, -29], [-72, 50, -34.5], [-76, 32, -34.6]], 0.4, black, g);
}

// ---- Wardrobe with a door off its top hinge
{
  const g = group(368, 0, 31);
  const [w, h, d] = [96, 196, 58];
  box(w, 3, d, 0, 8, 0, wood, 0.4, g);
  box(w + 4, 4, d + 3, 0, h - 4, 0.6, woodDark, 0.8, g);
  box(w, h - 8, 2, 0, 8, -d / 2 + 1, woodDark, 0.2, g);
  for (const x of [-w / 2 + 1.2, 0, w / 2 - 1.2]) box(2.4, h - 8, d, x, 4, 0, wood, 0.3, g);
  for (const y of [60, 105, 150]) box(w / 2, 2, d - 5, -w / 4, y, 0, wood, 0.2, g);
  box(w, 8, 2, 0, 0, d / 2 - 4, woodDark, 0.3, g);
  const door = (x, parent) => {
    box(w / 2 - 1, h - 14, 2.4, x, 0, 0, wood, 0.5, parent);
    box(w / 2 - 14, 76, 0.9, x, 96, 1.4, woodPale, 0.5, parent);
    box(w / 2 - 14, 72, 0.9, x, 12, 1.4, woodPale, 0.5, parent);
  };
  const left = group(-w / 2, 9, d / 2 + 1.4, 0, g);
  door(w / 4, left);
  put(new T.SphereGeometry(1.7, 20, 16), chrome, w / 2 - 5, 86, 3.4, left);
  const off = group(w / 2 - 1, 5, d / 2 + 1.4, 0, g);
  off.rotation.order = "YZX";
  off.rotation.set(0.05, 0.92, 0.115);
  door(-w / 4, off);
  live.door = off;
  put(new T.SphereGeometry(1.7, 20, 16), chrome, -w / 2 + 5, 86, 3.4, off);
  box(3, 7, 1, w / 2 - 2.4, 164, d / 2 + 0.6, steel, 0.2, g).rotation.z = 0.5;
  for (const y of [160, 26]) box(4, 7, 0.7, -2, y, -1.4, steel, 0.2, off);
  // Clothes inside
  rod(1, w / 2, 0, 0, 0, chrome, g).position.set(w / 4, 172, 2);
  g.children.at(-1).rotation.z = Math.PI / 2;
  ["#b9472f", "#e9e3d3", "#22356f", "#7f95c9", "#d9a08a", "#2b2f3a"].forEach((c, i) => {
    const cloth = crumple(new T.BoxGeometry(4.5, 74 + (i % 3) * 14, 38, 3, 14, 10), 0.13, (x, y, z, n) => [x + n * 0.8, y, z + n * 0.7]);
    live.clothes.push(put(cloth, mat(c, { roughness: 1 }), 7 + i * 6.4, 130 - (i % 3) * 7, 0, g));
  });
  box(38, 24, 40, -w / 4, 200 - 4, 0, mat("#c79a68", { roughness: 0.9 }), 0.6, g);
  // Screws on the floor
  for (const [x, z] of [[62, 62], [70, 50], [52, 71]]) { const s = rod(0.7, 4, x, 0.6, z, steel, g); s.rotation.z = 1.5; s.rotation.y = x; }
}

// ---- Basin with a tap that won't stop
{
  const g = group(0, 0, 66);
  lathe([[0, 0], [10, 0.4], [19, 5], [25, 15], [27, 17.5], [27, 19], [25, 19], [22.5, 15], [16, 5.5], [2.4, 3], [2.4, 1]], ceramic, 29, 66, 0, g).scale.z = 1.12;
  box(16, 17, 48, 8.5, 68, 0, ceramic, 3.5, g);
  lathe([[8, 0], [10, 2], [7.5, 16], [8, 44], [11, 66]], ceramic, 22, 0, 0, g);
  rod(2.8, 1, 29, 69, 0, chrome, g);
  rod(3, 3, 11, 85, 0, chrome, g);
  pipe([[11, 86, 0], [11, 98, 0], [14, 104, 0], [21, 104.5, 0], [25.5, 100, 0], [26, 95.5, 0]], 1.7, chrome, g);
  for (const a of [0, 1.57]) { const s = rod(0.9, 11, 11, 106.5, 0, chrome, g); s.rotation.set(Math.PI / 2, 0, 0); s.rotation.z = a; }
  rod(1.5, 6, 11, 102, 0, chrome, g);
  const water = mat("#cfe8ff", { roughness: 0.02, transparent: true, opacity: 0.75, envMapIntensity: 7 });
  live.basin = g;
  live.water = water;
  put(new T.CircleGeometry(20.5, 48).rotateX(-Math.PI / 2), water, 29, 78.6, 0, g).castShadow = false;
  live.bead = put(new T.SphereGeometry(1.25, 20, 16), water, 26, 93.2, 0, g);
  live.bead.scale.y = 1.4;
  // Rusty pipe, a rag tied round it, and a bucket
  pipe([[3, 40, 14], [12, 42, 16], [17, 50, 14], [17, 68, 11]], 1.6, steel, g);
  put(crumple(new T.TorusGeometry(2.6, 1.9, 14, 30), 0.5, (x, y, z, n) => [x + n * 0.5, y + n * 0.6, z + n * 0.5]).rotateY(1.5), mat("#b9472f", { roughness: 1 }), 12, 43, 16, g);
  const mirror = new T.MeshBasicMaterial({ map: paint(128, 256, (x) => { const f = x.createLinearGradient(0, 0, 128, 256); f.addColorStop(0, "#dfe9f6"); f.addColorStop(0.45, "#b9cbe2"); f.addColorStop(0.46, "#cddcee"); f.addColorStop(1, "#9fb4d2"); x.fillStyle = f; x.fillRect(0, 0, 128, 256); }) });
  box(1.6, 62, 46, 1.2, 124, 0, woodDark, 0.6, g);
  box(0.4, 57, 41, 2.2, 126.5, 0, mirror, 0.1, g);
  // Water running over and on to the floor
  const pool = (pts, x, z, parent = scene) => {
    const s = new T.Shape();
    s.setFromPoints(new T.CatmullRomCurve3(pts.map(([a, b]) => new T.Vector3(a, b, 0)), true).getPoints(120).map((p) => new T.Vector2(p.x, p.y)));
    const m = put(new T.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelSize: 0.7, bevelThickness: 0.35, bevelSegments: 4 }).rotateX(-Math.PI / 2), mat("#a9c6de", { roughness: 0.02, transparent: true, opacity: 0.55, envMapIntensity: 8 }), x, 0.1, z, parent);
    m.castShadow = false;
    return m;
  };
  pool([[20, 0], [14, 18], [0, 15], [-18, 22], [-25, 4], [-16, -14], [2, -12], [16, -20]], 52, 6, g);
  window.pool = pool;
  const b = group(58, 0, -20, 0.4, g);
  lathe([[0, 0], [11, 0], [11.5, 1], [15.5, 27], [16.6, 27.5], [16.4, 29], [14.8, 29], [10.6, 1.6], [0, 1.6]], mat("#2f54eb", { roughness: 0.35 }), 0, 0, 0, b);
  put(new T.CircleGeometry(13.4, 48).rotateX(-Math.PI / 2), water, 0, 21, 0, b).castShadow = false;
  pipe([[-15.5, 27, 0], [-17, 20, 6], [-10, 12, 15], [3, 10, 18], [13, 15, 13], [15.6, 27, 0]], 0.4, steel, b);
}

// ---- Tube light hanging by one end, over the bed
{
  const g = group(4, 236, 226);
  box(5, 5, 124, 0, 0, 0, white, 0.8, g);
  for (const z of [-60, 60]) box(7, 7, 3, 2.5, -2, z, mat("#d8dade"), 0.6, g);
  const t = group(5, 1, -58, 0, g);
  t.rotation.x = 0.4;
  const tube = put(new T.CylinderGeometry(1.7, 1.7, 112, 28).rotateX(Math.PI / 2), mat("#f4f7fb", { roughness: 0.2, emissive: "#9db4dd", emissiveIntensity: 0.25 }), 0, 0, 57, t);
  live.tube = t;
  live.gas = tube.material;
  for (const z of [1.5, 112.5]) put(new T.CylinderGeometry(1.8, 1.8, 3.4, 28).rotateX(Math.PI / 2), chrome, 0, 0, z, t);
  for (const z of [6, 107]) put(new T.CylinderGeometry(1.74, 1.74, 9, 28).rotateX(Math.PI / 2), mat("#4a4652", { transparent: true, opacity: 0.6 }), 0, 0, z, t);
  pipe([[2, 2, 58], [8, -5, 66], [4, -14, 61], [9, -22, 68], [7, -27, 64]], 0.45, mat("#b9472f"), g);
  pipe([[2, 2, 57], [5, -7, 71], [8, -12, 70], [5, -19, 75]], 0.45, black, g);
}

// ---- Bed
{
  const g = group(52, 0, 246);
  const [w, l] = [92, 186];
  for (const x of [-w / 2, w / 2]) for (const z of [-l / 2, l / 2]) rod(2, z < 0 ? 92 : 66, x, 0, z, mat("#2b3350", { roughness: 0.35 }), g);
  for (const [z, ys] of [[-l / 2, [60, 88]], [l / 2, [44, 62]]]) for (const y of ys) { const r = rod(1.5, w, 0, 0, 0, mat("#2b3350", { roughness: 0.35 }), g); r.position.set(0, y, z); r.rotation.z = Math.PI / 2; }
  box(w, 5, l, 0, 30, 0, mat("#2b3350", { roughness: 0.35 }), 1, g);
  const stripe = paint(256, 256, (x) => { x.fillStyle = "#eef1f7"; x.fillRect(0, 0, 256, 256); x.fillStyle = "#8aa3e2"; for (let i = 0; i < 8; i++) x.fillRect(i * 32, 0, 9, 256); x.fillStyle = "#c26a55"; for (let i = 0; i < 8; i++) x.fillRect(i * 32 + 15, 0, 3, 256); });
  box(w - 3, 17, l - 4, 0, 35, 0, mat("#ffffff", { map: stripe, roughness: 1 }), 5, g);
  const pillow = new T.SphereGeometry(1, 60, 40);
  crumple(pillow, 1.6, (x, y, z, n) => { const e = (a) => Math.sign(a) * Math.abs(a) ** 0.55; return [e(x) * 33, y * (9 + n * 1.2), e(z) * 20]; });
  const pl = put(pillow, mat("#fafafa", { roughness: 1 }), -2, 58, -66, g);
  pl.rotation.set(-0.16, 0.12, 0);
  // Blanket, thrown back and falling over the side
  const cover = crumple(new T.PlaneGeometry(150, 104, 130, 90), 0.055, (x, y, z, n) => {
    const side = w / 2 + 2.5, over = Math.max(0, x - side);
    const soft = Math.min(1, over / 6);
    return [over ? side + 4.5 * soft + n * 1.6 : x, y + n * 1.4, over ? 56 - over + n * 0.6 : 55.6 + n * 2.1 + Math.exp(-(((y - 50) / 7) ** 2)) * 7];
  });
  cover.rotateX(-Math.PI / 2);
  const p = put(cover, mat("#2f54eb", { roughness: 1 }), 0, 0, 38, g);
  p.position.x = 0;
}

// ---- Shirt on a hanger, torn at the side
{
  const g = group(3, 0, 134);
  live.shirt = g;
  const s = new T.Shape();
  [[-10, 0], [-24, -5], [-40, -27], [-28, -36], [-21, -25], [-22, -72], [22, -72], [23, -52], [15, -49], [21, -45], [13, -41], [20, -37], [16, -33], [21, -25], [28, -36], [40, -27], [24, -5], [10, 0]].forEach(([x, y], i) => s[i ? "lineTo" : "moveTo"](x, y));
  s.quadraticCurveTo(0, -11, -10, 0);
  const geo = new T.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 2, curveSegments: 20 });
  const shirt = put(geo, mat("#d9785c", { roughness: 1 }), 0, 212, 0, g);
  shirt.rotation.y = Math.PI / 2;
  // Folds, drawn as shading: a flat sheet can't be bent this finely
  const folds = paint(512, 512, (x) => { for (let i = 0; i < 15; i++) { const a = rnd() * 512; const f = x.createLinearGradient(a, 0, a + 46, 0); f.addColorStop(0, "rgb(80 20 10 / 0)"); f.addColorStop(0.5, "rgb(80 20 10 / .3)"); f.addColorStop(1, "rgb(80 20 10 / 0)"); x.fillStyle = f; x.fillRect(a, 0, 46, 512); } const up = x.createLinearGradient(0, 0, 0, 512); up.addColorStop(0, "#000"); up.addColorStop(0.35, "transparent"); x.globalCompositeOperation = "destination-out"; x.fillStyle = up; x.fillRect(0, 0, 512, 512); });
  const inner = put(new T.PlaneGeometry(41, 48), mat("#ffffff", { map: folds, transparent: true, depthWrite: false }), 1.9, 212 - 47, 0, g);
  inner.rotation.y = Math.PI / 2;
  inner.castShadow = false;
  pipe([[1, 214, -22], [1, 219, -11], [1, 222, 0], [1, 219, 11], [1, 214, 22]], 0.8, woodPale, g);
  pipe([[1, 222, 0], [1, 227, 0], [0.5, 230, 2.4], [0.5, 232.5, 0], [0, 231, -2.4]], 0.4, chrome, g);
  for (let i = 0; i < 5; i++) pipe([[2, 171 - i * 3.6, -14 - i], [4, 169 - i * 3.6, -17 - i], [3, 164 - i * 3.6 - rnd() * 4, -20 - i]], 0.17, mat("#8d3a24"), g, 16);
}

// ---- Laundry, more than the basket can hold
{
  const g = group(322, 0, 262, 0.3);
  live.basket = g;
  const weave = paint(512, 256, (x) => { x.fillStyle = "#c69a63"; x.fillRect(0, 0, 512, 256); for (let r = 0; r < 16; r++) for (let c = 0; c < 32; c++) { x.fillStyle = (r + c) % 2 ? "#a97b45" : "#dcb680"; x.beginPath(); x.roundRect(c * 16 + 1, r * 16 + 1.5, 14, 13, 5); x.fill(); } });
  lathe([[0, 0], [22, 0], [23, 1], [30, 42], [31.5, 43], [31.5, 45.5], [29, 45.5], [21, 2], [0, 2]], mat("#ffffff", { map: weave, roughness: 0.8, bumpMap: weave, bumpScale: 3 }), 0, 0, 0, g);
  const heap = (x, y, z, a, b, c, col, k = 0.14) => { const s = put(crumple(new T.IcosahedronGeometry(1, 24).scale(a, b, c), k, (p, q, r, n) => { const e = 1 + n * 0.17 + 0.07 * Math.sin(p * 0.8 + q * 0.5) ; return [p * e, q * e, r * e]; }), mat(col, { roughness: 1 }), x, y, z, g); s.rotation.y = x; live.heaps.push(s); };
  heap(-7, 46, 4, 19, 11, 17, "#e9e3d3");
  heap(11, 47, -6, 17, 12, 16, "#7f95c9", 0.18);
  heap(2, 57, 2, 16, 9, 14, "#d9785c", 0.2);
  heap(15, 45, 14, 13, 9, 11, "#22356f", 0.2);
  heap(-15, 48, -12, 13, 9, 12, "#f7f7f5", 0.2);
  heap(41, 4, 22, 18, 5, 13, "#22356f", 0.2);
  heap(-4, 4, 46, 16, 4.6, 12, "#e9e3d3", 0.2);
  // A towel over the edge
  const towel = crumple(new T.PlaneGeometry(22, 62, 30, 70), 0.12, (x, y, z, n) => { const t = y + 31; return t < 40 ? [x + n, 5 + t, 34 - (40 - t) * -0.02 + n * 1.1 + 0] : [x + n, 45 + Math.sin((t - 40) / 7) * 2, 34 - (t - 40) + n]; });
  live.towel = put(towel, mat("#f3f1ec", { roughness: 1 }), 0, 1, 0, g);
  live.towel.rotation.y = -0.4;
}

// ---- A spill nobody has cleaned, with the mop still in its bucket
{
  const g = group(186, 0, 238);
  const m = window.pool([[34, 2], [24, 21], [4, 17], [-14, 27], [-36, 15], [-29, -6], [-39, -19], [-12, -23], [8, -15], [26, -20]], 0, 0, g);
  m.material = mat("#7a3b1e", { roughness: 0.04, transparent: true, opacity: 0.82, envMapIntensity: 5 });
  for (let i = 0; i < 12; i++) put(new T.SphereGeometry(0.8 + rnd() * 1.6, 14, 10).scale(1, 0.25, 1), m.material, (rnd() - 0.5) * 100, 0.2, (rnd() - 0.5) * 72, g).castShadow = false;
  const c = lathe([[0, 0], [5, 0], [5.4, 1], [7, 17], [6.5, 17], [5, 1.4], [0, 1.4]], mat("#f0f0ee", { roughness: 0.3 }), 20, 6.6, -6, g);
  c.rotation.set(0, 0.6, Math.PI / 2 + 0.06);
  live.cup = c;
  live.spill = g;
  const b = group(64, 0, 24, 0, g);
  lathe([[0, 0], [12, 0], [12.5, 1], [16, 25], [17, 25.4], [17, 27], [15, 27], [11.5, 1.6], [0, 1.6]], mat("#cfd4de", { roughness: 0.4 }), 0, 0, 0, b);
  put(new T.CircleGeometry(14, 40).rotateX(-Math.PI / 2), mat("#8c8478", { roughness: 0.05, envMapIntensity: 4 }), 0, 18, 0, b);
  live.mop = group(0, 14, 0, 0, b);
  pipe([[2, 0, 0], [-6, 60, -4], [-14, 120, -8]], 1.3, woodPale, live.mop);
  for (let i = 0; i < 34; i++) { const a = rnd() * 6.3, r = 5 + rnd() * 7; pipe([[1, 27, 0], [1 + Math.cos(a) * r * 0.6, 26, Math.sin(a) * r * 0.6], [1 + Math.cos(a) * r, 17, Math.sin(a) * r]], 0.75, mat(["#e8e4d8", "#d5cfbf"][i % 2], { roughness: 1 }), b, 12); }
}

// ---- Generator, outside on its slab
{
  const g = group(502, 0, 74);
  box(108, 7, 116, 0, -12, 0, mat("#bfc0bd", { roughness: 1 }), 1, g);
  const f = group(0, -5, 0, 0.12, g);
  live.engine = f;
  const frame = mat("#20242e", { roughness: 0.4 });
  for (const z of [-28, 28]) pipe([[-36, 3, z], [-37, 26, z], [-35, 48, z], [-26, 53, z], [26, 53, z], [35, 48, z], [37, 26, z], [36, 3, z], [20, 2, z], [-20, 2, z], [-34, 2.4, z]], 1.9, frame, f, 160);
  for (const [x, y] of [[-34, 50], [34, 50], [-34, 4], [34, 4]]) { const r = rod(1.7, 56, 0, 0, 0, frame, f); r.position.set(x, y, 0); r.rotation.x = Math.PI / 2; }
  box(52, 16, 44, 0, 36, 0, mat("#2f54eb", { roughness: 0.28, envMapIntensity: 2 }), 6, f);
  lathe([[0, 0], [5, 0], [5.4, 1], [5.4, 3], [4, 4], [0, 4]], black, -8, 52, 0, f);
  box(26, 25, 28, -13, 5, 0, mat("#969ca8", { metalness: 0.6, roughness: 0.5, envMapIntensity: 2 }), 2.5, f);
  for (let i = 0; i < 7; i++) box(27.5, 1, 30, -13, 8 + i * 3, 0, steel, 0.3, f);
  const alt = put(new T.CylinderGeometry(13, 13, 25, 48).rotateZ(Math.PI / 2), mat("#c8ccd4", { metalness: 0.5, roughness: 0.4, envMapIntensity: 2 }), 14, 18, 0, f);
  alt.castShadow = true;
  const cap = put(new T.CylinderGeometry(12, 13, 4, 48).rotateZ(-Math.PI / 2), black, 28, 18, 0, f);
  cap.castShadow = true;
  const panel = paint(512, 300, (x) => { x.fillStyle = "#171a22"; x.fillRect(0, 0, 512, 300); for (const a of [120, 260]) { x.fillStyle = "#e6e8ec"; x.beginPath(); x.arc(a, 170, 52, 0, 7); x.fill(); x.fillStyle = "#171a22"; for (const [p, q] of [[-20, 8], [20, 8], [0, -24]]) x.fillRect(a + p - 5, 170 + q - 12, 10, 24); } x.fillStyle = "#c23b2a"; x.fillRect(370, 120, 80, 100); x.fillStyle = "#fff"; x.font = "600 44px sans-serif"; x.fillText("950W", 60, 74); });
  box(30, 19, 3, 13, 12, 28.5, black, 0.8, f);
  put(new T.PlaneGeometry(27, 16), mat("#ffffff", { map: panel }), 13, 21.5, 30.1, f).castShadow = false;
  // Pull cord left hanging, a dark exhaust, and a jerrycan
  lathe([[0, 0], [10.5, 0], [11, 1], [10, 3.4], [3, 4.6], [0, 4.6]], black, 0, 0, 0, f).position.set(-13, 18, 16);
  live.pull = f.children.at(-1);
  live.pull.rotation.x = Math.PI / 2;
  pipe([[-13, 20, 21], [-15, 12, 27], [-19, 1, 35], [-28, -1.6, 42], [-20, -1.8, 48]], 0.45, mat("#e8e4d8"), f);
  box(8, 2.4, 2.4, -17, -3, 49, black, 0.9, f);
  put(new T.CylinderGeometry(5.5, 5.5, 22, 32).rotateZ(Math.PI / 2), mat("#4d4742", { roughness: 0.8 }), -32, 24, -13, f);
  const j = group(26, -5, 43, -0.5, g);
  j.position.x = 40;
  box(17, 27, 10, 0, 0, 0, mat("#e8b04a", { roughness: 0.45 }), 3, j);
  rod(2.6, 3.6, -4.6, 27, 0, black, j);
  pipe([[-1, 26.5, 0], [1, 30, 0], [6, 30, 0], [7.4, 26, 0]], 1.1, mat("#e8b04a", { roughness: 0.45 }), j);
}
// Slippers
for (const [x, z, r] of [[122, 268, 0.5], [131, 256, 0.9]]) { const s = group(x, 0, z, r); put(new T.CapsuleGeometry(4.3, 15, 6, 20).rotateZ(Math.PI / 2).scale(1, 0.32, 1), mat("#22356f"), 0, 1.4, 0, s); pipe([[1, 2, -4], [4, 5.6, -1.5], [6.5, 3, 0], [4, 5.6, 1.5], [1, 2, 4]], 0.8, mat("#d9785c"), s); }
// Wall calendar
{
  const page = paint(300, 400, (x) => { x.fillStyle = "#fbfaf6"; x.fillRect(0, 0, 300, 400); x.fillStyle = "#2f54eb"; x.fillRect(0, 0, 300, 130); x.fillStyle = "#33406b"; for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) x.fillRect(28 + c * 36, 170 + r * 42, 18, 14); });
  live.page = put(new T.PlaneGeometry(27, 36, 1, 24), mat("#ffffff", { map: page }), 113, 168, 0.8);
}

// ---- Shadow on the page under it all
const ground = put(new T.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), new T.ShadowMaterial({ color: "#26336b", opacity: 0.5 }), 200, -12.2, 150);
ground.castShadow = false;

// ---- How each thing moves. Every loop runs from 0 to 1 and ends where it began. What only shows while moving sits in a hidden group.
const moves = {};
const wave = (t, n = 1, at = 0) => Math.sin((t * n + at) * TAU);
const hidden = (parent = scene) => { const g = group(0, 0, 0, 0, parent); g.visible = false; return g; };
const lit = (color, o = {}) => new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false, ...o });
const quiet = (m) => { m.castShadow = m.receiveShadow = false; return m; };
const soft = paint(128, 128, (x) => { const f = x.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, "rgb(255 255 255 / .9)"); f.addColorStop(0.5, "rgb(255 255 255 / .3)"); f.addColorStop(1, "rgb(255 255 255 / 0)"); x.fillStyle = f; x.fillRect(0, 0, 128, 128); });
const cloud = (color, parent) => { const m = quiet(put(new T.PlaneGeometry(1, 1), lit(color, { map: soft }), 0, 0, 0, parent)); return m; };
const toEye = (m) => { m.parent.updateWorldMatrix(true, false); m.quaternion.copy(m.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(eye.quaternion)); };
/** Copies of a picture with slices knocked sideways, the way a dying screen does it. */
const broken = (map, n) => Array.from({ length: n }, (_, k) => paint(map.image.width, map.image.height, (x, w, h) => {
  const any = (i) => Math.abs(Math.sin((k + 1) * 91.7 + i * 47.3) * 9999) % 1;
  x.drawImage(map.image, 0, 0);
  for (let i = 0; i < 9; i++) { const [y, tall] = [any(i) * h, (0.02 + any(i + 20) * 0.1) * h]; x.drawImage(map.image, 0, y, w, tall, (any(i + 40) - 0.5) * w * 0.3, y, w, tall); }
  x.globalAlpha = 0.75;
  for (let i = 0; i < 4; i++) { x.fillStyle = ["#49ffd0", "#ff4fa3", "#ffffff", "#0b0f20"][i]; x.fillRect(0, any(i + 60) * h, w, (0.004 + any(i + 80) * 0.02) * h); }
}));
/** Flies: a dark speck with two pale wings, each on its own loop round a point. */
const flies = (parent, all) => {
  const g = hidden(parent), body = mat("#15171d", { roughness: 0.4 }), wing = lit("#dfe7f5", { opacity: 0.55, side: T.DoubleSide });
  const each = all.map(() => { const f = group(0, 0, 0, 0, g); f.scale.setScalar(1.25); put(new T.SphereGeometry(0.85, 12, 10).scale(1, 0.8, 1.5), body, 0, 0, 0, f); const w = [-1, 1].map((s) => { const q = quiet(put(new T.CircleGeometry(1.1, 14).rotateX(-Math.PI / 2).translate(s * 1.1, 0, 0), wing, 0, 0.5, 0, f)); return q; }); return [f, w]; });
  return (t) => { g.visible = true; each.forEach(([f, w], i) => { const [x, y, z, r, n] = all[i], at = (u) => [x + r * wave(u, n, i * 0.3) + r * 0.4 * wave(u, n + 2, 0.2), y + r * 0.45 * wave(u, n + 1, i * 0.4), z + r * wave(u, n, i * 0.3 + 0.25) + r * 0.3 * wave(u, n + 3)]; const [p, q] = [at(t), at(t + 0.004)]; f.position.set(...p); f.rotation.y = Math.atan2(q[0] - p[0], q[2] - p[2]); w.forEach((m, s) => (m.rotation.z = (s ? 1 : -1) * 0.7 * wave(t, 97 + i))); }); };
};

{ // The loose tube swings and sputters, its bare wires spit, and the torn shirt sways next to it
  const g = hidden(), bright = quiet(put(new T.PlaneGeometry(150, 110), lit("#dbe8ff", { map: soft, blending: T.AdditiveBlending }), 1.2, 214, 220, g));
  bright.rotation.y = Math.PI / 2;
  const flash = cloud("#cfe2ff", g); flash.material.blending = T.AdditiveBlending;
  const sparks = Array.from({ length: 16 }, () => quiet(put(new T.SphereGeometry(0.55, 8, 6), new T.MeshBasicMaterial({ color: "#ffd98a" }), 0, 0, 0, g)));
  const on = (t) => [[0.06, 0.08], [0.1, 0.12], [0.15, 0.27], [0.29, 0.31], [0.62, 0.64], [0.67, 0.86], [0.88, 0.9]].some(([a, b]) => t > a && t < b);
  moves.wall = (t) => {
    t %= 1; g.visible = true;
    live.tube.rotation.x = 0.4 + 0.035 * wave(t, 2);
    live.tube.rotation.y = 0.03 * wave(t, 1, 0.2);
    const k = on(t) ? 1 : 0;
    live.gas.emissiveIntensity = 0.25 + k * 2.4;
    bright.material.opacity = 0.34 * k;
    // Sparks leave the wires at 0.1 and 0.62 and fall in an arc.
    const from = [11, 212, 291];
    flash.position.set(...from); toEye(flash);
    const hit = (a) => Math.max(0, 1 - Math.abs(t - a) / 0.025);
    flash.scale.setScalar(34); flash.material.opacity = Math.min(1, hit(0.11) + hit(0.16) + hit(0.63) + hit(0.69));
    sparks.forEach((m, i) => { const a = (t - [0.1, 0.62][i % 2] - (i % 4) * 0.012) / 0.2, live = a > 0 && a < 1; m.visible = live; if (!live) return; const b = i * 2.4; m.position.set(from[0] + a * (9 + 7 * Math.cos(b)), from[1] + a * (14 + 12 * Math.sin(b * 1.7)) - a * a * 62, from[2] + a * 30 * Math.sin(b)); m.scale.setScalar(1.25 - a); });
    const a = 0.095 * wave(t, 1) + 0.025 * wave(t, 2, 0.3), y = 231;
    live.shirt.rotation.set(a, 0.05 * wave(t, 1, 0.3), 0);
    live.shirt.position.set(3 + 0.6, y - y * Math.cos(a), 134 - y * Math.sin(a));
  };
}
{ // The AC drips and breathes cold, the louvres rattle, the calendar lifts
  const g = hidden(), mist = Array.from({ length: 16 }, () => cloud("#f3f9ff", g));
  const drops = [[180, 0], [187, 0.37], [197, 0.68], [203, 0.15]].map(([x, at]) => { const m = quiet(put(new T.SphereGeometry(1.15, 14, 12), live.water, x, 0, 25, g)); return [m, at]; });
  const sheet = live.page.geometry.attributes.position, rest = sheet.array.slice();
  moves.ac = (t) => {
    g.visible = true;
    mist.forEach((m, i) => { const a = (t + i / 16) % 1; m.position.set(176 + ((i * 37) % 82) + 5 * wave(a, 1, i * 0.2), 214 - a * 46, 27 + a * 24); toEye(m); m.scale.setScalar(16 + a * 30); m.material.opacity = 0.42 * Math.sin(Math.PI * a) ** 1.2; });
    drops.forEach(([m, at]) => { const a = (t * 2 + at) % 1, fall = Math.max(0, a - 0.55) / 0.45; m.position.y = 209 - fall * fall * 135; const s = Math.min(1, a / 0.5); m.scale.set(s, s * (1.3 + fall), s); });
    live.slats.forEach((p, i) => (p.rotation.x = 0.75 + 0.13 * wave(t, 1, i * 0.035) + 0.04 * wave(t, 4, i * 0.21)));
    for (let i = 0; i < sheet.count; i++) { const d = (18 - rest[i * 3 + 1]) / 36, lift = Math.max(0, d - 0.35) ** 1.6 * (9 + 6 * wave(t, 1, -d * 0.35) + 3 * wave(t, 3, -d * 0.6)); sheet.setZ(i, lift); sheet.setY(i, rest[i * 3 + 1] + lift * 0.18); }
    live.page.geometry.computeVertexNormals();
  };
}
{ // The laptop's lid rocks on its one hinge while the screen tears; the phone buzzes and flickers
  const [a, b] = [live.screen.material, live.glass.material], [one, two] = [a.map, b.map], [bad, worse] = [broken(one, 6), broken(two, 5)];
  const pick = (t, bursts) => { const i = bursts.findIndex(([p, q]) => t > p && t < q); return i < 0 ? -1 : Math.floor((t - bursts[i][0]) * 24) + i; };
  moves.desk = (t) => {
    t %= 1;
    live.lid.rotation.set(-0.3 + 0.05 * wave(t, 1), -0.07, 0.11 + 0.035 * wave(t, 1, 0.15) + 0.008 * wave(t, 5));
    const l = pick(t, [[0.1, 0.24], [0.45, 0.5], [0.72, 0.92]]), p = pick(t, [[0.02, 0.1], [0.34, 0.5], [0.8, 0.86]]);
    a.map = l < 0 ? one : bad[l % 6]; a.color.setScalar(t > 0.92 && t < 0.945 ? 0.08 : 1);
    b.map = p < 0 ? two : worse[p % 5]; b.color.setScalar(t > 0.5 && t < 0.56 ? 0.1 : 1);
    const buzz = (t > 0.16 && t < 0.3) || (t > 0.62 && t < 0.76) ? 1 : 0;
    live.phone.rotation.y = 0.72 + buzz * 0.03 * wave(t, 24); live.phone.position.x = 50 + buzz * 0.35 * wave(t, 24, 0.25);
  };
}
// The door swings on its last hinge, and stirs what's hanging behind it
moves.door = (t) => {
  const a = wave(t);
  live.door.rotation.set(0.05 + 0.01 * a, 0.86 + 0.13 * a, 0.115 + 0.014 * wave(t, 1, 0.12));
  live.clothes.forEach((c, i) => { const s = 0.035 * wave(t, 1, 0.3 - i * 0.05) + 0.012 * wave(t, 2, i * 0.13); c.rotation.x = s; c.position.z = -s * 40; });
};
{ // The tap runs, the basin ripples, and the joint below it drips on to the floor
  const g = hidden(live.basin), clear = live.water;
  const stream = quiet(put(new T.CylinderGeometry(1.15, 0.75, 16.4, 20, 24), clear, 26, 86.8, 0, g)), p = stream.geometry.attributes.position, rest = p.array.slice();
  const ring = (n, x, y, z, grow) => Array.from({ length: n }, () => { const m = quiet(put(new T.TorusGeometry(1, 0.045, 8, 60).rotateX(Math.PI / 2), lit("#ffffff"), x, y, z, g)); m.userData = grow; return m; });
  const sets = [ring(4, 26, 78.8, 0, 15), ring(2, 14, 0.9, 17, 9), ring(2, 57, 21.3, -21, 10)];
  const splash = Array.from({ length: 9 }, () => quiet(put(new T.SphereGeometry(0.42, 8, 6), clear, 0, 0, 0, g)));
  const drops = [[14, 40, 17, 0.8], [57, 72, -21, 21]].map(([x, y, z, end]) => [quiet(put(new T.SphereGeometry(1, 14, 12), clear, x, y, z, g)), y, end]);
  moves.tap = (t) => {
    g.visible = true; live.bead.scale.setScalar(0.01);
    for (let i = 0; i < p.count; i++) { const [x, y, z] = [rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]], k = 1 + 0.2 * wave(t, 3, y * 0.11) + 0.1 * wave(t, 5, y * 0.23); p.setXYZ(i, x * k + 0.12 * wave(t, 2, y * 0.06), y, z * k); }
    stream.geometry.computeVertexNormals();
    sets.forEach((set) => set.forEach((m, i) => { const a = (t * 2 + i / set.length) % 1; m.scale.set(1 + a * m.userData, 1 + a * 4, 1 + a * m.userData); m.material.opacity = (1 - a) ** 1.1; }));
    splash.forEach((m, i) => { const a = (t * 3 + i * 0.37) % 1, b = i * 2.4; m.position.set(26 + Math.cos(b) * a * 8, 79 + a * 14 * (1 - a) * (0.7 + (i % 3) * 0.3), Math.sin(b) * a * 8); });
    drops.forEach(([m, y, end], i) => { const a = (t * 2 + i * 0.5) % 1, f = Math.max(0, a - 0.5) / 0.5; m.position.y = y - f * f * (y - end); const s = Math.min(1, a / 0.45); m.scale.set(s * 0.95, s * (1.2 + f * 0.8), s * 0.95); m.visible = i === 0; });
    sets[2].forEach((m) => (m.visible = false));
  };
}
{ // The cup rolls to and fro in what it spilled, the mop leans one way then the other
  const buzz = flies(live.spill, [[-8, 15, 2, 17, 2], [22, 24, -8, 12, 3]]), g = hidden(live.spill);
  const rings = Array.from({ length: 3 }, () => quiet(put(new T.TorusGeometry(1, 0.03, 8, 60).rotateX(Math.PI / 2), lit("#d9a37c"), 4, 0.9, 4, g)));
  moves.spill = (t) => {
    g.visible = true; buzz(t);
    const a = 0.32 * wave(t) + 0.06 * wave(t, 3);
    live.cup.rotation.set(0, 0.6 + a, Math.PI / 2 + 0.06 + 0.015 * wave(t, 2)); live.cup.position.set(20 + 2 * wave(t), 6.6, -6 + 3 * wave(t));
    rings.forEach((m, i) => { const b = (t * 2 + i / 3) % 1; m.scale.set(2 + b * 13, 1, 2 + b * 9); m.material.opacity = 0.5 * (1 - b) ** 1.3 * Math.min(1, b * 5); });
    live.mop.rotation.set(0.02 * wave(t, 1, 0.25), 0, 0.03 * wave(t, 1, 0.1));
  };
}
{ // The heap slumps and settles, with flies over it
  const buzz = flies(live.basket, [[2, 74, 2, 16, 2], [-10, 66, 14, 13, 3], [30, 26, 26, 14, 2]]), rest = live.heaps.map((m) => m.position.y);
  moves.basket = (t) => {
    buzz(t);
    live.heaps.forEach((m, i) => { const a = i < 5 ? wave(t, 1, i * 0.12) : 0.3 * wave(t, 1, i * 0.2); m.position.y = rest[i] + a * 1.5; m.scale.set(1 - 0.03 * a, 1 + 0.09 * a, 1 - 0.03 * a); m.rotation.z = i < 5 ? 0.04 * wave(t, 1, i * 0.2) : 0; });
    live.towel.rotation.x = 0.02 * wave(t, 2);
  };
}
{ // Coughs, shakes, smokes, dies. Then again.
  const g = hidden(live.engine), smoke = Array.from({ length: 22 }, (_, i) => cloud(i % 3 ? "#565962" : "#7b7e88", g));
  moves.engine = (t) => {
    t %= 1; g.visible = true;
    const cough = [[0.04, 1], [0.2, 0.8], [0.34, 1.2]].reduce((s, [a, k]) => s + (t > a ? k * Math.exp(-(t - a) * 15) * Math.min(1, (t - a) * 90) : 0), 0);
    live.engine.position.set(0.7 * cough * wave(t, 27), -5 + 1 * cough * Math.abs(wave(t, 18, 0.2)), 0.5 * cough * wave(t, 23, 0.4));
    live.engine.rotation.set(0.02 * cough * wave(t, 21), 0.12, 0.024 * cough * wave(t, 25, 0.1));
    live.pull.rotation.y = TAU * 2 * (1 - (1 - Math.min(1, t / 0.6)) ** 2);
    smoke.forEach((m, i) => { const born = [0.05, 0.21, 0.35][i % 3] + (i % 7) * 0.012, a = (t - born) / 0.6, on = a > 0 && a < 1; m.visible = on; if (!on) return; const e = 1 - (1 - a) ** 2; m.position.set(-40 - e * (16 + (i % 4) * 5), 26 + e * (30 + (i % 5) * 9), -13 + e * 9 * Math.sin(i * 2.1)); toEye(m); m.scale.setScalar(9 + e * 34); m.material.opacity = 0.85 * Math.min(1, a * 8) * (1 - a) ** 1.2; });
  };
}
window.ready = Object.keys(moves);

open({ pose: (id, t) => moves[id](t), W, H, eye, aim: new T.Vector3(220, 90, 150), key: new T.Vector3(0.86, 1.25, 0.62), front: { x: 1, z: 1 }, ground });
