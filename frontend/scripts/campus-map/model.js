// Builds the campus in 3D and lights it with an afternoon sun and an open sky. Many quick passes, each with the
// sun and sky nudged, add up to soft shadows and smooth edges.
import * as T from "three";

const S = await (await fetch("/scene.json")).json();
const rnd = (n) => (((Math.sin(n * 12.9898 + 4.1) * 43758.5453) % 1) + 1) % 1;
let seq = 1;
const next = () => rnd(seq++ * 1.618);
const pick = (list, n) => list[Math.floor(n * list.length) % list.length];
const lin = (hex) => { const c = new T.Color(hex); return [c.r, c.g, c.b]; };
const v3 = ([s, d], z = 0) => [s, z, -d];

const WALLS = ["#ddd3bd", "#d5d1c6", "#d6bd9d", "#b9b3a6", "#d9ca9c", "#cbbfae", "#e3ded1"].map(lin);
const HALLS = ["#e6e1d4", "#dcd5c3", "#e2d9c2", "#d3cec2"].map(lin);
const ZINC = ["#a3a5a4", "#b9bbb9", "#7f5a47", "#8b5140", "#8b7d71", "#93897f", "#6f4a3c", "#9a9a96", "#66757f"].map(lin);
const SLAB = ["#aeaaa0", "#bab6ab", "#a19d93", "#c4c0b6"].map(lin);
const WALL = 0, ROOF = 1, FLAT = 2, PLAIN = 3, HALL = 4;

