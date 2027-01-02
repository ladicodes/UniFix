// Lagos, as the app's map knows it: named places, who works near them, and how far apart they are.
// Places are real. People are made up, and stand near a place, never on a house. The website still draws only UNILAG, from ./places.
import { guessTrade, thingIn, PROS, type CampusPro, type CampusSlug, type TradeSlug } from "./campus";

/** Degrees east, then north, the way maps want them. */
export type Point = [lng: number, lat: number];
export interface Place {
  name: string;
  /** The part of Lagos it's in, when its name doesn't say. */
  part?: string;
  at: Point;
}
export const LAGOS: { from: Point; to: Point } = { from: [2.68, 6.33], to: [4.38, 6.78] };
export const PLACES: Place[] = [
  { name: "Eni Njoku Hall", part: "UNILAG", at: [3.3935, 6.51925] },
  { name: "Afe Babalola Hall", part: "UNILAG", at: [3.39682, 6.51852] },
  { name: "Senate Building", part: "UNILAG", at: [3.39885, 6.51961] },
  { name: "Erastus Akingola Hall", part: "UNILAG", at: [3.3978, 6.51739] },
  { name: "LASU main gate", part: "Ojo", at: [3.2, 6.471] },
  { name: "Akoka", at: [3.3885, 6.5245] },
  { name: "Yaba", at: [3.3745, 6.51] },
  { name: "Bariga", at: [3.387, 6.538] },
  { name: "Shomolu", at: [3.37, 6.5395] },
  { name: "Gbagada", at: [3.389, 6.557] },
  { name: "Surulere", at: [3.3581, 6.501] },
  { name: "Mushin", at: [3.354, 6.529] },
  { name: "Maryland", at: [3.3673, 6.5717] },
  { name: "Ikeja", at: [3.35, 6.601] },
  { name: "Magodo", at: [3.383, 6.617] },
  { name: "Agege", at: [3.321, 6.618] },
  { name: "Oshodi", at: [3.343, 6.556] },
  { name: "Festac", at: [3.283, 6.466] },
  { name: "Apapa", at: [3.359, 6.449] },
  { name: "Lagos Island", at: [3.394, 6.454] },
  { name: "Ikoyi", at: [3.435, 6.45] },
  { name: "Victoria Island", at: [3.4219, 6.4281] },
  { name: "Lekki Phase 1", at: [3.4723, 6.4478] },
  { name: "Ajah", at: [3.566, 6.468] },
  { name: "Ikorodu", at: [3.5105, 6.6194] },
  { name: "Epe", at: [3.983, 6.584] },
  { name: "Badagry", at: [2.881, 6.415] },
];
export const placeOf = (name: string) => PLACES.find((p) => p.name === name);
/** The campuses in Lagos, where we know the places around them. */
export const inLagos = (campus: CampusSlug) => campus === "unilag" || campus === "lasu";

