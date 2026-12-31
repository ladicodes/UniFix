import { Link } from "@/components/link";
import { useRef, useState } from "react";
import { MapPin, Pause, Play } from "lucide-react";
import { PlaceView, shotOf } from "@/components/place-view";
import { PROS, tradeOf, WHEN, type CampusPro } from "@/lib/campus";
import { initials, money } from "@/lib/format";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import landmarks from "@/lib/landmarks.json";
import map from "./city.json";

type Point = number[];
/** Somewhere the camera can go, and who's on their way there. */
interface Stop {
  id: string;
  name: string;
  at: Point;
  shot: number;
  path: Point[];
  who: CampusPro;
  /** What's broken there, for the places on the tour. */
  job?: string;
  kind?: string;
  minutes?: number;
}
/** What each person is on their way to fix. Sample jobs. */
const JOBS: Record<string, string> = {
  "seyi-a": "Cracked Redmi Note 12 screen",
  "blessing-o": "HP laptop that won’t charge",
  "chidi-n": "Light that keeps tripping",
  "kemi-l": "14 shirts to wash and iron",
  "musa-i": "Leaking basin tap",
};
const STOPS: Stop[] = map.stops.map((s, i) => ({ ...s, shot: i, job: JOBS[s.pro]!, who: PROS.find((p) => p.id === s.pro)! }));
const ZOOM = 3.1;
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const between = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * The real campus, drawn from OpenStreetMap by scripts/campus-map. A repairer sets off along the streets, the
 * camera comes down on the place they're going to and opens it, stays a moment, then picks another at random.
 * Tapping any named building goes there and shows who is closest to it.
 * Without motion or script it's a still picture with places to tap.
 */
