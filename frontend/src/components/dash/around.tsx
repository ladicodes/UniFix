import { Footprints, Heart, LocateFixed, Minus, Plus, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import map from "@/components/home/city.json";
import { Link } from "@/components/link";
import { PlaceView } from "@/components/place-view";
import { CAMPUSES, findPros, TRADES, tradeOf, WHEN, type CampusPro, type TradeSlug } from "@/lib/campus";
import { setMe, toggleSaved, useDesk } from "@/lib/desk";
import { useParam } from "@/lib/param";
import { cn } from "@/lib/format";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { useMoving } from "@/lib/hooks";
import landmarks from "@/lib/landmarks.json";
import { useSide } from "@/lib/news";
import { HALLS, JOB_SPOTS, reach, route, spotOf, type Spot } from "@/lib/places";
import { useShop, type Ask, type ShopJob } from "@/lib/shop";
import { Thing } from "./object";
import { MAIN, naira, SECOND, TEXT } from "./parts";
import { Offer } from "./repairer";

interface Pinned {
  id: string;
  trade: TradeSlug;
  at: Spot;
  title: string;
  line: string;
  /** What it costs, or is likely to pay. */
  sum: number;
  way: ReturnType<typeof route>;
  /** Drawn with a blue ring: free now, or a job nobody has taken. */
  hot: boolean;
  pro?: CampusPro;
  ask?: Ask;
  job?: ShopJob;
}
const [W, H] = [map.width, map.height];
const MOST = 2.1;
interface Place {
  id: string;
  name: string;
  kind: string;
  at: Spot;
}
const PLACES: Place[] = [
  ...map.stops.map((s) => ({ id: s.id, name: s.name, kind: s.name.endsWith("Hall") ? "Hall of residence" : s.name.endsWith("Road") ? "Street" : "Offices", at: s.at as Spot })),
  ...landmarks.map((l) => ({ ...l, at: l.at as Spot })),
];
// Where buildings stand close together only the first one's name is always shown; the rest show when you point at them.
const NAMED = PLACES.reduce<Place[]>((shown, p) => (shown.some((s) => Math.abs(s.at[0] - p.at[0]) < 4.6 && Math.abs(s.at[1] - p.at[1]) < 1.4) ? shown : [...shown, p]), []);
const SORTS = { near: "Closest", cheap: "Cheapest", rated: "Best rated", pays: "Pays most" } as const;
type Sort = keyof typeof SORTS;

/** The real campus, to move around in. Customers see who can fix things, repairers see what's broken. */
export function Around() {
  const side = useSide();
  const { me, saved } = useDesk();
  const { asks, jobs } = useShop();
  const [q, setQ] = useState("");
  const [trade, setTrade] = useState<TradeSlug | null>(null);
  const [now, setNow] = useState(false);
  const [sort, setSort] = useState<Sort>("near");
  const [over, setOver] = useState<string | null>(null);
  const asked = useParam("who");
  const [chosen, setPicked] = useState<string | null>();
  const picked = chosen === undefined ? asked : chosen;
  const you = HALLS.find((h) => h.name === me.hall) ?? HALLS[0]!;
  const fixer = side === "repairer";

  const found = new Set(findPros({ campus: "unilag", trade: null, q }).map((p) => p.id));
  const typed = q.trim().toLowerCase();
  const everyone: Omit<Pinned, "way">[] = fixer
    ? [
        ...asks.map((a) => ({ id: a.id, trade: a.trade, at: JOB_SPOTS[a.id]!, title: a.what, line: a.offer ? `You said ${naira(a.offer)}` : `${a.when}. Usually ${naira(a.usual[0])} to ${naira(a.usual[1])}`, sum: a.usual[1], hot: !a.offer, ask: a })),
        ...jobs.map((j) => ({ id: j.id, trade: j.trade, at: JOB_SPOTS[j.id]!, title: j.what, line: `Yours. ${j.stage === "checking" ? "Being checked" : `Due ${j.due}`}`, sum: j.price, hot: false, job: j })),
      ]
    : findPros({ campus: "unilag", trade: null, q: "" }).flatMap((p) => {
        const at = spotOf(p);
        return at ? [{ id: p.id, trade: p.trade, at, title: p.name, line: `${tradeOf(p.trade).label}, from ${naira(p.startingPrice)}`, sum: p.startingPrice, hot: p.availability === "now", pro: p }] : [];
      });
  const order: Record<Sort, (a: Pinned, b: Pinned) => number> = {
    near: (a, b) => a.way.metres - b.way.metres,
    cheap: (a, b) => a.sum - b.sum,
    rated: (a, b) => (b.pro?.rating ?? 0) - (a.pro?.rating ?? 0),
    pays: (a, b) => b.sum - a.sum,
  };
  const list = everyone
    .filter((p) => (!trade || p.trade === trade) && (!now || p.hot) && (p.pro ? found.has(p.id) : `${p.title} ${tradeOf(p.trade).label}`.toLowerCase().includes(typed)))
    .map((p) => ({ ...p, way: route(you.at, p.at) }))
    .sort(order[sort]);
  const on = list.find((p) => p.id === picked);
  const place = PLACES.find((p) => p.id === picked);
  const kinds = TRADES.filter((t) => everyone.some((p) => p.trade === t.slug));

  return (
    <div className="around">
      <Ground you={you} pins={list} on={on} place={place} over={over} onPick={setPicked} />
      <section aria-labelledby="around" className={cn("around-side", (on ?? place) && "one")}>
        <h1 id="around" className={cn("text-3xl tracking-[-0.03em]", (on ?? place) && "sr-only")}>
          {fixer ? "Broken near you" : "People near you"}
        </h1>
        {on ? (
          <One key={on.id} pin={on} hall={you.name} saved={saved.includes(on.id)} onClose={() => setPicked(null)} />
        ) : place ? (
          <Somewhere key={place.id} place={place} from={you} pins={everyone} fixer={fixer} onPick={setPicked} />
        ) : (
          <>
            <div className="relative mt-3 flex-none">
              <Search aria-hidden className="absolute top-3.5 left-3.5 size-4 text-muted" />
              <input type="search" aria-label={fixer ? "Search jobs" : "Search people"} placeholder={fixer ? "Laptop, generator, fan" : "What’s broken?"} value={q} onChange={(e) => setQ(e.target.value)} className="line-field mt-0! border-transparent! bg-ground! pl-10!" />
            </div>
            <div role="group" aria-label="Kind of work" className="around-kinds">
              {kinds.map((t) => (
                <button key={t.slug} type="button" aria-pressed={trade === t.slug} onClick={() => setTrade(trade === t.slug ? null : t.slug)}>
                  <img alt="" src={`/room/thing-${t.slug}-small.avif`} width={180} height={180} />
                  {t.label.split(" ")[0]}
                </button>
              ))}
            </div>
            <div className="flex flex-none flex-wrap items-center gap-x-3 text-sm">
              <label className="flex items-center gap-1.5 text-muted">
                From
                <select value={you.name} onChange={(e) => setMe({ hall: e.target.value })} className="h-11 max-w-40 bg-transparent font-medium text-brand">
                  {HALLS.map((h) => (
                    <option key={h.name}>{h.name}</option>
                  ))}
                </select>
              </label>
              <label className="ml-auto">
                <span className="sr-only">Sort by</span>
                <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-11 bg-transparent font-medium text-brand">
                  {(fixer ? (["near", "pays"] as const) : (["near", "cheap", "rated"] as const)).map((s) => (
                    <option key={s} value={s}>
                      {SORTS[s]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="flex min-h-12 flex-none items-center justify-between border-y border-line text-[15px]">
              {fixer ? "Only jobs nobody has taken" : "Only people free now"}
              <input type="checkbox" role="switch" className="switch" checked={now} onChange={(e) => setNow(e.target.checked)} />
            </label>
            <ul className="around-list">
              {list.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => setPicked(p.id)} onPointerEnter={() => setOver(p.id)} onPointerLeave={() => setOver(null)} onFocus={() => setOver(p.id)} onBlur={() => setOver(null)}>
                    <img alt="" src={`/room/thing-${p.trade}-small.avif`} width={180} height={180} className={cn(p.hot && "hot")} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{p.title}</span>
                      <span className="block truncate text-sm text-muted">{p.line}</span>
                      <span className="block text-[13px] text-muted">
                        {p.pro ? `Rated ${p.pro.rating.toFixed(1)}. ` : ""}
                        {p.pro ? <span className={cn(p.hot && "text-brand")}>{WHEN[p.pro.availability]}</span> : (p.ask ?? p.job)!.spot}
                      </span>
                    </span>
                    <span className="shrink-0 self-start text-right text-sm tabular-nums">{p.way.minutes} min</span>
                  </button>
                </li>
              ))}
            </ul>
            {list.length === 0 && (
              <p className="py-5 text-[15px] text-muted">
                Nobody fits that right now.{" "}
                <button type="button" onClick={() => { setTrade(null); setNow(false); setQ(""); }} className={TEXT}>
                  Show everyone
                </button>
              </p>
            )}
            {me.campus !== "unilag" && <p className="pt-3 text-sm text-muted">Only UNILAG is drawn so far. {CAMPUSES.find((c) => c.slug === me.campus)!.shortName} comes next.</p>}
          </>
        )}
      </section>
    </div>
  );
}

/** One person or job: the thing, the walk, and what to do next. */
function One({ pin: { id, trade, title, way, pro, ask, job, line }, hall, saved, onClose }: { pin: Pinned; hall: string; saved: boolean; onClose: () => void }) {
  const facts: [string, string][] = pro
    ? [["Starts at", naira(pro.startingPrice)], ["Rated", `${pro.rating.toFixed(1)} by ${pro.reviewCount} people`], ["Answers in", `About ${pro.responseMinutes} min`], ["Last job", pro.lastJob]]
    : ask
      ? [["For", `${ask.customer}, ${ask.spot}`], ["When", ask.when], ["Usually", `${naira(ask.usual[0])} to ${naira(ask.usual[1])}`]]
      : [["For", `${job!.customer}, ${job!.spot}`], ["Due", job!.due], ["Held for you", naira(job!.price)]];
  return (
    <div className="around-one">
      <div className="stage">
        <Thing trade={trade} fixed={Boolean(pro) || job?.stage === "checking"} />
        <button type="button" aria-label="Back to the list" onClick={onClose}>
          <X aria-hidden className="size-4.5" />
        </button>
      </div>
      <h2 className="mt-4 text-2xl leading-snug tracking-tight">{title}</h2>
      <p className="text-[15px] text-muted">{pro ? `${tradeOf(trade).label}. ${WHEN[pro.availability]}` : line}</p>
      <div className="around-way">
        <Footprints aria-hidden className="mt-0.5 size-5 flex-none text-brand" strokeWidth={1.8} />
        <p>
          <span className="font-medium">
            {way.minutes} min, {way.metres >= 1000 ? `${(way.metres / 1000).toFixed(1)} km` : `${way.metres} m`}
          </span>
          <span className="block text-sm text-muted">
            From {hall}
            {way.by.length > 0 && ` by ${way.by.slice(0, 3).join(", then ")}`}
          </span>
        </p>
      </div>
      <dl>
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {pro && (
        <div className="mt-4 flex gap-2">
          <Link href={`/pros/${id}`} className={cn(MAIN, "flex-1")}>
            Ask {pro.name.split(" ")[0]}
          </Link>
          <button type="button" aria-pressed={saved} aria-label={`Save ${title}`} onClick={() => toggleSaved(id)} className={cn(SECOND, "size-11 px-0!")}>
            <Heart aria-hidden className={cn("size-4.5 text-brand", saved && "fill-current")} />
          </button>
        </div>
      )}
      {ask && (
        <div className="mt-4">
          <Offer ask={ask} />
        </div>
      )}
      {job && (
        <Link href={`/dashboard/messages?with=${id}`} className={cn(MAIN, "mt-4 w-full")}>
          Message {job.customer}
        </Link>
      )}
    </div>
  );
}

/** A building you tapped: what it looks like, how far it is, and who or what is closest to it. */
function Somewhere({ place, from, pins, fixer, onPick }: { place: Place; from: { name: string; at: Spot }; pins: Omit<Pinned, "way">[]; fixer: boolean; onPick: (id: string | null) => void }) {
  const way = route(from.at, place.at);
  const close = pins
    .filter((p) => p.hot)
    .map((p) => ({ ...p, far: route(place.at, p.at).minutes }))
    .sort((a, b) => a.far - b.far)
    .slice(0, 3);
  return (
    <div className="around-one">
      <PlaceView at={place.at}>
        <button type="button" aria-label="Back to the list" onClick={() => onPick(null)}>
          <X aria-hidden className="size-4.5" />
        </button>
      </PlaceView>
      <h2 className="mt-4 text-2xl leading-snug tracking-tight">{place.name}</h2>
      <p className="text-[15px] text-muted">
        {place.kind}. {place.name === from.name ? "You’re here" : `${way.minutes} min from ${from.name}`}
      </p>
      <h3 className="mt-5 text-[15px]">{fixer ? "Broken closest to here" : "Free, and closest to here"}</h3>
      <ul className="around-list mt-1">
        {close.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => onPick(p.id)}>
              <img alt="" src={`/room/thing-${p.trade}-small.avif`} width={180} height={180} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{p.title}</span>
                <span className="block truncate text-sm text-muted">{p.line}</span>
              </span>
              <span className="shrink-0 self-start text-sm tabular-nums">{p.far} min</span>
            </button>
          </li>
        ))}
      </ul>
      {!fixer && (
        <Link href="/requests/new" className={cn(MAIN, "mt-3 w-full")}>
          Post a job here
        </Link>
      )}
    </div>
  );
}

