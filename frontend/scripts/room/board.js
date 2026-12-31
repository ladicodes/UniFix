// A felt noticeboard, seen square on, with room in the middle for your job. The page draws your sheet over it.
import * as T from "three";
import { box, group, mat, open, paint, pipe, put, rnd, scene } from "/kit.js";

const W = 2400, H = 1500;
const eye = new T.PerspectiveCamera(9, W / H, 100, 4000);
eye.position.set(0, 0, 953);
eye.lookAt(0, 0, 0);

const felt = paint(1024, 1024, (x) => {
  x.fillStyle = "#2c4bd0";
  x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60000; i++) {
    x.strokeStyle = ["#1f3aae", "#4263e6", "#2743bf", "#5a79f2"][i % 4];
    x.globalAlpha = 0.1 + rnd() * 0.22;
    x.lineWidth = 0.6 + rnd();
    const [a, b, r, l] = [rnd() * 1024, rnd() * 1024, rnd() * 6.3, 4 + rnd() * 12];
    x.beginPath();
    x.moveTo(a, b);
    x.quadraticCurveTo(a + Math.cos(r) * l, b + Math.sin(r) * l, a + Math.cos(r + 1) * l * 1.6, b + Math.sin(r + 1) * l * 1.6);
    x.stroke();
  }
});
felt.repeat.set(9, 7);
put(new T.PlaneGeometry(360, 280), mat("#ffffff", { map: felt, bumpMap: felt, bumpScale: 2.5, roughness: 1 }));
// Old pin holes
for (let i = 0; i < 150; i++) put(new T.CircleGeometry(0.16 + rnd() * 0.1, 10), mat("#12226b"), (rnd() - 0.5) * 250, (rnd() - 0.5) * 156, 0.02).castShadow = false;

const pin = (x, y, z, colour, parent) => {
  const g = group(x, y, z, 0, parent);
  g.rotation.set(0.28, 0.24, 0);
  const m = mat(colour, { roughness: 0.18, envMapIntensity: 3 });
  put(new T.LatheGeometry([[0, 0.9], [1, 0.95], [1.05, 1.2], [0.62, 1.5], [0.55, 2.5], [0.95, 2.9], [1, 3.25], [0.8, 3.45], [0, 3.5]].map((p) => new T.Vector2(...p)), 40).rotateX(Math.PI / 2), m, 0, 0, 0, g);
  put(new T.CylinderGeometry(0.1, 0.1, 1.4, 10).rotateX(Math.PI / 2), mat("#d6d9e0", { metalness: 1, roughness: 0.2 }), 0, 0, 0.4, g);
};
/** A sheet w by h cm. `lift` curls its free corners off the board. */
const sheet = (x, y, w, h, turn, draw, { lift = 1.6, pins = [[0, 0.46]], colours = ["#e4573d"], tabs = 0 } = {}) => {
  const k = 26, g = group(x, y, 0.12);
  g.rotation.z = turn;
  const map = paint(Math.round(w * k), Math.round(h * k), draw);
  const geo = new T.PlaneGeometry(w, h, 40, 40), p = geo.attributes.position, seedy = rnd() * 6;
  for (let i = 0; i < p.count; i++) {
    const [u, v] = [p.getX(i) / w + 0.5, p.getY(i) / h + 0.5];
    const d = Math.min(...pins.map(([a, b]) => Math.hypot((p.getX(i) / w - a) * 0.9, p.getY(i) / h - b)));
    p.setZ(i, lift * Math.max(0, d - 0.2) ** 1.7 * (1.1 + 0.6 * Math.sin(u * 4 + seedy)) + (tabs && v < 0.16 ? (0.16 - v) * 9 * Math.abs(Math.sin(Math.floor(u * tabs) * 2.1 + seedy)) : 0));
  }
  geo.computeVertexNormals();
  put(geo, mat("#ffffff", { map, roughness: 0.92, transparent: Boolean(tabs), alphaTest: tabs ? 0.5 : 0 }), 0, 0, 0, g);
  pins.forEach(([a, b], i) => pin(a * w, b * h, 0, colours[i % colours.length], g));
};
const page = (bg, f) => (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); f?.(x, w, h); };
const text = (x, s, a, b, size, colour, weight = 500, align = "left", font = "sans-serif") => { x.font = `${weight} ${size}px ${font}`; x.fillStyle = colour; x.textAlign = align; s.split("\n").forEach((l, i) => x.fillText(l, a, b + i * size * 1.16)); };
const HAND = "'Segoe Print','Comic Neue','Bradley Hand',cursive";
const lines = (x, a, b, w, n, gap, colour = "#b9bfcd") => { x.fillStyle = colour; for (let i = 0; i < n; i++) x.fillRect(a, b + i * gap, w * (0.72 + rnd() * 0.28), 7); };