const person = (id: string, name: string, trade: TradeSlug, area: string, lastJob: string, skills: string[], rating: number, reviewCount: number, startingPrice: number, availability: CampusPro["availability"], verified = true): CampusPro => ({ id, name, trade, campuses: [], area, lastJob, skills, rating, reviewCount, responseMinutes: 15, startingPrice, availability, verified });
/** Everyone on the map: the people near UNILAG, and others across the city. */
export const PEOPLE: CampusPro[] = [
  ...PROS.filter((p) => p.campuses.includes("unilag")),
  person("la-wale", "Wale Adeyemi", "ac-technician", "Lekki Phase 1", "Stopped a split unit from leaking", ["cooling", "gas", "leak"], 4.8, 133, 15000, "now"),
  person("la-ngozi", "Ngozi Eze", "phone-repair", "Ikeja", "Changed an iPhone 13 screen", ["iphone", "screen", "battery"], 4.9, 311, 6000, "now"),
  person("la-tunji", "Tunji Alabi", "generator", "Surulere", "Serviced a 3.5kVA generator", ["servicing", "plug", "carburettor"], 4.6, 78, 8000, "today"),
  person("la-ese", "Ese Oghene", "electrician", "Victoria Island", "Rewired an office floor", ["wiring", "socket", "inverter", "light"], 4.7, 96, 9000, "now"),
  person("la-idris", "Idris Balogun", "plumber", "Oshodi", "Cleared a blocked kitchen drain", ["drain", "tap", "pipe", "leak"], 4.5, 52, 5000, "now"),
  person("la-funke", "Funke Ade", "tailor", "Agege", "Took in two native wears", ["hem", "zip", "gown"], 4.8, 144, 2000, "this-week"),
  person("la-sam", "Samuel Etim", "carpenter", "Ajah", "Hung four kitchen cabinets", ["cabinet", "door", "shelf"], 4.7, 63, 7000, "today"),
  person("la-bola", "Bola Coker", "cleaner", "Ikoyi", "Cleaned a three-bedroom flat", ["flat", "kitchen", "windows"], 4.9, 187, 12000, "now"),
  person("la-kc", "KC Obi", "laptop-repair", "Ikeja", "Brought a wet MacBook back", ["macbook", "keyboard", "battery", "ssd"], 4.8, 205, 9000, "now"),
  person("la-rukky", "Rukky Edafe", "laundry", "Festac", "Washed curtains for a whole house", ["wash", "iron", "curtains"], 4.6, 71, 3000, "today"),
  person("la-musty", "Mustapha Bello", "electrician", "Ikorodu", "Put in an inverter and four batteries", ["inverter", "wiring", "fan"], 4.7, 58, 7000, "today"),
];

const NEAR: Record<string, Point> = {
  "seyi-a": [3.388, 6.524], "blessing-o": [3.3768, 6.5135], "musa-i": [3.3865, 6.5372], "kemi-l": [3.3915, 6.5265], "chidi-n": [3.3728, 6.5072],
  "amaka-e": [3.3855, 6.5212], "david-u": [3.3845, 6.5085], "rasheed-b": [3.3705, 6.5388], "joy-p": [3.3712, 6.517], "femi-g": [3.3902, 6.5585],
};
/** Where the jobs in ./shop and ./jobs are. */
export const JOBS: Record<string, Point> = { a1: [3.3945, 6.5172], a2: [3.3738, 6.5118], a3: [3.385, 6.5075], a4: [3.3835, 6.5168], hinge: [3.3958, 6.5202], fan: [3.3921, 6.5183], redmi: [3.3982, 6.5188], "laptop-hinge": [3.3752, 6.5146] };
/** Two people in one area don't stand on top of each other. */
export function pointOf(p: CampusPro): Point | undefined {
  if (NEAR[p.id]) return NEAR[p.id];
  const place = placeOf(p.area);
  if (!place) return;
  const i = PEOPLE.indexOf(p);
  return [place.at[0] + 0.0035 * Math.cos(i * 2.4), place.at[1] + 0.0035 * Math.sin(i * 2.4)];
}

/** People a search finds: the ones who do that kind of work, or by name, place or skill. */
export function findNear(q: string) {
  const words = thingIn(q).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  if (!words.length) return PEOPLE;
  const has = (...text: string[]) => words.some((w) => text.join(" ").toLowerCase().includes(w));
  const trade = guessTrade(q);
  return PEOPLE.filter((p) => (trade ? p.trade === trade || has(p.name, p.area) : has(p.name, p.area, ...p.skills)));
}

/** About how far, and how long. Roads bend, so it's more than the straight line. Real routes come with the backend's. */
export function between([x1, y1]: Point, [x2, y2]: Point) {
  const rad = Math.PI / 180;
  const km = Math.hypot((x2 - x1) * Math.cos(((y1 + y2) / 2) * rad), y2 - y1) * 111.2 * 1.35;
  const walk = km < 1.7;
  return { km, walk, minutes: Math.max(1, Math.round((km / (walk ? 4.7 : 20)) * 60) + (walk ? 0 : 4)) };
}
export const farWords = (km: number) => (km < 1 ? `${Math.max(50, Math.round(km * 20) * 50)} m` : `${km < 10 ? km.toFixed(1) : Math.round(km)} km`);
