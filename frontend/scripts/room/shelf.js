// The shelf behind the counter: things people have left to be fixed, each with a tag. Seen square on; the wall is at z=0.
import * as T from "three";
import { RoundedBoxGeometry } from "/addons/geometries/RoundedBoxGeometry.js";
import { black, box, chrome, crumple, grain, group, lathe, mat, open, paint, pipe, put, rnd, rod, scene, steel, wall, white, wood, woodDark } from "/kit.js";

const W = 1800, H = 1700;
const eye = new T.PerspectiveCamera(24, W / H, 50, 3000);
const AIM = new T.Vector3(0, 142, 20);
eye.position.set(-70, 172, 760);
eye.lookAt(AIM);

put(new T.PlaneGeometry(1400, 1000), wall, 0, 200, 0);
const plank = mat("#ffffff", { map: grain("#b98253", "#4e2a12", false), roughness: 0.55 });
const UP = [-16, 62, 140, 218, 296];
for (const y of UP) {
  box(620, 4.5, 46, 0, y - 4.5, 24, plank, 0.8);
  for (let x = -270; x <= 270; x += 135) { box(2.4, 15, 2.4, x, y - 19.5, 3, black, 0.3); box(2.4, 2.4, 34, x, y - 7, 18, black, 0.3); }
}
/** A tag on a string, hung from a point. */
const tag = (x, y, z, colour = "#efe2c6", len = 9, turn = 0, parent = scene) => {
  const g = group(x, y, z, turn, parent);
  const s = new T.Shape([[-2.4, 0], [2.4, 0], [4, -2.6], [4, -14], [-4, -14], [-4, -2.6]].map((p) => new T.Vector2(...p)));
  s.holes.push(new T.Path().absarc(0, -2.2, 0.8, 0, 7));
  const face = put(new T.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }), mat(colour, { roughness: 0.95 }), 0, -len + 2, 0.4, g);
  face.rotation.z = (rnd() - 0.5) * 0.24;
  for (let i = 0; i < 3; i++) box(5 - (i % 2) * 1.6, 0.35, 0.05, -(i % 2) * 0.8, -5.6 - i * 2.4, 0.13, mat(colour === "#2f54eb" ? "#dbe4ff" : "#5d5a55"), 0.02, face);
  for (const d of [-0.4, 0.4]) pipe([[d * 0.4, 0, 0], [d * 2.4, -len * 0.45, 0.6], [d * 0.6, -len, 0.5]], 0.17, mat("#cdbf9f"), g, 20);
};
const BLUE = "#2f54eb";
const TAU = Math.PI * 2;
/** How each thing moves. Every loop runs from 0 to 1 and ends where it began. */
const moves = {};
const puff = paint(128, 128, (x) => { const f = x.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, "rgb(255 255 255 / .8)"); f.addColorStop(0.5, "rgb(255 255 255 / .28)"); f.addColorStop(1, "rgb(255 255 255 / 0)"); x.fillStyle = f; x.fillRect(0, 0, 128, 128); });
const steam = (parent, x, y, z, { n = 14, up = 40, side = 3, size = 5, full = 0.5 } = {}) => {
  const all = Array.from({ length: n }, () => { const m = put(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: puff, color: "#f4f6fa", transparent: true, depthWrite: false }), x, y, z, parent); m.castShadow = m.receiveShadow = false; return m; });
  return (t) => all.forEach((m, i) => { const a = (t + i / n) % 1; m.position.set(x + Math.sin(a * 5 + i * 2.4) * side * a + side * a, y + a * up, z + 1 + i * 0.05); m.scale.setScalar(size * (0.5 + a * 2.4)); m.rotation.z = i + a; m.material.opacity = full * Math.sin(Math.PI * a ** 0.7) * (1 - a * 0.35); });
};

