// Demo data for a repairer's side: what's on their counter, and jobs they could take. In memory until the backend is connected.
import { useSyncExternalStore } from "react";
import type { TradeSlug } from "./campus";
import type { Message } from "./jobs";
import { sumOfLines, type Price } from "./kinds";

/** agreed: paid in, not started. checking: done, and the customer has 72 hours to look. paid: they said it’s good. */
export type ShopStage = "agreed" | "working" | "checking" | "paid";
export interface ShopJob {
  id: string;
  trade: TradeSlug;
  what: string;
  fault: string;
  customer: string;
  spot: string;
  price: number;
  stage: ShopStage;
  due: string;
  paysOn: string;
  messages: Message[];
}
export interface Ask {
  id: string;
  trade: TradeSlug;
  /** What it is, in a few words. */
  thing: string;
  what: string;
  customer: string;
  spot: string;
  when: string;
  usual: [low: number, high: number];
  /** What the customer would like to pay. */
  estimate?: number;
  /** What you offered, once you have. */
  offer?: number;
  messages: Message[];
}
interface Shop {
  open: boolean;
  jobs: ShopJob[];
  asks: Ask[];
  /** What was paid out each day this week. */
  week: { day: string; paid: number }[];
}

let shop: Shop = {
  open: true,
  jobs: [
    { id: "hinge", trade: "laptop-repair", what: "HP laptop hinge", fault: "Left hinge snapped, and the lid won’t stay up. Change both hinges together.", customer: "Adaeze", spot: "Moremi Hall", price: 18500, stage: "working", due: "Friday", paysOn: "Monday at 16:00", messages: [
      { from: "them", at: "09:48", day: "Tuesday", text: "The left hinge on my HP snapped. The lid won’t stay up." },
      { from: "you", at: "10:05", text: "I’ve done a few of these. Both hinges should be changed together." },
      { from: "them", at: "10:14", text: "Paid. When can you pick it up?" },
      { from: "you", at: "10:20", text: "By 1 at Moremi gate. You’ll have it back on Friday." },
    ] },
    { id: "fan", trade: "electrician", what: "Standing fan", fault: "Hums, but the blade won’t turn. Probably the capacitor.", customer: "Ibrahim", spot: "Jaja Hall", price: 6000, stage: "agreed", due: "Thursday", paysOn: "Sunday at 12:00", messages: [
      { from: "them", at: "15:02", day: "Wednesday", text: "My standing fan hums but the blade won’t move." },
      { from: "you", at: "15:20", text: "Sounds like the capacitor. ₦6,000 with the part." },
      { from: "them", at: "15:31", text: "Okay, I’ve paid. I’m in Block B, room 14." },
    ] },
    { id: "redmi", trade: "phone-repair", what: "Redmi Note 12 screen", fault: "Cracked from the bottom corner. Touch still works.", customer: "Chiamaka", spot: "Faculty of Arts", price: 12000, stage: "checking", due: "Wednesday", paysOn: "Saturday at 14:20", messages: [
      { from: "you", at: "14:20", day: "Wednesday", text: "All done. Touch works across the whole screen." },
      { from: "them", at: "14:52", text: "Got it, thank you. I’ll test it tonight and release the money." },
    ] },
  ],
  asks: [
    { id: "a1", trade: "laptop-repair", thing: "Lenovo laptop", what: "My Lenovo won’t charge. The light comes on, then goes off.", customer: "Tolu", spot: "Mariere Hall", when: "Today", usual: [7500, 22500], estimate: 10000, messages: [
      { from: "them", at: "08:52", day: "Today", text: "My Lenovo won’t charge. The light comes on, then goes off." },
      { from: "them", at: "08:53", text: "How much to fix it?" },
    ] },
    { id: "a4", trade: "electrician", thing: "Washing machine", what: "Washing machine won’t drain. The water just stays inside.", customer: "Funmi", spot: "Yaba", when: "Today", usual: [12000, 30000], estimate: 18000, messages: [
      { from: "them", at: "09:04", day: "Today", text: "My washing machine won’t drain. The water just stays inside." },
      { from: "them", at: "09:05", text: "It’s an LG, 8 kg. Can you give me a price?" },
    ] },
    { id: "a2", trade: "phone-repair", thing: "iPhone 11", what: "iPhone 11 dies at 30%. I think it needs a battery.", customer: "Bisi", spot: "Yaba", when: "This week", usual: [5000, 14000], estimate: 8000, messages: [] },
    { id: "a3", trade: "generator", thing: "Small generator", what: "Small generator, the pull rope snapped.", customer: "Emeka", spot: "Onike", when: "No rush", usual: [7000, 14000], estimate: 7000, messages: [] },
  ],
  week: [
    { day: "Mon", paid: 9500 },
    { day: "Tue", paid: 0 },
    { day: "Wed", paid: 14000 },
    { day: "Thu", paid: 6500 },
    { day: "Fri", paid: 0 },
    { day: "Sat", paid: 0 },
    { day: "Sun", paid: 0 },
  ],
};
const START = shop;
const listeners = new Set<() => void>();
const change = (part: Partial<Shop>) => {
  shop = { ...shop, ...part };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export const useShop = () => useSyncExternalStore(subscribe, () => shop, () => START);
const told = <K extends { id: string; messages: Message[] }>(all: K[], id: string, message: Message) => all.map((x) => (x.id === id ? { ...x, messages: [...x.messages, message] } : x));
export const say = (id: string, message: Message) => change({ jobs: told(shop.jobs, id, message), asks: told(shop.asks, id, message) });
/** Whether the work is done, paid for or not. */
export const isFixed = (j: Pick<ShopJob, "stage">) => j.stage === "checking" || j.stage === "paid";
export const setOpen = (open: boolean) => change({ open });
export const setStage = (id: string, stage: ShopStage) => change({ jobs: shop.jobs.map((j) => (j.id === id ? { ...j, stage } : j)) });
export const offer = (id: string, price: number | undefined) => change({ asks: shop.asks.map((a) => (a.id === id ? { ...a, offer: price } : a)) });

/** Send someone your price, line by line. Until there's a server, they say yes after a few seconds and pay in. */
export function sendPrice(id: string, price: Price, paid?: (job: ShopJob) => void) {
  say(id, { from: "you", at: "Now", kind: "quote", price });
  offer(id, sumOfLines(price.lines));
  setTimeout(() => {
    const ask = shop.asks.find((a) => a.id === id);
    // Changed since, or gone.
    if (!ask || ask.offer === undefined || ask.messages.findLast((m) => m.price)?.price !== price) return;
    const job: ShopJob = { id, trade: ask.trade, what: ask.thing, fault: ask.what, customer: ask.customer, spot: ask.spot, price: sumOfLines(price.lines), stage: "agreed", due: price.when.replace(/,.*/, ""), paysOn: "three days after you finish", messages: [...ask.messages, { from: "them", at: "Now", text: "That’s fine. I’ve paid in." }] };
    change({ asks: shop.asks.filter((a) => a.id !== id), jobs: [...shop.jobs, job] });
    paid?.(job);
  }, 9000);
}

let finished: Record<string, object> = {};
/** You've finished and handed it back. Until there's a server, the customer tries it for a few seconds, then lets the money go. */
export function finishJob(id: string, text: string, paid?: (job: ShopJob) => void) {
  say(id, { from: "you", at: "Now", text });
  // 72 hours from the demo's Thursday at 09:20.
  change({ jobs: shop.jobs.map((j) => (j.id === id ? { ...j, stage: "checking", paysOn: "Sunday at 09:20" } : j)) });
  const done = { id };
  finished = { ...finished, [id]: done };
  setTimeout(() => {
    const job = shop.jobs.find((j) => j.id === id);
    // Taken back since, or finished again.
    if (job?.stage !== "checking" || finished[id] !== done) return;
    say(id, { from: "them", at: "Now", text: "I tried it and it’s good. I’ve let the money go. Thank you!" });
    setStage(id, "paid");
    // The demo stands still on a Thursday.
    change({ week: shop.week.map((d) => (d.day === "Thu" ? { ...d, paid: d.paid + job.price } : d)) });
    paid?.(job);
  }, 10_000);
}
