// Demo data for campus discovery. Slugs mirror backend/app/seed.py so this can be swapped for
// GET /campuses, /categories and /professionals. The people below are invented.
import type { Availability } from "./types";

export const CAMPUSES = [
  { slug: "unilag", name: "University of Lagos", shortName: "UNILAG" },
  { slug: "lasu", name: "Lagos State University", shortName: "LASU" },
  { slug: "ui", name: "University of Ibadan", shortName: "UI" },
  { slug: "oau", name: "Obafemi Awolowo University", shortName: "OAU" },
  { slug: "unn", name: "University of Nigeria, Nsukka", shortName: "UNN" },
  { slug: "abu", name: "Ahmadu Bello University", shortName: "ABU" },
  { slug: "uniben", name: "University of Benin", shortName: "UNIBEN" },
  { slug: "covenant", name: "Covenant University", shortName: "CU" },
] as const;

export type CampusSlug = (typeof CAMPUSES)[number]["slug"];

/** `people` completes sentences such as "3 plumbers at UNILAG". */
export const TRADES = [
  { slug: "phone-repair", label: "Phone repair", one: "phone repairer", people: "phone repairers" },
  { slug: "laptop-repair", label: "Laptop repair", one: "laptop repairer", people: "laptop repairers" },
  { slug: "electrician", label: "Electrician", one: "electrician", people: "electricians" },
  { slug: "plumber", label: "Plumber", one: "plumber", people: "plumbers" },
  { slug: "laundry", label: "Laundry", one: "laundry service", people: "laundry services" },
  { slug: "tailor", label: "Tailoring", one: "tailor", people: "tailors" },
  { slug: "cleaner", label: "Cleaning", one: "cleaner", people: "cleaners" },
  { slug: "carpenter", label: "Carpenter", one: "carpenter", people: "carpenters" },
  { slug: "ac-technician", label: "AC technician", one: "AC technician", people: "AC technicians" },
  { slug: "generator", label: "Generator repair", one: "generator repairer", people: "generator repairers" },
] as const;

export type TradeSlug = (typeof TRADES)[number]["slug"];

export const tradeOf = (slug: TradeSlug) => TRADES.find((t) => t.slug === slug)!;

export const WHEN: Record<Availability, string> = { now: "Free now", today: "Free today", "this-week": "Free this week", unavailable: "Not taking jobs" };

export interface CampusPro {
  id: string;
  name: string;
  trade: TradeSlug;
  campuses: CampusSlug[];
  area: string;
  lastJob: string;
  skills: string[];
  rating: number;
  reviewCount: number;
  responseMinutes: number;
  startingPrice: number;
  availability: Availability;
  verified: boolean;
}

