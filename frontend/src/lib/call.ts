// The call you're on. It lives here, not in a page, so it carries on while you look around.
// Calls only ring on this screen until the backend's call routes are connected.
import { useSyncExternalStore } from "react";
import type { TradeSlug } from "./campus";
import { updateJob, type Message } from "./jobs";
import { say } from "./shop";

export interface Who {
  /** The job the call is about, and which side of the counter you're on. */
  id: string;
  side: "job" | "bench";
  person: string;
  about: string;
  trade: TradeSlug;
  fixed: boolean;
}
export interface Call extends Who {
  video: boolean;
  /** Your call has reached their phone, and it’s ringing there. Until then it’s still being put through. */
  ringing?: boolean;
  /** They called you. */
  incoming?: boolean;
  /** When it was picked up. */
  since: number | null;
  small: boolean;
  muted: boolean;
  speaker: boolean;
}

let call: Call | null = null;
let ring = 0;
let soon = 0;
const listeners = new Set<() => void>();
const set = (next: Call | null) => {
  call = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const useCall = () => useSyncExternalStore(subscribe, () => call, () => null);
/** The call going on right now, for code that isn't on a screen. */
export const callNow = () => call;

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
export const tell = (who: Pick<Who, "id" | "side">, m: Message) => (who.side === "job" ? updateJob(who.id, (j) => ({ messages: [...j.messages, m] })) : say(who.id, m));

export function startCall(who: Who, video: boolean) {
  if (call) return changeCall({ small: false });
  set({ ...who, video, since: null, small: false, muted: false, speaker: video });
  // Put through first, then it rings, then they pick up.
  ring = window.setTimeout(() => {
    changeCall({ ringing: true });
    ring = window.setTimeout(() => changeCall({ since: Date.now() }), 6500);
  }, 2600);
}
/** Someone calls you, in a moment. It stops by itself if you leave it. */
export function expectCall(who: Who, wait: number) {
  clearTimeout(soon);
  soon = window.setTimeout(() => {
    if (call) return;
    set({ ...who, video: false, incoming: true, since: null, small: false, muted: false, speaker: false });
    ring = window.setTimeout(endCall, 25_000);
  }, wait);
}
export function answerCall() {
  clearTimeout(ring);
  changeCall({ since: Date.now() });
}
export const changeCall = (part: Partial<Call>) => call && set({ ...call, ...part });

/** Hangs up, and leaves a line in the chat. */
export function endCall() {
  clearTimeout(soon);
  if (!call) return;
  clearTimeout(ring);
  const { since, video, incoming } = call;
  tell(call, { from: incoming ? "them" : "you", at: "Now", call: { video, length: since ? clock(Math.round((Date.now() - since) / 1000)) : undefined } });
  set(null);
}
