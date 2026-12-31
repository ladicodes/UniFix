import { useEffect, useRef } from "react";
import { Link } from "@/components/link";
import type { TradeSlug } from "@/lib/campus";
import { cn, money } from "@/lib/format";
import { Thing as Picture } from "./object";

export interface Thing {
  id: string;
  trade: TradeSlug;
  title: string;
  /** Where it's up to, in a few words. */
  state: string;
  money?: string;
  fixed: boolean;
  /** Something is waiting on the person looking. */
  needs: boolean;
}

const levelOf = (held: number) => (held === 0 ? 0 : held < 15000 ? 1 : held < 30000 ? 2 : 3);

/** A repair counter with your real things standing on it, each with its paper tag over the edge. */
export function Counter({ things, picked, onPick, note, end, held, dark }: { things: Thing[]; picked?: string; onPick: (id: string) => void; note: React.ReactNode; end?: React.ReactNode; held: number; dark?: boolean }) {
  const row = useRef<HTMLUListElement>(null);
  const first = useRef(true);
  // On phones the counter scrolls sideways, so what's picked is brought to the middle.
  useEffect(() => {
    const [ul, li] = [row.current, row.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.parentElement];
    if (ul && li && ul.scrollWidth > ul.clientWidth) ul.scrollTo({ left: li.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2, behavior: first.current ? "auto" : "smooth" });
    first.current = false;
  }, [picked]);
  return (
    <div className={cn("counter", dark && "dark")}>
      <img alt="" src="/room/counter.avif" srcSet="/room/counter-small.avif 1920w, /room/counter.avif 3840w" sizes="(min-width: 120rem) 100vw, 1920px" className="counter-wall" />
      <div className="counter-note">
        <i aria-hidden className="board-pin blue" />
        {note}
      </div>
      <ul ref={row} className="counter-row">
        <li className="counter-cash" style={{ "--i": things.length } as React.CSSProperties}>
          <Link href="/dashboard/money" className="counter-thing">
            {/* Every level is here at once, so the notes fade out as they leave. */}
            <span aria-hidden data-here className="object">
              {[0, 1, 2, 3].map((n) => (
                <img key={n} alt="" src={`/room/thing-cash-${n}.avif`} width={720} height={720} style={{ opacity: n === levelOf(held) || n === 0 ? 1 : 0 }} />
              ))}
            </span>
            <span aria-hidden className="counter-string" />
            <span className="counter-tag">
              <span className="block leading-tight font-medium">Held</span>
              <span className="counter-state">{held ? "Locked until it’s fixed" : "Nothing in it"}</span>
              <span className="mt-auto block tabular-nums">{money(held, "NGN")}</span>
            </span>
          </Link>
        </li>
        {things.map((t, i) => (
          <li key={t.id} style={{ "--i": i } as React.CSSProperties}>
            <button type="button" aria-pressed={t.id === picked} onClick={() => onPick(t.id)} className="counter-thing">
              <Picture trade={t.trade} fixed={t.fixed} />
              <span aria-hidden className="counter-string" />
              <span className={cn("counter-tag", t.needs && "needs")}>
                <span className="block leading-tight font-medium">{t.title}</span>
                <span className="counter-state">{t.state}</span>
                {t.money && <span className="mt-auto block tabular-nums">{t.money}</span>}
              </span>
            </button>
          </li>
        ))}
        {end && <li className="counter-end">{end}</li>}
      </ul>
    </div>
  );
}
