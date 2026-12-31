// A chat and the job it is about, whichever side of the counter you are on.
import type { Who } from "./call";
import { totalOf, updateJob, type Message } from "./jobs";
import type { useThreads } from "./news";
import { say } from "./shop";
import { JOB_STATE, naira, SHOP_STATE } from "./words";

export type Thread = ReturnType<typeof useThreads>[number];
export const sumOf = (t: Thread) => (t.job ? totalOf(t.job) : t.bench!.price);
export const stateOf = (t: Thread) => (t.job ? JOB_STATE[t.job.stage] : SHOP_STATE[t.bench!.stage]);
export const saidOf = (t: Thread, m: Message) => m.text ?? (m.call ? (m.call.video ? "Video call" : "Voice call") : m.kind === "quote" ? `I can do it for ${naira(sumOf(t))}.` : "Sent a photo");
export const send = (t: Thread, m: Message) => (t.job ? updateJob(t.id, (j) => ({ messages: [...j.messages, m] })) : say(t.id, m));
export const whoOf = (t: Thread): Who => ({ id: t.id, side: t.job ? "job" : "bench", person: t.person, about: t.about, trade: t.trade, fixed: t.fixed });

/** Things people say at each point. Tapping one puts it in the box to send or change. */
export const QUICK = {
  quoted: ["When can you start?", "Is that with parts?"],
  working: ["How is it going?", "Is Friday still okay?"],
  finished: ["Where can I pick it up?", "It works, thank you."],
  reported: ["Can you look at it again?"],
  released: ["It’s still working well."],
  agreed: ["I’m on my way.", "Which room are you in?"],
  bench: ["It’s nearly done.", "The part is here."],
  checking: ["Is everything working?", "Take your time."],
};
