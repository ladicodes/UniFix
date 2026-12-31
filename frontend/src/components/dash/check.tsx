import { Check } from "lucide-react";
import type { TradeSlug } from "@/lib/campus";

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

export function Checklist({ trade, title, ticked, onTick }: { trade: TradeSlug; title: string; ticked: string[]; onTick: (ticked: string[]) => void }) {
  return (
    <fieldset className="checks">
      <legend>{title}</legend>
      {TESTS[trade].map((t) => (
        <label key={t}>
          <input type="checkbox" className="sr-only" checked={ticked.includes(t)} onChange={(e) => onTick(e.target.checked ? [...ticked, t] : ticked.filter((x) => x !== t))} />
          <i aria-hidden>
            <Check className="size-3.5" strokeWidth={3} />
          </i>
          <span>{t}</span>
        </label>
      ))}
    </fieldset>
  );
}

/** The 72 hours you have to check, one bar for each, tall by day and short by night. */
export function Countdown({ gone, from = 14, children }: { gone: number; from?: number; children: React.ReactNode }) {
  return (
    <div className="countdown">
      <p className="text-[15px]">{children}</p>
      <div aria-hidden className="hours">
        {Array.from({ length: 72 }, (_, h) => {
          const clock = (from + h) % 24;
          const light = Math.max(0, Math.sin(((clock - 6) / 13) * Math.PI));
          return <i key={h} className={`${clock < 6 || clock > 18 ? "night" : ""} ${h < gone ? "gone" : ""}`} style={{ "--h": 0.32 + 0.68 * light, "--d": Math.abs(h - gone) } as React.CSSProperties} />;
        })}
      </div>
    </div>
  );
}
