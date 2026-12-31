// Shared by the 3D pictures: materials, building blocks, and a camera that averages many soft shadows into one shot.
// Sizes are in centimetres and y is up.
import * as T from "three";
import { RoundedBoxGeometry } from "/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "/addons/environments/RoomEnvironment.js";

const gl = new T.WebGLRenderer({ antialias: false, alpha: true, premultipliedAlpha: true });
gl.shadowMap.enabled = true;
gl.shadowMap.type = T.PCFShadowMap;
gl.toneMapping = T.NoToneMapping;
gl.setClearColor(0, 0);
export const scene = new T.Scene();
scene.environment = new T.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.03).texture;
scene.environmentIntensity = 0.22;
// ---- Helpers
let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.75, side: T.DoubleSide, shadowSide: T.DoubleSide, ...o });
export const put = (geo, m, x = 0, y = 0, z = 0, parent = scene) => {
  const mesh = new T.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
};
export const box = (w, h, d, x, y, z, m, r = 0.6, parent = scene) => put(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, x, y + h / 2, z, parent);
export const rod = (r, h, x, y, z, m, parent = scene, r2 = r) => put(new T.CylinderGeometry(r2, r, h, 40), m, x, y + h / 2, z, parent);
export const pipe = (pts, r, m, parent = scene, n = 60) => put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), n, r, 12), m, 0, 0, 0, parent);
export const lathe = (pts, m, x, y, z, parent = scene) => put(new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), 72), m, x, y, z, parent);
export const group = (x, y, z, ry = 0, parent = scene) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  return g;
};
export const paint = (w, h, f, srgb = true) => {
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
  f(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 16;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
};
const noise = (x, y, z) => Math.sin(x * 1.7 + z * 0.9) * Math.sin(y * 1.3 + x * 0.6) + 0.5 * Math.sin(x * 3.1 - y * 2.3 + z * 2.7) + 0.25 * Math.sin(x * 6.3 + y * 5.1);
export const crumple = (geo, k, f) => {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const n = noise(x * k, y * k, z * k);
    p.setXYZ(i, ...f(x, y, z, n));
  }
  geo.computeVertexNormals();
  return geo;
};

// ---- Surfaces
export const grain = (base, dark, long = true) =>
  paint(512, 512, (x) => {
    x.fillStyle = base;
    x.fillRect(0, 0, 512, 512);
    x.strokeStyle = dark;
    for (let i = 0; i < 260; i++) {
      x.globalAlpha = 0.04 + rnd() * 0.16;
      x.lineWidth = 0.5 + rnd() * 2.4;
      x.beginPath();
      const a = rnd() * 512, b = rnd() * 9;
      for (let t = 0; t <= 512; t += 16) x[t ? "lineTo" : "moveTo"](...(long ? [a + Math.sin(t / 70 + b) * 7, t] : [t, a + Math.sin(t / 70 + b) * 7]));
      x.stroke();
    }
  });
export const wood = mat("#ffffff", { map: grain("#c08a58", "#5a3216"), roughness: 0.55 });
export const woodDark = mat("#ffffff", { map: grain("#8a5a38", "#2e180a"), roughness: 0.5 });
export const woodPale = mat("#ffffff", { map: grain("#d9b48a", "#8a5c34"), roughness: 0.6 });
export const terrazzo = paint(1024, 1024, (x) => {
  x.fillStyle = "#cfd0cd";
  x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 9000; i++) {
    x.fillStyle = ["#8f9296", "#f3f1ea", "#5c6069", "#b7a48d", "#e6e4dc", "#a3abb8"][Math.floor(rnd() * 6)];
    x.globalAlpha = 0.75;
    x.save();
    x.translate(rnd() * 1024, rnd() * 1024);
    x.rotate(rnd() * 7);
    const s = 1.5 + rnd() ** 3 * 9;
    x.fillRect(0, 0, s, s * (0.5 + rnd()));
    x.restore();
  }
});
terrazzo.repeat.set(1 / 140, 1 / 140);
export const wall = mat("#f1ece0", { roughness: 0.95, bumpMap: paint(512, 512, (x) => { for (let i = 0; i < 30000; i++) { x.fillStyle = `rgb(${110 + rnd() * 60} 0 0)`; x.fillRect(rnd() * 512, rnd() * 512, 2, 2); } }, false), bumpScale: 0.45 });
wall.bumpMap.repeat.set(1 / 60, 1 / 60);
export const chrome = mat("#d6d9e0", { metalness: 1, roughness: 0.16, envMapIntensity: 5 });
export const steel = mat("#8f96a3", { metalness: 0.8, roughness: 0.4, envMapIntensity: 3 });
export const white = mat("#f7f7f5", { roughness: 0.35 });
export const black = mat("#1a1c22", { roughness: 0.45 });
export const ceramic = mat("#fbfbf9", { roughness: 0.12, envMapIntensity: 1.6 });

export const face = (pts, holes = []) => {
  const s = new T.Shape(pts.map((p) => new T.Vector2(...p)));
  for (const h of holes) s.holes.push(new T.Path(h.map((p) => new T.Vector2(...p))));
  return s;
};
export const slab = (shape, depth) => new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false });

// ---- Light: many soft shadows averaged. A third is the sun, the rest the sky.
const sun = new T.DirectionalLight("#ffffff", 1);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 100, far: 2200 });
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.35;
scene.add(sun, sun.target);
const fill = new T.HemisphereLight("#ffffff", "#d8c9b4", 0.62);
scene.add(fill);

