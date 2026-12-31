// What the dashboard remembers: which side of the counter you're on, what you've read, who you've saved, and your details.
// Your details and saved people are kept in this browser until the backend is connected.
import { useSyncExternalStore } from "react";
import { useLocation } from "react-router";
import type { CampusSlug } from "./campus";

export interface Me {
  campus: CampusSlug;
  hall: string;
  phone: string;
  tell: { prices: boolean; messages: boolean; checks: boolean };
}
interface Desk {
  /** Set by the preview switch; otherwise your account decides. */
  side: "customer" | "repairer" | null;
  /** How many messages of each chat you've seen. */
  seen: Record<string, number>;
  read: string[];
  saved: string[];
  me: Me;
}
const START: Desk = {
  side: null,
  seen: { "laptop-hinge": 99, "standing-fan": 99, hinge: 99 },
  read: ["laptop-hinge:working", "standing-fan:released", "hinge:working"],
  saved: ["seyi-a"],
  me: { campus: "unilag", hall: "Eni Njoku Hall", phone: "", tell: { prices: true, messages: true, checks: true } },
};
const KEY = "unifix.desk";
let desk = START;
if (typeof window !== "undefined") {
  try {
    const { saved, me } = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Desk>;
    desk = { ...START, saved: saved ?? START.saved, me: { ...START.me, ...me } };
  } catch {
    // Nothing kept, or storage is blocked. The defaults are fine.
  }
}
const listeners = new Set<() => void>();
function change(part: Partial<Desk>) {
  desk = { ...desk, ...part };
  try {
    localStorage.setItem(KEY, JSON.stringify({ saved: desk.saved, me: desk.me }));
  } catch {
    // Storage is blocked, so it lasts until the page closes.
  }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const useDesk = () => useSyncExternalStore(subscribe, () => desk, () => START);

export const setSide = (side: Desk["side"]) => change({ side });
export const setMe = (me: Partial<Me>) => change({ me: { ...desk.me, ...me } });
export const toggleSaved = (id: string) => change({ saved: desk.saved.includes(id) ? desk.saved.filter((x) => x !== id) : [...desk.saved, id] });
export const markRead = (ids: string[]) => ids.some((id) => !desk.read.includes(id)) && change({ read: [...new Set([...desk.read, ...ids])] });
export const markSeen = (id: string, count: number) => (desk.seen[id] ?? 0) < count && change({ seen: { ...desk.seen, [id]: count } });

const never = () => () => {};
/** A value from the address, like ?with=. Null while the page is still the plain HTML it was sent as. */
export function useParam(name: string) {
  const { search } = useLocation();
  const ready = useSyncExternalStore(never, () => true, () => false);
  return ready ? new URLSearchParams(search).get(name) : null;
}
