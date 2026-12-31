// The money's journey as real objects on a desk: a slip of paper, an envelope, wax, and a stamp. Loaded only when
// the section is near. Everything is a function of `Trip`, so scrolling can run it forwards or backwards.
import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export interface Trip {
  /** Slip: where it lies on the desk, how high it is, its turn, and how much it curls. */
  x: number;
  y: number;
  z: number;
  turn: number;
  curl: number;
  /** 0 empty envelope, 1 slip inside. */
  full: number;
  /** 0 flap open, 1 closed. */
  shut: number;
  /** Wax: 0 none, 1 a full blob. `press` is the seal press, 0 away and 1 down. `broke` splits the wax. */
  wax: number;
  press: number;
  broke: number;
  /** The rubber stamp over the slip, 0 away and 1 down. */
  stamp: number;
  inked: number;
}
export const START: Trip = { x: 0, y: 0, z: 0, turn: 0, curl: 1, full: 0, shut: 0, wax: 0, press: 0, broke: 0, stamp: 0, inked: 0 };

const W = 3.8;
const H = 2.4;
const SLIP = { w: 2.86, h: 2.06 };
const FLAP = 1.56;
const TIP = 0.3;
const BRAND = "#2f54eb";
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const rnd = (n: number) => (((Math.sin(n * 12.9898) * 43758.5453) % 1) + 1) % 1;
/** 0 at the middle of the envelope and 1 at its sides, with the point rounded off. */
const slope = (x: number) => (Math.sqrt(x * x + 0.03) - Math.sqrt(0.03)) / (Math.sqrt((W * W) / 4 + 0.03) - Math.sqrt(0.03));

type Shape = (u: number, v: number) => [number, number, number];
/** A sheet of paper: a grid that a function bends. */
class Sheet {
  readonly geo = new T.BufferGeometry();
  private pos: T.BufferAttribute;
  constructor(private nx: number, private ny: number, shape: Shape, map: (u: number, v: number, p: number[]) => [number, number] = (u, v) => [u, v]) {
    const n = (nx + 1) * (ny + 1);
    this.pos = new T.BufferAttribute(new Float32Array(n * 3), 3);
    const uv = new Float32Array(n * 2);
    const index: number[] = [];
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        uv.set(map(i / nx, j / ny, shape(i / nx, j / ny)), (j * (nx + 1) + i) * 2);
        if (i < nx && j < ny) {
          const a = j * (nx + 1) + i;
          index.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1);
        }
      }
    this.geo.setAttribute("position", this.pos);
    this.geo.setAttribute("uv", new T.BufferAttribute(uv, 2));
    this.geo.setIndex(index);
    this.bend(shape);
  }
  bend(shape: Shape) {
    for (let j = 0; j <= this.ny; j++) for (let i = 0; i <= this.nx; i++) this.pos.setXYZ(j * (this.nx + 1) + i, ...shape(i / this.nx, j / this.ny));
    this.pos.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
}

