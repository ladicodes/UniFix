import { Link } from "@/components/link";
import { useState } from "react";
import { Check, ChevronDown, ChevronLeft } from "lucide-react";
import { motion } from "motion/react";
import { EXPO } from "@/components/motion";
import { cn, money, rateLabel, RATES, toUsdc, usdc } from "@/lib/format";
import { firstName, isHeld, nextUp, totalOf, updateJob, useJobs, type Job, type Stage } from "@/lib/jobs";
import { Chat } from "./chat";

const PROBLEMS = ["It isn’t fixed", "Something else is damaged", "It’s late", "I haven’t got it back"];
const MAIN = "h-14 w-full rounded-full bg-btn px-3 text-base whitespace-nowrap sm:text-lg font-medium text-white hover:bg-btn-hover";
const SECOND = "h-11 w-full rounded-full px-6 text-[15px] hover:border-ink md:h-14 md:border md:border-muted/50 md:bg-white";

export function JobPage({ id }: { id: string }) {
  const job = useJobs().find((j) => j.id === id)!;
  const [tab, setTab] = useState<"job" | "chat">("job");
  const [open, setOpen] = useState<"release" | "report" | null>(null);
  const name = firstName(job);
  const go = (stage: Stage) => {
    updateJob(id, (j) => ({ stage, before: stage === "reported" ? j.stage : undefined }));
    setOpen(null);
  };
  const accept = () => {
    go("working");
    setTab("job");
  };
  const message = () => {
    setTab("chat");
    requestAnimationFrame(() => document.getElementById("message")?.focus());
  };

  return (
    <main className="job min-h-svh bg-ground px-3 pt-18 pb-10 md:px-8 lg:pt-6 2xl:px-12">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-2 md:px-0">
        <Link href="/dashboard" className="-ml-1 inline-flex min-h-11 items-center gap-1 text-muted hover:text-ink">
          <ChevronLeft aria-hidden className="size-5" /> My jobs
        </Link>
        <h1 className="w-full text-2xl leading-tight tracking-tight sm:w-auto md:text-3xl">{job.what}</h1>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-1 rounded-2xl bg-white p-1 lg:hidden">
        {(["job", "chat"] as const).map((t) => (
          <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={cn("h-11 rounded-xl text-lg", tab === t ? "bg-ink text-white" : "text-muted")}>
            {t === "job" ? "Job" : "Chat"}
          </button>
        ))}
      </div>

      <div className="mt-3 grid gap-4 md:mt-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-5">
        <div className={cn("min-w-0 space-y-4 lg:block lg:space-y-5", tab !== "job" && "hidden")}>
          <Purse job={job} />

          <div className="grid gap-x-12 gap-y-8 rounded-[2.25rem] bg-white p-5 md:p-8 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] xl:grid-rows-[1fr_auto]">
            <div className="min-w-0">
              <h2 aria-live="polite" className="text-2xl leading-snug tracking-[-0.02em] text-balance md:text-3xl">
                {nextUp(job)}
              </h2>
              {job.stage === "finished" && (
                <p className="mt-3 max-w-prose text-lg leading-relaxed text-muted">
                  If you do nothing, {name} is paid on {job.paysOn}. Report a problem before then and the money stays held.
                </p>
              )}
              {job.stage === "working" && (
                <p className="mt-3 max-w-prose text-lg leading-relaxed text-muted">When {name} finishes, you get 72 hours to check the work.</p>
              )}
              {job.stage === "released" && (
                <p className="mt-3 max-w-prose text-lg leading-relaxed text-muted">If something goes wrong now, you can still report it. The money has already gone to {name}.</p>
              )}
              {job.stage === "reported" && (
                <p className="mt-3 max-w-prose text-lg leading-relaxed text-muted">The money stays held until it’s settled. Add photos in the chat if you have them.</p>
              )}
            </div>
            <Timeline job={job} />
            {/* On a phone the buttons stay in reach above the bottom bar until the end of the card. */}
            <div className={cn("space-y-1 bg-white md:space-y-2.5", !open && job.stage !== "released" && "max-md:-mx-5 max-md:-mb-5 max-md:rounded-b-3xl max-md:px-5 max-md:py-2 max-md:[@media(min-height:700px)]:sticky max-md:[@media(min-height:700px)]:bottom-0")}>
                {open === "release" ? (
                  <Confirm
                    title={`Release ${money(totalOf(job), "NGN")} to ${name}? You can’t take it back after this.`}
                    yes="Release the money"
                    onYes={() => go("released")}
                    onNo={() => setOpen(null)}
                  />
                ) : open === "report" ? (
                  <Report onSend={(why) => {
                    updateJob(id, (j) => ({ messages: [...j.messages, { from: "you", at: "Now", text: `Problem reported: ${why}` }] }));
                    if (job.stage === "released") setOpen(null);
                    else go("reported");
                  }} onNo={() => setOpen(null)} />
                ) : (
                  <>
                    {job.stage === "quoted" && (
                      <button type="button" onClick={accept} className={MAIN}>
                        Accept and pay {money(totalOf(job), "NGN")}
                      </button>
                    )}
                    {(job.stage === "working" || job.stage === "reported") && (
                      <button type="button" onClick={message} className={MAIN}>
                        Message {name}
                      </button>
                    )}
                    {job.stage === "finished" && (
                      <button type="button" onClick={() => setOpen("release")} className={MAIN}>
                        It’s fixed. Release the money
                      </button>
                    )}
                    {job.stage === "released" && (
                      <Link href="/requests/new" className={cn(MAIN, "flex items-center justify-center")}>
                        Post another job
                      </Link>
                    )}
                    {job.stage === "reported" ? (
                      <button type="button" onClick={() => go(job.before ?? "working")} className={SECOND}>
                        Withdraw the report
                      </button>
                    ) : (
                      <button type="button" onClick={() => setOpen("report")} className={SECOND}>
                        Report a problem
                      </button>
                    )}
                  </>
                )}
            </div>
          </div>

          <PaymentDetails job={job} />

          <label className="flex flex-wrap items-center gap-x-3 px-2 text-muted">
            Preview only: see this job when it’s
            <select value={job.stage} onChange={(e) => go(e.target.value as Stage)} className="h-11 rounded-lg border border-muted/50 bg-white px-2 text-base text-ink">
              <option value="quoted">quoted</option>
              <option value="working">being worked on</option>
              <option value="finished">done, waiting for you</option>
              <option value="released">paid out</option>
              <option value="reported">reported</option>
            </select>
          </label>
        </div>

        <Chat
          job={job}
          onAccept={accept}
          open={tab === "chat"}
          className={cn("h-[calc(100svh-15.5rem-env(safe-area-inset-bottom))] min-h-72 lg:sticky lg:top-28 lg:flex lg:h-[calc(100svh-12.5rem)]", tab !== "chat" && "hidden")}
        />
      </div>
    </main>
  );
}