// ---- Top row
{ // Rice cooker
  const g = group(-196, UP[3], 26);
  lathe([[0, 0], [17, 0], [20, 2], [21, 8], [21, 25], [20, 26], [0, 26]], white, 0, 0, 0, g);
  lathe([[20.6, 26], [21.4, 27], [19, 31], [10, 35], [0, 36]], mat("#c9d3e2", { roughness: 0.12, transparent: true, opacity: 0.85, envMapIntensity: 4 }), 0, 0, 0, g);
  lathe([[0, 36], [3, 36], [2.6, 38], [4, 40.5], [0, 41]], black, 0, 0, 0, g);
  box(12, 9, 2, 0, 5, 20.6, mat("#dfe2e8"), 1, g); box(6, 1.4, 1.5, 0, 7, 22, black, 0.4, g);
  for (const x of [-22.5, 22.5]) box(5, 3, 9, x, 18, 0, black, 1, g);
  tag(22.5, 18, 5, "#efe2c6", 6, 0.1, g);
}
{ // Radio
  const g = group(-118, UP[3], 24, 0.12);
  box(56, 34, 17, 0, 0, 0, wood, 3, g);
  const front = paint(700, 400, (x) => { x.fillStyle = "#e9dfc9"; x.fillRect(0, 0, 700, 400); x.fillStyle = "#3a332c"; for (let i = 0; i < 24; i++) for (let j = 0; j < 22; j++) { x.beginPath(); x.arc(28 + i * 16, 28 + j * 16.5, 4.6, 0, 7); x.fill(); } x.fillStyle = "#1c2340"; x.fillRect(436, 34, 236, 120); x.strokeStyle = "#f2d9a0"; x.lineWidth = 3; for (let i = 0; i < 17; i++) { x.beginPath(); x.moveTo(452 + i * 12.6, 70); x.lineTo(452 + i * 12.6, i % 4 ? 88 : 104); x.stroke(); } });
  put(new T.PlaneGeometry(50, 28), mat("#ffffff", { map: front }), 0, 17, 8.65, g).castShadow = false;
  const knobs = [];
  for (const x of [12, 21]) { const k = put(new T.CylinderGeometry(3.3, 3.6, 3, 32).rotateX(Math.PI / 2), chrome, x, 9, 9.6, g); box(0.5, 2.2, 0.4, 0, 0.9, 1.6, black, 0.1, k); knobs.push(k); }
  const needle = box(0.4, 7.4, 0.3, 14.6, 21, 8.8, mat("#ff5a3c", { emissive: "#ff3a1c", emissiveIntensity: 0.6 }), 0.1, g);
  moves.radio = (t) => { const a = Math.sin(t * TAU) * 0.7 + Math.sin(t * TAU * 2 + 1) * 0.3; needle.position.x = 14.6 + a * 6.6; knobs[1].rotation.z = -a * 2.4; g.scale.y = 1 + 0.007 * Math.abs(Math.sin(t * TAU * 4)); };
  pipe([[24, 34, -5], [38, 74, -9]], 0.35, chrome, g); put(new T.SphereGeometry(0.8), chrome, 38, 74, -9, g);
  pipe([[-22, 33, 0], [-20, 41, 0], [0, 42, 0], [20, 41, 0], [22, 33, 0]], 1.2, black, g);
  tag(-22, 34, 9, BLUE, 7, 0, g);
}
{ // Microwave
  const g = group(-34, UP[3], 23);
  box(64, 38, 40, 0, 0, 0, mat("#e7e9ed", { roughness: 0.35 }), 1.6, g);
  box(45, 31, 1.4, -7, 3.5, 20.2, mat("#1a1f2c", { roughness: 0.12, envMapIntensity: 3 }), 1, g);
  box(1.8, 27, 2.4, 13, 5.5, 22, chrome, 0.7, g);
  box(9.5, 5, 0.5, 24.5, 28, 20, mat("#0c1a35", { emissive: "#3f6cff", emissiveIntensity: 0.25 }), 0.3, g);
  for (let i = 0; i < 12; i++) box(2.5, 2, 0.6, 21.3 + (i % 3) * 3.2, 22 - Math.floor(i / 3) * 3, 20, mat("#aab0bc"), 0.3, g);
  const glow = paint(740, 440, (x) => { const f = x.createRadialGradient(370, 170, 30, 370, 220, 430); f.addColorStop(0, "#ffe3ad"); f.addColorStop(0.55, "#c98f4b"); f.addColorStop(1, "#3a2716"); x.fillStyle = f; x.fillRect(0, 0, 740, 440); });
  put(new T.PlaneGeometry(37, 22), new T.MeshBasicMaterial({ map: glow }), -7.5, 19.5, 20.95, g).castShadow = false;
  // Pressed almost flat, since it's only ever seen through the door
  const inside = group(-7.5, 11, 21.4, 0, g); inside.scale.z = 0.03;
  lathe([[0, 0], [14.5, 0], [15, 1], [0, 1.2]], mat("#e9eef6", { roughness: 0.1 }), 0, 0, 0, inside);
  const cup = group(0, 1.2, 0, 0, inside);
  lathe([[0, 0], [5, 0], [5.6, 1], [5.6, 10], [5, 10], [5, 1], [0, 1]], mat("#fbfbf9", { roughness: 0.3 }), 4, 0, 0, cup);
  pipe([[9.4, 8, 0], [13, 8, 0], [13, 2.6, 0], [9.2, 2.4, 0]], 0.8, mat("#fbfbf9", { roughness: 0.3 }), cup);
  lathe([[0, 0], [3.4, 0], [6, 5], [5.6, 5], [3, 0.6], [0, 0.6]], mat("#e4573d", { roughness: 0.3 }), -7, 0, 3, cup);
  const dots = paint(740, 440, (x) => { x.fillStyle = "rgb(16 14 14 / .55)"; for (let i = 0; i < 93; i++) for (let j = 0; j < 55; j++) { x.beginPath(); x.arc(4 + i * 8, 4 + j * 8, 2.5, 0, 7); x.fill(); } });
  put(new T.PlaneGeometry(37, 22), new T.MeshBasicMaterial({ map: dots, transparent: true }), -7.5, 19.5, 22, g).castShadow = false;
  const clock = [":", " "].map((c) => paint(190, 90, (x) => { x.fillStyle = "#0a1530"; x.fillRect(0, 0, 190, 90); x.fillStyle = "#9fc0ff"; x.font = "600 66px monospace"; x.textAlign = "center"; x.fillText(`1${c}20`, 95, 67); }));
  const face = put(new T.PlaneGeometry(9.2, 4.4), new T.MeshBasicMaterial({ map: clock[0] }), 24.5, 30.5, 20.4, g); face.castShadow = false;
  moves.microwave = (t) => { cup.rotation.y = t * TAU; face.material.map = clock[Math.floor(t * 4) % 2]; };
  tag(13, 32, 23.4, "#efe2c6", 6, 0, g);
}
{ // Folded clothes, tied
  const g = group(52, UP[3], 25);
  ["#d9785c", "#e9e3d3", "#22356f", "#8aa3e2", "#f5f5f2"].forEach((c, i) => {
    const geo = new RoundedBoxGeometry(44 - (i % 2) * 2, 6.4, 32, 8, 3);
    put(crumple(geo, 0.16, (x, y, z, n) => [x + n * 0.7, y + n * 0.35, z + n * 0.7]), mat(c, { roughness: 1 }), (i % 2) * 1.4, 3.2 + i * 6.1, 0, g);
  });
  const cord = mat("#cdbf9f");
  pipe([[0, 32, -16], [0, 32.4, 0], [0, 32, 16.6], [0, 16, 17.6], [0, 0.4, 17]], 0.4, cord, g);
  pipe([[-23, 32, 3], [0, 32.8, 3], [23, 32, 3]], 0.4, cord, g);
  pipe([[0, 33, 3], [5, 37, 5], [8, 34, 7], [0, 33, 3], [-6, 37, 5], [-9, 34, 6], [0, 33, 3]], 0.4, cord, g);
  tag(0, 30, 18, "#efe2c6", 6, 0, g);
}
{ // Table fan
  const g = group(136, UP[3], 27, -0.28);
  lathe([[0, 0], [15, 0], [15.5, 1.4], [13, 3.5], [3.4, 5], [2.6, 22], [0, 22]], mat(BLUE, { roughness: 0.3 }), 0, 0, 0, g);
  const h = group(0, 39, 2, 0, g); h.rotation.x = -0.12;
  put(new T.CapsuleGeometry(5.4, 9, 10, 30).rotateX(Math.PI / 2), mat(BLUE, { roughness: 0.3 }), 0, 0, -9, h);
  const wire = mat("#d9dee8", { metalness: 0.7, roughness: 0.3, envMapIntensity: 3 });
  for (const [r, z] of [[22, 0], [21, 4.4], [14, 6.6], [7, 7.6], [21, -4.4]]) put(new T.TorusGeometry(r, r === 22 ? 0.75 : 0.32, 10, 90), wire, 0, 0, z, h);
  for (let i = 0; i < 44; i++) { const a = (i / 44) * 6.283, [c, s] = [Math.cos(a), Math.sin(a)]; pipe([[c * 4, s * 4, 7.8], [c * 14, s * 14, 6.6], [c * 21, s * 21, 4.2], [c * 22, s * 22, 0], [c * 20, s * 20, -5]], 0.2, wire, h, 18); }
  put(new T.CylinderGeometry(4.3, 4.3, 1.4, 40).rotateX(Math.PI / 2), mat(BLUE, { roughness: 0.3 }), 0, 0, 7.9, h);
  const spin = group(0, 0, 0, 0, h);
  for (let i = 0; i < 3; i++) { const b = new T.Shape(); b.moveTo(0, 0); b.bezierCurveTo(4, 8, 16, 9, 18, 0); b.bezierCurveTo(16, -5, 7, -5, 0, 0); const m = put(new T.ExtrudeGeometry(b, { depth: 0.3, bevelEnabled: false }), mat("#a9c0ff", { roughness: 0.2, transparent: true, opacity: 0.9 }), 0, 0, 0.6, h); m.rotation.set(0.28, 0, i * 2.094 + 0.4); spin.add(m); }
  const ribbons = [[-7, "#e4573d"], [0, "#f7dc6f"], [7, "#e4573d"]].map(([x, c], i) => { const m = put(new T.PlaneGeometry(1.7, 24, 1, 24), mat(c, { roughness: 0.7 }), x, -8 + Math.abs(x) * 0.3, 8.4, h); m.userData.i = i; return m; });
  moves.fan = (t) => {
    spin.rotation.z = -t * TAU * 2;
    for (const m of ribbons) {
      const p = m.geometry.attributes.position, i = m.userData.i;
      for (let k = 0; k < p.count; k++) { const a = Math.floor(k / 2) / 24, w = t * TAU * 3 - a * 7 + i * 2.1; p.setXYZ(k, (k % 2 ? 0.85 : -0.85) + (i - 1) * 11 * a + Math.sin(w) * 2.2 * a, -a * 13 + Math.sin(w + 0.8) * 2.8 * a, a * 15 + Math.cos(w) * 2 * a); }
      p.needsUpdate = true; m.geometry.computeVertexNormals();
    }
  };
  tag(0, 20, 3.4, "#efe2c6", 6, 0.28, g);
}
{ // Suitcase-sized carton
  const g = group(218, UP[3], 24, 0.1); box(50, 40, 36, 0, 0, 0, mat("#c79a68", { roughness: 0.95 }), 0.8, g); box(7, 40.2, 36.4, 0, 0, 0, mat("#dcb989", { roughness: 0.4 }), 0.6, g); }