export const PROS: CampusPro[] = [
  { id: "seyi-a", name: "Seyi Afolabi", trade: "phone-repair", campuses: ["unilag", "lasu"], area: "Akoka", lastJob: "Changed a cracked Redmi Note 12 screen", skills: ["screen", "battery", "charging port", "iphone", "android"], rating: 4.9, reviewCount: 126, responseMinutes: 6, startingPrice: 4000, availability: "now", verified: true },
  { id: "blessing-o", name: "Blessing Okon", trade: "laptop-repair", campuses: ["unilag", "lasu"], area: "Yaba", lastJob: "Fixed an HP that would not charge", skills: ["battery", "keyboard", "ssd", "windows", "hp", "macbook"], rating: 4.8, reviewCount: 74, responseMinutes: 12, startingPrice: 7500, availability: "now", verified: true },
  { id: "musa-i", name: "Musa Ibrahim", trade: "plumber", campuses: ["unilag"], area: "Bariga", lastJob: "Stopped a leaking basin tap", skills: ["tap", "leak", "sink", "toilet", "pump"], rating: 4.7, reviewCount: 58, responseMinutes: 20, startingPrice: 5000, availability: "today", verified: true },
  { id: "kemi-l", name: "Kemi Lawal", trade: "laundry", campuses: ["unilag"], area: "Akoka", lastJob: "Washed and ironed 14 shirts", skills: ["wash", "iron", "bedsheets", "clothes"], rating: 4.6, reviewCount: 203, responseMinutes: 9, startingPrice: 2500, availability: "now", verified: true },
  { id: "chidi-n", name: "Chidi Nwosu", trade: "electrician", campuses: ["unilag", "lasu"], area: "Yaba", lastJob: "Fixed a light that kept tripping", skills: ["socket", "bulb", "light", "wiring", "fan", "inverter"], rating: 4.9, reviewCount: 91, responseMinutes: 15, startingPrice: 6000, availability: "today", verified: true },
  { id: "amaka-e", name: "Amaka Eneh", trade: "tailor", campuses: ["unilag"], area: "Akoka", lastJob: "Mended a torn work shirt", skills: ["trousers", "zip", "hem", "shirt", "clothes"], rating: 4.8, reviewCount: 67, responseMinutes: 25, startingPrice: 1500, availability: "this-week", verified: false },
  { id: "david-u", name: "David Udoh", trade: "phone-repair", campuses: ["unilag"], area: "Onike", lastJob: "Replaced an iPhone 11 battery", skills: ["battery", "iphone", "screen", "water damage"], rating: 4.5, reviewCount: 39, responseMinutes: 30, startingPrice: 3500, availability: "today", verified: false },
  { id: "rasheed-b", name: "Rasheed Bello", trade: "carpenter", campuses: ["unilag", "lasu"], area: "Shomolu", lastJob: "Rehung a wardrobe door", skills: ["door", "wardrobe", "bed", "chair", "hinge"], rating: 4.7, reviewCount: 45, responseMinutes: 40, startingPrice: 5500, availability: "this-week", verified: true },
  { id: "joy-p", name: "Joy Peters", trade: "cleaner", campuses: ["unilag", "covenant"], area: "Yaba", lastJob: "Cleaned a two-person room before move-in", skills: ["room", "move out", "kitchen", "bathroom"], rating: 4.8, reviewCount: 82, responseMinutes: 18, startingPrice: 6000, availability: "now", verified: true },
  { id: "femi-g", name: "Femi Gbenro", trade: "ac-technician", campuses: ["unilag", "lasu", "covenant"], area: "Gbagada", lastJob: "Refilled gas on a 1HP unit", skills: ["gas", "cooling", "servicing", "air conditioner"], rating: 4.6, reviewCount: 51, responseMinutes: 35, startingPrice: 12000, availability: "today", verified: true },
  { id: "tope-s", name: "Tope Salami", trade: "phone-repair", campuses: ["ui", "oau"], area: "Agbowo", lastJob: "Cleaned out a dead charging port", skills: ["charging port", "screen", "battery"], rating: 4.8, reviewCount: 88, responseMinutes: 10, startingPrice: 3000, availability: "now", verified: true },
  { id: "ife-a", name: "Ife Adewale", trade: "laptop-repair", campuses: ["ui", "oau"], area: "Bodija", lastJob: "Swapped a hard drive for an SSD", skills: ["ssd", "windows", "keyboard"], rating: 4.7, reviewCount: 42, responseMinutes: 22, startingPrice: 6500, availability: "today", verified: true },
  { id: "gbenga-t", name: "Gbenga Taiwo", trade: "generator", campuses: ["ui", "oau", "uniben"], area: "Ojoo", lastJob: "Serviced a 2.5kVA that kept cutting out", skills: ["servicing", "carburettor", "plug", "gen"], rating: 4.6, reviewCount: 37, responseMinutes: 28, startingPrice: 7000, availability: "now", verified: true },
  { id: "ngozi-c", name: "Ngozi Chukwu", trade: "tailor", campuses: ["unn"], area: "Hilltop", lastJob: "Replaced the zip on a pair of jeans", skills: ["zip", "hem", "jeans", "clothes"], rating: 4.9, reviewCount: 61, responseMinutes: 14, startingPrice: 1200, availability: "now", verified: true },
  { id: "obinna-k", name: "Obinna Kalu", trade: "phone-repair", campuses: ["unn", "uniben"], area: "Odenigwe", lastJob: "Changed a Tecno Spark screen", skills: ["tecno", "infinix", "screen", "battery"], rating: 4.7, reviewCount: 95, responseMinutes: 8, startingPrice: 3000, availability: "today", verified: true },
  { id: "sadiq-y", name: "Sadiq Yusuf", trade: "electrician", campuses: ["abu"], area: "Samaru", lastJob: "Rewired a ceiling fan", skills: ["fan", "socket", "wiring", "bulb"], rating: 4.8, reviewCount: 54, responseMinutes: 16, startingPrice: 4500, availability: "now", verified: true },
  { id: "hauwa-m", name: "Hauwa Mohammed", trade: "laundry", campuses: ["abu"], area: "Samaru", lastJob: "Washed a full set of bedding", skills: ["wash", "iron", "bedsheets", "clothes"], rating: 4.7, reviewCount: 110, responseMinutes: 11, startingPrice: 2000, availability: "today", verified: true },
];

