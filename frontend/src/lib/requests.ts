// The job being written, and the ones posted. Kept in memory until the backend can store them.
import { useSyncExternalStore } from "react";
import type { CampusSlug, TradeSlug } from "./campus";

export interface Request {
  id: number;
  what: string;
  trade: TradeSlug;
  campus: CampusSlug;
  spot: string;
  when: string;
  photos: string[];
  /** What you’d like to pay, in naira. */
  estimate?: number;
  /** Only this person was asked. */
  to?: { id: string; name: string };
  /** Nobody new can answer while it’s paused. */
  paused?: boolean;
}

interface State {
  /** What's been typed so far, carried from the home page to the full form. */
  draft: string;
  campus: CampusSlug;
  posted: Request[];
  /** What the list of repairers is narrowed to. The menu sets it from any page. */
  find: Find;
}
export interface Find {
  trade: TradeSlug | null;
  q: string;
}
const EMPTY: State = { draft: "", campus: "unilag", posted: [], find: { trade: null, q: "" } };
let state = EMPTY;
let next = 1;
const listeners = new Set<() => void>();
const change = (part: Partial<State>) => {
  state = { ...state, ...part };
  listeners.forEach((l) => l());
};

export const setDraft = (draft: string) => change({ draft });
export const setDraftCampus = (campus: CampusSlug) => change({ campus });
export const setFind = (find: Partial<Find>) => change({ find: { ...state.find, ...find } });
export function post(r: Omit<Request, "id">) {
  const made = { ...r, id: next++ };
  change({ posted: [made, ...state.posted], draft: "" });
  return made;
}
export function takeDown(id: number) {
  state.posted.find((r) => r.id === id)?.photos.forEach((p) => URL.revokeObjectURL(p));
  change({ posted: state.posted.filter((r) => r.id !== id) });
}

export const requestNow = (id: number) => state.posted.find((r) => r.id === id);
export const editRequest = (id: number, part: Partial<Pick<Request, "estimate" | "paused" | "to">>) => change({ posted: state.posted.map((r) => (r.id === id ? { ...r, ...part } : r)) });
/** Someone has it now. Its photos are still wanted, in the chat. */
export const closeRequest = (id: number) => change({ posted: state.posted.filter((r) => r.id !== id) });

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useRequests = () => useSyncExternalStore(subscribe, () => state, () => EMPTY);