// ---- Second row
{ // Laptop, open
  const g = group(-190, UP[2], 27, 0.3);
  const alu = mat("#b9bec8", { metalness: 0.6, roughness: 0.4, envMapIntensity: 3 });
  g.scale.setScalar(1.25);
  box(36, 1.7, 24, 0, 0, 0, alu, 0.8, g);
  const lid = group(0, 1.6, -11.6, 0, g); lid.rotation.x = -0.2; box(36, 24, 0.9, 0, 0, 0, alu, 0.4, lid);
  const screen = paint(900, 560, (x) => { const f = x.createLinearGradient(0, 0, 900, 560); f.addColorStop(0, "#142769"); f.addColorStop(1, "#4b78ff"); x.fillStyle = f; x.fillRect(0, 0, 900, 560); x.fillStyle = "white"; x.font = "500 44px sans-serif"; x.textAlign = "center"; x.fillText("Copying your files", 450, 230); x.globalAlpha = 0.35; x.fillRect(220, 290, 460, 16); x.globalAlpha = 1; x.fillRect(220, 290, 330, 16); });
  put(new T.PlaneGeometry(33.5, 20.8), new T.MeshBasicMaterial({ map: screen }), 0, 12.6, 0.52, lid).castShadow = false;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 13; c++) box(2.1, 0.3, 2, -14.4 + c * 2.4, 1.7, -8 + r * 2.4, black, 0.12, g).castShadow = false;
  tag(17, 23, -14, "#efe2c6", 6, -0.3, g);
}
{ // Iron
  box(66, 1.2, 30, -112, UP[2], 27, mat("#dfe6f7", { roughness: 1 }), 0.6);
  const g = group(-112, UP[2] + 1.2, 28, 0.5);
  const hiss = [steam(g, 16, 3, 6, { n: 9, up: 22, side: 7, size: 6.5, full: 0.8 }), steam(g, -14, 3, 8, { n: 7, up: 18, side: -6, size: 6.5, full: 0.7 })];
  moves.iron = (t) => { const a = Math.sin(t * TAU) * 5; g.position.x = -112 + a * Math.cos(0.5); g.position.z = 28 - a * Math.sin(0.5); hiss.forEach((f) => f(t * 2)); };
  const s = new T.Shape(); s.moveTo(-17, -9); s.lineTo(-17, 9); s.bezierCurveTo(0, 10.5, 12, 6, 19, 0); s.bezierCurveTo(12, -6, 0, -10.5, -17, -9);
  const plate = put(new T.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.4 }).rotateX(-Math.PI / 2), chrome, 0, 0.4, 0, g); plate.castShadow = true;
  put(new T.ExtrudeGeometry(s, { depth: 7, bevelEnabled: true, bevelSize: 1.6, bevelThickness: 3.4, bevelSegments: 8 }).rotateX(-Math.PI / 2).scale(0.86, 1, 0.86), mat(BLUE, { roughness: 0.25 }), -0.6, 5, 0, g);
  pipe([[-15, 14, 0], [-17, 22, 0], [-9, 26, 0], [3, 25, 0], [11, 19, 0], [12, 14, 0]], 2, black, g);
  put(new T.CylinderGeometry(3, 3, 1.8, 30), white, 1, 17, 0, g);
  pipe([[-17, 20, 0], [-25, 19, -3], [-28, 6, -8], [-22, 0.8, -14], [-4, 0.8, -15], [10, 0.8, -13]], 0.7, black, g);
  tag(-19, 20, 3, BLUE, 5, -0.5, g);
}
{ // Kettle
  const g = group(-44, UP[2], 25, -0.4);
  lathe([[0, 0], [12, 0], [12.4, 2], [12, 3], [12, 5], [11.6, 6], [8.6, 27], [8, 29], [0, 30.5]], mat("#d9dde4", { metalness: 0.9, roughness: 0.25, envMapIntensity: 4 }), 0, 0, 0, g);
  lathe([[0, 0], [13, 0], [13, 2.4], [0, 2.4]], black, 0, 0, 0, g); const lid = lathe([[0, 29.4], [6.4, 29.2], [6.6, 30], [2, 31], [2.4, 34], [0, 34.6]], black, 0, 0, 0, g);
  pipe([[-8, 27, 0], [-17, 28, 0], [-19, 18, 0], [-17, 9, 0], [-11.4, 7, 0]], 1.5, black, g);
  pipe([[8, 22, 0], [12, 25, 0], [14, 28, 0]], 2.2, mat("#d9dde4", { metalness: 0.9, roughness: 0.25, envMapIntensity: 4 }), g);
  const boil = steam(g, 14.5, 30, 1, { n: 16, up: 38, side: 3.4, size: 6.5, full: 0.62 });
  put(new T.SphereGeometry(0.8), mat("#ff7a4d", { emissive: "#ff4a1c", emissiveIntensity: 1.2 }), 0, 4.4, 12.3, g);
  moves.kettle = (t) => { boil(t); lid.position.y = Math.max(0, Math.sin(t * TAU * 9)) * 0.7; lid.rotation.z = Math.sin(t * TAU * 7) * 0.03; };
  tag(-17.5, 26, 1.6, "#efe2c6", 6, 0.4, g);
}
{ // Phones standing in a rack
  const g = group(48, UP[2], 25);
  let ring;
  box(70, 3, 14, 0, 0, 0, woodDark, 0.8, g);
  for (let i = 0; i < 5; i++) {
    const p = group(-27 + i * 13.5, 2, 0, 0.08, g); p.rotation.x = -0.18; if (i === 0) ring = p;
    box(9.6, 20, 1, 0, 0, 0, mat(["#15181f", "#e6e2da", "#22356f", "#15181f", "#d9a08a"][i], { roughness: 0.25, metalness: 0.3, envMapIntensity: 3 }), 0.48, p);
    const s = paint(300, 640, (x) => { const f = x.createLinearGradient(0, 0, 200, 640); const c = [["#5f86ff", "#142769"], ["#10131c", "#1f2536"], ["#ffb199", "#c24c33"], ["#0b0e16", "#0b0e16"], ["#cfdcff", "#5f86ff"]][i]; f.addColorStop(0, c[0]); f.addColorStop(1, c[1]); x.fillStyle = f; x.fillRect(0, 0, 300, 640); if (i !== 3) { x.fillStyle = "white"; x.textAlign = "center"; x.font = "300 76px sans-serif"; x.fillText(["", "9%", "14:20", "", "14:20"][i], 150, 170); } if (!i) { x.fillStyle = "#ffffff"; x.font = "500 44px sans-serif"; x.fillText("Seyi is calling", 150, 260); for (const [a, c] of [[90, "#e4573d"], [210, "#ffffff"]]) { x.fillStyle = c; x.beginPath(); x.arc(a, 530, 42, 0, 7); x.fill(); } } if (i === 1 || i === 3) { x.strokeStyle = "rgb(255 255 255 / .75)"; x.lineWidth = 2.4; for (let k = 0; k < 15; k++) { x.beginPath(); x.moveTo(210, 420); const a = k * 0.42 + rnd() * 0.2; for (let r = 40; r < 420; r += 60) x.lineTo(210 + Math.cos(a + rnd() * 0.12) * r, 420 + Math.sin(a + rnd() * 0.12) * r); x.stroke(); } } });
    put(new T.PlaneGeometry(8.8, 18.8), new T.MeshBasicMaterial({ map: s }), 0, 10, 0.53, p).castShadow = false;
  }
  const waves = [0, 1].map(() => { const m = put(new T.TorusGeometry(1, 0.05, 8, 60), new T.MeshBasicMaterial({ color: "#ffffff", transparent: true }), -27, 13, 1.6, g); m.castShadow = m.receiveShadow = false; return m; });
  moves.phone = (t) => { const on = t < 0.55 ? Math.sin((t / 0.55) * Math.PI) ** 0.4 : 0; ring.rotation.z = Math.sin(t * TAU * 16) * 0.05 * on; ring.position.x = -27 + Math.sin(t * TAU * 22) * 0.35 * on; waves.forEach((m, i) => { const a = (t * 2 + i / 2) % 1; m.scale.setScalar(3 + a * 9); m.material.opacity = 0.75 * (1 - a) * on; }); };
  for (const i of [2]) tag(-23.6 + i * 13.5, 21.4, 0.5, i === 2 ? BLUE : "#efe2c6", 5, 0, g);
}
{ // Blender
  const g = group(132, UP[2], 25);
  lathe([[0, 0], [12, 0], [12.4, 2], [10, 14], [8, 16], [0, 16]], mat("#e9e3d3", { roughness: 0.3 }), 0, 0, 0, g);
  put(new T.CylinderGeometry(2.8, 3, 2, 30).rotateX(Math.PI / 2), black, 0, 7, 11.4, g);
  lathe([[7, 16], [7.2, 18], [10.6, 44], [10, 44], [6.6, 18.4], [0, 18.4]], mat("#d3e2f2", { roughness: 0.04, transparent: true, depthWrite: false, opacity: 0.2, envMapIntensity: 7 }), 0, 0, 0, g);
  lathe([[0, 44], [11, 44], [11, 46.5], [4, 47.5], [4, 50], [0, 50]], black, 0, 0, 0, g);
  pipe([[10, 40, 0], [17, 40, 0], [17, 25, 0], [8.8, 23, 0]], 1.3, mat("#d3e2f2", { roughness: 0.1, transparent: true, opacity: 0.8, envMapIntensity: 5 }), g);
  const juice = paint(512, 256, (x) => { x.fillStyle = "#ff8f5e"; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 90; i++) { x.strokeStyle = ["#ffb48a", "#f2683f", "#ffd0ae", "#e8512f"][i % 4]; x.globalAlpha = 0.5; x.lineWidth = 3 + rnd() * 10; const a = rnd() * 512, b = rnd() * 256; for (const o of [-512, 0, 512]) { x.beginPath(); x.moveTo(a + o, b); x.bezierCurveTo(a + o + 60, b - 12, a + o + 110, b - 26, a + o + 170, b - 30); x.stroke(); } } });
  const mix = group(0, 0, 0, 0, g), thick = mat("#ffffff", { map: juice, roughness: 0.3, emissive: "#ff7a45", emissiveIntensity: 0.12 });
  lathe([[0, 18.6], [6.5, 18.6], [7.4, 25], [8.7, 35], [7.6, 36], [4, 33], [1.4, 27], [0, 26]], thick, 0, 0, 0, mix);
  for (let i = 0; i < 26; i++) { const a = rnd() * TAU, y = 20 + rnd() * 14, q = 6.6 + ((y - 18.6) / 16.4) * 2.1; put(new T.SphereGeometry(0.35 + rnd() * 0.65, 12, 10), mat(["#fff0dc", "#d9412a", "#ffc9a3"][i % 3], { roughness: 0.4 }), Math.cos(a) * q, y, Math.sin(a) * q, mix); }
  moves.blender = (t) => { mix.rotation.y = t * TAU * 3; mix.scale.y = 1 + Math.sin(t * TAU * 4) * 0.006; g.position.x = 132 + Math.sin(t * TAU * 9) * 0.22; g.rotation.z = Math.sin(t * TAU * 11) * 0.004; };
  tag(16, 25, 1.4, "#efe2c6", 6, 0, g);
}
{ // Trainers
  const shoe = (x, z, r) => { const g = group(x, UP[2], z, r); const s = new T.Shape(); s.moveTo(-14, 0); s.bezierCurveTo(-16, 5, -14, 12, -12, 14); s.bezierCurveTo(-7, 13, -3, 15, 0, 13); s.bezierCurveTo(6, 7, 14, 7, 16, 2); s.lineTo(16, 0); put(new T.ExtrudeGeometry(s, { depth: 7, bevelEnabled: true, bevelSize: 1.2, bevelThickness: 1.6, bevelSegments: 6 }), mat("#f0eee8", { roughness: 0.8 }), 0, 4, -3.5, g); box(33, 4, 11.5, 0.6, 0, 0, mat("#e4573d", { roughness: 0.7 }), 1.8, g); for (let i = 0; i < 4; i++) { const l = box(1.1, 0.8, 8, 1.4 + i * 2.5, 15.6 - i * 1.9, 0, mat("#22356f"), 0.3, g); l.rotation.z = -0.7; } return g; };
  shoe(200, 17, 0.2); tag(-10, 16, 5, BLUE, 6, -0.4, shoe(208, 34, 0.42));
}

