import { Link } from "@/components/link";
import { useState } from "react";
import { Star } from "lucide-react";
import { Arrow } from "@/components/pill";
import { PROS } from "@/lib/campus";
import { cn, money } from "@/lib/format";
import { workOf } from "@/lib/records";

const SEYI = PROS.find((p) => p.id === "seyi-a")!;
const WORK = workOf(SEYI);
const ALL = WORK.reduce((n, w) => n + w.jobs, 0);
const sway = (n: number) => +((((Math.sin(n * 12.9898) * 43758.5453) % 1) + 1) % 1 * 5 - 2.5).toFixed(1);

/** Every repair in bundles of five, the way a workshop counts them, kept apart by kind of work. */
const BUNDLES = WORK.flatMap((w, kind) => Array.from({ length: Math.ceil(w.jobs / 5) }, (_, i) => ({ kind, first: i * 5, size: Math.min(5, w.jobs - i * 5) })));
const stroke = (seed: number, i: number) => (i === 4 ? `M${-2 + sway(seed)} ${31 + sway(seed + 1)}L${46 + sway(seed + 2)} ${8 + sway(seed + 3)}` : `M${7 + i * 10 + sway(seed)} ${2 + sway(seed + 1)}Q${6 + i * 10 + sway(seed + 2)} 20 ${7 + i * 10 + sway(seed + 3)} ${38 + sway(seed + 4)}`);

export function Tally() {
  const [at, setAt] = useState(0);
  const now = WORK[at];
  return (
    <section className="bg-ground" id="record" aria-labelledby="record-title">
      <div className="sec wrap grid gap-x-20 gap-y-12 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div>
          <h2 id="record-title">Pick someone who’s done it {WORK[0].jobs} times.</h2>
          <p className="lede">Every profile counts jobs by the exact repair. These are all {ALL} of Seyi’s.</p>
          <ul className="mt-7! border-t border-[#cfd8ea]" aria-label="Kinds of repair">
            {WORK.map((w, i) => (
              <li key={w.name} className="border-b border-[#cfd8ea]">
                <button type="button" aria-pressed={i === at} onClick={() => setAt(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setAt(i)} className="flex min-h-12 w-full! items-center gap-3 text-left">
                  <span aria-hidden className={cn("h-5 w-1 rounded-full transition-colors", i === at ? "bg-brand" : "bg-transparent")} />
                  <span className={cn("flex-1 font-medium transition-colors", i !== at && "text-muted")}>{w.name}</span>
                  <span className={cn("tabular-nums transition-colors", i === at ? "font-medium text-brand" : "text-muted")}>{w.jobs}</span>
                </button>
              </li>
            ))}
          </ul>
          <dl className="mt-5 flex gap-8 text-[15px]" aria-live="polite">
            <div>
              <dt className="text-[13px] text-muted">Rated for {now.name.toLowerCase()}</dt>
              <dd className="mt-0.5 flex items-center gap-1 font-medium">
                <Star aria-hidden className="size-4 fill-brand text-brand" /> {now.rating.toFixed(1)}
              </dd>
            </div>
            <div>
              <dt className="text-[13px] text-muted">Usual price</dt>
              <dd className="mt-0.5 font-medium tabular-nums">
                {money(now.low, "NGN")} to {money(now.high, "NGN")}
              </dd>
            </div>
          </dl>
          <Link className="btn btn-dark mt-7" href={`/pros/${SEYI.id}`}>
            See Seyi’s profile <Arrow />
          </Link>
        </div>
        <div aria-hidden className="tally content-center self-center">
          {BUNDLES.map((b, i) => (
            <svg key={i} viewBox="0 0 46 40" className={cn(b.kind === at && "lit")} style={{ "--d": b.kind === at ? b.first / 5 : 0 } as React.CSSProperties}>
              {Array.from({ length: b.size }, (_, n) => (
                <path key={n} d={stroke(i * 31 + n * 7, n)} pathLength={1} style={{ "--n": b.first + n } as React.CSSProperties} />
              ))}
            </svg>
          ))}
        </div>
      </div>
    </section>
  );
}
