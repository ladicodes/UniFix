import { Check } from "lucide-react";
import type { TradeSlug } from "@/lib/campus";
import { testsFor } from "@/lib/words";

export { testsFor };

export function Checklist({ trade, title, ticked, onTick }: { trade: TradeSlug; title: string; ticked: string[]; onTick: (ticked: string[]) => void }) {
  return (
    <fieldset className="checks">
      <legend>{title}</legend>
      {testsFor(trade).map((t) => (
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
