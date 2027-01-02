// What things are called, on the site and in the app.
import type { TradeSlug } from "./campus";
import { money } from "./format";
import type { Stage } from "./jobs";
import type { ShopStage } from "./shop";

export const naira = (n: number) => money(n, "NGN");
export const JOB_STATE: Record<Stage, string> = { finished: "Check it’s fixed", quoted: "Accept the price", working: "Being fixed", reported: "With UniFix", released: "Finished" };
export const SHOP_STATE: Record<ShopStage, string> = { agreed: "Paid in. Start it", working: "On your bench", checking: "Being checked", paid: "Paid to you" };

const WORDS = ["Nothing", "One thing", "Two things", "Three things", "Four things", "Five things"];
export const things = (n: number) => WORDS[n] ?? `${n} things`;

/** What the button on an alert says, by what happened. */
export const DO: Record<string, string> = { offers: "See offers", finished: "Check it", quoted: "See the price", new: "Send a price", agreed: "Start the job", working: "See the job", checking: "See the job", reported: "See the job", released: "See the job" };

/** What's worth trying before money moves, for each kind of work. */
const TESTS: Record<TradeSlug, string[]> = {
  "phone-repair": ["Touch works in every corner", "No lines or dark spots", "It charges"],
  "laptop-repair": ["It starts and stays on", "The lid opens and stays up", "Every key works"],
  electrician: ["It runs on every speed", "Nothing gets hot", "No sparks or humming"],
  plumber: ["No drip after five minutes", "Hot and cold both run", "The floor stayed dry"],
  laundry: ["Everything came back", "Collars and cuffs are clean", "Fully dry"],
  tailor: ["The tear is closed", "It fits when you wear it", "The thread matches"],
  cleaner: ["Corners and under the bed", "Nothing was moved or lost", "The floor is dry"],
  carpenter: ["It stands without a wobble", "Nothing sharp is sticking out", "Doors and drawers close"],
  "ac-technician": ["Cold air within five minutes", "No water inside", "No smell"],
  generator: ["It starts on the first pulls", "Runs ten minutes without stopping", "No fuel smell"],
};
export const testsFor = (trade: TradeSlug) => TESTS[trade];

// The demo stands still on a Thursday morning, 19 hours after Seyi finished the phone.
export const DAYS = ["Thursday", "Friday", "Saturday", "Sunday", "Monday", "Tuesday", "Wednesday"];
export const NOW = 9.33 / 24;
/** "Saturday at 14:20" as days from the start of today. */
export function dayOf(when: string) {
  const [day, clock] = when.split(" at ");
  const [h, m] = (clock ?? "12:00").split(":").map(Number);
  return DAYS.indexOf(day!) + (h! + m! / 60) / 24;
}
