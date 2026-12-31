// Demo data for a repairer's side: what's on their counter, and jobs they could take. In memory until the backend is connected.
import { useSyncExternalStore } from "react";
import type { TradeSlug } from "./campus";
import type { Message } from "./jobs";

/** agreed: paid in, not started. checking: done, and the customer has 72 hours to look. */
export type ShopStage = "agreed" | "working" | "checking";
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
  what: string;
  customer: string;
  spot: string;
  when: string;
  usual: [low: number, high: number];
  /** What you offered, once you have. */
  offer?: number;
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
    { id: "a1", trade: "laptop-repair", what: "My Lenovo won’t charge. The light comes on, then goes off.", customer: "Tolu", spot: "Mariere Hall", when: "Today", usual: [7500, 22500] },
    { id: "a2", trade: "phone-repair", what: "iPhone 11 dies at 30%. I think it needs a battery.", customer: "Bisi", spot: "Yaba", when: "This week", usual: [5000, 14000] },
    { id: "a3", trade: "generator", what: "Small generator, the pull rope snapped.", customer: "Emeka", spot: "Onike", when: "No rush", usual: [7000, 14000] },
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
export const say = (id: string, message: Message) => change({ jobs: shop.jobs.map((j) => (j.id === id ? { ...j, messages: [...j.messages, message] } : j)) });
export const setOpen = (open: boolean) => change({ open });
export const setStage = (id: string, stage: ShopStage) => change({ jobs: shop.jobs.map((j) => (j.id === id ? { ...j, stage } : j)) });
export const offer = (id: string, price: number | undefined) => change({ asks: shop.asks.map((a) => (a.id === id ? { ...a, offer: price } : a)) });
