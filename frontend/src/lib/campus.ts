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
const FILLER = new Set("a an and at but can cant doesnt does for from has have help i im in is isnt it its me my need needs new not of off on please someone something that the there this to up very was who will with won wont work working works broken broke fix fixed fixing repair stopped keeps".split(" "));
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
  "laptop-repair": "laptop macbook hp dell lenovo acer keyboard windows ssd thinkpad hinge",
  "phone-repair": "phone iphone samsung redmi tecno infinix itel android screen battery charging port",
  "ac-technician": "ac aircon conditioner cooling",
  generator: "generator gen kva carburettor petrol",
  plumber: "tap leak leaking sink toilet pipe drain blocked shower basin",
  electrician: "fan light bulb socket wiring switch breaker tripping sparks",
  laundry: "laundry wash washing iron ironing bedsheets duvet",
  tailor: "zip hem sew sewing torn trousers shirt dress gown jeans",
  cleaner: "clean cleaning cleaner dirty tiles",
  carpenter: "door wardrobe bed chair desk drawer shelf wood",
};

/** The trade a description sounds like, or null if nothing in it points to one. */
export function guessTrade(text: string): TradeSlug | null {
  const words = wordsOf(text);
  let best: TradeSlug | null = null;
  let most = 0;
  for (const slug of Object.keys(HINTS) as TradeSlug[]) {
    const hints = HINTS[slug].split(" ");
    // Naming the thing itself counts double, so a laptop screen is a laptop job.
    const score = words.reduce((n, w) => n + (hints.slice(0, 2).includes(w) ? 2 : hints.includes(w) ? 1 : 0), 0);
    if (score > most) [best, most] = [slug, score];
  }
  return best;
}