// ---- Third row
{ // Toolbox
  const g = group(-184, UP[1], 25, 0.08); const red = mat("#b9472f", { roughness: 0.35, metalness: 0.2 });
  box(66, 24, 28, 0, 0, 0, red, 1.6, g); box(68, 7, 30, 0, 23, 0, red, 2, g); for (const x of [-20, 20]) box(6, 8, 1.6, x, 18, 15, chrome, 0.5, g);
  pipe([[-14, 30, 0], [-13, 38, 0], [0, 39, 0], [13, 38, 0], [14, 30, 0]], 1.5, black, g);
}
{ // Jars of screws
  [-126, -106, -87].forEach((x, i) => { const g = group(x, UP[1], 28); const h = [20, 16, 23][i]; for (let k = 0; k < 130; k++) { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * 6; const s = rod(0.45, 3, Math.cos(a) * r, 0.6 + rnd() * h * 0.6, Math.sin(a) * r, i === 1 ? mat("#b98a3c", { metalness: 0.8, roughness: 0.35, envMapIntensity: 3 }) : steel, g); s.rotation.set(rnd() * 3, 0, rnd() * 3); } lathe([[0, 0], [7.4, 0], [8, 1], [8, h - 3], [6.6, h - 1], [6.6, h]], mat("#dfeaf3", { roughness: 0.03, transparent: true, opacity: 0.3, envMapIntensity: 8 }), 0, 0, 0, g).castShadow = false; lathe([[0, h - 1], [7.2, h - 1], [7.2, h + 2.6], [0, h + 2.6]], mat(BLUE, { roughness: 0.4 }), 0, 0, 0, g); });
}
{ // Television
  const g = group(-22, UP[1], 21); box(96, 56, 4, 0, 5, 0, black, 1, g); put(new T.PlaneGeometry(92, 51), mat("#10141f", { roughness: 0.08, envMapIntensity: 3 }), 0, 33.4, 2.1, g).castShadow = false; box(36, 1.4, 20, 0, 0, 2, black, 0.6, g); box(8, 6, 4, 0, 1, -1, black, 0.6, g); tag(41, 59, 3, "#efe2c6", 6, 0, g); }
{ // Headphones on a stand
  const g = group(66, UP[1], 25, -0.35); rod(8, 1.6, 0, 0, 0, woodDark, g); rod(1.1, 30, 0, 1, 0, woodDark, g);
  const arc = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (i / 12); return [Math.cos(a) * 9.4, 20 + Math.sin(a) * 12, 0]; }); pipe(arc, 1.2, black, g);
  for (const s of [-1, 1]) { put(new T.CylinderGeometry(5.6, 5.6, 4, 40).rotateZ(Math.PI / 2), black, s * 9.6, 18, 0, g); put(new T.TorusGeometry(4.2, 1.7, 14, 40).rotateY(Math.PI / 2), mat("#33394a", { roughness: 0.9 }), s * 7.4, 18, 0, g); }
  tag(9.6, 13, 3, BLUE, 5, 0.3, g);
}
{ // Sewing machine
  const g = group(142, UP[1], 25, -0.08); const body = mat("#f3f1ea", { roughness: 0.28 });
  box(72, 7, 24, 0, 0, 0, body, 2, g); box(16, 40, 17, 26, 5, 0, body, 4, g); box(66, 15, 15, -1, 32, 0, body, 5, g); box(14, 20, 14, -26, 20, 0, body, 4, g); const bar = group(0, 0, 0, 0, g); rod(0.6, 12, -26, 9, 0, chrome, bar); rod(1.3, 5, -26, 16, 0, chrome, bar); box(8, 0.8, 9, -26, 8, 0, chrome, 0.3, g);
  const wheel = group(36, 38, 0, 0, g); put(new T.CylinderGeometry(7.4, 7.4, 3, 44).rotateZ(Math.PI / 2), chrome, 0, 0, 0, wheel); put(new T.CylinderGeometry(1, 1, 5, 20).rotateZ(Math.PI / 2), black, 3, 5.4, 0, wheel); for (const y of [16, 25]) put(new T.CylinderGeometry(2.8, 2.8, 2, 30).rotateX(Math.PI / 2), mat(BLUE, { roughness: 0.3 }), 26, y, 9, g);
  rod(0.5, 13, 8, 47, 0, chrome, g); const spool = lathe([[0.6, 0], [3.4, 0], [2.8, 2], [2.8, 8], [3.4, 10], [0.6, 10]], mat("#e4573d", { roughness: 0.9 }), 8, 48, 0, g);
  pipe([[8, 56, 2], [-10, 49, 6], [-26, 42, 7.6], [-26, 22, 0.4]], 0.16, mat("#e4573d"), g);
  const cloth = crumple(new T.PlaneGeometry(38, 40, 40, 40), 0.13, (x, y, z, n) => { const t = 20 - y; return [x + n * 0.5, t > 15 ? Math.max(0.3 + n * 0.2, 7.6 - (t - 15) * 0.98) : 7.8 + n * 0.5, t > 15 ? 12.8 + n * 0.8 + Math.max(0, t - 22.5) : t - 3]; }); const work = put(cloth, mat("#8aa3e2", { roughness: 1 }), -24, 0.6, 0, g);
  box(0.5, 4, 0.5, 0, 0, 3.2, white, 0.1, spool).position.y = 5;
  moves.sewing = (t) => { const a = t * TAU * 5; bar.position.y = Math.sin(a) * 2.6; wheel.rotation.x = a; spool.rotation.y = t * TAU * 2; work.position.y = 0.6 + Math.max(0, Math.sin(a)) * 0.35; work.position.x = -24 + Math.sin(a) * 0.3; };
  tag(26, 32, 9.6, "#efe2c6", 6, 0, g);
}
{ // Coil of cable on a nail
  const g = group(228, UP[1] + 34, 6); for (let i = 0; i < 9; i++) { const c = put(new T.TorusGeometry(14 + rnd() * 2.2, 0.75, 10, 60), mat(i % 3 ? "#e8b04a" : "#d99a2e", { roughness: 0.5 }), (rnd() - 0.5) * 2, (rnd() - 0.5) * 2, i * 0.7, g); c.scale.y = 1.12; } rod(0.7, 9, 0, 11, 4, steel, g).rotation.x = Math.PI / 2; }