export function City() {
  const root = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState<Stop>(STOPS[0]!);
  const [playing, setPlaying] = useState(false);
  const act = useRef<{ visit: (stop: Stop) => void; toggle: () => void }>({ visit: () => {}, toggle: () => {} });

  useGSAP(
    (_, contextSafe) => {
      const el = root.current!;
      const world = el.querySelector<HTMLElement>(".city-world")!;
      const [base, line] = [world.querySelector("img")!, world.querySelector("canvas")!];
      const close = [...world.querySelectorAll<HTMLImageElement>(".city-close")];
      const pins = [...el.querySelectorAll<HTMLElement>(".city-pin")];
      const hint = el.querySelector<HTMLElement>(".city-hint")!;
      const [card, dot, floorEl] = [".city-card", ".city-dot", ".city-floor"].map((q) => el.querySelector<HTMLElement>(q)!) as [HTMLElement, HTMLElement, HTMLElement];
      const pen = line.getContext("2d")!;
      const calm = !matchMedia(MOTION_OK).matches;
      // Everything is laid out at the picture's own size and only ever moved and scaled, which the graphics card does
      // by itself. Nothing is redrawn while the camera flies.
      const wide = matchMedia("(min-width: 700px)").matches;
      const W = wide ? map.width : 1920;
      const H = (W * map.height) / map.width;
      const K = 2.1 * (map.width / W);
      world.style.width = `${W}px`;
      world.style.height = `${H}px`;
      close.forEach((img, i) => {
        const [x, y] = map.stops[i]!.box;
        img.style.transform = `translate(${(x! / 100) * W}px, ${(y! / 100) * H}px) scale(${1 / K})`;
      });

      /** `near` is how far down the camera is, `way` how much of the route has been covered. */
      const cam = { near: 0, way: 0, line: 0, card: 0 };
      let stop = STOPS[0]!;
      let frame = { left: 0, top: 0, k: 1 };
      let route: { pts: [number, number][]; run: number[]; total: number; x: number; y: number } | null = null;
      let head: Point = STOPS[0]!.at;
      let tour: gsap.core.Timeline | undefined;
      let held = calm;
      let onScreen = true;
      let gone = false;
      let size = { w: 0, h: 0, rest: 1, floor: 0 };

      const measure = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        size = { w, h, rest: Math.max(w, 1240) / W, floor: floorEl.offsetTop };
        look();
      };

      /** Puts the camera where `cam` says. */
      const look = () => {
        const { w, h, rest, floor } = size;
        if (!w) return;
        const s = stop;
        const small = w < 700;
        const k = rest * Math.pow(ZOOM, cam.near);
        const [px, py] = [(s.at[0]! / 100) * W, (s.at[1]! / 100) * H];
        const x = between((w - W * rest) / 2 + px * rest, w * (small ? 0.5 : 0.36), cam.near) - px * k;
        const y = between(h - H * rest + py * rest, floor + (h - floor) * (small ? 0.24 : 0.46), cam.near) - py * k;
        const left = Math.min(0, Math.max(w - W * k, x));
        const top = Math.max(h - H * k, y);
        frame = { left, top, k };
        world.style.transform = `translate(${left}px, ${top}px) scale(${k})`;
        const put = (p: Point) => [left + (p[0]! / 100) * W * k, top + (p[1]! / 100) * H * k] as const;

        if (s.shot >= 0) close[s.shot]!.style.opacity = String(smooth(0.25, 0.7, cam.near));
        line.style.opacity = dot.style.opacity = String(cam.line);
        dot.style.transform = `translate(${put(head)[0]}px, ${put(head)[1]}px) scale(${0.8 + cam.near * 0.35})`;
        pins.forEach((pin, i) => {
          const [a, b] = put(STOPS[i]!.at);
          // Up close only the place being visited matters.
          const shown = b < floor - 30 ? 0 : STOPS[i] === stop ? 1 : 1 - smooth(0.02, 0.2, cam.near);
          pin.style.visibility = shown < 0.05 ? "hidden" : "visible";
          if (shown < 0.05) return;
          pin.style.opacity = String(shown);
          pin.style.transform = `translate(${a}px, ${b}px)`;
        });
        const [a, b] = put(s.at);
        const rise = (1 - cam.card) * 26;
        const tall = 372;
        card.style.transform = small ? `translateY(${rise}px)` : `translate(${a + 74}px, ${Math.max(0, Math.min(b - floor - 150, Math.min(h, innerHeight) - floor - tall - 16)) + rise}px)`;
        card.style.opacity = String(cam.card);
        card.style.visibility = cam.card < 0.02 ? "hidden" : "visible";
      };

      /** The route is drawn before the camera moves, on a canvas no bigger than it needs to be. */
      const SHARP = 1.5;
      const plan = () => {
        const pts = stop.path.map(([x, y]) => [(x! / 100) * W, (y! / 100) * H] as [number, number]);
        const run = pts.map((p, i) => (i ? Math.hypot(p[0] - pts[i - 1]![0], p[1] - pts[i - 1]![1]) : 0));
        const [xs, ys] = [pts.map((p) => p[0]), pts.map((p) => p[1])];
        const [x, y] = [Math.min(...xs) - 12, Math.min(...ys) - 12];
        const [w, h] = [Math.max(...xs) - x + 12, Math.max(...ys) - y + 12];
        route = { pts, run, total: run.reduce((a, b) => a + b, 0), x, y };
        Object.assign(line, { width: w * SHARP, height: h * SHARP });
        Object.assign(line.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
      };
      const travel = () => {
        if (!route) return;
        const { pts, run, total, x, y } = route;
        let left = total * cam.way;
        let at = pts[0]!;
        pen.setTransform(SHARP, 0, 0, SHARP, -x * SHARP, -y * SHARP);
        pen.clearRect(x, y, line.width, line.height);
        pen.beginPath();
        pen.moveTo(...at);
        for (let i = 1; i < pts.length && left > 0; i++) {
          const t = Math.min(1, left / (run[i] || 1));
          at = [between(pts[i - 1]![0], pts[i]![0], t), between(pts[i - 1]![1], pts[i]![1], t)];
          pen.lineTo(...at);
          left -= run[i]!;
        }
        head = [(at[0] / W) * 100, (at[1] / H) * 100];
        pen.lineCap = pen.lineJoin = "round";
        const thick = (4.4 * W) / map.width;
        for (const [colour, wideness] of [["#ffffff", thick * 1.9], ["#2f54eb", thick]] as const) {
          pen.strokeStyle = colour;
          pen.lineWidth = wideness;
          pen.stroke();
        }
      };

      const load = (i: number) => {
        const img = close[i];
        if (!img) return Promise.resolve();
        if (!img.src) img.src = `/city/${STOPS[i]!.id}.avif`;
        return img.decode().catch(() => {});
      };
      const pick = () => {
        const others = STOPS.filter((s) => s !== stop);
        return others[Math.floor(Math.random() * others.length)]!;
      };

      const go = contextSafe!((to: Stop, wait: number) => {
        tour?.kill();
        void load(to.shot);
        delete el.dataset.open;
        tour = gsap.timeline({ onUpdate: look, paused: !onScreen });
        if (cam.near > 0.01) tour.to(cam, { card: 0, duration: 0.25 }, 0).to(cam, { near: 0, line: 0, duration: 1.8, ease: "power2.inOut" }, 0.1);
        tour
          .call(() => {
            close.forEach((img) => (img.style.opacity = "0"));
            stop = to;
            cam.way = 0;
            cam.line = 1;
            plan();
            travel();
            setNow(to);
          })
          .to(cam, { way: 1, duration: 1.7, ease: "power1.inOut", onUpdate: travel }, `+=${wait}`)
          .to(cam, { near: 1, duration: 2.6, ease: "power2.inOut" }, ">-0.05")
          // The place opens as the camera comes in, as if it had been tapped.
          .call(() => void (el.dataset.open = ""), [], "-=1.1")
          .to(cam, { card: 1, duration: 0.6, ease: "power3.out" }, "-=1")
          .call(() => void (held || go(pick(), 0.5)), [], "+=4.6");
      });

      const visit = (to: Stop) => {
        if (calm) {
          close.forEach((img) => (img.style.opacity = "0"));
          stop = to;
          Object.assign(cam, { near: 1, way: 1, line: 1, card: 1 });
          void load(to.shot);
          plan();
          travel();
          setNow(to);
          el.dataset.open = "";
          look();
          return;
        }
        // Choosing a place means wanting to look at it, so the tour stops there.
        held = true;
        setPlaying(false);
        go(to, 0);
      };

      // Every named building can be tapped. The nearest one to the pointer lights up first.
      const nearest = (e: MouseEvent, within: number) => {
        const r = el.getBoundingClientRect();
        const [x, y] = [e.clientX - r.left, e.clientY - r.top];
        const all = [...STOPS, ...landmarks].map((p) => {
          const [a, b] = [frame.left + (p.at[0]! / 100) * W * frame.k, frame.top + (p.at[1]! / 100) * H * frame.k];
          return { p, a, b, far: Math.hypot(a - x, b - y) };
        });
        const best = all.reduce((m, p) => (p.far < m.far ? p : m));
        return best.far < within && best.b > size.floor - 60 ? best : null;
      };
      const free = (e: Event) => (e.target as Element).closest(".city-card, button, a") === null;
      const hover = (e: PointerEvent) => {
        const on = e.pointerType === "mouse" && free(e) && nearest(e, 70);
        hint.style.opacity = on ? "1" : "0";
        el.style.cursor = on ? "pointer" : "";
        if (!on) return;
        hint.style.transform = `translate(${on.a}px, ${on.b}px)`;
        hint.lastElementChild!.textContent = on.p.name;
      };
      const tap = async (e: MouseEvent) => {
        const on = free(e) && nearest(e, 110)?.p;
        if (!on) return;
        hint.style.opacity = "0";
        const known = STOPS.find((s) => s.id === on.id);
        if (known) return visit(known);
        // The streets are only fetched once someone taps a building.
        const { route, spotOf } = await import("@/lib/places");
        if (gone) return;
        const at = on.at as [number, number];
        const [first] = PROS.filter((p) => spotOf(p) && p.availability === "now")
          .map((who) => ({ who, way: route(spotOf(who)!, at) }))
          .sort((a, b) => a.way.metres - b.way.metres);
        visit({ ...(on as (typeof landmarks)[number]), shot: shotOf(at), path: first!.way.line, who: first!.who, minutes: first!.way.minutes });
      };
      el.addEventListener("pointermove", hover, { passive: true });
      el.addEventListener("click", tap);
      const toggle = () => {
        held = !held;
        setPlaying(!held);
        if (held) tour?.pause();
        else if (tour && tour.progress() < 1) tour.play();
        else go(pick(), 0);
      };
      act.current = { visit, toggle };

      const resize = new ResizeObserver(measure);
      resize.observe(el);
      const watch = new IntersectionObserver(([e]) => {
        onScreen = e!.isIntersecting;
        el.toggleAttribute("data-off", !onScreen);
        if (!onScreen) tour?.pause();
        else if (!held || (tour && tour.progress() < 1)) tour?.play();
      });
      watch.observe(el);

      base.decode().then(
        () => {
          if (gone) return;
          measure();
          el.dataset.live = "";
          if (calm) return;
          setPlaying(true);
          go(pick(), 0.9);
        },
        () => {},
      );
      return () => {
        gone = true;
        tour?.kill();
        el.removeEventListener("pointermove", hover);
        el.removeEventListener("click", tap);
        resize.disconnect();
        watch.disconnect();
      };
    },
    { scope: root },
  );

  const s = now;
  return (
    <div ref={root} className="city">
      <Picture className="city-still-img" eager />
      <div aria-hidden className="city-world">
        <Picture eager />
        {STOPS.map((p) => (
          <img key={p.id} alt="" className="city-close" width={Math.round(map.width * map.close * 2.1)} height={Math.round(map.height * map.close * 2.1)} />
        ))}
        {landmarks.map((p) => (
          <i key={p.id} className="city-spot" style={{ left: `${p.at[0]}%`, top: `${p.at[1]}%` }} />
        ))}
        <canvas />
      </div>
      <div aria-hidden className="city-sky">
        <i className="clouds" />
        <i className="clouds far" />
      </div>
      <span aria-hidden className="city-dot" />
      <span aria-hidden className="city-hint">
        <i />
        <b />
      </span>
      <div className="city-floor">
        <div className="city-card">
          <PlaceView at={s.at}>
            <img key={s.id} alt="" src={`/room/thing-${s.who.trade}${s.job ? "" : "-fixed"}.avif`} width={720} height={720} className="place-thing" />
            <p className="place-name">
              <MapPin aria-hidden className="size-4" strokeWidth={2} />
              {s.name}
            </p>
          </PlaceView>
          <p className="mt-3 px-1.5 text-xl leading-tight font-medium tracking-[-0.03em]">{s.job ?? `${s.who.name.split(" ")[0]} is closest, ${s.minutes} min away`}</p>
          <p className="mt-0.5 px-1.5 text-sm text-muted">{s.job ? `${s.who.name.split(" ")[0]} is on the way` : `${s.kind}. ${WHEN[s.who.availability]}`}</p>
          <Link href={`/pros/${s.who.id}`} className="mt-3 flex items-center gap-3 rounded-2xl bg-ground p-2.5 pr-4 transition-colors hover:bg-[#e0e6f3]">
            <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-xs text-white">
              {initials(s.who.name)}
            </span>
            <span className="grid min-w-0 flex-1 text-sm leading-snug">
              <span className="truncate font-medium">{s.who.name}</span>
              <span className="truncate text-muted">{tradeOf(s.who.trade).label}</span>
            </span>
            <span className="text-right text-sm leading-snug">
              <span className="block text-muted">from</span>
              <span className="font-medium">{money(s.who.startingPrice, "NGN")}</span>
            </span>
          </Link>
        </div>
      </div>
      <ul aria-label="Places on the map">
        {STOPS.map((p) => (
          <li key={p.id} className="city-pin" style={{ left: 0, top: 0 }}>
            <button type="button" onClick={() => act.current.visit(p)} aria-pressed={now === p}>
              <span aria-hidden className="dot" />
              <span className="name">{p.name}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="city-foot">
        <button type="button" className="city-play" onClick={() => act.current.toggle()} aria-label={playing ? "Pause the map" : "Play the map"}>
          {playing ? <Pause aria-hidden className="size-4" fill="currentColor" strokeWidth={0} /> : <Play aria-hidden className="size-4" fill="currentColor" strokeWidth={0} />}
        </button>
        <p>
          Sample jobs. Map ©{" "}
          <a href="https://www.openstreetmap.org/copyright" className="underline underline-offset-2">
            OpenStreetMap
          </a>{" "}
          contributors
        </p>
      </div>
    </div>
  );
}

const Picture = ({ className, eager }: { className?: string; eager?: boolean }) => (
  <picture>
    <source media="(max-width: 699px)" srcSet="/city/campus-small.avif" type="image/avif" />
    <source srcSet="/city/campus.avif" type="image/avif" />
    <img src="/city/campus.webp" alt="" className={className} width={map.width} height={map.height} loading={eager ? undefined : "lazy"} />
  </picture>
);

/** The same view as a still, for behind forms and the closing words. */
export const CityStill = ({ className = "" }: { className?: string }) => (
  <div aria-hidden className={`city-still ${className}`}>
    <Picture />
  </div>
);
