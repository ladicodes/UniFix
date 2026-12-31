import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/format";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

const HOURS = 72;
/** Seyi finishes on Wednesday at 14:20. */
const START = 14 + 20 / 60;
const DAYS = ["Wed", "Thu", "Fri", "Sat"];
/** How light it is: 0 at midnight, 1 in the early afternoon. */
const light = (h: number) => (1 - Math.cos((((START + h) % 24) / 24) * Math.PI * 2)) / 2;
const isNight = (h: number) => light(h) < 0.38;
const clock = (h: number) => {
  const t = START + h;
  return `${DAYS[Math.floor(t / 24)]} ${String(Math.floor(t % 24)).padStart(2, "0")}:20`;
};
type State = "waiting" | "released" | "reported";

/** The 72 hours you have to check the work. Drag through them, and stop the clock by releasing or reporting. */
export function WhatIf() {
  const root = useRef<HTMLElement>(null);
  const [hour, setHour] = useState(9);
  const [state, setState] = useState<State>("waiting");
  const run = useRef<gsap.core.Tween | null>(null);
  const over = hour >= HOURS;
  const paid = state === "released" || (state === "waiting" && over);
  const left = HOURS - hour;

  // It plays through part of a day on its own, once, to show that it moves.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const at = { h: 0 };
        run.current = gsap.to(at, { h: 31, duration: 3.2, ease: "power2.inOut", onUpdate: () => setHour(Math.round(at.h)), scrollTrigger: { trigger: ".hours", start: "top 78%", once: true } });
      });
    },
    { scope: root },
  );
  useEffect(() => () => void run.current?.kill(), []);

  const act = (next: State) => {
    run.current?.kill();
    setState(next);
    if (next === "waiting") setHour(0);
  };

  const [title, text] =
    state === "reported"
      ? ["₦12,000 stays held", `You reported it on ${clock(hour)}. The clock stops, and nobody is paid while the report is settled.`]
      : state === "released"
        ? ["₦12,000 paid to Seyi", `You released it on ${clock(hour)}, ${left === 0 ? "right at the end" : `${left} ${left === 1 ? "hour" : "hours"} early`}.`]
        : over
          ? ["₦12,000 paid to Seyi", "72 hours passed without a report, so it went through by itself."]
          : ["₦12,000 is held", "Seyi can see it but can’t take it. Test the phone, then decide."];

  return (
    <section className="sec wrap" id="what-if" ref={root}>
      <div className="grid items-end gap-x-16 gap-y-3 md:grid-cols-2">
        <h2>
          Seyi’s finished. You have <span className="whitespace-nowrap">72 hours</span> to check.
        </h2>
        <p className="lede md:justify-self-end">Drag through the three days. Release the money, report a problem, or do nothing and see what happens.</p>
      </div>

      <div className="mt-20 md:mt-24">
        <div className={cn("hours", state === "reported" && "stopped", paid && "paid")} style={{ "--at": hour / HOURS } as React.CSSProperties}>
          {Array.from({ length: HOURS }, (_, h) => (
            <i key={h} className={cn(isNight(h) && "night", h < hour && "gone")} style={{ "--h": 0.3 + 0.7 * light(h), "--d": state === "waiting" ? 0 : Math.abs(h - hour) } as React.CSSProperties} />
          ))}
          <input
            type="range"
            min={0}
            max={HOURS}
            value={hour}
            disabled={state !== "waiting"}
            aria-label="Hours since Seyi finished"
            aria-valuetext={`${clock(hour)}, ${left} hours left`}
            onChange={(e) => {
              run.current?.kill();
              setHour(+e.target.value);
            }}
          />
          <span className="hours-hand" aria-hidden>
            <span className="hours-tag">
              {clock(hour)}
              {state === "waiting" && !over && <span className="opacity-65">, {left}h left</span>}
            </span>
          </span>
        </div>
        <div aria-hidden className="relative mt-5 h-5 text-[13px] text-muted">
          <span className="absolute left-0">Finished</span>
          {[1, 2, 3].map((d) => (
            <span key={d} className="absolute -translate-x-1/2" style={{ left: `${((d * 24 - START) / HOURS) * 100}%` }}>
              {DAYS[d]}
            </span>
          ))}
          <span className="absolute right-0">72h</span>
        </div>
      </div>

      <div className="mt-9 flex flex-wrap items-center justify-between gap-x-10 gap-y-5 border-t border-line pt-6">
        <div aria-live="polite" className="min-w-0 basis-96">
          <p className="text-3xl font-medium tracking-[-0.035em]">{title}</p>
          <p className="mt-1! text-[15px] text-muted">{text}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {state === "waiting" && !over ? (
            <>
              <button type="button" onClick={() => act("reported")} className="btn btn-soft">
                It isn’t fixed
              </button>
              <button type="button" onClick={() => act("released")} className="btn btn-dark px-5!">
                Release the money
              </button>
            </>
          ) : (
            <button type="button" onClick={() => act("waiting")} className="btn btn-soft">
              Start again
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
