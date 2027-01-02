// What the other side says back in the preview, until there's someone there. They answer what you said, as far as they can tell.
import { totalOf, type Job, type Message } from "@/lib/jobs";
import { kindOf } from "@/lib/kinds";
import type { Thread } from "@/lib/thread";
import { naira } from "@/lib/words";

/** What they say, and what it changes about the job, if anything. */
export interface Reply {
  message: Omit<Message, "from" | "at">;
  job?: (job: Job) => Partial<Job>;
}
const say = (text: string): Reply => ({ message: { text } });

/** The least a repairer takes, as a share of their first price. */
const LEAST = 0.85;
const first = new Map<string, number>();
const round = (n: number) => Math.round(n / 100) * 100;

/** "18k", "₦18,000" and "18000" are all a price. "iPhone 16" and "2 days" aren't. */
export function sumIn(text: string) {
  const m = /₦?\s?(\d{1,3}(?:,\d{3})+|\d+)(\s?k\b)?/gi;
  for (const [, digits, k] of text.matchAll(m)) {
    const n = Number(digits!.replace(/,/g, "")) * (k ? 1000 : 1);
    if (n >= 500) return n;
  }
}

/** Haggling. Yes if it's fair, and the price on the card changes with it. */
function haggle(job: Job, want: number | undefined): Reply {
  const now = totalOf(job);
  const start = first.get(job.id) ?? now;
  first.set(job.id, start);
  const least = Math.min(now, round(start * LEAST));
  if (want && want >= now) return say(`It’s only ${naira(now)}. That’s all I need.`);
  if (now <= least) return say(`${naira(now)} is the lowest I can go. I’d lose money after that.`);
  if (!want) return say(`I can come down to ${naira(least)}. Would that work?`);
  if (want < least) return say(`That’s too low for me. The lowest I can do is ${naira(least)}.`);
  return {
    message: { text: `Okay, ${naira(want)}. I’ve changed the price.` },
    job: (j) => {
      if (j.stage !== "quoted") return {};
      // It comes off the work first. Parts cost what they cost, unless the price is under them.
      const parts = Math.min(j.parts, round(want * 0.7));
      return { parts, labour: want - parts };
    },
  };
}

function fromRepairer(job: Job, text: string): Reply {
  const { stage } = job;
  const sum = sumIn(text);
  if (stage === "quoted" && (sum || /\b(less|reduce|discount|cheaper|expensive|costly|lower|last price|too much|too high|too dear)\b/i.test(text))) return haggle(job, sum);
  if (/\bparts?\b/i.test(text)) return say(job.parts ? `Yes, the parts are in it. ${naira(job.parts)} of it is for them.` : "It doesn’t need any parts. It’s only the work.");
  if (/\b(where|pick ?up|collect|address|shop)\b/i.test(text)) return say(stage === "finished" ? "It’s with me. I can bring it to you, or you can come for it." : "I can come to you. Just tell me the place.");
  if (/\bwhen\b|\bstart\b|how long|today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|still okay|ready/i.test(text))
    return say(stage === "quoted" ? "I can start as soon as you’ve paid in. It’s held until you say it’s done." : stage === "working" ? (/^when/i.test(job.due) ? "I don’t have a day yet. I’ll tell you tonight." : `Yes, ${/^(Today|Tomorrow|This)/.test(job.due) ? job.due.toLowerCase() : job.due} is still fine.`) : "It’s ready now.");
  if (/how.*(going|far|is it)|update|progress|done yet/i.test(text)) return say(stage === "working" ? "It’s going well. I’ve found the fault, and I’m working on it now." : stage === "quoted" ? "I haven’t started. I’m waiting for you to accept." : "It’s done. Please try it.");
  if (/look at it again|not work|still (bad|broken|the same)|stopped|spoil|problem|worse/i.test(text)) return say("Sorry about that. I’ll look at it again, and you won’t pay extra.");
  return common(text) ?? say(stage === "quoted" ? "Okay. Accept the price when you’re ready, and I’ll start." : stage === "working" ? "Okay. I’ll message you when there’s news." : stage === "finished" ? "Okay. Try it well before you pay." : "Okay, no problem.");
}

function fromCustomer(t: Thread, text: string): Reply {
  const thing = t.about;
  if (/photo|picture|pic\b|show me/i.test(text)) return { message: { kind: t.fixed ? "photo-after" : "photo-before" } };
  if (/what model|which model|what type|what brand|which one|model/i.test(text)) return say(`It’s the ${kindOf(thing, t.trade).like}, I think. I’ll check the label.`);
  if (/when did|how long|since when|start/i.test(text) && /\?/.test(text)) return say("About three days ago. It got worse yesterday.");
  if (/which room|where|address|location/i.test(text)) return say(`${(t.ask ?? t.bench)?.spot ?? "The hall"}. Call me at the gate and I’ll come down.`);
  if (/on my way|coming|nearly there|outside|almost there|i.?m here/i.test(text)) return say("Okay, I’m around. Call me when you get here.");
  if (/nearly done|almost done|nearly finished/i.test(text)) return say("Great. Tell me when I can have it back.");
  if (/part is here|part (has )?(come|arrived)|got the part/i.test(text)) return say("Good. So it’ll be ready on time?");
  if (/everything (working|okay|fine)|is it working|how is it/i.test(text)) return say(t.bench?.stage === "checking" ? "So far, yes. I’m still trying it." : "Yes, no problems.");
  if (/take your time/i.test(text)) return say("Thank you. I won’t be long.");
  if (sumIn(text) || /price|cost|how much/i.test(text)) return say(t.ask ? (t.ask.estimate ? `I was hoping for about ${naira(t.ask.estimate)}. Send me your price and I’ll look.` : "Send me your price and I’ll look.") : "We already agreed on the price.");
  return common(text) ?? say(t.ask ? "Okay. How much will it cost?" : "Okay, thank you.");
}

function common(text: string) {
  if (/\b(thanks?|thank you|bless|appreciate)\b/i.test(text)) return say("You’re welcome.");
  if (/^\s*(hi|hello|hey|good (morning|afternoon|evening)|how far|sup)\b/i.test(text)) return say("Hello. How are you?");
  if (/^\s*(yes|yeah|ok|okay|alright|sure|fine|no problem)\b/i.test(text)) return say("Alright then.");
  if (/^\s*no\b/i.test(text)) return say("Okay, no problem.");
}

export function replyTo(t: Thread, m: Message): Reply {
  if (m.photo || m.kind) return say(t.job ? "Got the photo, thank you. That helps." : "I’ve seen it, thank you.");
  // A voice note gets one back.
  if (m.voice) return { message: { voice: "0:04", text: t.job ? "I heard you. Leave it with me, I’ll sort it out." : "Okay, I heard you. That’s fine with me." } };
  return t.job ? fromRepairer(t.job, m.text ?? "") : fromCustomer(t, m.text ?? "");
}