/** The picture itself: drag it, pinch it, scroll to zoom. Only one layer moves, so nothing is redrawn. */
function Ground({ you, pins, on, place, over, onPick }: { you: { name: string; at: Spot }; pins: Pinned[]; on?: Pinned; place?: Place; over: string | null; onPick: (id: string) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const cam = useRef({ x: 50, y: 50, k: 0 });
  const [close, setClose] = useState(false);
  const moving = useMoving();
  /** The building in the middle of the screen once you've zoomed in. It opens a preview by itself. */
  const [near, setNear] = useState<string | null>(null);
  const act = useRef<{ fly: (to: Partial<typeof cam.current>) => void; zoom: (by: number) => void }>({ fly: () => {}, zoom: () => {} });

  useEffect(() => {
    const [el, w] = [root.current!, world.current!];
    const fingers = new Map<number, [number, number]>();
    let gap = 0;
    // On wide screens the list lies over the left of the map, so "the middle" is further right.
    const inset = () => (matchMedia("(min-width: 64rem)").matches ? 420 : 0);
    const least = () => Math.max(el.clientWidth / W, el.clientHeight / H) * 1.02;
    let rest = 0;
    const settle = () => {
      const c = cam.current;
      if (c.k < 0.95) return setNear(null);
      const far = (p: Place) => Math.hypot(((p.at[0] - c.x) / 100) * W, ((p.at[1] - c.y) / 100) * H) * c.k;
      const best = PLACES.reduce((a, b) => (far(b) < far(a) ? b : a));
      setNear(far(best) < 320 ? best.id : null);
    };
    const look = () => {
      clearTimeout(rest);
      rest = window.setTimeout(settle, 220);
      const c = cam.current;
      c.k = Math.min(MOST, Math.max(least(), c.k));
      const middle = [(el.clientWidth + inset()) / 2, el.clientHeight / 2] as const;
// The edges of the picture never come inside the edges of the map.
      const hold = (at: number, from: number, view: number, size: number) => Math.min(100 - ((view - from) / (size * c.k)) * 100, Math.max((from / (size * c.k)) * 100, at));
      c.x = hold(c.x, middle[0], el.clientWidth, W);
      c.y = hold(c.y, middle[1], el.clientHeight, H);
      w.style.transform = `translate(${middle[0] - (c.x / 100) * W * c.k}px, ${middle[1] - (c.y / 100) * H * c.k}px) scale(${c.k})`;
      w.style.setProperty("--z", String(1 / c.k));
      w.toggleAttribute("data-near", c.k > 0.8);
      if (c.k > 0.85) setClose(true);
    };
    const move = (dx: number, dy: number) => {
      const c = cam.current;
      c.x -= (dx / (W * c.k)) * 100;
      c.y -= (dy / (H * c.k)) * 100;
    };
    /** Zooms about a point on the screen, so what's under your finger stays there. */
    const zoom = (by: number, x: number, y: number) => {
      const c = cam.current;
      const [a, b] = [x - (el.clientWidth + inset()) / 2, y - el.clientHeight / 2];
      const k = Math.min(MOST, Math.max(least(), c.k * by));
      move(-a, -b);
      c.k = k;
      move(a, b);
      look();
    };
    const fly = (to: Partial<typeof cam.current>) => {
      gsap.killTweensOf(cam.current);
      if (matchMedia(MOTION_OK).matches) gsap.to(cam.current, { ...to, duration: 1.1, ease: "power3.inOut", onUpdate: look });
      else {
        Object.assign(cam.current, to);
        look();
      }
    };
    act.current = { fly, zoom: (by) => fly({ k: Math.min(MOST, Math.max(least(), cam.current.k * by)) }) };

    const at = (e: PointerEvent | WheelEvent) => {
      const r = el.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as [number, number];
    };
    const spread = () => {
      const [a, b] = [...fingers.values()];
      return a && b ? { gap: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 } : null;
    };
    let start: [number, number] = [0, 0];
    let held = false;
    let last = { t: 0, x: 0, y: 0 };
    const grab = () => {
      held = true;
      for (const id of fingers.keys()) el.setPointerCapture(id);
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      gsap.killTweensOf(cam.current);
      if (!fingers.size) start = at(e);
      fingers.set(e.pointerId, at(e));
      // A finger may land on a pin. It's still a tap until it moves or a second finger joins.
      if (fingers.size > 1) grab();
      gap = spread()?.gap ?? 0;
    };
    const drag = (e: PointerEvent) => {
      const was = fingers.get(e.pointerId);
      if (!was) return;
      const is = at(e);
      if (!held) {
        if (Math.hypot(is[0] - start[0], is[1] - start[1]) < 6) return;
        grab();
      }
      fingers.set(e.pointerId, is);
      const two = spread();
      move((is[0] - was[0]) / fingers.size, (is[1] - was[1]) / fingers.size);
      if (two && gap) zoom(two.gap / gap, two.x, two.y);
      gap = two?.gap ?? 0;
      look();
    };
    const up = (e: PointerEvent) => {
      const tapped = fingers.delete(e.pointerId) && !held && e.type === "pointerup" && e.pointerType === "touch";
      gap = spread()?.gap ?? 0;
      if (!fingers.size) held = false;
      if (!tapped || (e.target as Element).closest("button, a")) return;
      // Two quick taps zoom in where you tapped.
      const [x, y] = at(e);
      if (e.timeStamp - last.t < 320 && Math.hypot(x - last.x, y - last.y) < 30) {
        const from = { k: cam.current.k };
        const to = Math.min(MOST, from.k * 1.8);
        if (matchMedia(MOTION_OK).matches) gsap.to(from, { k: to, duration: 0.45, ease: "power2.out", onUpdate: () => zoom(from.k / cam.current.k, x, y) });
        else zoom(to / from.k, x, y);
        last = { t: 0, x: 0, y: 0 };
      } else last = { t: e.timeStamp, x, y };
    };
    // Safari on a Mac reports a trackpad pinch this way.
    let was = 1;
    const pinch = (e: Event) => {
      e.preventDefault();
      if (fingers.size) return;
      const g = e as Event & { scale: number; clientX: number; clientY: number };
      if (e.type === "gesturechange") {
        const r = el.getBoundingClientRect();
        zoom(g.scale / was, g.clientX - r.left, g.clientY - r.top);
      }
      was = g.scale;
    };
    // A pinch over the list beside the map shouldn't blow up the whole page.
    const page = el.parentElement!;
    const keep = (e: WheelEvent) => e.ctrlKey && e.preventDefault();
    const wheel = (e: WheelEvent) => {
      // On a phone-sized page the wheel scrolls the page, unless it's a pinch.
      if (!inset() && !e.ctrlKey) return;
      e.preventDefault();
      gsap.killTweensOf(cam.current);
      zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), ...at(e));
    };
    const key = (e: KeyboardEvent) => {
      const step = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key];
      if (e.target !== el) return;
      if (step) move(step[0]!, step[1]!);
      else if (e.key === "+" || e.key === "=") return act.current.zoom(1.5);
      else if (e.key === "-") return act.current.zoom(1 / 1.5);
      else return;
      e.preventDefault();
      look();
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", drag);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    page.addEventListener("wheel", keep, { passive: false });
    el.addEventListener("gesturestart", pinch);
    el.addEventListener("gesturechange", pinch);
    el.addEventListener("keydown", key);
    const size = new ResizeObserver(look);
    const c = cam.current;
    if (!c.k) Object.assign(c, { x: 52, y: 52, k: least() * (inset() ? 1.12 : 1.25) });
    size.observe(el);
    return () => {
      gsap.killTweensOf(c);
      clearTimeout(rest);
      size.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", drag);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
      page.removeEventListener("wheel", keep);
      el.removeEventListener("gesturestart", pinch);
      el.removeEventListener("gesturechange", pinch);
      el.removeEventListener("keydown", key);
    };
  }, []);

  // Picking someone shows the whole walk, from you to them.
  const [ax, ay, bx, by] = on ? [...you.at, ...on.at] : [];
  useEffect(() => {
    const el = root.current!;
    if (ax === undefined || ay === undefined || bx === undefined || by === undefined) return;
    const room = [el.clientWidth - (matchMedia("(min-width: 64rem)").matches ? 420 : 0), el.clientHeight];
    const k = Math.min(1.25, (room[0]! * 0.62) / ((Math.abs(ax - bx) / 100) * W + 1), (room[1]! * 0.6) / ((Math.abs(ay - by) / 100) * H + 1));
    act.current.fly({ x: (ax + bx) / 2, y: (ay + by) / 2, k: Math.max(k, Math.max(el.clientWidth / W, el.clientHeight / H) * 1.02) });
  }, [ax, ay, bx, by]);

  const [px, py] = place?.at ?? [];
  useEffect(() => {
    if (px !== undefined && py !== undefined) act.current.fly({ x: px, y: py, k: 1.35 });
  }, [px, py]);

  const line = on && `M${on.way.line.map(([a, b]) => `${Math.round((a / 100) * W)} ${Math.round((b / 100) * H)}`).join("L")}`;
  const streets = useMemo(() => reach(you.at, 15), [you.at]);
  return (
    <div ref={root} className="ground" role="group" aria-label="Map of the campus. Arrow keys move it, plus and minus zoom." tabIndex={0}>
      <div ref={world} className="ground-world" style={{ width: W, height: H }}>
        <picture>
          <source media="(max-width: 699px)" srcSet="/city/campus-small.avif" type="image/avif" />
          <source srcSet="/city/campus.avif" type="image/avif" />
          <img src="/city/campus.webp" alt="" draggable={false} className="size-full max-w-none" />
        </picture>
        {close && map.stops.map((s) => <img key={s.id} alt="" draggable={false} src={`/city/${s.id}.avif`} onLoad={(e) => (e.currentTarget.style.opacity = "1")} className="ground-close" style={{ left: `${s.box[0]}%`, top: `${s.box[1]}%`, width: `${map.close * 100}%` }} />)}
        {/* How far you'd get on foot, street by street. */}
        <svg key={you.name} aria-hidden viewBox={`0 0 ${W} ${H}`} className={cn("ground-reach", on && "dim")}>
          {streets.map((d, i) => d && <path key={i} d={d} data-band={Math.floor(i / 5)} style={{ "--i": i } as React.CSSProperties} />)}
        </svg>
        {on && line && (
          <svg key={on.id} aria-hidden viewBox={`0 0 ${W} ${H}`} className="ground-line">
            <path className="under" d={line} />
            <path pathLength={1} d={line} />
            {moving && (
              <circle r={9}>
                <animateMotion dur={`${Math.max(3, on.way.minutes * 0.7)}s`} repeatCount="indefinite" path={line} />
              </circle>
            )}
          </svg>
        )}
        {PLACES.map((p) => {
          const peek = near === p.id && !on && !place;
          return (
            <button key={p.id} type="button" aria-label={p.name} aria-pressed={p === place} onClick={() => onPick(p.id)} className={cn("ground-place", NAMED.includes(p) && "named", peek && "peek")} style={{ left: `${p.at[0]}%`, top: `${p.at[1]}%` }}>
              <i />
              {p.name !== you.name && <b>{p.name}</b>}
              {peek && (
                <span className="ground-peek">
                  <PlaceView at={p.at} />
                  <span className="block px-1.5 pt-2 text-[15px] leading-tight font-medium">{p.name}</span>
                  <span className="block px-1.5 pb-1 text-[13px] text-muted">
                    {p.kind}. {p.name === you.name ? "You’re here" : `${route(you.at, p.at).minutes} min on foot`}
                  </span>
                </span>
              )}
            </button>
          );
        })}
        <div className="ground-you" style={{ left: `${you.at[0]}%`, top: `${you.at[1]}%` }}>
          <span>You</span>
        </div>
        {pins.map((p) => (
          <button key={p.id} type="button" aria-pressed={p === on} aria-label={`${p.title}, about ${p.way.minutes} minutes on foot`} onClick={() => onPick(p.id)} className={cn("ground-pin", p.hot && "hot", p.id === over && "over", on && p !== on && "back")} style={{ left: `${p.at[0]}%`, top: `${p.at[1]}%`, zIndex: p === on || p.id === over ? 999 : Math.round(p.at[1]) }}>
            <img alt="" draggable={false} src={`/room/thing-${p.trade}-small.avif`} />
            <span>{p.pro ? p.title.split(" ")[0] : (p.ask ?? p.job)!.customer}</span>
          </button>
        ))}
      </div>
      <div className="ground-tools">
        <button type="button" aria-label="Zoom in" onClick={() => act.current.zoom(1.6)}>
          <Plus aria-hidden className="size-5" />
        </button>
        <button type="button" aria-label="Zoom out" onClick={() => act.current.zoom(1 / 1.6)}>
          <Minus aria-hidden className="size-5" />
        </button>
        <button type="button" aria-label="Go to where you are" onClick={() => act.current.fly({ x: you.at[0], y: you.at[1], k: 1 })}>
          <LocateFixed aria-hidden className="size-5" />
        </button>
      </div>
      <p className="ground-key">
        <span className="sr-only">Lit streets show how far you’d get on foot in</span>
        <i data-band="0" /> 5 min <i data-band="1" /> 10 <i data-band="2" /> 15 on foot
      </p>
      <p className="ground-credit">
        Sample people. Map ©{" "}
        <a href="https://www.openstreetmap.org/copyright" className="underline underline-offset-2">
          OpenStreetMap
        </a>{" "}
        contributors
      </p>
    </div>
  );
}