const halton = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const quad = new T.Mesh(new T.PlaneGeometry(2, 2));
const flat = new T.Scene().add(quad), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const pass = (frag, extra) => new T.ShaderMaterial({ uniforms: { t: { value: null }, k: { value: 1 } }, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: `uniform sampler2D t;uniform float k;varying vec2 v;${frag}`, depthTest: false, depthWrite: false, ...extra });
const addUp = pass("void main(){gl_FragColor=min(texture2D(t,v),vec4(6.))*k;}", { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor, transparent: true });
const finish = pass(`void main(){vec4 c=texture2D(t,v);float a=clamp(c.a,0.,1.);vec3 x=c.rgb/max(a,1e-4)*1.2;
  x=mix(x,1.-exp(-(x-.6)*1.45)*.4-.0,step(.6,x));x=min(x,1.);
  vec3 s=mix(x*12.92,1.055*pow(max(x,vec3(.0031)),vec3(1./2.4))-.055,step(.0031308,x));gl_FragColor=vec4(s,a);}`, { blending: T.NoBlending, transparent: true });

/** Hands the page two functions: shoot(crop, passes) and where(point). `key` is the sun's direction, `front` which way the open side faces. */
export function open({ W, H, eye, aim, key: from, front, ground, strength = 1, base = 0.62, flat: upright = false, pose }) {
  sun.target.position.copy(aim);
  fill.intensity = base;
window.shoot = (s, n) => {
  const [w, h] = [Math.round(s.w * s.k), Math.round(s.h * s.k)];
  // For a small moving part, leave out everything too far away to be seen or to cast a shadow on it.
  if (s.near) {
    const [x, y, z, r] = s.near, ball = new T.Sphere(new T.Vector3(x, y, z), r), b = new T.Box3();
    scene.updateMatrixWorld();
    scene.traverse((o) => { if (o.isMesh) o.visible = b.setFromObject(o).intersectsSphere(ball); });
    sun.target.position.set(x, y, z);
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r });
    sun.shadow.camera.updateProjectionMatrix();
    if (sun.shadow.mapSize.x !== 1536) { sun.shadow.map?.dispose(); sun.shadow.map = null; sun.shadow.mapSize.set(1536, 1536); }
  }
  gl.setSize(w, h, false);
  const one = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4 });
  const sum = new T.WebGLRenderTarget(w, h, { type: T.FloatType, depthBuffer: false });
  gl.setRenderTarget(sum);
  gl.clear();
  for (let i = 0; i < n; i++) {
    eye.setViewOffset(W, H, s.x + (halton(i + 1, 2) - 0.5) / s.k, s.y + (halton(i + 1, 3) - 0.5) / s.k, s.w, s.h);
    const [a, b] = [halton(i + 1, 5) * 6.283, halton(i + 1, 7)];
    const key = i % 3 === 0;
    const dir = new T.Vector3();
    if (key) { dir.copy(from).normalize(); const r = 0.12 * Math.sqrt(b); dir.x += Math.cos(a) * r; dir.z += Math.sin(a) * r; }
    else { const r = Math.sqrt(b); dir.set(Math.cos(a) * r, Math.sqrt(1 - b) + 0.12, Math.sin(a) * r); if (dir.x * front.x + dir.z * front.z < -0.35) { dir.x *= -1; dir.z *= -1; } }
    // Seen square on, the sky is in front, not above.
    if (upright && !key) dir.set(dir.x, dir.z, dir.y);
    if (upright) dir.z = Math.abs(dir.z);
    sun.position.copy(sun.target.position).addScaledVector(dir.normalize(), 1100);
    sun.color.set(key ? "#fff0d8" : "#e3ecff");
    sun.intensity = (key ? 6.6 : 1.6) * strength;
    if (ground) ground.material.opacity = key ? 0.62 : 0.4;
    // Things in motion move a little between passes, which blurs them the way a camera would.
    if (s.move) pose(s.move, s.t + s.shutter * halton(i + 1, 11));
    gl.setRenderTarget(one);
    gl.clear();
    gl.render(scene, eye);
    quad.material = addUp;
    addUp.uniforms.t.value = one.texture;
    addUp.uniforms.k.value = 1 / n;
    gl.setRenderTarget(sum);
    gl.autoClear = false;
    gl.render(flat, cam);
    gl.autoClear = true;
  }
  const out = new T.WebGLRenderTarget(w, h, { depthBuffer: false });
  quad.material = finish;
  finish.uniforms.t.value = sum.texture;
  gl.setRenderTarget(out);
  gl.render(flat, cam);
  const px = new Uint8ClampedArray(w * h * 4);
  gl.readRenderTargetPixels(out, 0, 0, w, h, px);
  gl.setRenderTarget(null);
  [one, sum, out].forEach((t) => t.dispose());
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const im = new ImageData(w, h);
  for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  c.getContext("2d").putImageData(im, 0, 0);
  return c.toDataURL();
};
/** Where a point in the room lands in the picture, in percent. */
window.where = (p) => {
  eye.setViewOffset(W, H, 0, 0, W, H);
  eye.updateMatrixWorld();
  const v = new T.Vector3(...p).project(eye);
  return [+((v.x + 1) * 50).toFixed(2), +((1 - v.y) * 50).toFixed(2)];
};
}
