import { Link } from "@/components/link";
import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Plus, X } from "lucide-react";
import { Footer } from "@/components/footer";
import { Arrow } from "@/components/pill";
import { CAMPUSES, findPros, TRADES, tradeOf, WHEN, type CampusSlug } from "@/lib/campus";
import { cn } from "@/lib/format";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { setDraft, setDraftCampus, setFind, useRequests } from "@/lib/requests";
import type { Availability } from "@/lib/types";
import { CityStill } from "./city";
import { Hero } from "./hero";
import { How } from "./how";
import { ProRow } from "./pro-row";
import { Room } from "./room";
import { Tally } from "./tally";
import { WhatIf } from "./what-if";

const SOONEST: Availability[] = ["now", "today", "this-week", "unavailable"];

export function Home() {
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const all = (s: string) => gsap.utils.toArray<HTMLElement>(s, root.current);
        // Each part rises once, as you reach it.
        for (const group of all(".rise")) {
          gsap.from(group.children, { y: 34, autoAlpha: 0, duration: 0.7, ease: "power3.out", stagger: 0.07, clearProps: "all", scrollTrigger: { trigger: group, start: "top 88%", once: true } });
        }
        gsap.from(".finale h2", { scale: 0.76, y: 60, ease: "none", scrollTrigger: { trigger: ".finale", start: "top 90%", end: "center 60%", scrub: 0.6 } });
      });
    },
    { scope: root },
  );

  // Searching makes the list shorter or longer, which moves everything below it.
  useEffect(() => {
    let wait = 0;
    const size = new ResizeObserver(() => {
      clearTimeout(wait);
      wait = window.setTimeout(() => ScrollTrigger.refresh(), 200);
    });
    size.observe(root.current!);
    return () => {
      clearTimeout(wait);
      size.disconnect();
    };
  }, []);

  return (
    <div className="landing" ref={root}>
      <main>
        <Hero
          onFind={(q) => {
            setFind({ q, trade: null });
            document.getElementById("repairers")?.scrollIntoView();
            heading.current?.focus({ preventScroll: true });
          }}
        />
        <How />
        <WhatIf />
        <Room />
        <Directory heading={heading} />
        <Tally />
        <Fixers />
        <Help />
        <Finale />
      </main>
      <Footer />
    </div>
  );
}

const FIELD = "h-11 w-full rounded-full border-0 bg-ground px-4.5 text-base lg:text-[15px] placeholder:text-muted";

