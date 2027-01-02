// What has happened, worked out from the jobs themselves, so it can never disagree with them.
import { firstName, totalOf, useJobs } from "./jobs";
import { useDesk } from "./desk";
import type { TradeSlug } from "./campus";
import { money } from "./format";
import { useOffers } from "./offers";
import { useRequests } from "./requests";
import { useSession } from "./session";
import { isFixed, useShop, type Ask } from "./shop";

export interface News {
  id: string;
  title: string;
  text: string;
  when: string;
  href: string;
  trade: TradeSlug;
  fixed: boolean;
}
const naira = (n: number) => money(n, "NGN");

export function useSide() {
  const user = useSession();
  const { side } = useDesk();
  return side ?? (user?.role === "professional" ? "repairer" : "customer");
}

export function useNews(): News[] {
  const [jobs, { jobs: bench, asks }, side, { posted }, { bids }] = [useJobs(), useShop(), useSide(), useRequests(), useOffers()];
  if (side === "repairer")
    return [
      ...asks.filter((a) => !a.offer).map((a) => ({ id: `${a.id}:new`, title: `${a.customer} needs help near you`, text: a.what, when: a.when, href: `/dashboard/map?who=${a.id}`, trade: a.trade, fixed: false })),
      ...bench.map((j) => ({
        id: `${j.id}:${j.stage}`,
        title: j.stage === "paid" ? `${j.customer} paid you ${naira(j.price)}` : j.stage === "agreed" ? `${j.customer} paid in ${naira(j.price)}` : j.stage === "checking" ? `${j.customer} is checking your work` : `${j.what} is due ${/^(Today|Tomorrow|This)/.test(j.due) ? j.due.toLowerCase() : j.due}`,
        text: j.stage === "paid" ? "They tried it and said it’s good." : j.stage === "agreed" ? "It’s held for you. You can start." : j.stage === "checking" ? `The money is yours on ${j.paysOn}, or sooner.` : `${naira(j.price)} is held until it’s done.`,
        when: j.due,
        href: `/dashboard?thing=${j.id}`,
        trade: j.trade,
        fixed: isFixed(j),
      })),
    ];
  const text = {
    finished: (n: string) => [`${n} says it’s done`, "Check it, then release the money."],
    quoted: (n: string, total: string) => [`${n} sent you a price`, `${total}. Nothing is paid until you accept.`],
    working: (n: string, total: string) => [`${n} has started`, `Your ${total} is held until it’s done.`],
    reported: () => ["We’re looking at your report", "Your money stays held until it’s settled."],
    released: (n: string, total: string) => [`You paid ${n}`, `${total} was released.`],
  };
  // The count is in the id, so another offer makes it new again.
  const offers = posted.flatMap((r) => {
    const all = bids[r.id] ?? [];
    if (!all.length) return [];
    const best = all.reduce((a, b) => (b.pro.rating > a.pro.rating ? b : a));
    return [{ id: `offers-${r.id}-${all.at(-1)!.id}:offers`, title: all.length === 1 ? `${best.pro.name.split(" ")[0]} made an offer` : `${all.length} offers to fix it`, text: `${r.what}. Best rated: ${best.pro.name.split(" ")[0]}, ${best.pro.rating}, for ${naira(best.price)}.`, when: "Just now", href: `/dashboard/offers/${r.id}`, trade: r.trade, fixed: false }];
  });
  const mine = (["finished", "quoted", "reported", "working", "released"] as const).flatMap((s) =>
    jobs.filter((j) => j.stage === s).map((j) => {
      const [title, body] =
        s === "quoted" && j.chosen ? [`You picked ${firstName(j)}`, `Pay in ${naira(totalOf(j))} and they start.`] : s === "finished" && j.marked ? ["You marked it done", `Try it, then pay ${firstName(j)}.`] : text[s](firstName(j)!, naira(totalOf(j)));
      const { times } = j;
      return { id: `${j.id}:${s}`, title: title!, text: `${j.what}. ${body}`, when: s === "finished" ? times.done : s === "working" ? times.paid : s === "released" ? times.released : "Today", href: `/dashboard?thing=${j.id}`, trade: j.trade, fixed: s === "finished" || s === "released" };
    }),
  );
  return [...offers, ...mine];
}

/** Every chat you're in, with how many messages you haven't seen. `withAsks` adds people who wrote to a repairer but haven't agreed a price, for pages that can show them. */
export function useThreads(withAsks = false) {
  const [jobs, { jobs: bench, asks }, side, { seen }] = [useJobs(), useShop(), useSide(), useDesk()];
  const list =
    side === "repairer"
      ? [...(withAsks ? asks.filter((a) => a.messages.length) : []).map((a) => ({ id: a.id, person: a.customer, about: a.thing, trade: a.trade, fixed: false, messages: a.messages, job: undefined, bench: undefined, ask: a as Ask | undefined })), ...bench.map((j) => ({ id: j.id, person: j.customer, about: j.what, trade: j.trade, fixed: isFixed(j), messages: j.messages, job: undefined, bench: j, ask: undefined }))]
      : jobs.map((j) => ({ id: j.id, person: j.person, about: j.what, trade: j.trade, fixed: j.stage === "finished" || j.stage === "released", messages: j.messages, job: j, bench: undefined, ask: undefined }));
  return list.map((t) => ({ ...t, fresh: t.messages.slice(seen[t.id] ?? 0).filter((m) => m.from === "them").length }));
}
