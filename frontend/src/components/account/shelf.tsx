import { MarkPaths } from "@/components/logo";
import { useMoving } from "@/lib/hooks";
import shelf from "./shelf.json";

/** A repair shop's shelf with everything switched on. Each moving thing is a short loop laid over the still picture. */
export function Shelf() {
  const moving = useMoving();
  const [a, b, c, d] = shelf.screen as [number, number][];
  const [left, top] = [Math.min(a![0], d![0]), Math.min(a![1], b![1])];
  const [w, h] = [Math.max(b![0], c![0]) - left, Math.max(c![1], d![1]) - top];
  const corner = ([x, y]: [number, number]) => `${((x - left) / w) * 100}% ${((y - top) / h) * 100}%`;
  return (
    <div aria-hidden className="shelf">
      <div className="shelf-in">
        <img alt="" src="/room/shelf.avif" srcSet="/room/shelf-small.avif 900w, /room/shelf.avif 1800w" sizes="(min-width: 64rem) 60vw, 120vw" />
        {moving &&
          Object.entries(shelf.loops as Record<string, number[]>).map(([id, [x, y, wide, high]]) => (
            <img key={id} alt="" src={`/room/live-${id}.avif`} loading="lazy" onLoad={(e) => (e.currentTarget.style.opacity = "1")} className="shelf-live" style={{ left: `${x}%`, top: `${y}%`, width: `${wide}%`, height: `${high}%` }} />
          ))}
        <div className="shelf-tv" style={{ left: `${left}%`, top: `${top}%`, width: `${w}%`, height: `${h}%`, clipPath: `polygon(${[a, b, c, d].map((p) => corner(p!)).join(",")})` }}>
          <i>
            <svg viewBox="0 0 48 48">
              <MarkPaths />
            </svg>
          </i>
        </div>
      </div>
    </div>
  );
}
