import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { Mark } from "@/components/logo";
import { cn } from "@/lib/format";

export interface TagHandle {
  /** Knocks the tag, the way writing on it would. */
  knock: (force?: number) => void;
}
interface Props {
  name: string;
  rows: [string, string | undefined][];
  /** Repairers get the black tag. */
  dark: boolean;
  /** Its back faces you until we know who you are. */
  away: boolean;
  stamped: boolean;
  ref?: React.Ref<TagHandle>;
}

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The tag a repair shop ties to your things, hanging from the top of the page. It swings, turns over, and can be pulled. */
export function Tag({ name, rows, dark, away, stamped, ref }: Props) {
  const hang = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  // swing: the string's angle. tip: the tag's own angle at the end of it. turn: how far round it is, in half turns.
  const m = useRef({ swing: 0, vs: 0, tip: 0, vt: 0, turn: away ? 1 : 0, vr: 0, to: away ? 1 : 0, held: null as number | null, frame: 0, then: 0 });
  const [look, setLook] = useState({ dark, back: away });
  const want = useRef(dark);

  const run = useRef(() => {});
  useEffect(() => {
    const s = m.current;
    const paint = () => {
      const half = s.turn * Math.PI;
      const back = Math.cos(half) < 0;
      const face = back ? half - Math.PI : half;
      hang.current!.style.transform = `rotate(${s.swing}rad)`;
      card.current!.style.transform = `rotate(${s.tip}rad) perspective(1100px) rotateY(${face}rad)`;
      card.current!.style.setProperty("--sheen", String(0.5 + 0.5 * Math.sin(face * 1.3 + s.swing * 5)));
      shade.current!.style.transform = `translate(${26 + s.swing * 120}px, 30px) rotate(${s.tip}rad) scaleX(${Math.max(0.05, Math.abs(Math.cos(half)))})`;
      // The colour changes while the tag is edge-on, when nobody can see it happen.
      setLook((l) => {
        const edge = Math.abs(Math.cos(half)) < 0.35;
        const next = { back, dark: edge || calm() ? want.current : l.dark };
        return next.back === l.back && next.dark === l.dark ? l : next;
      });
    };
    const step = (now: number) => {
      let dt = Math.min(0.05, (now - s.then) / 1000);
      s.then = now;
      for (; dt > 0; dt -= 0.008) {
        const d = Math.min(dt, 0.008);
        if (s.held !== null) s.vs += ((s.held - s.swing) * 160 - s.vs * 22) * d;
        else s.vs += (-s.swing * 15 - s.vs * 0.85) * d;
        s.swing += s.vs * d;
        // The tag trails behind the string, then catches up.
        s.vt += (-(s.tip + s.vs * 0.1) * 60 - s.vt * 5) * d;
        s.tip += s.vt * d;
        s.vr += ((s.to - s.turn) * 34 - s.vr * 5.2) * d;
        s.turn += s.vr * d;
      }
      const busy = s.held !== null || Math.abs(s.swing) + Math.abs(s.vs) + Math.abs(s.tip) + Math.abs(s.vt) + Math.abs(s.to - s.turn) + Math.abs(s.vr) > 0.004;
      paint();
      s.frame = busy ? requestAnimationFrame(step) : 0;
    };
    run.current = () => {
      if (calm()) {
        s.turn = s.to;
        paint();
      } else if (!s.frame) {
        s.then = performance.now();
        s.frame = requestAnimationFrame(step);
      }
    };
    s.vs = 0.75;
    run.current();
    return () => {
      cancelAnimationFrame(s.frame);
      s.frame = 0;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    knock(force = 0.12) {
      m.current.vs += force * (Math.random() < 0.5 ? -1 : 1);
      m.current.vr += force * 1.6;
      run.current();
    },
  }));

  useEffect(() => {
    const s = m.current;
    // Turning over always goes the same way round.
    if (away !== Boolean(Math.round(s.to) % 2)) s.to += 1;
    if (want.current !== dark) {
      want.current = dark;
      s.to += 2;
    }
    s.vs += 0.1;
    run.current();
  }, [away, dark]);

  function pull(e: React.PointerEvent) {
    if (calm()) return;
    const at = hang.current!.parentElement!.getBoundingClientRect();
    const angle = (x: number, y: number) => Math.max(-0.7, Math.min(0.7, -Math.atan2(x - at.left - at.width / 2, Math.max(80, y - at.top))));
    const from = angle(e.clientX, e.clientY) - m.current.swing;
    e.currentTarget.setPointerCapture(e.pointerId);
    m.current.held = m.current.swing;
    run.current();
    const el = e.currentTarget as HTMLElement;
    const drag = (ev: PointerEvent) => (m.current.held = angle(ev.clientX, ev.clientY) - from);
    const drop = () => {
      m.current.held = null;
      el.removeEventListener("pointermove", drag);
      ["pointerup", "pointercancel"].forEach((k) => el.removeEventListener(k, drop));
    };
    el.addEventListener("pointermove", drag);
    ["pointerup", "pointercancel"].forEach((k) => el.addEventListener(k, drop));
  }

  return (
    <div aria-hidden className="tag-spot">
      <div ref={hang} className="tag-hang">
        <div ref={shade} className="tag-shade" />
        <i className="tag-string" />
        <div ref={card} className={cn("tag", look.dark && "tag-dark")} onPointerDown={pull}>
          <div className="tag-paper">
            {look.back ? (
              <Mark className="tag-mark" />
            ) : (
              <>
                <div className="tag-name">{name ? [...name].map((c, i) => <span key={i}>{c}</span>) : <em />}</div>
                <dl>
                  {rows.map(([k, val]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd key={val}>{val}</dd>
                    </div>
                  ))}
                </dl>
                {stamped && <b className="tag-stamp">You’re in</b>}
              </>
            )}
          </div>
          <i className="tag-ring" />
          <svg className="tag-knot" viewBox="0 0 40 60" fill="none" stroke="#cfc6b2" strokeWidth="3.4" strokeLinecap="round">
            <path d="M20 2C12 12 10 30 19 40" />
            <path d="M20 2c8 10 10 28 1 38" stroke="#e6dfcf" />
            <path d="M15 5c4 3 8 3 11-1M15 9c4 3 8 3 11-1" stroke="#b9ae96" strokeWidth="2.6" />
          </svg>
        </div>
      </div>
    </div>
  );
}
