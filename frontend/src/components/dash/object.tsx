import { useState } from "react";
import type { TradeSlug } from "@/lib/campus";
import { cn } from "@/lib/format";
import { useMoving } from "@/lib/hooks";

/** The ones that have a moving picture as well as a still one. */
const MOVES = new Set(["phone-repair", "laptop-repair", "electrician", "electrician-fixed", "plumber", "generator-fixed"]);

/** The thing itself, broken or fixed. Where there's a moving picture, it takes over from the still once it has loaded. */
export function Thing({ trade, fixed = false, className }: { trade: TradeSlug; fixed?: boolean; className?: string }) {
  const moving = useMoving();
  const name = `${trade}${fixed ? "-fixed" : ""}`;
  const [live, setLive] = useState("");
  const [here, setHere] = useState("");
  const moves = moving && MOVES.has(name);
  // It slides in once its picture is ready, and only starts moving after it has come to rest.
  return (
    <span aria-hidden key={name} data-here={here === name || undefined} className={cn("object", className)}>
      <img alt="" ref={(el) => void (el?.complete && setHere(name))} src={`/room/thing-${name}.avif`} width={720} height={720} onLoad={() => setHere(name)} style={{ opacity: moves && live === name ? 0 : 1 }} />
      {moves && <img alt="" src={`/room/move-${name}.avif`} width={450} height={450} onLoad={() => setTimeout(() => setLive(name), 1100)} style={{ opacity: live === name ? 1 : 0 }} />}
    </span>
  );
}

/** Before and after, with a line to drag between them. */
export function Compare({ trade, what }: { trade: TradeSlug; what: string }) {
  const [at, setAt] = useState(50);
  return (
    <div className="stage compare" style={{ "--at": `${at}%` } as React.CSSProperties}>
      <img alt="" src={`/room/thing-${trade}-fixed.avif`} width={720} height={720} />
      <img alt="" src={`/room/thing-${trade}.avif`} width={720} height={720} className="compare-before" />
      <span aria-hidden className="compare-word left-3" style={{ opacity: at > 22 ? 1 : 0 }}>
        Before
      </span>
      <span aria-hidden className="compare-word right-3" style={{ opacity: at < 78 ? 1 : 0 }}>
        After
      </span>
      <input type="range" min={0} max={100} value={at} onChange={(e) => setAt(Number(e.target.value))} aria-label={`${what}: drag to compare before and after`} aria-valuetext={`${at}% before, ${100 - at}% after`} />
      <i aria-hidden className="compare-hand" />
    </div>
  );
}