const canvas = (w: number, h: number, paint: (x: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d")!);
  return c;
};
/** The same shapes as components/logo.tsx. */
const MARK = ["M6 5h13v20a5 5 0 0 0 10 0v-2.500L33 19l3 5.500 6-5V25a18 18 0 0 1-36 0z", "M29 5h13v11l-5.500 4.500-3-5.500-4.500 4z"];

function textures(font: string, markPaths: string[]) {
  const grain = new T.CanvasTexture(
    canvas(256, 256, (x) => {
      const d = x.createImageData(256, 256);
      for (let i = 0; i < d.data.length; i += 4) {
        d.data.fill(118 + Math.random() * 28, i, i + 3);
        d.data[i + 3] = 255;
      }
      x.putImageData(d, 0, 0);
      // Longer fibres among the noise.
      for (let i = 0; i < 240; i++) {
        x.strokeStyle = `rgb(${i % 2 ? 150 : 100} ${i % 2 ? 150 : 100} ${i % 2 ? 150 : 100} / .5)`;
        x.beginPath();
        const [a, b, r] = [Math.random() * 256, Math.random() * 256, Math.random() * 6.3];
        x.moveTo(a, b);
        x.lineTo(a + Math.cos(r) * 12, b + Math.sin(r) * 12);
        x.stroke();
      }
    }),
  );
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.repeat.set(4, 3);

  const mark = (x: CanvasRenderingContext2D, size: number) => {
    x.scale(size / 48, size / 48);
    markPaths.forEach((p) => x.fill(new Path2D(p)));
  };
  // The inside of the envelope, printed with small marks the way banks do.
  const lining = canvas(512, 324, (x) => {
    x.fillStyle = "#1f3cb8";
    x.fillRect(0, 0, 512, 324);
    x.fillStyle = "#4465ee";
    for (let j = 0; j < 14; j++)
      for (let i = 0; i < 20; i++) {
        x.save();
        x.translate(i * 27 + (j % 2) * 13.5 - 8, j * 25 - 6);
        mark(x, 12);
        x.restore();
      }
  });
  const slip = (paid: boolean) =>
    canvas(1144, 824, (x) => {
      x.fillStyle = "#fdfdfb";
      x.fillRect(0, 0, 1144, 824);
      const say = (text: string, a: number, b: number, size: number, colour: string, weight = 400, right = false, gap = 0) => {
        x.font = `${weight} ${size}px ${font}`;
        x.fillStyle = colour;
        x.textAlign = right ? "right" : "left";
        x.letterSpacing = `${gap}px`;
        x.fillText(text, a, b);
      };
      x.save();
      x.translate(80, 66);
      x.fillStyle = BRAND;
      mark(x, 54);
      x.restore();
      say("Redmi Note 12 screen", 152, 106, 40, "#0b1230", 500, false, -0.8);
      say("Akoka", 1064, 106, 36, "#55607f", 400, true);
      x.strokeStyle = "#aab4cd";
      x.lineWidth = 3;
      x.setLineDash([4, 11]);
      x.lineCap = "round";
      for (const y of [156, 430]) {
        x.beginPath();
        x.moveTo(80, y);
        x.lineTo(1064, y);
        x.stroke();
      }
      say("₦12,000", 70, 356, 214, "#0b1230", 500, false, -11);
      say("New screen", 80, 512, 40, "#55607f");
      say("₦9,000", 1064, 512, 40, "#0b1230", 500, true);
      say("Labour", 80, 580, 40, "#55607f");
      say("₦3,000", 1064, 580, 40, "#0b1230", 500, true);
      if (!paid) return;
      // Ink from a rubber stamp: uneven, and missing in places.
      const ink = canvas(520, 220, (k) => {
        k.strokeStyle = k.fillStyle = BRAND;
        k.lineWidth = 13;
        k.beginPath();
        k.roundRect(14, 14, 492, 192, 26);
        k.stroke();
        k.lineWidth = 4;
        k.beginPath();
        k.roundRect(32, 32, 456, 156, 15);
        k.stroke();
        k.font = `600 122px ${font}`;
        k.letterSpacing = "4px";
        k.textAlign = "center";
        k.fillText("PAID", 262, 154);
        k.globalCompositeOperation = "destination-out";
        for (let i = 0; i < 2600; i++) {
          k.globalAlpha = Math.random() * 0.75;
          k.beginPath();
          k.arc(Math.random() * 520, Math.random() * 220, Math.random() ** 3 * 5, 0, 7);
          k.fill();
        }
      });
      x.save();
      x.translate(650, 540);
      x.rotate(-0.13);
      x.globalAlpha = 0.92;
      x.globalCompositeOperation = "multiply";
      x.drawImage(ink, -260, -110);
      x.restore();
    });
  // The wax's face, as heights: a rounded rim with the mark sunk into the middle.
  const relief = canvas(256, 256, (x) => {
    x.fillStyle = "#999";
    x.fillRect(0, 0, 256, 256);
    x.filter = "blur(1.5px)";
    x.fillStyle = "#222";
    x.translate(76, 74);
    mark(x, 108);
  });
  const colour = (c: HTMLCanvasElement) => Object.assign(new T.CanvasTexture(c), { colorSpace: T.SRGBColorSpace, anisotropy: 8 });
  return { grain, lining: colour(lining), slip: colour(slip(false)), paid: colour(slip(true)), relief: new T.CanvasTexture(relief) };
}

export function build(host: HTMLCanvasElement, font: string) {
  const gl = new T.WebGLRenderer({ canvas: host, antialias: true, alpha: true, powerPreference: "low-power" });
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  const eye = new T.PerspectiveCamera(24, 1, 1, 200);
  const tex = textures(font, MARK);

  scene.add(new T.HemisphereLight("#ffffff", "#c9d4f5", 2.05));
  const sun = new T.DirectionalLight("#fffaf0", 2.15);
  sun.position.set(-5, 6, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;
  scene.add(sun, sun.target);
  const maker = new T.PMREMGenerator(gl);
  const room = maker.fromScene(new RoomEnvironment(), 0.04).texture;
  maker.dispose();

  const paper = (opts: T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial({ roughness: 0.88, bumpMap: tex.grain, bumpScale: 0.6, shadowSide: T.DoubleSide, side: T.DoubleSide, ...opts });
  const blue = paper({ color: BRAND });
  const light = paper({ color: "#3a60f3" });
  const lined = paper({ map: tex.lining });
  const add = (parent: T.Object3D, geo: T.BufferGeometry, mat: T.Material, cast = true) => {
    const m = new T.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    m.frustumCulled = false;
    parent.add(m);
    return m;
  };
  const desk = add(scene, new T.PlaneGeometry(80, 40), new T.ShadowMaterial({ color: "#1a2a66", opacity: 0.26 }), false);

  // ---- Envelope
  const env = new T.Group();
  scene.add(env);
  const puff = (x: number, y: number, full: number) => 0.13 * full * Math.max(0, Math.cos((x / W) * Math.PI)) ** 0.7 * Math.max(0, Math.cos((y / H) * Math.PI)) ** 0.7;
  add(env, new Sheet(2, 2, (u, v) => [(u - 0.5) * W * 0.985, mix(-H * 0.49, H / 2 + 0.04, v), 0.012]).geo, lined);
  const side = (s: number, full: number): Shape => (u, v) => {
    const y = (v - 0.5) * H;
    const reach = (W / 2 - 0.12) * (1 - Math.sqrt(((y / H) * 2) ** 2 + 0.002));
    const x = s < 0 ? -W / 2 + u * Math.max(0, reach) : W / 2 - (1 - u) * Math.max(0, reach);
    return [x, y, 0.05 + puff(x, y, full)];
  };
  const base = (full: number): Shape => (u, v) => {
    const x = (u - 0.5) * W;
    const top = -H / 2 + 1.5 * (1 - slope(x));
    const y = mix(-H / 2, top, v);
    // The free edge lifts a hair, so it throws a line of shadow.
    return [x, y, 0.066 + puff(x, y, full) + 0.018 * v ** 6];
  };
  const [sideL, sideR, front] = [new Sheet(14, 20, side(-1, 0)), new Sheet(14, 20, side(1, 0)), new Sheet(48, 18, base(0))];
  add(env, sideL.geo, blue);
  add(env, sideR.geo, blue);
  add(env, front.geo, light);

  // The flap rolls over a soft fold. `fold` walks along it and says where each distance from the hinge ends up.
  let fold: [number, number, number][] = [];
  const setFold = (shut: number) => {
    const total = shut * Math.PI;
    const curl = Math.sin(shut * Math.PI) * 0.55;
    let [y, z] = [0, 0.02];
    fold = [];
    for (let i = 0; i <= 80; i++) {
      const t = (i / 80) * FLAP;
      const a = total * clamp(t / 0.2) ** 0.8 - curl * (t / FLAP) * (shut > 0.5 ? 0.6 : -0.6);
      fold.push([y, z, a]);
      y += Math.cos(a) * (FLAP / 80);
      z += Math.sin(a) * (FLAP / 80);
    }
  };
  const along = (t: number, x: number, full: number, shut: number): [number, number, number] => {
    const [y, z, a] = fold[Math.round(clamp(t / FLAP) * 80)]!;
    const flat = 0.086 + puff(x, H / 2 + y, full);
    return [H / 2 + y, shut > 0.5 ? Math.max(z, flat) * (1 - smooth(0.9, 1, shut)) + flat * smooth(0.9, 1, shut) * clamp(t / 0.12) + z * smooth(0.9, 1, shut) * (1 - clamp(t / 0.12)) : Math.max(z, 0.02), a];
  };
  const smooth = (a: number, b: number, v: number) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const flapShape = (full: number, shut: number): Shape => (u, v) => {
    const x = (u - 0.5) * W;
    const [y, z] = along(v * FLAP * (1 - slope(x) ** 1.4), x, full, shut);
    return [x, y, z];
  };
  setFold(0);
  const flap = new Sheet(48, 30, flapShape(0, 0), (u, v) => [u, v * 0.62]);
  const inner = lined.clone();
  inner.side = T.FrontSide;
  const outer = light.clone();
  outer.side = T.BackSide;
  add(env, flap.geo, inner);
  add(env, flap.geo, outer);

  // ---- Wax, in two halves that share a jagged line
  const R = 0.43;
  const wax = new T.MeshPhysicalMaterial({ color: "#0f2592", roughness: 0.55, clearcoat: 0.18, clearcoatRoughness: 0.4, envMap: room, envMapIntensity: 0.12, bumpMap: tex.relief, bumpScale: 3, side: T.DoubleSide });
  const jag = (s: number) => 0.055 * Math.sin(s * 9 + 0.6) + 0.035 * Math.sin(s * 23) * (1 - s * s);
  const half = (dir: 1 | -1) => {
    const shape: Shape = (u, v) => {
      const s = (u - 0.5) * 2;
      const x = s * R * (1 + 0.03 * Math.sin(s * 4));
      const rim = dir * R * Math.sqrt(Math.max(0, 1 - s * s)) * (1 + 0.05 * Math.sin(s * 7 + dir) + 0.03 * Math.sin(s * 13));
      const from = jag(s) * R * 1.6 * (1 - s ** 4);
      // The first row drops down the broken face, so the wax has thickness where it snaps.
      const t = v < 0.08 ? 0 : (v - 0.08) / 0.92;
      const y = mix(from, rim, dir > 0 ? t : t);
      const q = Math.sqrt(s * s + (rim ? (y / (rim || 1)) ** 2 : 0) * (1 - s * s));
      const top = q < 0.7 ? 0.085 : q < 0.84 ? mix(0.085, 0.125, smooth(0.7, 0.8, q)) : 0.125 * Math.sqrt(Math.max(0, 1 - ((q - 0.84) / 0.16) ** 2));
      return [x, y, v === 0 ? 0 : top];
    };
    const g = new Sheet(40, 26, shape, (_, __, p) => [p[0]! / R / 2 + 0.5, p[1]! / R / 2 + 0.5]).geo;
    if (dir < 0) {
      // Same grid mirrored, so its faces have to be turned round.
      const ix = g.index!.array as Uint16Array;
      for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1]!, ix[i]!];
      g.computeVertexNormals();
    }
    const group = new T.Group();
    add(group, g, wax);
    env.add(group);
    return group;
  };
  const [waxUp, waxDown] = [half(1), half(-1)];

  // ---- Slip
  const tear = Array.from({ length: 57 }, (_, i) => 0.05 + 0.085 * rnd(i * 3.3) * (i % 3 ? 0.65 : 1) + 0.03 * Math.sin(i * 0.5));
  const slipShape = (curl: number, inside: number): Shape => (u, v) => {
    const x = (u - 0.5) * SLIP.w;
    const low = tear[Math.round(u * 56)]!;
    const y = mix(-SLIP.h / 2 + low, SLIP.h / 2, v);
    const k = y / SLIP.h;
    return [x, y, curl * (0.62 * k * k + 0.11 * Math.sin(x * 1.5 + 0.6) * (0.5 + k) + 0.05 * Math.sin(y * 3.1)) + inside * puff(x, y, 0.4)];
  };
  const slip = new Sheet(56, 28, slipShape(1, 0), (u, v, p) => [u, p[1]! / SLIP.h + 0.5]);
  const face = paper({ map: tex.slip, roughness: 0.95, bumpScale: 0.35 });
  const sheet = add(scene, slip.geo, face);

  // ---- The press and the stamp: turned handles, one with a round brass foot and one with rubber
  const lacquer = new T.MeshPhysicalMaterial({ color: "#101218", roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.14, envMap: room, envMapIntensity: 0.4 });
  const steel = new T.MeshStandardMaterial({ color: "#c9ccd4", metalness: 1, roughness: 0.24, envMap: room });
  const turned = (pts: [number, number][]) => new T.LatheGeometry(pts.map(([r, h]) => new T.Vector2(r, h)), 48).rotateX(Math.PI / 2);
  const grip: [number, number][] = [[0.17, 0], [0.19, 0.1], [0.12, 0.24], [0.115, 0.5], [0.17, 0.85], [0.265, 1.15], [0.29, 1.38], [0.24, 1.58], [0.11, 1.69], [0, 1.71]];
  const press = new T.Group();
  add(press, turned([[0, 0], [0.33, 0], [0.35, 0.03], [0.35, 0.15], [0.24, 0.24], [0.2, 0.3], [0, 0.3]]), steel);
  add(press, turned(grip.map(([r, h]) => [r, h + 0.29])), lacquer);
  const stamp = new T.Group();
  add(stamp, new T.BoxGeometry(1.36, 0.6, 0.1).translate(0, 0, 0.05), new T.MeshStandardMaterial({ color: BRAND, roughness: 0.7 }));
  add(stamp, new T.BoxGeometry(1.42, 0.66, 0.22).translate(0, 0, 0.21), lacquer);
  add(stamp, turned([[0, 0.3], [0.25, 0.3], [0.25, 0.36], [0.17, 0.4], [0, 0.4]]), steel);
  add(stamp, turned(grip.map(([r, h]) => [r, h + 0.39])), lacquer);
  scene.add(press, stamp);

  let view = { w: 1, h: 1, cx: 0, cy: 0, unit: 100 };
  const last = { full: -1, shut: -1, curl: NaN };
  const lean = { x: 0, y: 0 };

  return {
    /** Where the envelope sits in the picture, in px, and how many px one unit is. */
    size(w: number, h: number, cx: number, cy: number, unit: number) {
      view = { w, h, cx, cy, unit };
      gl.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 2 : 1.5));
      gl.setSize(w, h, false);
      const far = h / unit / (2 * Math.tan((eye.fov * Math.PI) / 360));
      eye.userData.far = far;
      eye.aspect = w / h;
      eye.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h);
      const reach = Math.max(6, w / unit / 2 + 1);
      Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: 5.5, bottom: -5, near: 1, far: 30 });
      sun.shadow.camera.updateProjectionMatrix();
    },
    lean,
    draw(p: Trip) {
      if (p.full !== last.full) {
        sideL.bend(side(-1, p.full));
        sideR.bend(side(1, p.full));
        front.bend(base(p.full));
      }
      if (p.full !== last.full || p.shut !== last.shut) {
        setFold(p.shut);
        flap.bend(flapShape(p.full, p.shut));
      }
      if (p.curl !== last.curl || p.full !== last.full) slip.bend(slipShape(p.curl, p.full));
      Object.assign(last, { full: p.full, shut: p.shut, curl: p.curl });

      sheet.position.set(p.x, p.y, p.z + 0.032);
      sheet.rotation.set(-p.z * 0.16, p.z * 0.1 * Math.sign(p.x || 1), p.turn);
      const map = p.inked > 0.5 ? tex.paid : tex.slip;
      if (face.map !== map) face.map = map;

      // The top half of the wax rides on the flap, the bottom half stays on the envelope.
      const at = FLAP - TIP;
      const [y, z, a] = along(at, 0, p.full, p.shut);
      const home = 0.086 + puff(0, H / 2 - at, p.full);
      const grow = p.wax * (1 + 0.12 * Math.sin(p.wax * Math.PI));
      const tall = mix(2.3, 1, p.wax ** 2) * clamp(p.wax * 4);
      for (const g of [waxUp, waxDown]) {
        g.visible = p.wax > 0.01;
        g.scale.set(grow || 0.001, grow || 0.001, tall || 0.001);
      }
      waxUp.position.set(0, y + p.broke * 0.03, z + 0.004);
      waxUp.rotation.set(p.shut > 0.985 ? 0 : a - Math.PI, 0, p.broke * 0.05);
      waxDown.position.set(p.broke * 0.02, H / 2 + (fold[Math.round((at / FLAP) * 80)]![0] && p.shut > 0.985 ? y - H / 2 : -at) - p.broke * 0.05, home + 0.004);
      waxDown.rotation.set(0, 0, -p.broke * 0.09);

      const spot = p.shut > 0.985 ? y : H / 2 - at;
      press.visible = p.press > 0.001;
      press.position.set((1 - p.press) * 1.9, spot + (1 - p.press) * 0.7, home + 0.09 + (1 - p.press) * 4.6);
      press.rotation.set(-(1 - p.press) * 0.5, (1 - p.press) * 0.55, 0);
      stamp.visible = p.stamp > 0.001;
      const lift = 1 - p.stamp;
      // Over the ink's place on the slip, wherever the slip is.
      const [sx, sy] = [0.195, -0.32];
      const [c, s] = [Math.cos(p.turn), Math.sin(p.turn)];
      stamp.position.set(p.x + sx * c - sy * s + lift * 1.1, p.y + sx * s + sy * c + lift * 0.9, p.z + 0.06 + lift * 4.8);
      stamp.rotation.set(-lift * 0.45, lift * 0.4, p.turn + 0.13);

      const far = eye.userData.far as number;
      const tilt = 0.3 + lean.y * 0.05;
      eye.position.set(lean.x * far * 0.045, -Math.sin(tilt) * far, Math.cos(tilt) * far);
      eye.up.set(0, 1, 0);
      eye.lookAt(0, 0, 0);
      gl.render(scene, eye);
    },
    end() {
      scene.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        o.geometry.dispose();
        (o.material as T.Material).dispose();
      });
      Object.values(tex).forEach((t) => t.dispose());
      room.dispose();
      desk.removeFromParent();
      gl.dispose();
    },
    view: () => view,
  };
}
export type Scene = ReturnType<typeof build>;
