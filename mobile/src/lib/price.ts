import { sendPrice, type Ask } from "@/lib/shop";
import { sumOfLines, type Price } from "@/lib/kinds";
import { awaitAnswer } from "@/lib/live";
import { chime } from "@/lib/sound";
import { naira } from "@/lib/words";
import { toast } from "@/parts/toast";

/** Sends a customer your price, and tells you when they've paid in. */
export function sendTo(ask: Ask, price: Price) {
  awaitAnswer(ask.id, ask.messages.length, 9000, { title: `${ask.customer} paid in ${naira(sumOfLines(price.lines))}`, body: `${ask.thing}. You can start.` });
  sendPrice(ask.id, price, (job) => {
    chime("good");
    toast(`${job.customer} paid in ${naira(job.price)}. You can start.`);
  });
  toast(`Sent to ${ask.customer}.`);
}