/** Words that say nothing about the repair, so "my screen is cracked" searches for "screen cracked". */
const FILLER = new Set("a an and at but can cant doesnt does for from has have help i im in is isnt it its me my need needs new not of off on please someone something that the there this to up very want was who will with won wont work working works broken broke fix fixed fixing repair stopped keeps".split(" "));
const wordsOf = (text: string) => text.toLowerCase().replace(/[’']/g, "").split(/[^a-z0-9]+/).filter(Boolean);
/** "leak" finds "leaking", and "screens" finds "screen". */
const alike = (a: string, b: string) => a === b || (Math.min(a.length, b.length) > 2 && (a.startsWith(b) || b.startsWith(a)));

/** People who match the most of what was typed. An empty or filler-only search matches everyone. */
export function findPros(f: { campus: CampusSlug; trade: TradeSlug | null; q: string }) {
  const typed = wordsOf(f.q);
  const useful = typed.filter((w) => !FILLER.has(w));
  const words = useful.length > 0 ? useful : typed.filter((w) => w === "repair");
  const here = PROS.filter((p) => p.campuses.includes(f.campus) && (!f.trade || p.trade === f.trade));
  if (words.length === 0) return here;
  const scored = here.map((p) => {
    const t = tradeOf(p.trade);
    const text = wordsOf([p.name, t.label, t.people, p.lastJob, p.area, HINTS[p.trade], ...p.skills].join(" "));
    return { p, score: words.filter((w) => text.some((x) => alike(x, w))).length };
  });
  const best = Math.max(1, ...scored.map((s) => s.score));
  return scored.filter((s) => s.score === best).map((s) => s.p);
}

/** Things people mention for each trade, most telling first where two trades share a word. */
const HINTS: Record<TradeSlug, string> = {
  "laptop-repair": "laptop macbook hp dell lenovo acer keyboard windows ssd thinkpad hinge trackpad hdd ram",
  "phone-repair": "phone iphone samsung redmi tecno infinix itel android screen battery charging charge charger port sim cracked",
  "ac-technician": "ac aircon conditioner cooling gas cold",
  generator: "generator gen kva carburettor petrol fuel rope",
  plumber: "tap leak leaking sink toilet pipe drain blocked shower basin water flush flushing tank pump",
  electrician: "washer dryer fan light bulb socket wiring switch breaker tripping trip sparks nepa electricity electric shock current blow blowing blade",
  laundry: "clothes stain stains dry",
  tailor: "zip hem sew sewing torn trousers shirt dress gown jeans cloth button adjust tight loose amend",
  cleaner: "clean cleaning cleaner dirty tiles sweep mop scrub dust room kitchen bathroom",
  carpenter: "door wardrobe bed chair desk drawer shelf wood wooden hinge lock leg",
};

/** What someone typed without the "I want to fix my", so "I want to fix my iPhone 16" is "iPhone 16". */
export const thingIn = (text: string) =>
  text
    .split(/\s+/)
    .filter((w) => w && !FILLER.has(wordsOf(w).join("")))
    .join(" ");

/** The things themselves. Naming one says more than any word about what's wrong with it. */
const NAMES: Record<TradeSlug, string> = {
  "laptop-repair": "laptop macbook chromebook notebook computer desktop pc monitor printer",
  "phone-repair": "phone iphone samsung redmi tecno infinix itel android galaxy pixel oppo vivo nokia ipad tablet airpods handset",
  "ac-technician": "ac aircon airconditioner conditioner fridge freezer refrigerator chiller",
  generator: "generator gen kva",
  plumber: "tap sink toilet pipe drain shower basin wc cistern borehole faucet bathtub gutter soakaway",
  electrician: "washer dryer fan light bulb socket wiring switch breaker chandelier inverter solar meter extension tv television kettle blender microwave radio fuse plug",
  laundry: "laundry wash washing iron ironing bedsheets duvet blanket bedding",
  tailor: "zip zipper hem trousers shirt dress gown jeans skirt blouse suit agbada kaftan native ankara uniform",
  cleaner: "cleaner cleaning rug carpet tiles",
  carpenter: "door wardrobe bed chair desk drawer shelf table cupboard cabinet stool furniture bunk",
};
/** A part of something else when something else is named: a laptop's fan, a phone's light. */
const PARTS_TOO: TradeSlug[] = ["electrician", "carpenter", "plumber"];
/** Whole machines, which have drains, screens and brand names of their own. */
const MACHINES = ["washer", "dryer", "tv", "television", "fridge", "freezer", "refrigerator"];
/** One letter wrong, missing or extra. */
const nearly = (a: string, b: string) => {
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
};
/** From sure to not so sure. The first that fits any trade decides what a word means. */
const FITS: ((hint: string, w: string) => boolean)[] = [
  (h, w) => h === w,
  (h, w) => h.length > 2 && /^(s|es|ed|ing|er)$/.test(w.slice(h.length)) && w.startsWith(h),
  (h, w) => h.length > 4 && w.length > 3 && nearly(h, w),
];

/** The trade a description sounds like, or null if nothing in it points to one. */
export function guessTrade(text: string): TradeSlug | null {
  // "iphon16" is still an iPhone.
  const words = wordsOf(text.replace(/wash(ing)?\s*machine/gi, "washer")).map((w) => w.replace(/(?<=[a-z]{2})\d+$/, "")).filter((w) => !FILLER.has(w));
  const score = new Map<TradeSlug, number>();
  const slugs = Object.keys(NAMES) as TradeSlug[];
  for (const w of words)
    for (const fits of FITS) {
      const named = slugs.filter((t) => NAMES[t].split(" ").some((h) => fits(h, w)));
      const hinted = slugs.filter((t) => !named.includes(t) && HINTS[t].split(" ").some((h) => fits(h, w)));
      named.forEach((t) => score.set(t, (score.get(t) ?? 0) + (MACHINES.some((m) => fits(m, w)) ? 20 : PARTS_TOO.includes(t) ? 5 : 8)));
      hinted.forEach((t) => score.set(t, (score.get(t) ?? 0) + 1));
      if (named.length || hinted.length) break;
    }
  let best: TradeSlug | null = null;
  for (const t of slugs) if ((score.get(t) ?? 0) > (best ? score.get(best)! : 0)) best = t;
  return best;
}