function Directory({ heading }: { heading: React.RefObject<HTMLHeadingElement | null> }) {
  const {
    campus,
    find: { q, trade },
  } = useRequests();
  const pros = findPros({ campus, trade, q }).sort((a, b) => SOONEST.indexOf(a.availability) - SOONEST.indexOf(b.availability) || a.responseMinutes - b.responseMinutes);
  const place = CAMPUSES.find((c) => c.slug === campus)!.shortName;
  const words = trade ? tradeOf(trade) : { one: "person", people: "people" };

  return (
    <section id="repairers" className="sec wrap" aria-labelledby="near">
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-7">
        <h2 id="near" ref={heading} tabIndex={-1} className="outline-none">
          <span aria-live="polite">
            {pros.length} {pros.length === 1 ? words.one : words.people}
          </span>{" "}
          at{" "}
          <label className="relative inline-flex items-center gap-[0.12em] whitespace-nowrap text-brand has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-brand">
            <span className="sr-only">Your campus</span>
            <span aria-hidden>{place}</span>
            <ChevronDown aria-hidden className="size-[0.55em]" strokeWidth={2.2} />
            <select value={campus} onChange={(e) => setDraftCampus(e.target.value as CampusSlug)} className="absolute inset-0 w-full bg-white text-base tracking-normal text-ink opacity-0">
              {CAMPUSES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.shortName}, {c.name}
                </option>
              ))}
            </select>
          </label>
        </h2>
        <div className="flex w-full flex-col gap-2.5 sm:flex-row lg:w-auto">
          <label className="relative min-w-0 flex-1 lg:w-80">
            <span className="sr-only">Search for a repair or service</span>
            <input value={q} onChange={(e) => setFind({ q: e.target.value })} placeholder="What’s broken?" enterKeyHint="search" className={cn(FIELD, "pr-12")} />
            {q && (
              <button type="button" aria-label="Clear search" onClick={() => setFind({ q: "" })} className="absolute top-0 right-0 grid size-11 place-items-center rounded-full">
                <X aria-hidden className="size-5" />
              </button>
            )}
          </label>
          <label className="relative flex items-center sm:w-60">
            <span className="sr-only">Kind of work</span>
            <select value={trade ?? ""} onChange={(e) => setFind({ trade: TRADES.find((t) => t.slug === e.target.value)?.slug ?? null })} className={cn(FIELD, "appearance-none pr-12")}>
              <option value="">All kinds of work</option>
              {TRADES.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.label}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute right-5 size-4" />
          </label>
        </div>
      </div>

      {SOONEST.map((when) => {
        const group = pros.filter((p) => p.availability === when);
        if (group.length === 0) return null;
        return (
          <div key={when} className="mt-10 md:mt-14">
            <h3 className="mb-4 flex items-center gap-2.5">
              {when === "now" && <span aria-hidden className="size-2.5 rounded-full bg-brand" />}
              {WHEN[when]}
            </h3>
            <ul className="grid gap-2.5">
              <AnimatePresence initial={false} mode="popLayout">
                {group.map((p) => (
                  <motion.li key={p.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: 0.4 }}>
                    <ProRow pro={p} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </div>
        );
      })}
      {pros.length === 0 && (
        <div className="mt-10 rounded-[2.25rem] bg-ground p-8 md:p-12">
          <p className="max-w-lg text-3xl leading-snug font-medium tracking-[-0.03em]">Nobody at {place} matches that yet. Post it as a job, or try another campus.</p>
          <div className="ctas">
            <Link href="/requests/new" onClick={() => q.trim() && setDraft(q.trim())} className="btn btn-dark">
              Post a job <Arrow />
            </Link>
            <button type="button" onClick={() => setFind({ trade: null, q: "" })} className="btn bg-white! px-6!">
              Clear search
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

const INCOMING = [
  { what: "Redmi Note 12 screen", where: "Jaja Hall", state: "₦12,000 held", ready: true },
  { what: "iPhone 11 battery", where: "Moremi Hall", state: "Waiting for your price", ready: false },
  { what: "Samsung A14 won’t charge", where: "Akoka", state: "Waiting for your price", ready: false },
];
const EXTRAS = [
  { title: "Your price", text: "Parts and labour, set by you for each job." },
  { title: "No chasing", text: "If a customer goes quiet, you’re paid after 72 hours." },
  { title: "Your record", text: "Every finished job adds to the repair you’re known for." },
  { title: "Your hours", text: "Say when you’re free: now, today or this week." },
];

const Fixers = () => (
  <section className="slab" id="fixers">
    <div className="wrap">
      <div className="dev rise mt-0!">
        <div>
          <h2>You fix things? See the money before you start.</h2>
          <p className="lede">The customer pays first and we hold it. When you pick up a screwdriver, you already know it’s there.</p>
          <div className="ctas">
            <Link className="btn bg-brand text-white! hover:bg-brand-deep" href="/join">
              Join as a repairer <Arrow />
            </Link>
          </div>
        </div>
        <div aria-hidden className="rounded-[30px] bg-[#0a0f22] p-3 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)] md:p-4">
          <p className="flex justify-between px-3 pt-2 pb-4 text-[#b9c3e0]">
            Your jobs <span>UNILAG</span>
          </p>
          <ul className="grid gap-2">
            {INCOMING.map((j) => (
              <li key={j.what} className={cn("flex flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-3xl px-5 py-4", j.ready ? "bg-brand" : "bg-[#1a2140]")}>
                <span>
                  <span className="block text-lg leading-snug font-medium tracking-[-0.02em]">{j.what}</span>
                  <span className={j.ready ? "text-white/85" : "text-[#b9c3e0]"}>{j.where}</span>
                </span>
                <span className={j.ready ? "font-medium" : "text-[#b9c3e0]"}>{j.state}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <ul className="extras rise">
        {EXTRAS.map((e) => (
          <li key={e.title}>
            <b>{e.title}</b>
            <p>{e.text}</p>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

const FAQ = [
  { q: "When do I pay?", a: "When you accept a price. The money goes into escrow, which means it’s held between you and the repairer. It’s only paid out once the job is done." },
  { q: "What if it isn’t fixed properly?", a: "Report it within 72 hours of the repairer finishing. The money stays held while the report is settled." },
  { q: "What if I forget to check?", a: "After 72 hours without a report, the repairer is paid. So check the work as soon as you get it back." },
  { q: "Where is the money held?", a: "In an escrow contract on the Stellar network, in USDC, a digital dollar. You see prices in naira, and the rate used is listed under Payment details on each job." },
  { q: "Who can join as a repairer?", a: "Anyone who fixes things around a campus we cover. Profiles say whether that person’s ID has been checked." },
  { q: "Can I use it today?", a: "Not yet. This is a preview, so the people and prices are made up and no money moves." },
];

const Help = () => (
  <section className="sec wrap help" id="help">
    <h2>Questions</h2>
    <div className="faq">
      {FAQ.map((f, i) => (
        <details key={f.q} open={i === 0}>
          <summary>
            {f.q}
            <span>
              <Plus aria-hidden className="size-4" />
            </span>
          </summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  </section>
);

const Finale = () => (
  <section className="finale" id="post">
    <CityStill />
    <h2>Something broke? Say so.</h2>
    <p>Describe it once. People who fix that near you can send a price.</p>
    <div className="ctas">
      <Link className="btn btn-dark" href="/requests/new">
        Post a job <Arrow />
      </Link>
      <a className="btn btn-glass" href="#repairers">
        Find someone yourself
      </a>
    </div>
  </section>
);
