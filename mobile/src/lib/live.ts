// What's happening in a chat right now: who's online, who's typing, and how far your messages have got.
// The backend already passes on TYPING and read marks (backend/app/modules/chat/ws.py). Until the app is connected, this plays the other person.
import { useSyncExternalStore } from "react";
import { updateJob, type Message } from "@/lib/jobs";
import { replyTo, type Reply } from "@/lib/replies";
import { say } from "@/lib/shop";
import { send, type Thread } from "@/lib/thread";

export type Doing = "typing" | "recording";
export type Step = "sent" | "delivered" | "seen";
interface Live {
  online?: boolean;
  /** They've been here since you opened the app, so "Last seen just now" is true. */
  been?: boolean;
  doing?: Doing;
  /** Your messages being followed, by their place in the chat: from the first to just past the last. */
  from: number;
  to: number;
  got: number;
  seen: number;
}
export interface Said {
  /** New each time, so the same words twice are still two messages. */
  n: number;
  thread: Pick<Thread, "id" | "person">;
  message: Message;
}

const NOBODY: Live = { from: 0, to: 0, got: 0, seen: 0 };
let all: Record<string, Live> = {};
let latest: Said | null = null;
let n = 0;
/** Answers on their way, and when they land, for a phone that has to be told before the app stops running. */
const coming = new Map<string, { at: number; title: string; body: string }>();
export const answersComing = () => [...coming].map(([id, c]) => ({ id, ...c }));
const timers: Record<string, ReturnType<typeof setTimeout>[]> = {};
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());
const set = (id: string, part: Partial<Live>) => {
  all = { ...all, [id]: { ...(all[id] ?? NOBODY), ...part } };
  tell();
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const useLive = () => useSyncExternalStore(subscribe, () => all, () => all);
/** The last thing anyone said back to you, until it's been shown. */
export const useSaid = () => useSyncExternalStore(subscribe, () => latest, () => null);
export const hushSaid = () => {
  latest = null;
  tell();
};

/** Some people are here already, and some were here a while ago. It stays the same for each. */
const turn = (id: string) => [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
export const isOnline = (live: Live | undefined, id: string) => live?.online ?? turn(id) % 3 !== 0;
export const hereWords = (live: Live | undefined, id: string) => (isOnline(live, id) ? "Online" : live?.been ? "Last seen just now" : `Last seen ${(turn(id) % 48) + 6} min ago`);
export const doingWords = (doing: Doing) => (doing === "typing" ? "Typing" : "Recording a voice note");

/** How far your message has got. Once they've said something after it, they've seen it. */
export function stepOf(live: Live | undefined, messages: Message[], i: number): Step {
  if (!live || i < live.from || i >= live.to || messages.slice(i + 1).some((m) => m.from === "them")) return "seen";
  return i < live.seen ? "seen" : i < live.got ? "delivered" : "sent";
}

/** It arrives, they look, and they start to answer. Gives back how long until they start. */
function follow(id: string, at: number) {
  coming.delete(id);
  const before = all[id];
  const away = !isOnline(before, id);
  (timers[id] ?? []).forEach(clearTimeout);
  timers[id] = [];
  // Still waiting on earlier ones: they're followed together.
  const open = before && before.from < before.to && before.seen < before.to;
  set(id, { from: open ? before.from : at, to: at + 1, got: open ? before.got : at, seen: open ? before.seen : at, doing: undefined });
  const look = away ? 2600 : 1100;
  later(id, 450, () => set(id, { got: at + 1 }));
  later(id, look, () => set(id, { online: true, been: true, got: at + 1, seen: at + 1 }));
  return look + 750;
}
const later = (id: string, ms: number, then: () => void) => void (timers[id] ??= []).push(setTimeout(then, ms));
/** They stay a while, then put the phone down. */
const leave = (id: string) => later(id, 40_000, () => set(id, { online: false }));

function land(t: Thread, { message, job }: Reply) {
  const m: Message = { from: "them", at: "Now", ...message };
  coming.delete(t.id);
  set(t.id, { doing: undefined });
  if (t.job) updateJob(t.id, (j) => ({ ...job?.(j), messages: [...j.messages, m] }));
  else say(t.id, m);
  latest = { n: ++n, thread: { id: t.id, person: t.person }, message: m };
  tell();
  leave(t.id);
}

/** Sends your message, and has them answer it. */
export function write(t: Thread, m: Message) {
  send(t, m);
  const start = follow(t.id, t.messages.length);
  const reply = replyTo(t, m);
  const long = reply.message.voice ? 3200 : Math.min(3600, 1000 + (reply.message.text?.length ?? 30) * 32);
  later(t.id, start, () => set(t.id, { doing: reply.message.voice ? "recording" : "typing" }));
  later(t.id, start + long, () => land(t, reply));
  coming.set(t.id, { at: Date.now() + start + long, title: t.person, body: reply.message.voice ? `Voice note, ${reply.message.voice}` : (reply.message.text ?? "Sent a photo") });
}

/** For something already sent that gets its answer elsewhere, `ms` from now, like a price. They look, and type just before it. `note` is what to tell you if you’ve left the app. */
export function awaitAnswer(id: string, at: number, ms: number, note: { title: string; body: string }) {
  follow(id, at);
  coming.set(id, { at: Date.now() + ms, ...note });
  later(id, ms - 2200, () => set(id, { doing: "typing" }));
  later(id, ms, () => {
    coming.delete(id);
    set(id, { doing: undefined });
  });
  leave(id);
}
/** They've stopped waiting on you, like when you take finished work back. */
export function stopAnswer(id: string) {
  coming.delete(id);
  (timers[id] ?? []).forEach(clearTimeout);
  timers[id] = [];
  if (all[id]?.doing) set(id, { doing: undefined });
}
