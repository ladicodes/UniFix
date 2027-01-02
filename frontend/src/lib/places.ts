// Where people are on the campus map. The streets are real; who stands on them is made up.
import map from "@/components/home/city.json";
import type { CampusPro } from "./campus";
import streets from "./streets.json";

export type Spot = [x: number, y: number];
const along = (stop: number, t: number) => {
  const { path } = map.stops[stop]!;
  return path[Math.round(t * (path.length - 1))] as Spot;
};
export const HALLS = map.stops.map((s) => ({ name: s.name, at: s.at as Spot }));
const PEOPLE: Record<string, Spot> = {
  "seyi-a": along(0, 0.35), "david-u": along(0, 0.82), "blessing-o": along(1, 0.3), "amaka-e": along(1, 0.62), "chidi-n": along(2, 0.45),
  "joy-p": along(2, 0.16), "kemi-l": along(3, 0.93), "rasheed-b": along(3, 0.62), "musa-i": along(4, 0.2), "femi-g": along(4, 0.55),
};
export const spotOf = (pro: CampusPro) => PEOPLE[pro.id];
/** Where the jobs in ./shop are, and the one repairer in ./jobs who isn't in ./campus. */
export const JOB_SPOTS: Record<string, Spot> = { hinge: along(1, 0.95), fan: along(0, 0.95), redmi: along(2, 0.8), a1: along(4, 0.85), a2: along(1, 0.12), a3: along(3, 0.8), a4: along(2, 0.35), "laptop-hinge": along(0, 0.62) };

// Undoes the camera in scripts/campus-map/render.mjs, from a place in the picture back to metres on the ground.
const [W, H, AIM_Y, DIST, SCALE, PITCH] = [map.width, map.height, 1120, 2600, 1.36, (33 * Math.PI) / 180];
const ground = ([x, y]: Spot) => {
  const t = (AIM_Y - (y / 100) * H) / (SCALE * DIST);
  const ahead = (t * DIST) / (Math.sin(PITCH) - t * Math.cos(PITCH));
  return [(((x / 100) * W - W / 2) * (DIST + ahead * Math.cos(PITCH))) / (SCALE * DIST), ahead] as const;
};
/** Metres between two places, flat along the ground. */
const metres = (a: Spot, b: Spot) => {
  const [p, q] = [ground(a), ground(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1]);
};

// The streets, from OpenStreetMap by scripts/campus-map/streets.mjs. Every bend is a point you can stop at.
const points: Spot[] = streets.corners.map(([x, y]) => [x!, y!]);
const next: { to: number; m: number; name: number }[][] = points.map(() => []);
for (const [a, b, , name, ...bends] of streets.ways) {
  let was = a!;
  const join = (k: number) => {
    const m = metres(points[was]!, points[k]!);
    next[was]!.push({ to: k, m, name: name! });
    next[k]!.push({ to: was, m, name: name! });
    was = k;
  };
  for (let i = 0; i < bends.length; i += 2) {
    points.push([bends[i]!, bends[i + 1]!]);
    next.push([]);
    join(points.length - 1);
  }
  join(b!);
}
const nearest = (at: Spot) => points.reduce((best, p, i) => (metres(at, p) < metres(at, points[best]!) ? i : best), 0);

/** The shortest way from one place to everywhere. */
const known = new Map<string, { far: number[]; back: { from: number; name: number }[]; gap: number }>();
function waysFrom(at: Spot) {
  const key = at.join();
  const old = known.get(key);
  if (old) return old;
  const start = nearest(at);
  const far = points.map(() => Infinity);
  const back: { from: number; name: number }[] = [];
  const todo = new Set([start]);
  far[start] = 0;
  while (todo.size) {
    let k = -1;
    for (const i of todo) if (k < 0 || far[i]! < far[k]!) k = i;
    todo.delete(k);
    for (const n of next[k]!)
      if (far[k]! + n.m < far[n.to]!) {
        far[n.to] = far[k]! + n.m;
        back[n.to] = { from: k, name: n.name };
        todo.add(n.to);
      }
  }
  const ways = { far, back, gap: metres(at, points[start]!) };
  known.set(key, ways);
  return ways;
}
const PACE = 78; // metres a minute, an easy walk

/** The walk between two places: the line it takes, how long, and the named streets on the way. */
export function route(a: Spot, b: Spot) {
  const { far, back, gap } = waysFrom(a);
  const end = nearest(b);
  const line: Spot[] = [b];
  const along = new Map<number, number>();
  for (let k: number | undefined = end; k !== undefined; k = back[k]?.from) {
    line.push(points[k]!);
    const step = back[k];
    if (step?.name) along.set(step.name, (along.get(step.name) ?? 0) + far[k]! - far[step.from]!);
  }
  line.push(a);
  const m = far[end]! + gap + metres(b, points[end]!);
  const by = [...along].filter(([, long]) => long > 60).map(([n]) => streets.names[n]!).reverse();
  return { line: line.reverse(), metres: Math.round(m / 10) * 10, minutes: Math.max(1, Math.round(m / PACE)), by };
}
export const walk = (a: Spot, b: Spot) => route(a, b).minutes;

/** Every street you could reach on foot, as one drawing for each minute. */
export function reach(at: Spot, minutes: number) {
  const { far, gap } = waysFrom(at);
  const drawn = Array.from({ length: minutes }, () => "");
  next.forEach((ways, k) =>
    ways.forEach(({ to }) => {
      const minute = Math.floor((Math.max(far[k]!, far[to]!) + gap) / PACE);
      if (k < to && minute < minutes) drawn[minute] += `M${points[k]!.map((v, i) => Math.round((v / 100) * [W, H][i]!)).join(" ")}L${points[to]!.map((v, i) => Math.round((v / 100) * [W, H][i]!)).join(" ")}`;
    }),
  );
  return drawn;
}