// ---- Bottom row, mostly out of sight
for (const [x, w, h, c] of [[-190, 70, 42, "#c79a68"], [-110, 54, 50, "#b98a5c"], [-30, 62, 38, "#c79a68"], [48, 58, 46, "#caa06f"], [128, 66, 40, "#b98a5c"], [210, 60, 50, "#c79a68"]]) { const g = group(x, UP[0], 24, (rnd() - 0.5) * 0.12); box(w, h, 38, 0, 0, 0, mat(c, { roughness: 0.95 }), 0.8, g); box(8, h + 0.2, 38.4, 0, 0, 0, mat("#dcb989", { roughness: 0.4 }), 0.6, g); }
// Top shelf's boxes, cut off by the picture
for (const [x, w, c] of [[-190, 80, "#22356f"], [-90, 90, "#c79a68"], [20, 80, "#e9e3d3"], [120, 90, "#2f54eb"], [220, 80, "#c79a68"]]) box(w, 40, 36, x, UP[4], 24, mat(c, { roughness: 0.8 }), 1);

open({ W, H, eye, aim: new T.Vector3(0, 150, 20), key: new T.Vector3(-0.8, 1.15, 1.35), front: { x: 0, z: 3 }, strength: 0.92, base: 0.4, pose: (id, t) => moves[id](t) });
for (const move of Object.values(moves)) move(0);
window.ready = true;
