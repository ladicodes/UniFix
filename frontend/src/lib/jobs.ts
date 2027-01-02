// Demo jobs for the signed-in customer, kept in memory until the backend has escrow, completion and dispute routes.
import { useSyncExternalStore } from "react";
import type { TradeSlug } from "./campus";
import type { Price } from "./kinds";

export type Stage = "quoted" | "working" | "finished" | "released" | "reported";

export interface Message {
  from: "you" | "them";
  at: string;
  /** Set on the first message of a day. */
  day?: string;
  text?: string;
  /** A voice note, by its length. */
  voice?: string;
  /** Its file, as a local address, and how loud it was along the way, from 0 to 1. */
  sound?: string;
  levels?: number[];
  /** A picture you added, as a local address. */
  photo?: string;
  /** A call you made. No length means nobody picked up. */
  call?: { video: boolean; length?: string };
  /** `quote` is the price card; the photos are of the phone in the job. */
  /** With `quote`, when a repairer wrote it line by line. */
  price?: Price;
  kind?: "quote" | "photo-before" | "photo-after";
}

export interface Job {
  id: string;
  what: string;
  trade: TradeSlug;
  person: string;
  /** Their record on this exact kind of work. */
  record: string;
  parts: number;
  labour: number;
  stage: Stage;
  /** Only set while a problem is open: where the job goes back to if it is withdrawn. */
  before?: Stage;
  /** You picked them from the people who answered. */
  chosen?: boolean;
  /** You said it was done, before they did. */
  marked?: boolean;
  /** Stars you gave them. */
  stars?: number;
  due: string;
  /** How many of the 72 hours to check have gone. */
  gone?: number;
  /** When silence pays them: 72 hours after they finish. */
  paysOn: string;
  times: { accepted: string; paid: string; done: string; released: string };
  messages: Message[];
}

let jobs: Job[] = [
  {
    id: "laptop-hinge",
    what: "HP laptop hinge",
    trade: "laptop-repair",
    person: "Tunde Bakare",
    record: "Laptop hinges: 31 jobs, rated 4.8",
    parts: 13000,
    labour: 5500,
    stage: "working",
    due: "Friday",
    paysOn: "Monday at 16:00",
    times: { accepted: "Tuesday, 10:12", paid: "Tuesday, 10:14", done: "Friday, 16:00", released: "Friday, 18:30" },
    messages: [
      { from: "you", at: "09:48", day: "Tuesday", text: "The left hinge on my HP snapped. The lid won’t stay up." },
      { from: "you", at: "09:49", voice: "0:09", text: "It clicks when I open it, and the plastic near the screen is lifting." },
      { from: "them", at: "10:05", text: "I’ve done a few of these. Both hinges should be changed together." },
      { from: "them", at: "10:07", kind: "quote" },
      { from: "you", at: "10:14", text: "Paid. When can you pick it up?" },
      { from: "them", at: "10:20", text: "By 1 at Moremi gate. You’ll have it back on Friday." },
    ],
  },
  {
    id: "redmi-screen",
    what: "Redmi Note 12 screen",
    trade: "phone-repair",
    person: "Seyi Afolabi",
    record: "Screens: 84 jobs, rated 4.9",
    parts: 9000,
    labour: 3000,
    stage: "finished",
    gone: 19,
    due: "Wednesday",
    paysOn: "Saturday at 14:20",
    times: { accepted: "Wednesday, 09:30", paid: "Wednesday, 09:31", done: "Wednesday, 14:20", released: "Wednesday, 15:05" },
    messages: [
      { from: "you", at: "09:10", day: "Wednesday", kind: "photo-before" },
      { from: "you", at: "09:11", text: "My Redmi Note 12 fell. The screen is cracked but it still comes on." },
      { from: "them", at: "09:17", text: "I can change it today." },
      { from: "them", at: "09:19", kind: "quote" },
      { from: "them", at: "14:20", kind: "photo-after" },
      { from: "them", at: "14:20", text: "All done. Touch works across the whole screen." },
    ],
  },
  {
    id: "shirts",
    what: "Wash and iron 18 shirts",
    trade: "laundry",
    person: "Kemi Lawal",
    record: "Wash and iron: 140 jobs, rated 4.6",
    parts: 500,
    labour: 3000,
    stage: "quoted",
    due: "Thursday",
    paysOn: "Sunday at 12:00",
    times: { accepted: "Today", paid: "Today", done: "Thursday, 12:00", released: "Thursday, 13:10" },
    messages: [
      { from: "you", at: "11:02", day: "Today", text: "18 shirts, wash and iron. Can you pick up from Jaja Hall?" },
      { from: "them", at: "11:09", text: "Yes, this evening. Back on Thursday." },
      { from: "them", at: "11:10", kind: "quote" },
    ],
  },
  {
    id: "standing-fan",
    what: "Standing fan not turning",
    trade: "electrician",
    person: "Chidi Nwosu",
    record: "Fans: 27 jobs, rated 4.9",
    parts: 2000,
    labour: 4000,
    stage: "released",
    due: "Last Monday",
    paysOn: "Last Thursday",
    times: { accepted: "Last Sunday, 17:40", paid: "Last Sunday, 17:42", done: "Last Monday, 12:15", released: "Last Monday, 12:40" },
    messages: [
      { from: "you", at: "17:20", day: "Last Sunday", text: "My standing fan hums but the blade won’t move." },
      { from: "them", at: "17:31", kind: "quote" },
      { from: "them", at: "12:15", day: "Last Monday", text: "It was the capacitor. I’ve changed it." },
    ],
  },
];
const START = jobs;
const listeners = new Set<() => void>();

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export const useJobs = () => useSyncExternalStore(subscribe, () => jobs, () => START);

export function updateJob(id: string, change: (job: Job) => Partial<Job>) {
  jobs = jobs.map((j) => (j.id === id ? { ...j, ...change(j) } : j));
  listeners.forEach((fn) => fn());
}

export function addJob(job: Job) {
  jobs = [job, ...jobs];
  listeners.forEach((fn) => fn());
}

export const totalOf = (j: Job) => j.parts + j.labour;
export const firstName = (j: Job) => j.person.split(" ")[0];
export const isHeld = (j: Job) => j.stage === "working" || j.stage === "finished" || j.stage === "reported";

/** Who has to do something now, in one line. */
export function nextUp(j: Job) {
  const name = firstName(j);
  switch (j.stage) {
    case "quoted":
      return j.chosen ? `You picked ${name}. Pay in, and they start.` : `Waiting for you to accept ${name}’s price.`;
    case "working":
      return `Waiting for ${name} to finish. Due ${j.due}.`;
    case "finished":
      return j.marked ? `You marked it done. Try it, then pay ${name}.` : `${name} says it’s done. Check it, then release the money.`;
    case "released":
      return `Finished. You released the money to ${name}.`;
    case "reported":
      return "Waiting for UniFix to look at your report.";
  }
}