/** The money, standing where it is: on your side, between you, or on theirs. Blue means held. */
function Purse({ job }: { job: Job }) {
  const name = firstName(job);
  const held = isHeld(job);
  const at = job.stage === "quoted" ? "you" : held ? "between" : "them";
  const [title, note] = {
    you: ["to pay", `${name} starts once you accept and the money is held.`],
    between: ["held safely", job.stage === "reported" ? "Nobody gets it until your report is settled." : "Neither of you can take it alone."],
    them: [`paid to ${name}`, "You released it, so this job is closed."],
  }[at];
  return (
    <section aria-label="The money" className="relative overflow-hidden rounded-[2.25rem] bg-white">
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-brand"
        initial={false}
        animate={{ clipPath: { you: "circle(0% at 0% 50%)", between: "circle(120% at 50% 50%)", them: "circle(0% at 100% 50%)" }[at] }}
        transition={{ duration: 0.9, ease: EXPO }}
      />
      <div className={cn("relative flex min-h-64 flex-col p-5 transition-colors duration-300 md:min-h-80 md:p-8", held && "text-white")}>
        <div
          className={cn("my-auto flex w-full flex-col", { you: "items-start", between: "items-center text-center", them: "items-end text-right" }[at])}
        >
          <motion.div layout="position" transition={{ duration: 0.9, ease: EXPO }}>
            <p className="text-[clamp(2.25rem,4vw,3.25rem)] leading-none tracking-[-0.045em]">{money(totalOf(job), "NGN")}</p>
            <p className="mt-2 text-2xl tracking-tight md:text-3xl">{title}</p>
            <p className="mt-1.5 text-base opacity-85 md:text-lg">{note}</p>
          </motion.div>
        </div>
        <div aria-hidden className="mt-6 flex items-center gap-3 text-base md:text-lg">
          You
          <span className="relative h-px flex-1 bg-current opacity-40" />
          {name}
        </div>
      </div>
    </section>
  );
}

