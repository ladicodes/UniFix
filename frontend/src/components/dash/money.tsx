import { Download } from "lucide-react";
import { useState } from "react";
import { Link } from "@/components/link";
import type { TradeSlug } from "@/lib/campus";
import { cn } from "@/lib/format";
import { firstName, isHeld, totalOf, useJobs } from "@/lib/jobs";
import { useSide } from "@/lib/news";
import { useShop } from "@/lib/shop";
import { Cash, dayOf, DAYS, Track, Week } from "./box";
import { naira, Receipt, SECOND, TEXT } from "./parts";

interface Row {
  id: string;
  /** None for a day's payout, which can cover several jobs. */
  trade?: TradeSlug;
  fixed?: boolean;
  name: string;
  who: string;
  sum: number;
  state: "Held" | "To pay" | "Paid" | "Paid out";
  when: string;
  lines: { name: string; note?: string; sum: string }[];
  /** When it leaves the box if nobody says anything. */
  pays?: string;
  href?: string;
}

/** Every naira: what's held, when it moves, and what has moved. */
export function Money() {
  const side = useSide();
  const jobs = useJobs();
  const { jobs: bench, week } = useShop();
  const fixer = side === "repairer";
  const rows: Row[] = fixer
    ? [
        ...bench.map((j): Row => ({ id: j.id, trade: j.trade, fixed: j.stage === "checking", name: j.what, who: j.customer, sum: j.price, state: "Held", when: j.stage === "checking" ? `Yours ${j.paysOn}` : `Due ${j.due}`, lines: [{ name: j.what, note: `For ${j.customer}, ${j.spot}`, sum: naira(j.price) }], pays: j.paysOn, href: `/dashboard?thing=${j.id}` })),
        ...week.filter((d) => d.paid).reverse().map((d): Row => ({ id: d.day, name: `Finished work, ${d.day}`, who: "Paid to you", sum: d.paid, state: "Paid out", when: d.day, lines: [{ name: "Finished work", sum: naira(d.paid) }] })),
      ]
    : [...jobs]
        .sort((a, b) => Number(isHeld(b)) - Number(isHeld(a)))
        .map((j): Row => ({
          id: j.id,
          trade: j.trade,
          fixed: j.stage === "finished" || j.stage === "released",
          name: j.what,
          who: firstName(j)!,
          sum: totalOf(j),
          state: isHeld(j) ? "Held" : j.stage === "released" ? "Paid" : "To pay",
          when: j.stage === "released" ? j.times.released : j.stage === "quoted" ? "Not paid yet" : j.times.paid,
          lines: [{ name: "Parts", sum: naira(j.parts) }, { name: "Work", sum: naira(j.labour) }],
          pays: j.stage === "released" || j.stage === "reported" ? undefined : j.paysOn,
          href: `/dashboard?thing=${j.id}`,
        }));
  const states = [...new Set(rows.map((r) => r.state))];
  const [only, setOnly] = useState<Row["state"] | "All">("All");
  const [picked, setPicked] = useState(rows[0]!.id);
  const showing = only !== "All" && states.includes(only) ? only : "All";
  const list = rows.filter((r) => showing === "All" || r.state === showing);
  const row = list.find((r) => r.id === picked) ?? list[0]!;
  const sum = (state: Row["state"]) => rows.filter((r) => r.state === state).reduce((n, r) => n + r.sum, 0);
  const held = sum("Held");
  const moving = rows.filter((r) => r.pays).sort((a, b) => dayOf(a.pays!) - dayOf(b.pays!));
  const next = moving.find((r) => r.state === "Held");
  const bill = rows.find((r) => r.state === "To pay");
  const last = rows.find((r) => r.state === "Paid");

  const save = () => {
    const cell = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`;
    const csv = [["What", "Who", "Naira", "State", "When"], ...rows.map((r) => [r.name, r.who, r.sum, r.state, r.when])].map((r) => r.map(cell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: "unifix-money.csv" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="dash-wrap dash-page grid content-start gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-5xl tracking-[-0.035em]">Money</h1>
        <button type="button" onClick={save} className={cn(SECOND, "gap-2")}>
          <Download aria-hidden className="size-4" /> Save as a spreadsheet
        </button>
      </div>

      <div className="money-top">
        <section aria-label="Held" className="vault">
          <div className="relative z-1">
            <p className="text-[15px] text-white/75">{fixer ? "Held for you" : "Held in the box"}</p>
            <p className="mt-1 text-7xl tracking-[-0.045em] tabular-nums">{naira(held)}</p>
            <p className="mt-2 max-w-[17rem] text-[15px] leading-snug text-white/75">{fixer ? "Paid out job by job, once each customer has checked your work." : "Still yours. Nobody can take it until you say the job is done."}</p>
          </div>
          <Cash held={held} className="vault-cash" />
        </section>

        <dl className="tiles">
          {next && (
            <Tile name={fixer ? "Next to reach you" : "Next to go out"} sum={next.sum} note={`${fixer ? `From ${next.who}` : `To ${next.who}`}, ${next.pays}`} href={next.href!} act={fixer ? "See the job" : next.fixed ? "Check it now" : "See the job"} />
          )}
          {bill && <Tile name="Waiting for you to pay" sum={sum("To pay")} note={`${bill.who}, for ${bill.name.toLowerCase()}`} href={bill.href!} act="Answer the price" />}
          {last && <Tile name="Paid" sum={sum("Paid")} note={`Last one to ${last.who}`} href={last.href!} act="See the job" />}
          {fixer && (
            <div className="tile">
              <dt>Paid out this week</dt>
              <dd className="text-3xl tracking-tight tabular-nums">{naira(sum("Paid out"))}</dd>
              <dd className="mt-auto">
                <Week week={week} className="text-brand" />
              </dd>
            </div>
          )}
        </dl>
      </div>

      {moving.length > 0 && <Moves rows={moving} fixer={fixer} />}

      <div className="money-low">
        <section aria-labelledby="every" className="panel min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="every" className="text-3xl tracking-tight">
              Every payment
            </h2>
            <div role="group" aria-label="Show" className="sides">
              {(["All", ...states] as const).map((s) => (
                <button key={s} type="button" aria-pressed={showing === s} onClick={() => setOnly(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <ul className="mt-4 grid grid-cols-1 gap-1">
            {list.map((r) => (
              <li key={r.id}>
                <button type="button" aria-pressed={r === row} onClick={() => setPicked(r.id)} className="money-row">
                  {r.trade ? <img alt="" src={`/room/thing-${r.trade}${r.fixed ? "-fixed" : ""}-small.avif`} width={180} height={180} loading="lazy" /> : <Cash held={r.sum} />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{r.name}</span>
                    <span className="block text-sm text-muted">
                      {r.who}. {r.when}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block tabular-nums">{naira(r.sum)}</span>
                    <span className={cn("block text-sm", r.state === "Held" ? "text-brand" : "text-muted")}>{r.state}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        <div className="money-slip">
          <Receipt key={row.id + row.state} title={row.name} lines={[...row.lines, { name: row.state === "To pay" ? "When" : fixer && row.state === "Held" ? "Reaches you" : "Moved", sum: fixer && row.pays ? row.pays : row.when }]} total={[row.state, naira(row.sum)]} />
          {row.href && (
            <Link href={row.href} className={cn(TEXT, "justify-self-center")}>
              Open this job
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function Tile({ name, sum, note, href, act }: { name: string; sum: number; note: string; href: string; act: string }) {
  return (
    <div className="tile">
      <dt>{name}</dt>
      <dd className="text-3xl tracking-tight tabular-nums">{naira(sum)}</dd>
      <dd className="flex flex-wrap items-center justify-between gap-x-4 text-sm text-muted">
        <span>{note}</span>
        <Link href={href} className={TEXT}>
          {act}
        </Link>
      </dd>
    </div>
  );
}

/** The week ahead: how long each job is being fixed, the 72 hours to check it, and the moment the money goes. */
function Moves({ rows, fixer }: { rows: Row[]; fixer: boolean }) {
  return (
    <section aria-labelledby="moves" className="panel moves">
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <h2 id="moves" className="text-3xl tracking-tight">
          When it moves
        </h2>
        <ul aria-hidden className="flex flex-wrap gap-x-5 text-sm text-muted">
          <li className="flex items-center gap-2">
            <i className="moves-key" /> Being fixed
          </li>
          <li className="flex items-center gap-2">
            <i className="moves-key check" /> 72 hours to check
          </li>
        </ul>
      </div>
      <div className="moves-grid">
        <div aria-hidden className="moves-days">
          {DAYS.map((d, i) => (
            <span key={d} className={i === 0 ? "text-ink" : undefined}>
              {i === 0 ? "Today" : d.slice(0, 3)}
            </span>
          ))}
        </div>
        <ul>
          {rows.map((r) => (
            <li key={r.id} data-state={r.state}>
              <Link href={r.href!} className="moves-name">
                <img alt="" src={`/room/thing-${r.trade}${r.fixed ? "-fixed" : ""}-small.avif`} width={180} height={180} />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{r.name}</span>
                  <span className="block text-sm text-muted">{r.state === "To pay" ? `If you accept, ${r.who} is paid ${r.pays}` : fixer ? `Yours ${r.pays}` : `To ${r.who}, ${r.pays}`}</span>
                </span>
              </Link>
              <Track pays={r.pays!} sum={naira(r.sum)} />
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-4 text-sm text-muted">{fixer ? "Those are the latest times. If they release it sooner, you’re paid sooner." : "Those are the latest times. Release it sooner if it’s fixed, or report a problem and it stays put."}</p>
    </section>
  );
}
