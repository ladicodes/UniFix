import { Link } from "@/components/link";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BadgeCheck, Check, ChevronLeft, Lock, Star } from "lucide-react";
import { ProRow } from "@/components/home/pro-row";
import { Head } from "@/components/home/ticket";
import { Footer } from "@/components/footer";
import { EXPO } from "@/components/motion";
import { CAMPUSES, PROS, tradeOf, WHEN } from "@/lib/campus";
import { cn, initials, money } from "@/lib/format";
import { proOf, workOf, type Work } from "@/lib/records";

/** Someone's page. You pick what's broken, and the price, the reviews and the question all narrow to that repair. */
export function ProPage({ id }: { id: string }) {
  const pro = proOf(id)!;
  const works = workOf(pro);
  const [at, setAt] = useState(0);
  const work = works[at];
  const first = pro.name.split(" ")[0];
  const trade = tradeOf(pro.trade);
  const places = CAMPUSES.filter((c) => pro.campuses.some((s) => s === c.slug)).map((c) => c.shortName);
  const others = PROS.filter((p) => p.id !== id && p.trade === pro.trade && p.campuses.some((c) => pro.campuses.includes(c))).slice(0, 3);

  return (
    <>
    <main className="min-h-svh bg-white px-5 pt-24 pb-24 md:px-8 md:pt-28 md:pb-24 2xl:px-12">
      <Link href="/#repairers" className="-ml-1 inline-flex min-h-11 items-center gap-1 text-muted hover:text-ink">
        <ChevronLeft aria-hidden className="size-5" /> Repairers
      </Link>

      <header className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-5 md:mt-4 md:gap-x-8">
        <span aria-hidden className="grid size-20 place-items-center rounded-full bg-ink text-3xl text-white md:row-span-2 md:size-28 md:text-4xl">
          {initials(pro.name)}
        </span>
        <h1 className="text-[clamp(1.75rem,2.8vw,2.5rem)] leading-[1.08] tracking-[-0.04em] md:self-end">{pro.name}</h1>
        <div className="col-span-2 text-lg leading-relaxed md:col-span-1 md:self-start md:text-xl md:leading-relaxed">
          <p>
            {trade.one[0].toUpperCase() + trade.one.slice(1)} in {pro.area}, for {new Intl.ListFormat("en").format(places)}.{" "}
            <span className={pro.availability === "now" ? "text-brand" : undefined}>{WHEN[pro.availability]}</span>, usually replies in {pro.responseMinutes} minutes.
          </p>
          <p className="text-muted">
            {pro.verified ? (
              <>
                <BadgeCheck aria-hidden className="mr-1 inline size-6 -translate-y-px fill-brand text-white" />
                ID checked.
              </>
            ) : (
              "ID not checked yet."
            )}{" "}
            Last job: {pro.lastJob[0].toLowerCase() + pro.lastJob.slice(1)}.
          </p>
        </div>
      </header>

      <section aria-labelledby="record" className="mt-12 md:mt-20">
        <h2 id="record" className="text-2xl tracking-tight md:text-3xl">
          What do you need fixed?
        </h2>
        <p className="mt-1 text-lg text-muted">The bigger the block, the more of these {first} has done.</p>
        {/* Room is shared out by number of jobs: side by side on wide screens, stacked on phones. */}
        <div className="mt-5 flex h-[30rem] flex-col gap-2 md:h-72 md:flex-row lg:h-80">
          {works.map((w, i) => (
            <button
              key={w.name}
              type="button"
              aria-pressed={i === at}
              onClick={() => setAt(i)}
              style={{ flexGrow: w.jobs }}
              className={cn(
                "group relative flex min-h-19 basis-0 items-center justify-between gap-3 rounded-[1.75rem] bg-ground px-4 text-left transition-colors duration-300 md:min-w-36 md:flex-col md:items-start md:p-5",
                i === at && "text-white",
              )}
            >
              {i === at && <motion.span layoutId="work" aria-hidden style={{ borderRadius: 28 }} transition={{ duration: 0.6, ease: EXPO }} className="absolute inset-0 bg-brand" />}
              <span className={cn("relative leading-tight tracking-tight decoration-brand decoration-2 underline-offset-4", i !== at && "group-hover:underline", i ? "text-xl md:text-2xl" : "text-3xl md:text-5xl")}>
                {w.name}
              </span>
              <span className="relative shrink-0 text-right md:text-left">
                <span className={cn("block leading-none tracking-[-0.045em] tabular-nums", i ? "text-3xl md:text-4xl" : "text-6xl md:text-8xl")}>{w.jobs}</span>
                <span className={cn("mt-1 block", i !== at && "text-muted")}>{w.jobs === 1 ? "job" : "jobs"}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <div className="mt-10 grid gap-x-14 gap-y-12 md:mt-14 lg:grid-cols-[minmax(0,1.35fr)_minmax(22rem,1fr)]">
        <Ask key={id} name={pro.name} first={first} minutes={pro.responseMinutes} work={work} />

        <section aria-labelledby="reviews" className="min-w-0 lg:col-start-1 lg:row-start-1">
          <h2 id="reviews" aria-live="polite" className="text-2xl tracking-tight md:text-3xl">
            {work.name}: rated {work.rating.toFixed(1)} by {work.jobs} people
          </h2>
          <AnimatePresence mode="wait" initial={false}>
            <motion.ul key={work.name} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.3 }} className="mt-5 border-b border-line">
              {work.reviews.map((r) => (
                <li key={r.item} className="border-t border-line py-6">
                  <p className="text-xl leading-snug tracking-tight text-pretty md:text-2xl md:leading-snug">{r.text}</p>
                  <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
                    <span role="img" aria-label={`${r.stars} out of 5`} className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} aria-hidden className={cn("size-4", n <= r.stars ? "fill-ink text-ink" : "text-muted/60")} />
                      ))}
                    </span>
                    <span>
                      <span className="text-ink">{r.by}</span>, {r.item}. {r.when}
                    </span>
                  </p>
                </li>
              ))}
            </motion.ul>
          </AnimatePresence>
          <p className="mt-4 text-muted">
            Showing the latest {work.reviews.length}. Only people who paid through UniFix can leave a review.
          </p>
        </section>
      </div>

      {others.length > 0 && (
        <section aria-labelledby="others" className="mt-20 md:mt-28">
          <h2 id="others" className="text-2xl tracking-tight md:text-3xl">
            Other {trade.people} nearby
          </h2>
          <ul className="mt-5 grid gap-2.5">
            {others.map((p) => (
              <li key={p.id}>
                <ProRow pro={p} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
    <Footer />
    </>
  );
}

/** Your half of a new ticket. What you've written stays when you switch to another kind of repair. */
function Ask({ name, first, minutes, work }: { name: string; first: string; minutes: number; work: Work }) {
  const [text, setText] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const change = () => {
    setSent(null);
    requestAnimationFrame(() => box.current?.focus());
  };

  return (
    <section aria-label={`Ask ${first} for a price`} className="self-start overflow-hidden rounded-[2.25rem] bg-ground lg:sticky lg:top-28 lg:col-start-2 lg:row-start-1">
      <Head name={sent ? "Your question" : `About ${work.about}`} whose="Your half" />
      {sent ? (
        <div className="p-5 md:p-6">
          <p role="status" className="flex items-center gap-2 text-2xl tracking-tight">
            <span aria-hidden className="grid size-8 place-items-center rounded-full bg-brand text-white">
              <Check className="size-4" />
            </span>
            Ready for {first}
          </p>
          <p className="mt-4 text-lg leading-relaxed break-words">{sent}</p>
          <p className="mt-4 leading-relaxed text-muted">This is a preview, so {name} hasn’t received it. In the real app, the price arrives in your chat, usually within {minutes} minutes.</p>
          <button type="button" autoFocus onClick={change} className="mt-5 h-14 w-full rounded-full border border-muted/50 text-lg hover:border-ink">
            Change it
          </button>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) return setSent(text.trim());
            setMissing(true);
            box.current?.focus();
          }}
          className="p-5 md:p-6"
        >
          <p className="text-muted">Usually costs</p>
          <p className="mt-1 text-4xl leading-none tracking-[-0.04em] tabular-nums">
            {money(work.low, "NGN")} to {money(work.high, "NGN")}
          </p>
          <label className="mt-6 block">
            <span className="text-lg">What’s wrong with it?</span>
            <textarea
              ref={box}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setMissing(false);
              }}
              rows={4}
              maxLength={400}
              aria-invalid={missing}
              aria-describedby={missing ? "ask-missing" : undefined}
              placeholder={work.hint}
              className={cn("mt-2 block w-full resize-none rounded-2xl border bg-white p-4 text-lg leading-relaxed placeholder:text-muted", missing ? "border-2 border-ink" : "border-muted/50")}
            />
          </label>
          {missing && (
            <p id="ask-missing" className="mt-2">
              Say what’s wrong first, so {first} can give you a price.
            </p>
          )}
          <button className="mt-4 h-14 w-full rounded-full bg-btn px-4 text-lg font-medium text-white hover:bg-btn-hover">Ask {first} for a price</button>
          <p className="mt-4 flex gap-2.5 leading-relaxed text-muted">
            <Lock aria-hidden className="mt-1 size-4 shrink-0 text-brand" />
            Asking is free. If you accept the price, you pay UniFix, and we hold it until the job is done.
          </p>
        </form>
      )}
    </section>
  );
}