// Left
sheet(-98, 46, 25, 34, 0.05, page("#fbfaf5", (x, w, h) => { text(x, "LOST", w / 2, 130, 120, "#0b1230", 700, "center"); x.fillStyle = "#dfe5f4"; x.beginPath(); x.roundRect(95, 185, w - 190, 300, 22); x.fill(); x.fillStyle = "#2f54eb"; x.fillRect(95, 185, w - 190, 66); x.fillStyle = "#9aa8cf"; x.beginPath(); x.arc(200, 345, 50, 0, 7); x.fill(); x.beginPath(); x.ellipse(200, 452, 78, 48, 0, 3.14, 6.29); x.fill(); lines(x, 310, 310, 210, 4, 38, "#9aa8cf"); text(x, "Student ID, blue strap.\nPlease leave it at the\nporter’s lodge.", w / 2, 580, 46, "#33406b", 400, "center"); }));
sheet(-64, 57, 17, 17, -0.09, page("#f7dc6f", (x, w) => text(x, "Who took\nmy bucket??\nRoom 14", w / 2, 150, 66, "#3a3320", 500, "center", HAND)), { lift: 5, colours: ["#ffffff"] });
sheet(-101, 3, 32, 22, -0.035, page("#ffffff", (x, w, h) => { text(x, "Lecture timetable", 84, 74, 48, "#0b1230", 600); for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { x.fillStyle = r && c ? ["#e9edf8", "#c8d5ff", "#f4c7ba", "#e9edf8", "#dfe5f4"][(r * 3 + c * 7) % 5] : "#0b1230"; x.fillRect(40 + c * 126, 105 + r * 74, 120, 68); } }), { pins: [[-0.46, 0.44], [0.46, 0.44]], colours: ["#ffffff", "#e4573d"] });
sheet(-95, -40, 27, 38, 0.03, page("#d9573c", (x, w, h) => { x.fillStyle = "#f8d8c9"; x.beginPath(); x.arc(w / 2, 400, 235, 0, 7); x.fill(); x.fillStyle = "#7d2413"; x.fillRect(190, 290, 320, 220); x.beginPath(); x.moveTo(510, 340); x.lineTo(590, 290); x.lineTo(590, 510); x.lineTo(510, 460); x.fill(); for (const a of [265, 430]) { x.beginPath(); x.arc(a, 235, 74, 0, 7); x.fill(); } text(x, "Film night", w / 2, 760, 112, "#fff", 700, "center"); text(x, "Saturday, 7pm. Bring a chair.", w / 2, 840, 42, "#fff", 400, "center"); }), { lift: 2.4, colours: ["#ffffff"] });
sheet(-62, -61, 20, 14, -0.07, page("#ffffff", (x, w, h) => { const f = x.createLinearGradient(0, 0, 0, h); f.addColorStop(0, "#ffb27d"); f.addColorStop(0.55, "#e4705c"); f.addColorStop(1, "#4a3a72"); x.fillStyle = f; x.fillRect(20, 20, w - 40, h - 40); x.fillStyle = "#ffe9c4"; x.beginPath(); x.arc(330, 170, 46, 0, 7); x.fill(); x.fillStyle = "#2a2148"; for (let i = 0; i < 12; i++) x.fillRect(20 + i * 40, h - 95 - rnd() * 60, 41, 150 - 20); x.fillStyle = "#fff"; x.fillRect(0, h - 20, w, 20); }), { lift: 3 });
// Right
sheet(98, 45, 27, 36, -0.045, (x, w, h) => { x.fillStyle = "#fbfaf5"; x.fillRect(0, 0, w, h); text(x, "Room to share", 50, 110, 84, "#0b1230", 700); text(x, "Two-man room, ten minutes’\nwalk to the gate. Water runs.\nNo noise after eleven.", 50, 200, 44, "#33406b", 400); x.fillStyle = "#dfe5f4"; x.fillRect(50, 380, w - 100, 330); x.fillStyle = "#9db1e8"; x.fillRect(95, 510, 330, 130); x.fillRect(95, 460, 28, 190); x.fillStyle = "#c79a68"; x.fillRect(500, 440, 120, 210); x.fillStyle = "#fff"; x.fillRect(240, 415, 130, 80); for (let i = 0; i < 9; i++) { x.save(); x.translate(20 + i * 76, h - 20); x.rotate(-Math.PI / 2); text(x, "Room 9", 6, 26, 30, "#33406b"); x.restore(); } x.globalCompositeOperation = "destination-out"; for (let i = 1; i < 9; i++) x.fillRect(i * (w / 9) - 2, h - 150, 4, 150); for (const i of [2, 5, 6]) x.fillRect(i * (w / 9), h - 146 + rnd() * 10, w / 9, 150); }, { tabs: 9, lift: 1 });
sheet(64, 60, 16, 16, 0.08, page("#bcd0ff", (x, w) => text(x, "Study group\nTues + Thurs\nlibrary steps", w / 2, 145, 58, "#1c2c6b", 500, "center", HAND)), { lift: 5, colours: ["#e4573d"] });
sheet(102, 2, 30, 21, 0.04, page("#142769", (x, w, h) => { x.strokeStyle = "#5f86ff"; x.lineWidth = 6; x.strokeRect(36, 36, w - 72, h - 72); x.beginPath(); x.moveTo(w / 2, 36); x.lineTo(w / 2, h - 36); x.stroke(); x.beginPath(); x.arc(w / 2, h / 2, 88, 0, 7); x.stroke(); text(x, "Hall finals", w / 2, h / 2 - 4, 108, "#fff", 700, "center"); text(x, "Friday, 4pm, sports centre", w / 2, h / 2 + 66, 42, "#c8d5ff", 400, "center"); }), { pins: [[-0.46, 0.43], [0.46, 0.43]], colours: ["#f7dc6f", "#ffffff"] });
sheet(95, -40, 24, 33, -0.03, page("#fffdf6", (x, w, h) => { text(x, "For sale", 50, 110, 96, "#d9573c", 700); text(x, "Kettle, hardly used", 50, 180, 46, "#33406b", 400); x.fillStyle = "#e9edf8"; x.fillRect(50, 225, w - 100, 420); x.fillStyle = "#8b95a9"; x.beginPath(); x.moveTo(230, 590); x.lineTo(262, 330); x.lineTo(410, 330); x.lineTo(442, 590); x.fill(); x.strokeStyle = "#20242e"; x.lineWidth = 24; x.beginPath(); x.arc(432, 450, 86, -1.3, 1.3); x.stroke(); x.fillStyle = "#20242e"; x.fillRect(222, 584, 228, 26); x.fillRect(306, 300, 60, 34); text(x, "Ask in Room 22", 50, 745, 56, "#0b1230", 600); }), { lift: 2 });
sheet(66, -62, 18, 13, 0.06, page("#f7dc6f", (x, w) => text(x, "Generator off\nat 10. Sorry!", w / 2, 150, 60, "#3a3320", 500, "center", HAND)), { lift: 5, colours: ["#2f54eb"] });
// Between them, top and bottom
sheet(-20, 72, 30, 22, 0.03, page("#ffffff", (x, w, h) => { lines(x, 60, 60, w - 120, 9, 48); }), { pins: [[0, -0.3]], colours: ["#e4573d"], lift: 1 });
sheet(24, -74, 34, 24, -0.04, page("#fbfaf5", (x, w, h) => { text(x, "Choir auditions", 50, 110, 84, "#0b1230", 700); lines(x, 50, 160, w - 100, 7, 48); }), { colours: ["#f7dc6f"] });
// A bit of string and spare pins
for (const [x, y, c] of [[-44, 40, "#ffffff"], [46, 34, "#f7dc6f"], [-46, -30, "#e4573d"], [47, -36, "#ffffff"]]) pin(x, y, 0, c, scene);

open({ W, H, eye, aim: new T.Vector3(0, 0, 0), key: new T.Vector3(-0.9, 1.25, 1.35), front: { x: 0, z: 3 }, strength: 0.86, base: 0.5, flat: true });