// ---- One big mesh for everything that isn't repeated
const pos = [], nor = [], col = [], uv = [], info = [];
function tri(a, b, c, colour, kind, uvs, size = [0, 0]) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n) || 1;
  n = n.map((x) => x / l);
  [a, b, c].forEach((p, i) => { pos.push(...p); nor.push(...n); col.push(...colour); uv.push(...uvs[i]); info.push(kind, size[0], size[1]); });
}
const quad = (a, b, c, d, colour, kind, uvs, size) => { tri(a, b, c, colour, kind, [uvs[0], uvs[1], uvs[2]], size); tri(a, c, d, colour, kind, [uvs[0], uvs[2], uvs[3]], size); };
const UV0 = [[0, 0], [0, 0], [0, 0], [0, 0]];
const areaOf = (g) => g.reduce((t, [x, y], i) => t + x * g[(i + 1) % g.length][1] - g[(i + 1) % g.length][0] * y, 0) / 2;
function boxOf(g) {
  let best = null;
  g.forEach((p, i) => {
    const q = g[(i + 1) % g.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l < 1) return;
    const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], a = g.map((r) => r[0] * u[0] + r[1] * u[1]), b = g.map((r) => -r[0] * u[1] + r[1] * u[0]);
    const [a0, a1, b0, b1] = [Math.min(...a), Math.max(...a), Math.min(...b), Math.max(...b)], size = (a1 - a0) * (b1 - b0);
    if (!best || size < best.size) best = { size, u, a0, a1, b0, b1 };
  });
  if (best && best.a1 - best.a0 < best.b1 - best.b0) best = { size: best.size, u: [-best.u[1], best.u[0]], a0: best.b0, a1: best.b1, b0: -best.a1, b1: -best.a0 };
  return best;
}
const tanks = [], trees = [], cars = [];
for (const b of S.buildings) {
  let g = b.g;
  if (areaOf(g) < 0) g = [...g].reverse();
  const size = areaOf(g), r = rnd(g[0][0] * 3.1 + g[0][1]), r2 = rnd(g[0][1] * 1.7), box = boxOf(g);
  if (!box) continue;
  const colour = b.uni ? pick(HALLS, r) : pick(WALLS, r), kind = b.uni && size > 300 && r2 < 0.55 ? HALL : WALL;
  const pitched = size / box.size > 0.8 && size < (b.uni ? 1100 : 750) && b.h < 14 && r2 > (b.uni ? 0.25 : 0.12) && box.b1 - box.b0 < 26;
  const top = pitched ? b.h : b.h + 0.9;
  g.forEach((p, i) => {
    const q = g[(i + 1) % g.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    quad(v3(p), v3(q), v3(q, top), v3(p, top), colour, kind, [[0, 0], [l, 0], [l, top], [0, top]], [l, b.h]);
  });
  const { u, a0, a1, b0, b1 } = box, at = (a, c, z) => v3([a * u[0] - c * u[1], a * u[1] + c * u[0]], z);
  if (pitched) {
    const o = 0.7, A0 = a0 - o, A1 = a1 + o, B0 = b0 - o, B1 = b1 + o, half = (B1 - B0) / 2, mid = (B0 + B1) / 2, rise = Math.min(4.2, half * 0.52), e = b.h - 0.15, t = b.h + rise;
    const hip = r2 < 0.75 ? Math.min(half, (A1 - A0) / 2 - 0.2) : -0.01, c = pick(ZINC, b.uni ? r * 0.99 : rnd(r * 91)), len = A1 - A0, s = Math.hypot(half, rise);
    quad(at(A0, B0, e), at(A1, B0, e), at(A1 - hip, mid, t), at(A0 + hip, mid, t), c, ROOF, [[0, 0], [len, 0], [len - hip, s], [hip, s]]);
    quad(at(A1, B1, e), at(A0, B1, e), at(A0 + hip, mid, t), at(A1 - hip, mid, t), c, ROOF, [[0, 0], [len, 0], [len - hip, s], [hip, s]]);
    const ends = hip > 0 ? [c, ROOF] : [colour, PLAIN];
    tri(at(A1, B0, e), at(A1, B1, e), at(A1 - hip, mid, t), ...ends, [[0, 0], [2 * half, 0], [half, s]]);
    tri(at(A0, B1, e), at(A0, B0, e), at(A0 + hip, mid, t), ...ends, [[0, 0], [2 * half, 0], [half, s]]);
    if (r > 0.68 && !b.uni) tanks.push([...at(a1 + 1.4, b0 + 1.2, 4.6), 4.6]);
  } else {
    const c = pick(SLAB, r2);
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(g.map((p) => new T.Vector2(...p)), [])) tri(v3(g[i], b.h), v3(g[j], b.h), v3(g[k], b.h), c, FLAT, [g[i], g[j], g[k]]);
    // Tanks and stair heads on the flat roofs.
    if (size > 60) for (let i = 0; i < Math.min(5, 1 + size / 260); i++) {
      const p = at(a0 + (a1 - a0) * (0.18 + 0.64 * next()), b0 + (b1 - b0) * (0.25 + 0.5 * next()), 0);
      if (!hits([p[0], -p[2]], g)) continue;
      if (next() < 0.6) tanks.push([p[0], b.h + 0.5, p[2], 0.5]);
      else block([p[0], -p[2]], u, 1.6 + next() * 1.6, 1.3, b.h, b.h + 1 + next() * 1.6, c);
    }
  }
}
function hits([x, y], ring) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
}
function block(m, u, l, w, z0, z1, c) {
  const at = (a, b, z) => v3([m[0] + a * u[0] - b * u[1], m[1] + a * u[1] + b * u[0]], z), k = [[-l, -w], [l, -w], [l, w], [-l, w]];
  k.forEach((p, i) => { const q = k[(i + 1) % 4]; quad(at(...p, z0), at(...q, z0), at(...q, z1), at(...p, z1), c, PLAIN, UV0); });
  quad(...k.map((p) => at(...p, z1)), c, PLAIN, UV0);
}
// The bridge: a deck on piers.
const DECK = lin("#8e8f92"), PIER = lin("#b7b4ac");
for (const r of S.roads.filter((r) => r.bridge && r.g.length > 1)) {
  const side = r.g.map((p, i) => { const a = r.g[Math.max(0, i - 1)], b = r.g[Math.min(r.g.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l].map((n) => (n * r.w) / 2); });
  for (let i = 1; i < r.g.length; i++) {
    const [p, q, n, m] = [r.g[i - 1], r.g[i], side[i - 1], side[i]], L = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s];
    quad(v3(L(p, n, -1), 9), v3(L(q, m, -1), 9), v3(L(q, m, 1), 9), v3(L(p, n, 1), 9), DECK, PLAIN, UV0);
    for (const s of [-1, 1]) quad(v3(L(p, n, s), 6.8), v3(L(q, m, s), 6.8), v3(L(q, m, s), 10), v3(L(p, n, s), 10), PIER, PLAIN, UV0);
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (let t = 20; t < len; t += 40) block([p[0] + ((q[0] - p[0]) * t) / len, p[1] + ((q[1] - p[1]) * t) / len], [n[0] / (r.w / 2), n[1] / (r.w / 2)], r.w * 0.36, 1.1, -1, 7, PIER);
  }
}

