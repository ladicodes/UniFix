// What has happened, worked out from the jobs themselves, so it can never disagree with them.
import { firstName, totalOf, useJobs } from "./jobs";
import { useDesk } from "./desk";
import type { TradeSlug } from "./campus";
import { money } from "./format";
import { useSession } from "./session";
import { useShop } from "./shop";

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
  const [jobs, { jobs: bench, asks }, side] = [useJobs(), useShop(), useSide()];
  if (side === "repairer")
    return [
      ...asks.filter((a) => !a.offer).map((a) => ({ id: `${a.id}:new`, title: `${a.customer} needs help near you`, text: a.what, when: a.when, href: `/dashboard/map?who=${a.id}`, trade: a.trade, fixed: false })),
      ...bench.map((j) => ({
        id: `${j.id}:${j.stage}`,
        title: j.stage === "agreed" ? `${j.customer} paid in ${naira(j.price)}` : j.stage === "checking" ? `${j.customer} is checking your work` : `${j.what} is due ${j.due}`,
        text: j.stage === "agreed" ? "It’s held for you. You can start." : j.stage === "checking" ? `The money is yours on ${j.paysOn}, or sooner.` : `${naira(j.price)} is held until it’s done.`,
        when: j.due,
        href: `/dashboard?thing=${j.id}`,
        trade: j.trade,
        fixed: j.stage === "checking",
      })),
    ];
  const text = {
    finished: (n: string) => [`${n} says it’s done`, "Check it, then release the money."],
    quoted: (n: string, total: string) => [`${n} sent you a price`, `${total}. Nothing is paid until you accept.`],
    working: (n: string, total: string) => [`${n} has started`, `Your ${total} is held until it’s done.`],
    reported: () => ["We’re looking at your report", "Your money stays held until it’s settled."],
    released: (n: string, total: string) => [`You paid ${n}`, `${total} was released.`],
  };
  return (["finished", "quoted", "reported", "working", "released"] as const).flatMap((s) =>
    jobs.filter((j) => j.stage === s).map((j) => {
      const [title, body] = text[s](firstName(j)!, naira(totalOf(j)));
      const { times } = j;
      return { id: `${j.id}:${s}`, title: title!, text: `${j.what}. ${body}`, when: s === "finished" ? times.done : s === "working" ? times.paid : s === "released" ? times.released : "Today", href: `/dashboard?thing=${j.id}`, trade: j.trade, fixed: s === "finished" || s === "released" };
    }),
  );
}

/** Every chat you're in, with how many messages you haven't seen. */
export function useThreads() {
  const [jobs, { jobs: bench }, side, { seen }] = [useJobs(), useShop(), useSide(), useDesk()];
  const list =
    side === "repairer"
      ? bench.map((j) => ({ id: j.id, person: j.customer, about: j.what, trade: j.trade, fixed: j.stage === "checking", messages: j.messages, job: undefined, bench: j }))
      : jobs.map((j) => ({ id: j.id, person: j.person, about: j.what, trade: j.trade, fixed: j.stage === "finished" || j.stage === "released", messages: j.messages, job: j, bench: undefined }));
  return list.map((t) => ({ ...t, fresh: t.messages.slice(seen[t.id] ?? 0).filter((m) => m.from === "them").length }));
}
