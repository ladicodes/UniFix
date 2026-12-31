import { Check } from "lucide-react";
import { cn } from "@/lib/format";

export { JOB_STATE, naira, SHOP_STATE, things } from "@/lib/words";

export const MAIN = "inline-flex min-h-11 items-center justify-center rounded-full bg-btn px-6 text-[15px] font-medium text-white hover:bg-btn-hover";
export const SECOND = "inline-flex min-h-11 items-center justify-center rounded-full border border-muted/40 bg-white px-6 text-[15px] hover:border-ink";
export const TEXT = "inline-flex min-h-11 items-center text-[15px] text-brand underline decoration-1 underline-offset-4 hover:decoration-2";

/** Where a job has got to. `at` is the step it's on now. */
export function Steps({ steps, at }: { steps: { name: string; when?: string }[]; at: number }) {
  return (
    <ol className="dash-steps" style={{ "--at": Math.min(at, steps.length - 1) / (steps.length - 1) } as React.CSSProperties}>
      {steps.map((s, i) => (
        <li key={s.name} aria-current={i === at ? "step" : undefined} className={cn(i < at && "past", i === at && "now")}>
          <i aria-hidden>{i < at && <Check className="size-3" strokeWidth={3} />}</i>
          <span className="block font-medium">{s.name}</span>
          {s.when && <span className="block text-[13px] text-muted">{s.when}</span>}
        </li>
      ))}
    </ol>
  );
}

/** A till receipt. */
export function Receipt({ title, lines, total, children }: { title: string; lines: { name: string; note?: string; sum: string }[]; total: [string, string]; children?: React.ReactNode }) {
  return (
    <section aria-label={title} className="receipt">
      <h2 className="text-center text-[15px]">{title}</h2>
      {children}
      <dl>
        {lines.map((l) => (
          <div key={l.name}>
            <dt className="min-w-0">
              {l.name}
              {l.note && <span className="block text-[13px] text-muted">{l.note}</span>}
            </dt>
            <dd>{l.sum}</dd>
          </div>
        ))}
        <div className="total">
          <dt>{total[0]}</dt>
          <dd>{total[1]}</dd>
        </div>
      </dl>
    </section>
  );
}