// ---- The ground is painted from above, once per picture so close-ups stay sharp.
const path = (x, g, close = true) => { x.beginPath(); g.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); if (close) x.closePath(); };
function paintGround(area, px) {
  const c = document.createElement("canvas");
  const k = px / Math.max(area.s1 - area.s0, area.d1 - area.d0);
  c.width = Math.ceil((area.s1 - area.s0) * k); c.height = Math.ceil((area.d1 - area.d0) * k);
  const x = c.getContext("2d");
  x.setTransform(k, 0, 0, -k, -area.s0 * k, area.d1 * k);
  // Red is what it's made of: 40 bare earth, 90 grass, 140 pitch, 190 marsh, 240 water. Green is road, blue is paint.
  const fill = (g, v) => { path(x, g); x.fillStyle = `rgb(${v} 0 0)`; x.fill(); };
  x.fillStyle = "rgb(40 0 0)"; x.fillRect(area.s0, area.d0, area.s1 - area.s0, area.d1 - area.d0);
  fill(S.campus, 90);
  S.greens.forEach((g) => fill(g, 140));
  x.beginPath(); S.water.forEach((g) => { g.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); }); x.fillStyle = "rgb(240 0 0)"; x.fill("evenodd");
  S.wet.forEach((g) => fill(g, 190));
  x.lineCap = x.lineJoin = "round";
  const roads = S.roads.filter((r) => !r.bridge).sort((a, b) => a.w - b.w);
  for (const [grow, style] of [[2.4, (r) => (r.big ? "rgb(40 90 0)" : "rgb(40 30 0)")], [0, (r) => (r.big ? "rgb(40 255 0)" : "rgb(40 200 0)")]])
    for (const r of roads) { path(x, r.g, false); x.lineWidth = r.w + grow; x.strokeStyle = style(r); x.stroke(); }
  x.lineCap = "butt"; x.setLineDash([4, 5]);
  for (const r of roads.filter((r) => r.big)) { path(x, r.g, false); x.lineWidth = 0.35; x.strokeStyle = "rgb(40 255 255)"; x.stroke(); }
  return { c, k };
}

