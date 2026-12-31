import type { TradeSlug } from "@/lib/campus";
import { cn } from "@/lib/format";
import { Link } from "@/components/link";
import { naira } from "./parts";

/** The locked box, with roughly as many notes in it as the sum. */
export const Cash = ({ held, className }: { held: number; className?: string }) => (
  <img alt="" src={`/room/thing-cash-${held === 0 ? 0 : held < 15000 ? 1 : held < 30000 ? 2 : 3}.avif`} width={720} height={720} className={className} />
);

/** What's being held, and what it's for. */
export function Box({ title, held, lines, more, children }: { title: string; held: number; lines: { id: string; trade: TradeSlug; fixed: boolean; name: string; note: string; sum: string; pays?: string }[]; more: [string, string][]; children?: React.ReactNode }) {
  return (
    <section aria-label={title} className="panel box">
      <div className="box-top">
        <p className="text-[15px] text-white/75">{title}</p>
        <p className="mt-1 text-5xl tracking-[-0.04em] tabular-nums">{naira(held)}</p>
        <Cash held={held} className="box-cash" />
      </div>
      {lines.length > 0 && (
        <ul className="box-lines">
          <li aria-hidden className="moves-days">
            {DAYS.map((d, i) => (
              <span key={d}>{i === 0 ? "Today" : d.slice(0, 3)}</span>
            ))}
          </li>
          {lines.map((l) => (
            <li key={l.id}>
              <img alt="" src={`/room/thing-${l.trade}${l.fixed ? "-fixed" : ""}-small.avif`} width={180} height={180} />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{l.name}</span>
                <span className="block text-[13px] text-white/70">{l.note}</span>
              </span>
              <span className="tabular-nums">{l.sum}</span>
              {l.pays && <Track pays={l.pays} />}
            </li>
          ))}
        </ul>
      )}
      {children}
      <dl className="mt-auto flex flex-wrap gap-x-10 gap-y-3 border-t border-white/15 pt-5">
        {more.map(([k, v]) => (
          <div key={k}>
            <dt className="text-sm text-white/70">{k}</dt>
            <dd className="text-xl tabular-nums">{v}</dd>
          </div>
        ))}
        <Link href="/dashboard/money" className="ml-auto inline-flex min-h-11 items-center self-end text-[15px] underline decoration-1 underline-offset-4 hover:decoration-2">
          All your money
        </Link>
      </dl>
    </section>
  );
}

// The demo stands still on a Thursday morning, 19 hours after Seyi finished the phone.
export const DAYS = ["Thursday", "Friday", "Saturday", "Sunday", "Monday", "Tuesday", "Wednesday"];
const NOW = 9.33 / 24;
/** "Saturday at 14:20" as days from the start of today. */
export function dayOf(when: string) {
  const [day, clock] = when.split(" at ");
  const [h, m] = (clock ?? "12:00").split(":").map(Number);
  return DAYS.indexOf(day!) + (h! + m! / 60) / 24;
}

/** One job across the week: being fixed, then the 72 hours to check it, then the money goes. */
export function Track({ pays, sum }: { pays: string; sum?: string }) {
  const end = dayOf(pays);
  const done = Math.max(NOW, end - 3);
  const at = (d: number) => `${(d / 7) * 100}%`;
  return (
    <span aria-hidden className="moves-line">
      {done > NOW && <i style={{ left: at(NOW), width: at(done - NOW) }} />}
      <i className="check" style={{ left: at(done), width: at(end - done) }} />
      {sum && <b style={{ left: at(end) }}>{sum}</b>}
    </span>
  );
}

/** What was paid out each day. */
export function Week({ week, className }: { week: { day: string; paid: number }[]; className?: string }) {
  const most = Math.max(...week.map((d) => d.paid));
  return (
    <ul aria-label="Paid out each day" className={cn("week", className)}>
      {week.map((d) => (
        <li key={d.day}>
          <span className="text-[12px] tabular-nums">{d.paid > 0 && `${d.paid / 1000}k`}</span>
          <i aria-hidden style={{ height: `${(d.paid / most) * 4}rem` }} />
          <span className="text-[13px] opacity-75">{d.day}</span>
        </li>
      ))}
    </ul>
  );
}
