import { useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/components/link";
import { Arrow } from "@/components/pill";
import { CAMPUSES, findPros, TRADES, tradeOf, WHEN, type TradeSlug } from "@/lib/campus";
import { cn, initials, money } from "@/lib/format";
import { setFind, useRequests } from "@/lib/requests";
import { useMoving } from "@/lib/hooks";
import room from "./room.json";

/** What's wrong with it in the picture. */
const WRONG: Record<TradeSlug, string> = {
  "phone-repair": "Cracked screen",
  "laptop-repair": "Won’t start, loose hinge",
  electrician: "Tube light hanging off",
  plumber: "Tap won’t stop",
  laundry: "Two weeks of washing",
  tailor: "Torn at the side",
  cleaner: "Spilled and dried",
  carpenter: "Door off its hinge",
  "ac-technician": "Iced over",
  generator: "Won’t pull",
};
/** The moving part of the picture each trade is in. */
const LOOP: Record<TradeSlug, keyof typeof room.live> = { "phone-repair": "desk", "laptop-repair": "desk", electrician: "wall", tailor: "wall", plumber: "tap", laundry: "basket", cleaner: "spill", carpenter: "door", "ac-technician": "ac", generator: "engine" };
const LOOPS = Object.keys(room.live) as (keyof typeof room.live)[];
const SOONEST = ["now", "today", "this-week", "unavailable"];
const at = ([x, y]: number[]) => ({ left: `${x}%`, top: `${y}%` });

/** One moving part, laid over the still picture. The sharp one is for close up. */
function Loop({ id, sharp = false }: { id: keyof typeof room.live; sharp?: boolean }) {
  const [x, y, w, h] = room.live[id];
  return <img alt="" src={`/room/${sharp ? "near" : "live"}-${id}.avif`} onLoad={(e) => (e.currentTarget.style.opacity = "1")} className="shelf-live room-live" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }} />;
}

/** A hostel room where everything is broken. Pick a thing, and see up close who fixes it. */
export function Room() {
  const [pick, setPick] = useState<TradeSlug | null>(null);
  const [seen, setSeen] = useState<TradeSlug[]>([]);
  const [near, setNear] = useState(false);
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const { campus } = useRequests();
  const moving = useMoving() && near;
  const place = CAMPUSES.find((c) => c.slug === campus)!.shortName;
  const box = pick && room.spots[pick].box;
  const pros = pick ? findPros({ campus, trade: pick, q: "" }).sort((a, b) => SOONEST.indexOf(a.availability) - SOONEST.indexOf(b.availability)) : [];
  const [first] = pros;

  // Things only move while the room is on screen.
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => setNear(e!.isIntersecting), { rootMargin: "200px" });
    watch.observe(root.current!);
    return () => watch.disconnect();
  }, []);

  const choose = (slug: TradeSlug | null) => {
    setPick(slug);
    if (slug && !seen.includes(slug)) setSeen([...seen, slug]);
    // On phones the names are in a row that scrolls sideways.
    const [ul, li] = [list.current!, list.current!.querySelector<HTMLElement>(`[data-slug="${slug}"]`)];
    if (li && ul.scrollWidth > ul.clientWidth) ul.scrollTo({ left: li.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2, behavior: "smooth" });
  };

  return (
    <section className={cn("room", pick && "close")} aria-labelledby="trades" ref={root}>
      <div className="room-stage">
        <div
          className="room-pic"
          style={box ? ({ "--k": 112 / box[2]!, "--x": (box[0]! + box[2]! / 2) / 100, "--y": (box[1]! + box[2]! / 2) / 100 } as React.CSSProperties) : undefined}
        >
          <img src="/room/room.avif" srcSet="/room/room-small.avif 1400w, /room/room.avif 2400w" sizes="(min-width: 64rem) 70vw, 140vw" width={room.width} height={room.height} loading="lazy" alt="A hostel room where everything needs fixing: a cracked phone, a dripping tap, a wardrobe door off its hinge, a torn shirt." />
          {moving && LOOPS.map((id) => (!pick || LOOP[pick] === id) && <Loop key={id} id={id} />)}
          {seen.map((slug) => {
            const [x, y, w] = room.spots[slug].box;
            return <img key={slug} alt="" src={`/room/${slug}.avif`} className={cn("room-close", slug === pick && "on")} style={{ left: `${x}%`, top: `${y}%`, width: `${w}%` }} />;
          })}
          {moving && pick && <Loop key={pick} id={LOOP[pick]} sharp />}
          {TRADES.map((t) => (
            <button key={t.slug} type="button" tabIndex={-1} aria-hidden onClick={() => choose(t.slug)} className="room-pin" style={at(room.spots[t.slug].pin)}>
              <span>{WRONG[t.slug]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="room-side">
        <h2 id="trades">Whatever broke, someone near you fixes it.</h2>
        <ul ref={list} className="room-list">
          {TRADES.map((t) => {
            const free = findPros({ campus, trade: t.slug, q: "" }).length;
            return (
              <li key={t.slug} data-slug={t.slug}>
                <button type="button" aria-pressed={pick === t.slug} onClick={() => choose(pick === t.slug ? null : t.slug)}>
                  {t.label}
                  <small>
                    {free}
                    <span className="sr-only"> at {place}</span>
                  </small>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="room-card" aria-live="polite">
        {pick && (
          <div key={pick}>
            <div className="flex items-center justify-between gap-3">
              <p className="font-medium">{WRONG[pick]}</p>
              <button type="button" onClick={() => choose(null)} className="-mr-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm text-muted hover:text-ink">
                <ArrowLeft aria-hidden className="size-4" /> Whole room
              </button>
            </div>
            {first ? (
              <>
                <Link href={`/pros/${first.id}`} className="group mt-1 flex items-center gap-3 border-y border-line py-3">
                  <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-sm text-white">
                    {initials(first.name)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium underline-offset-4 group-hover:underline">{first.name}</span>
                    <span className="block text-sm text-muted">
                      {WHEN[first.availability]}, from {money(first.startingPrice, "NGN")}
                    </span>
                  </span>
                </Link>
                <a href="#repairers" onClick={() => setFind({ trade: pick, q: "" })} className="mt-1 inline-flex min-h-11 items-center text-[15px] text-brand underline decoration-1 underline-offset-4 hover:decoration-2">
                  {pros.length > 1 ? `See all ${pros.length} ${tradeOf(pick).people}` : `See ${place}’s ${tradeOf(pick).one}`}
                </a>
              </>
            ) : (
              <>
                <p className="mt-1 text-[15px] text-muted">Nobody at {place} does this yet. Post it, and we’ll show it to anyone who joins.</p>
                <Link href="/requests/new" className="btn btn-dark mt-3">
                  Post a job <Arrow />
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