// ---- Trees where there's room for them, cars on the roads
const all = { s0: -3600, s1: 3600, d0: -2200, d1: 3600 };
{
  const { c, k } = paintGround(all, 3600), x = c.getContext("2d", { willReadFrequently: true });
  x.fillStyle = "rgb(0 255 0)"; x.strokeStyle = "rgb(0 255 0)"; x.setLineDash([]); x.lineWidth = 4;
  for (const b of S.buildings) { path(x, b.g); x.fill(); x.stroke(); }
  const data = x.getImageData(0, 0, c.width, c.height).data;
  const look = (s, d) => { const i = (Math.floor((all.d1 - d) * k) * c.width + Math.floor((s - all.s0) * k)) * 4; return data[i + 1] > 10 ? 0 : data[i]; };
  const wave = (s, d) => Math.sin(s * 0.013 + Math.sin(d * 0.011) * 2) * Math.sin(d * 0.017 + Math.sin(s * 0.007) * 2) * 0.5 + 0.5;
  for (let i = 0; i < 420000; i++) {
    const s = all.s0 + next() * 7200, d = all.d0 + next() * 5800, on = look(s, d);
    const chance = on > 180 && on < 200 ? 0.85 : on > 80 && on < 100 ? 0.05 + 0.34 * wave(s, d) ** 2 : on > 30 && on < 50 ? 0.05 + 0.2 * wave(s, d) ** 2 : 0;
    if (next() < chance) trees.push([s, 0, -d, on > 180 ? 2.2 + next() * 1.6 : 2.2 + next() ** 2 * 3.6, next()]);
  }
  for (const r of S.roads) for (let i = 1; i < r.g.length; i++) {
    const [p, q] = [r.g[i - 1], r.g[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), gap = r.big ? 26 : 60;
    for (let t = next() * gap; t < l; t += gap * (0.4 + next() * 1.4)) {
      const way = next() < 0.5 ? 1 : -1, u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], o = r.w * 0.24 * way;
      cars.push({ at: v3([p[0] + u[0] * t + u[1] * o, p[1] + u[1] * t - u[0] * o], r.bridge ? 9 : 0), turn: Math.atan2(u[1], u[0]), van: next() < 0.22, r: next() });
    }
  }
}
console.log(S.buildings.length, "buildings", trees.length, "trees", cars.length, "vehicles", tanks.length, "tanks");

