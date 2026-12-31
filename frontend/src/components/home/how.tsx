import { Link } from "@/components/link";
import { useRef, useState } from "react";
import { BadgeCheck } from "lucide-react";
import { MarkPaths } from "@/components/logo";
import { Arrow } from "@/components/pill";
import { cn, money } from "@/lib/format";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import type { Scene, Trip } from "./trip-scene";

const STEPS = [
  { title: "Seyi says ₦12,000.", text: "One price for the screen and the labour. Nothing starts until you accept it." },
  { title: "You accept, and it’s sealed.", text: "The money leaves you but doesn’t reach Seyi. Neither of you can take it alone." },
  { title: "Seyi fixes the screen.", text: "You get a message and a photo when it’s finished. The money hasn’t moved." },
  { title: "You check it, then release.", text: "Not happy? Report it within 72 hours and the money stays put." },
];
/** When each step's words take over, and when the money changes hands, in seconds along the scrubbed timeline. */
const TURNS = [0, 1.3, 4.1, 5.4];
const HELD = 2.2;
const PAID = 7.4;
const LENGTH = 9;
const PLACES = [
  { name: "You", face: "You" },
  { name: "Held safely", face: "mark" },
  { name: "Seyi", face: "SA" },
];

/** One repair's money, from you to Seyi, acted out by real things on a desk. It runs with the page's scroll. */
export function How() {
  const root = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const [holder, setHolder] = useState(0);
  const [live, setLive] = useState(false);

  useGSAP(
    () => {
      const el = root.current!;
      const pin = el.querySelector<HTMLElement>(".trip-pin")!;
      const mid = el.querySelector<HTMLElement>(".trip-mid")!;
      const host = pin.querySelector("canvas")!;
      const mm = gsap.matchMedia();
      mm.add({ moves: MOTION_OK, still: "(prefers-reduced-motion: reduce)" }, (c) => {
        const still = c.conditions!.still;
        let scene: Scene | undefined;
        let gone = false;
        let seen = false;
        const wide = () => innerWidth >= 1024;
        const unit = () => (wide() ? Math.min(innerWidth / 14, pin.clientHeight * 0.112) : Math.min(innerWidth / 5.7, pin.clientHeight * 0.098));
        // How far out the slip starts and ends. On a phone it leans in over the envelope's edge.
        const side = () => Math.max(0.95, pin.clientWidth / unit() / 2 - (wide() ? 2.15 : 1.62));
        const out = () => (wide() ? 0.1 : 1.75);
        const s: Trip = { x: 0, y: 2.25, z: 0, turn: 0, curl: 0, full: 0, shut: 0, wax: 0, press: 0, broke: 0, stamp: 0, inked: 0 };

        const draw = () => {
          if (seen) scene?.draw(s);
        };
        const fit = () => {
          if (!scene) return;
          const [a, b] = [pin.getBoundingClientRect(), mid.getBoundingClientRect()];
          scene.size(a.width, a.height, b.left - a.left, b.top - a.top, unit());
          scene.draw(s);
        };

        if (!still) {
          const tl = gsap.timeline({
            defaults: { ease: "none" },
            onUpdate: draw,
            scrollTrigger: {
              trigger: el,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.7,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const t = self.progress * LENGTH;
                setStep(TURNS.findLastIndex((x) => t >= x));
                setHolder(t < HELD ? 0 : t < PAID ? 1 : 2);
              },
            },
          });
          // Out of your hand and across the desk
          tl.fromTo(s, { x: () => -side(), y: out, turn: 0.13, curl: 0.3 }, { x: -0.1, duration: 1.4, ease: "sine.inOut" }, 0.5)
            .to(s, { keyframes: { y: [out(), 1.15, 2.25], turn: [0.13, -0.1, 0], curl: [0.3, 1, 0.1], z: [0, 1.1, 0.02] }, duration: 1.4 }, 0.5)
            .fromTo(".trip-fill", { scaleX: 0.02 }, { scaleX: 0.5, duration: 1.4, ease: "sine.inOut" }, 0.5)
            // Into the envelope, which fills out around it
            .to(s, { x: 0, y: -0.12, curl: 0, z: 0, duration: 0.7, ease: "power2.inOut" }, 1.95)
            .to(s, { full: 1, duration: 0.45, ease: "sine.out" }, 2.2)
            .to(s, { shut: 1, duration: 0.7, ease: "power1.inOut" }, 2.65)
            // Wax, then the press
            .to(s, { wax: 0.72, duration: 0.35, ease: "power2.out" }, 3.3)
            .to(s, { press: 1, duration: 0.4, ease: "power2.in" }, 3.35)
            .to(s, { wax: 1, duration: 0.08 }, 3.72)
            .to(s, { press: 0, duration: 0.5, ease: "power2.inOut" }, 3.95)
            // Seyi's message
            .fromTo(".trip-news", { autoAlpha: 0, y: 46, scale: 0.9, rotation: -3 }, { autoAlpha: 1, y: 0, scale: 1, rotation: 2, duration: 0.45, ease: "back.out(1.5)" }, 4.3)
            .to(".trip-news", { autoAlpha: 0, y: -26, duration: 0.3 }, 5.3)
            // You release: the wax snaps and the flap opens
            .to(s, { broke: 1, duration: 0.14, ease: "power3.out" }, 5.5)
            .to(s, { shut: 0, duration: 0.75, ease: "power1.inOut" }, 5.72)
            .to(s, { y: 2.25, duration: 0.7, ease: "power2.inOut" }, 6.2)
            .to(s, { full: 0, duration: 0.45 }, 6.3)
            .to(s, { x: side, duration: 1, ease: "sine.inOut" }, 6.9)
            .to(s, { keyframes: { y: [2.25, 1.15, out()], turn: [0, 0.12, -0.09], curl: [0, 1, 0.12], z: [0, 1.1, 0] }, duration: 1 }, 6.9)
            .to(".trip-fill", { scaleX: 1, duration: 1, ease: "sine.inOut" }, 6.9)
            // And it's stamped
            .to(s, { stamp: 1, duration: 0.35, ease: "power2.in" }, 7.85)
            .set(s, { inked: 1 }, 8.22)
            .to(s, { stamp: 0, duration: 0.45, ease: "power2.inOut" }, 8.32)
            .to(s, { curl: 0.35, duration: 0.3 }, 8.5)
            .to({}, { duration: LENGTH - 8.8 }, 8.8);
        } else Object.assign(s, { y: -0.12, full: 1, shut: 1, wax: 1 });

        // The desk leans a little towards the pointer.
        const lean = { x: 0, y: 0 };
        const move = (k: "x" | "y") => gsap.quickTo(lean, k, { duration: 0.8, ease: "power2.out", onUpdate: () => (scene && Object.assign(scene.lean, lean), draw()) });
        const [toX, toY] = [move("x"), move("y")];
        const follow = (e: PointerEvent) => {
          if (e.pointerType !== "mouse") return;
          toX((e.clientX / innerWidth) * 2 - 1);
          toY((e.clientY / innerHeight) * 2 - 1);
        };
        if (!still) pin.addEventListener("pointermove", follow);

        // The 3D code comes down only when someone is getting close.
        const near = new IntersectionObserver(
          async ([e]) => {
            if (!e!.isIntersecting) return;
            near.disconnect();
            try {
              const [{ build }] = await Promise.all([import("./trip-scene"), document.fonts.ready]);
              if (gone) return;
              scene = build(host, getComputedStyle(document.body).fontFamily);
              fit();
              setLive(true);
            } catch {
              // No WebGL: the still picture stays.
            }
          },
          { rootMargin: "120% 0px" },
        );
        near.observe(el);
        const watch = new IntersectionObserver(([e]) => {
          seen = e!.isIntersecting;
          draw();
        });
        watch.observe(el);
        const resize = new ResizeObserver(fit);
        resize.observe(pin);
        return () => {
          gone = true;
          [near, watch, resize].forEach((o) => o.disconnect());
          pin.removeEventListener("pointermove", follow);
          scene?.end();
          setLive(false);
        };
      });
    },
    { scope: root },
  );

  return (
    <section className="trip" id="how" ref={root}>
      <div className="trip-pin">
        <canvas aria-hidden className={cn(!live && "opacity-0")} />
        <h2 className="relative max-w-[12em]">Follow ₦12,000 through a repair.</h2>
        <div className="trip-scene" aria-hidden>
          <span className="trip-mid" />
          <div className="trip-news">
            <p className="flex items-center gap-2 text-[13px]">
              <span className="grid size-7 place-items-center rounded-full bg-ink text-[10px] font-medium text-white">SA</span>
              <span className="font-medium">Seyi</span>
              <BadgeCheck className="-ml-1 size-4 fill-brand text-white" />
              <span className="ml-auto text-muted">14:20</span>
            </p>
            <p className="mt-2! text-[15px] leading-snug">Screen’s in and working. Come and check it.</p>
          </div>
        </div>
        <div aria-hidden className="trip-line">
          <span className="trip-fill" />
          {PLACES.map((p, i) => (
            <span key={p.name} className={cn("trip-place", i === holder && "on")}>
              <span className="trip-face">
                {p.face === "mark" ? (
                  <svg viewBox="0 0 48 48" className="size-4.5">
                    <MarkPaths />
                  </svg>
                ) : (
                  p.face
                )}
              </span>
              <span>
                <b>{p.name}</b>
                <small>{money(i === holder ? 12000 : 0, "NGN")}</small>
              </span>
            </span>
          ))}
        </div>
        <ol className="trip-steps">
          {STEPS.map((s, i) => (
            <li key={s.title} className={cn(i === step && "on")}>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              {i === STEPS.length - 1 && (
                <Link className="btn btn-dark mt-4" href="/#repairers">
                  Find a repairer <Arrow />
                </Link>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
