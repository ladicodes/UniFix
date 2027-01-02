// What people answer to a posted job. Made up, and sent in one at a time, until the backend can pass on real ones.
import { useSyncExternalStore } from "react";
import { PROS, tradeOf, type CampusPro, type TradeSlug } from "./campus";
import { addJob } from "./jobs";
import { between, PEOPLE, placeOf, pointOf } from "./lagos";
import { closeRequest, editRequest, requestNow, type Request } from "./requests";

export interface Bid {
  id: string;
  pro: CampusPro;
  price: number;
  /** How much of the price is parts. */
  parts: number;
  note: string;
  /** About how long from them to you. */
  minutes: number;
}
interface Offers {
  bids: Record<number, Bid[]>;
  /** The newest, for the note that drops down when it arrives. */
  latest: { request: Request; bid: Bid } | null;
}
const EMPTY: Offers = { bids: {}, latest: null };
let state = EMPTY;
const listeners = new Set<() => void>();
const change = (part: Partial<Offers>) => {
  state = { ...state, ...part };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const useOffers = () => useSyncExternalStore(subscribe, () => state, () => EMPTY);

/** What a kind of work usually costs, from what people charge for it. */
export function usualFor(trade: TradeSlug): [low: number, high: number] {
  const low = Math.min(...PROS.filter((p) => p.trade === trade).map((p) => p.startingPrice));
  return [low, low * 3];
}

// There are only one or two people for each trade in ./campus, so these fill up the street.
const MORE: [name: string, rating: number, reviews: number, verified: boolean][] = [
  ["Ade Johnson", 4.7, 64, true],
  ["Halima Garba", 4.9, 152, true],
  ["Kunle Ojo", 4.3, 18, false],
  ["Efe Omoruyi", 4.6, 47, true],
  ["Zainab Lawan", 4.8, 91, true],
  ["Uche Madu", 4.1, 9, false],
];
const SAYS = ["I can come today.", "I’ve done this many times. I have the part with me.", "I can look at it first, then start.", "I’ll pick it up and bring it back.", "Free this afternoon. It won’t take long.", "I can do it at that price if it’s only the one fault."];
/** How far from your price each answer is. */
const AWAY = [0, 0.15, -0.1, 0.3, 0, -0.05, 0.2, 0.1];
/** Work where most of the price is a part. */
const PARTS: Partial<Record<TradeSlug, number>> = { "phone-repair": 0.6, "laptop-repair": 0.55, electrician: 0.3, plumber: 0.3, carpenter: 0.35, "ac-technician": 0.4, generator: 0.4 };
const round = (n: number, to = 100) => Math.round(n / to) * to;

/** Everyone who'll answer, in the order they do. Just the one, if you asked one person. */
function peopleFor(r: Request): CampusPro[] {
  if (r.to) return PEOPLE.filter((p) => p.id === r.to!.id);
  const here = PROS.filter((p) => p.trade === r.trade && p.campuses.includes(r.campus));
  const base = PROS.find((p) => p.trade === r.trade)!;
  const more = MORE.map(([name, rating, reviewCount, verified], i): CampusPro => ({ ...base, id: `more-${r.trade}-${i}`, name, rating, reviewCount, verified, campuses: [r.campus], availability: i % 2 ? "today" : "now" }));
  return [more[0]!, ...here, ...more.slice(1)];
}
export const askedFor = (r: Request) => peopleFor(r).length;

function bidFrom(r: Request, pro: CampusPro, i: number): Bid {
  const [low] = usualFor(r.trade);
  const yours = r.estimate ?? low * 2;
  // Nobody works for much less than the job usually costs, however low you start.
  const price = Math.max(round(yours * (1 + AWAY[i % AWAY.length]!)), round(low * (0.8 + (i % 3) * 0.1)));
  const parts = round(price * (PARTS[r.trade] ?? 0));
  const at = placeOf(r.spot)?.at;
  const from = pointOf(pro);
  return { id: `${r.id}-${pro.id}`, pro, price, parts, note: r.to ? `I’ve read it. That’s my price for the ${parts ? "part and the work" : "whole job"}.` : SAYS[i % SAYS.length]!, minutes: at && from ? between(at, from).minutes : 4 + ((i * 7) % 15) };
}

/** Who still has to answer each posted job, and when the next one does. */
const asking = new Map<number, { people: CampusPro[]; i: number; at: number }>();
const gap = (i: number) => 3200 + (i % 3) * 1400;
/** Offers on their way, and when they land, for a phone that has to be told before the app stops running. */
export const offersComing = () =>
  [...asking].flatMap(([id, { people, i, at }]) => {
    const r = requestNow(id);
    if (!r || r.paused) return [];
    return people.slice(i).map((pro, k) => ({ request: r, bid: bidFrom(r, pro, i + k), at: at + Array.from({ length: k }, (_, x) => gap(i + x + 1)).reduce((a, b) => a + b, 0) }));
  });

/** Ask everyone nearby. Call it once, when the job is posted. */
export function askAround(id: number, except?: string) {
  const first = requestNow(id);
  if (!first) return;
  const had = new Set((state.bids[id] ?? []).map((b) => b.pro.id).concat(except ?? []));
  const people = peopleFor(first).filter((p) => !had.has(p.id));
  let i = 0;
  const wait = (ms: number) => {
    asking.set(id, { people, i, at: Date.now() + ms });
    setTimeout(next, ms);
  };
  const next = () => {
    const r = requestNow(id);
    if (!r || i >= people.length) return void asking.delete(id);
    if (!r.paused) {
      const bid = bidFrom(r, people[i]!, i);
      i++;
      change({ bids: { ...state.bids, [id]: [...(state.bids[id] ?? []), bid] }, latest: { request: r, bid } });
    }
    wait(r.paused ? 1500 : gap(i));
  };
  wait(2600);
}

/** You asked one person, and now you want to hear from the rest too. */
export function askOthers(r: Request) {
  editRequest(r.id, { to: undefined });
  askAround(r.id, r.to?.id);
}

export const turnDown = (id: number, bid: string) => change({ bids: { ...state.bids, [id]: (state.bids[id] ?? []).filter((b) => b.id !== bid) } });
export const hush = () => state.latest && change({ latest: null });
export function forget(id: number) {
  const bids = { ...state.bids };
  delete bids[id];
  change({ bids, latest: state.latest?.request.id === id ? null : state.latest });
}

/** Take one of them. The posted job becomes a job with that person, waiting for you to pay in. */
export function choose(r: Request, { pro, price, parts, note }: Bid) {
  const id = `r${r.id}-${pro.id}`;
  addJob({
    id,
    what: r.what,
    trade: r.trade,
    person: pro.name,
    record: `${tradeOf(r.trade).label}: rated ${pro.rating} by ${pro.reviewCount} people`,
    parts,
    labour: price - parts,
    stage: "quoted",
    chosen: true,
    due: r.when === "No rush" ? "when it’s ready" : r.when.replace(/^(This|Today|Tomorrow)/, (w) => w.toLowerCase()),
    // Known once it's done.
    paysOn: "",
    times: { accepted: "Just now", paid: "Just now", done: "Just now", released: "Just now" },
    messages: [{ from: "you", at: "Now", day: "Today", text: r.what }, ...r.photos.map((photo) => ({ from: "you" as const, at: "Now", photo })), { from: "them", at: "Now", text: note }, { from: "them", at: "Now", kind: "quote" }],
  });
  closeRequest(r.id);
  forget(r.id);
  return id;
}