// ---- Materials
const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return noise(p) * .5 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .2; }`;
const shared = { sunMap: { value: null }, skyMap: { value: null }, sunMat: { value: new T.Matrix4() }, skyMat: { value: new T.Matrix4() }, sunDir: { value: new T.Vector3() }, skyDir: { value: new T.Vector3() }, texel: { value: 1 / 4096 }, ground: { value: null }, area: { value: new T.Vector4() }, dist: { value: S.DIST } };
const material = (body, attributes = true) =>
  new T.ShaderMaterial({
    uniforms: shared, side: T.DoubleSide,
    vertexShader: `
      ${attributes ? "attribute vec3 tint; attribute vec3 info;" : ""}
      varying vec3 vPos, vNor, vTint, vInfo; varying vec2 vUv; varying float vDepth;
      void main(){
        vec4 p = vec4(position, 1.); vec3 n = normal;
        vTint = vec3(1.); vInfo = vec3(0.); vUv = uv;
        ${attributes ? "vTint = tint; vInfo = info;" : ""}
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vTint = instanceColor;
        #endif
        vPos = p.xyz; vNor = n; vec4 e = viewMatrix * p; vDepth = -e.z; gl_Position = projectionMatrix * e;
      }`,
    fragmentShader: `
      precision highp float;
      uniform sampler2D sunMap, skyMap, ground; uniform mat4 sunMat, skyMat; uniform vec3 sunDir, skyDir; uniform float texel, dist; uniform vec4 area;
      varying vec3 vPos, vNor, vTint, vInfo; varying vec2 vUv; varying float vDepth;
      ${NOISE}
      float seen(sampler2D m, mat4 t, vec3 p){ vec4 q = t * vec4(p, 1.); vec3 c = q.xyz * .5 + .5; if (c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1.) return 1.; return c.z - .00012 > texture2D(m, c.xy).r ? 0. : 1.; }
      void main(){
        vec3 n = normalize(vNor); if (!gl_FrontFacing) n = -n;
        vec3 c = vTint; float water = 0., shine = 0.;
        ${body}
        vec3 p = vPos + n * .35;
        float sun = max(dot(n, sunDir), 0.); if (sun > 0.) sun *= seen(sunMap, sunMat, p);
        float sky = max(dot(n, skyDir), 0.) * 2.; if (sky > 0.) sky *= seen(skyMap, skyMat, p);
        vec3 lit = c * (vec3(1.42, 1.2, .93) * sun + vec3(.4, .5, .72) * sky + vec3(.1, .09, .08)) + shine * vec3(.5, .62, .9) * sky;
        const vec3 air = vec3(.597, .791, .939); // #cbe6f8, the bottom of the page's sky
        // The open lagoon is the page's own blue, so the headline can sit on it. Water close by is quieter.
        vec3 wet = mix(vec3(.045, .2, .36), air, smoothstep(dist * .8, dist * 1.5, vDepth));
        lit = mix(lit, wet * (.7 + .3 * seen(sunMap, sunMat, p)) * (1. + (fbm(vPos.xz * .02) - .5) * .2), water);
        float haze = smoothstep(dist * 1.05, dist * 1.9, vDepth);
        lit = mix(lit, air, haze * .62);
        gl_FragColor = vec4(lit, 1.);
      }`,
  });
const solid = material(`
  float kind = vInfo.x;
  if (kind < .5 || kind > 3.5) {
    float len = vInfo.y, high = vInfo.z, bays = max(1., floor(len / 3.1 + .5)), room = floor(vUv.y / 3.3);
    float bay = vUv.x / (len / bays), fx = fract(bay), fy = fract(vUv.y / 3.3), id = hash(vec2(floor(bay) + vPos.x * .0001, room) + floor(vTint.xy * 97.) + floor(len));
    c *= .86 + .22 * fbm(vPos.xz * .3 + vPos.y * .2);
    c *= mix(.72, 1., smoothstep(0., 1.3, vUv.y + noise(vPos.xz) * .6));
    c *= 1. - .22 * smoothstep(.55, .9, noise(vec2(vUv.x * 1.3, vUv.y * .12)));
    if (vUv.y < high && len > 2.4) {
      if (kind > 3.5) {
        // Halls: open corridors behind a low wall, a column at every bay.
        float open = step(.36, fy) * step(fy, .9) * step(.07, fx) * step(fx, .93);
        c = mix(c, c * vec3(.2, .19, .2), open);
        c = mix(c, c * 1.12, step(.93, fy));
      } else {
        float w = step(.26, fx) * step(fx, .74) * step(.33, fy) * step(fy, .76), pane = step(.3, fx) * step(fx, .7) * step(.37, fy) * step(fy, .72) * step(.02, abs(fx - .5));
        c = mix(c, vec3(.62, .6, .55), w);
        c = mix(c, mix(vec3(.035, .045, .06), vec3(.2, .22, .24), step(.7, id) * .7), pane); shine = pane * .16;
        c *= 1. - .3 * step(.27, fx) * step(fx, .73) * step(.76, fy) * step(fy, .8);
        c = mix(c, c * .82, step(.965, fy));
      }
    }
  } else if (kind < 1.5) {
    float rust = fbm(vPos.xz * .22 + vTint.xy * 40.);
    c *= .8 + .34 * fbm(vPos.xz * .9);
    c = mix(c, vec3(.2, .085, .045), smoothstep(.56, .78, rust) * .62);
    c *= .9 + .16 * sin(vUv.x * 9.);
    c *= 1. - .16 * step(.965, fract(vUv.y / 2.4));
    c *= mix(.8, 1.05, step(.12, vUv.y));
    shine = .035;
  } else if (kind < 2.5) {
    float stain = fbm(vPos.xz * .16);
    c *= .72 + .44 * fbm(vPos.xz * .5);
    c *= 1. - .4 * smoothstep(.52, .75, stain);
  }`);
const leaf = material(`
  float g = fbm(vPos.xz * .9 + vPos.y * 1.7);
  c *= .55 + .9 * g; c *= .62 + .38 * smoothstep(-.4, .8, n.y);
  n = normalize(n + (vec3(noise(vPos.xy * 2.3), noise(vPos.yz * 2.3), noise(vPos.zx * 2.3)) - .5) * 1.1);`, false);
const plain = material(`c = vTint;`, false);
const land = material(`
  vec2 w = vec2(vPos.x, -vPos.z); vec4 g = texture2D(ground, vec2((w.x - area.x) / (area.y - area.x), (w.y - area.z) / (area.w - area.z)));
  float m = g.r * 255., a = fbm(w * .045), b = fbm(w * .5);
  vec3 earth = mix(vec3(.36, .27, .19), vec3(.47, .39, .3), a) * (.78 + .4 * b);
  vec3 grass = mix(vec3(.125, .14, .08), vec3(.29, .262, .165), smoothstep(.3, .72, a)) * (.7 + .6 * b);
  vec3 pitch = vec3(.13, .165, .09) * (.86 + .3 * b) * (.94 + .12 * step(.5, fract(w.x / 14.)));
  vec3 marsh = vec3(.05, .072, .06) * (.7 + .7 * b);
  earth = mix(earth, grass, smoothstep(.58, .74, fbm(w * .02 + 9.)) * .8);
  c = m < 65. ? earth : m < 115. ? mix(grass, earth, smoothstep(.62, .8, fbm(w * .07 + 3.)) * .75) : m < 165. ? pitch : m < 215. ? marsh : vec3(.03, .08, .3);
  water = smoothstep(214., 232., m);
  vec3 tar = vec3(.115, .115, .125) * (.82 + .36 * b);
  c = mix(c, vec3(.42, .37, .3) * (.8 + .4 * b), smoothstep(.06, .3, g.g) * step(water, .5));
  c = mix(c, tar, smoothstep(.45, .7, g.g)); c = mix(c, vec3(.62), g.b * .8);`, false);

// ---- Scene
const scene = new T.Scene();
const mesh = new T.BufferGeometry();
for (const [name, data, n] of [["position", pos, 3], ["normal", nor, 3], ["tint", col, 3], ["uv", uv, 2], ["info", info, 3]]) mesh.setAttribute(name, new T.BufferAttribute(new Float32Array(data), n));
const M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);
const add = (g, m) => { const o = new T.Mesh(g, m); o.frustumCulled = false; scene.add(o); return o; };
add(mesh, solid);
const floor = add(new T.PlaneGeometry(40000, 40000).rotateX(-Math.PI / 2), land);
const copies = (g, m, n, place) => { const o = new T.InstancedMesh(g, m, n); o.frustumCulled = false; for (let i = 0; i < n; i++) o.setColorAt(i, new T.Color(...place(i, M))), o.setMatrixAt(i, M); scene.add(o); };
const join = (list) => {
  const g = new T.BufferGeometry();
  for (const [k, n] of [["position", 3], ["normal", 3], ["uv", 2]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(list.flatMap((x) => [...(x.index ? x.toNonIndexed() : x).attributes[k].array])), n));
  return g;
};
const blob = (r, x, y, z, seed) => { const g = new T.IcosahedronGeometry(r, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = 0.8 + 0.4 * rnd(Math.round(p.getX(i) * 50) + Math.round(p.getY(i) * 70) * 3 + Math.round(p.getZ(i) * 90) * 7 + seed); p.setXYZ(i, p.getX(i) * f + x, p.getY(i) * f * 0.8 + y, p.getZ(i) * f + z); } g.computeVertexNormals(); return g; };
const LEAVES = ["#46523f", "#525b44", "#3c493c", "#5b5d45", "#44514a"].map(lin);
[0, 1, 2].forEach((shape) => {
  const mine = trees.filter((_, i) => i % 3 === shape);
  const g = join([blob(1, 0, 1.7, 0, shape), blob(0.72, 0.75, 1.35, 0.2, shape + 5), blob(0.66, -0.6, 1.4, -0.5, shape + 9), blob(0.6, -0.1, 1.3, 0.8, shape + 13), new T.CylinderGeometry(0.1, 0.14, 1.4, 5).translate(0, 0.7, 0)]);
  copies(g, leaf, mine.length, (i, m) => { const [x, y, z, r, t] = mine[i]; m.compose(new T.Vector3(x, y, z), Q.setFromAxisAngle(UP, t * 6.28), new T.Vector3(r, r * (0.85 + t * 0.4), r)); return pick(LEAVES, t); });
});
copies(join([new T.CylinderGeometry(0.95, 1, 1.5, 12).translate(0, 0.75, 0), new T.CylinderGeometry(0.4, 0.95, 0.3, 12).translate(0, 1.65, 0)]), plain, tanks.length, (i, m) => { m.makeTranslation(tanks[i][0], tanks[i][1], tanks[i][2]); return [0.022, 0.023, 0.026]; });
const high = tanks.filter((t) => t[3] > 1);
copies(new T.BoxGeometry(1.5, 4.6, 1.5).translate(0, -2.3, 0), plain, high.length, (i, m) => { m.makeTranslation(...high[i].slice(0, 3)); return [0.3, 0.28, 0.25]; });
const PAINT = ["#e8e8e6", "#1b1c1f", "#a9adb1", "#7c1f1c", "#38465c", "#d7d5cf", "#55585c", "#b9b3a5"].map(lin);
copies(join([new T.BoxGeometry(4.4, 0.8, 1.8).translate(0, 0.65, 0), new T.BoxGeometry(2.4, 0.6, 1.6).translate(-0.2, 1.3, 0)]), plain, cars.length, (i, m) => { const c = cars[i]; m.compose(new T.Vector3(...c.at), Q.setFromAxisAngle(UP, c.turn), c.van ? new T.Vector3(1.15, 1.5, 1.1) : new T.Vector3(1, 1, 1)); return c.van ? lin("#e3a60c") : pick(PAINT, c.r); });

// ---- Taking a picture
const gl = new T.WebGLRenderer({ preserveDrawingBuffer: true, antialias: false });
gl.outputColorSpace = T.LinearSRGBColorSpace;
gl.autoClear = false;
const SIZE = 4096;
const lamp = () => { const t = new T.WebGLRenderTarget(SIZE, SIZE, { depthTexture: new T.DepthTexture(SIZE, SIZE, T.UnsignedIntType) }); return t; };
const sunT = lamp(), skyT = lamp();
const dark = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false });
const flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), flatScene = new T.Scene(), sheet = new T.Mesh(new T.PlaneGeometry(2, 2));
sheet.frustumCulled = false; flatScene.add(sheet);
const copy = (body, extra) => new T.ShaderMaterial({ uniforms: { t: { value: null }, n: { value: 1 } }, depthTest: false, depthWrite: false, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float n; void main(){ ${body} }`, ...extra });
const sum = copy("gl_FragColor = vec4(texture2D(t, u).rgb, 1.);", { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation });
const print = copy("vec3 c = texture2D(t, u).rgb / n; c = mix(c, 1. - exp(-c * 1.6) * 1.18, smoothstep(.62, 1.5, c)); c = clamp(c, 0., 1.); gl_FragColor = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.);");
const rad = Math.PI / 180, sp = Math.sin(S.PITCH * rad), cp = Math.cos(S.PITCH * rad);
const eye = new T.PerspectiveCamera();
eye.position.set(0, S.DIST * sp, S.DIST * cp); eye.lookAt(0, 0, 0); eye.updateMatrixWorld();
const onGround = (x, y) => { // where a point of the picture meets the ground
  const X = (x - S.W / 2) / S.FOCAL, Y = (S.AIM_Y - y) / S.FOCAL, down = sp - Y * cp;
  const t = Math.min(down > 0.02 ? (S.DIST * sp) / down : 1e9, S.DIST * 2.4);
  return [X * t, t * (cp + Y * sp) - S.DIST * cp];
};
const lightCam = new T.OrthographicCamera();
function shine(target, dir, corners, mat) {
  lightCam.position.copy(dir).multiplyScalar(6000); lightCam.up.set(0, 1, 0.001); lightCam.lookAt(0, 0, 0); lightCam.updateMatrixWorld();
  const inv = lightCam.matrixWorldInverse.copy(lightCam.matrixWorld).invert(), b = new T.Box3();
  for (const [s, d] of corners) for (const z of [0, 45]) b.expandByPoint(new T.Vector3(s, z, -d).applyMatrix4(inv));
  Object.assign(lightCam, { left: b.min.x - 5, right: b.max.x + 5, bottom: b.min.y - 5, top: b.max.y + 5, near: -b.max.z - 400, far: -b.min.z + 200 });
  lightCam.updateProjectionMatrix();
  floor.visible = false; scene.overrideMaterial = dark;
  gl.setRenderTarget(target); gl.clear(); gl.render(scene, lightCam);
  floor.visible = true; scene.overrideMaterial = null;
  mat.value.multiplyMatrices(lightCam.projectionMatrix, inv);
}
window.shoot = async (v, passes) => {
  const w = Math.round(v.w * v.k), h = Math.round(v.h * v.k);
  gl.setPixelRatio(1); gl.setSize(w, h, false);
  const corners = [[v.x, v.y], [v.x + v.w, v.y], [v.x, v.y + v.h], [v.x + v.w, v.y + v.h]].map((p) => onGround(...p));
  const [ss, ds] = [corners.map((c) => c[0]), corners.map((c) => c[1])], area = { s0: Math.min(...ss) - 40, s1: Math.max(...ss) + 40, d0: Math.min(...ds) - 60, d1: Math.max(...ds) + 40 };
  const tex = new T.CanvasTexture(paintGround(area, 8192).c);
  tex.anisotropy = 16; shared.ground.value = tex; shared.area.value.set(area.s0, area.s1, area.d0, area.d1);
  shared.sunMap.value = sunT.depthTexture; shared.skyMap.value = skyT.depthTexture;
  const one = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType }), total = new T.WebGLRenderTarget(w, h, { type: T.FloatType, depthBuffer: false });
  gl.setRenderTarget(total); gl.setClearColor(0, 0); gl.clear();
  const sun = new T.Vector3(0.78, 0.8, 0.5).normalize(), n = 1;
  for (let i = 0; i < passes; i++) {
    const halton = (b) => { let f = 1, r = 0, k = i + 1; while (k) { f /= b; r += f * (k % b); k = Math.floor(k / b); } return r; };
    const [a, b2, c, d] = [halton(2), halton(3), halton(5), halton(7)];
    const s = sun.clone().add(new T.Vector3(a - 0.5, b2 - 0.5, c - 0.5).multiplyScalar(0.035)).normalize();
    const up = 0.08 + 0.92 * c, ring = Math.sqrt(1 - up * up), k = new T.Vector3(ring * Math.cos(d * 6.283), up, ring * Math.sin(d * 6.283));
    shared.sunDir.value.copy(s); shared.skyDir.value.copy(k);
    shine(sunT, s, corners, shared.sunMat); shine(skyT, k, corners, shared.skyMat);
    const z = 200, f = z / S.FOCAL, jx = (a - 0.5) / v.k, jy = (b2 - 0.5) / v.k;
    eye.projectionMatrix.makePerspective((v.x + jx - S.W / 2) * f, (v.x + v.w + jx - S.W / 2) * f, (S.AIM_Y - v.y - jy) * f, (S.AIM_Y - v.y - v.h - jy) * f, z, 60000);
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    gl.setRenderTarget(one); gl.setClearColor(new T.Color(0.0284, 0.0887, 0.8308), 1); gl.clear(); gl.render(scene, eye);
    sheet.material = sum; sum.uniforms.t.value = one.texture; gl.setRenderTarget(total); gl.render(flatScene, flatCam);
    if (i % 4 === 3) { gl.getContext().finish(); await new Promise((ok) => setTimeout(ok)); }
  }
  sheet.material = print; print.uniforms.t.value = total.texture; print.uniforms.n.value = passes * n;
  gl.setRenderTarget(null); gl.render(flatScene, flatCam);
  const url = gl.domElement.toDataURL("image/png");
  [one, total, tex].forEach((x) => x.dispose());
  return url;
};