function Timeline({ job }: { job: Job }) {
  const name = firstName(job);
  const { times } = job;
  // How many steps are behind us. A report pauses the job where it was.
  const stage = job.stage === "reported" ? (job.before ?? "working") : job.stage;
  const done = { quoted: 0, working: 2, finished: 3, released: 4, reported: 2 }[stage];
  const steps = [
    { title: "Quote accepted", past: times.accepted, next: `${name} is waiting for you` },
    { title: "Paid", past: `${times.paid}. Held, not sent`, next: "The money is held, not sent" },
    { title: "Work done", past: times.done, next: `Due ${job.due}` },
    { title: "You release", past: times.released, next: stage === "finished" ? `By ${job.paysOn}, or it goes through` : `Within 72 hours of ${name} finishing` },
  ];
  return (
    <ol aria-label="Progress" className="xl:col-start-2 xl:row-span-2 xl:row-start-1">
      {steps.map((s, i) => {
        const past = i < done;
        const now = i === done;
        return (
          <li key={s.title} aria-current={now ? "step" : undefined} className="relative flex gap-4 pb-7 last:pb-0">
            {i < 3 && (
              <span aria-hidden className="absolute top-8 bottom-0 left-[0.9375rem] w-0.5 bg-line">
                <motion.span initial={false} animate={{ scaleY: i < done ? 1 : 0 }} transition={{ duration: 0.6, ease: EXPO }} className="block size-full origin-top bg-brand" />
              </span>
            )}
            <span aria-hidden className={cn("grid size-8 shrink-0 place-items-center rounded-full border-2", past ? "border-brand bg-brand text-white" : now ? "border-brand bg-white" : "border-line bg-white")}>
              {past ? <Check className="size-4" /> : now && <span className="size-3 rounded-full bg-brand" />}
            </span>
            <span className="min-w-0">
              <span className={cn("block text-xl leading-8", !past && !now && "text-muted")}>
                {s.title}
                {past && <span className="sr-only">, done</span>}
              </span>
              <span className="block text-muted">{past ? s.past : s.next}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Confirm({ title, yes, onYes, onNo }: { title: string; yes: string; onYes: () => void; onNo: () => void }) {
  return (
    <div role="group" aria-label={yes} className="space-y-2.5">
      <p className="text-lg leading-snug">{title}</p>
      <button type="button" autoFocus onClick={onYes} className={MAIN}>
        {yes}
      </button>
      <button type="button" onClick={onNo} className={SECOND}>
        Not yet
      </button>
    </div>
  );
}

function Report({ onSend, onNo }: { onSend: (why: string) => void; onNo: () => void }) {
  const [why, setWhy] = useState(PROBLEMS[0]);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSend(why);
      }}
      className="space-y-2.5"
    >
      <fieldset>
        <legend className="text-lg">What went wrong?</legend>
        {PROBLEMS.map((p) => (
          <label key={p} className="flex min-h-11 cursor-pointer items-center gap-3 text-lg">
            <input type="radio" name="problem" checked={why === p} onChange={() => setWhy(p)} className="size-5 accent-brand" />
            {p}
          </label>
        ))}
      </fieldset>
      <button className={MAIN}>Send the report</button>
      <button type="button" onClick={onNo} className={SECOND}>
        Go back
      </button>
    </form>
  );
}

/** Where the technical side lives: closed unless someone wants it. */
function PaymentDetails({ job }: { job: Job }) {
  const rows = [
    ["Amount", usdc(toUsdc(totalOf(job), "NGN"))],
    ["Rate used", `${rateLabel(RATES.NGN, "NGN")} for 1 USDC`],
    ["Held by", "An escrow contract on the Stellar network"],
    ["Transaction", "None, because this is a preview. A real job links to its Stellar record here."],
  ];
  return (
    <details className="group rounded-[2.25rem] bg-white">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between rounded-3xl px-5 text-lg md:px-8 [&::-webkit-details-marker]:hidden">
        Payment details
        <ChevronDown aria-hidden className="size-5 text-brand transition-transform group-open:rotate-180" />
      </summary>
      <dl className="grid gap-x-8 gap-y-1 px-5 pb-6 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-y-3 md:px-8">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted">{k}</dt>
            <dd className="mb-2 sm:mb-0">{v}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
