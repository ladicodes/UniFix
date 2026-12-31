import { Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "@/components/link";
import { tradeOf } from "@/lib/campus";
import { useParam } from "@/lib/param";
import { firstName, isHeld, nextUp, totalOf, updateJob, useJobs, type Job, type Stage } from "@/lib/jobs";
import { takeDown, useRequests, type Request } from "@/lib/requests";
import { Box } from "./box";
import { Counter, type Thing } from "./counter";
import { Checklist, Countdown, testsFor } from "./check";
import { Latest } from "./messages";
import { NearNow } from "./near";
import { Compare, Thing as Picture } from "./object";
import { JOB_STATE as STATE, MAIN, naira, SECOND, Steps, TEXT, things } from "./parts";

const ORDER: Stage[] = ["finished", "quoted", "working", "reported"];
const AT: Record<Stage, number> = { quoted: 0, working: 2, finished: 3, reported: 3, released: 4 };

export function Customer() {
  const jobs = useJobs();
  const { posted } = useRequests();
  const linked = useParam("thing");
  const [chosen, setPicked] = useState<string | null>(null);
  const picked = chosen ?? linked;
  const on = ORDER.flatMap((s) => jobs.filter((j) => j.stage === s));
  const done = jobs.filter((j) => j.stage === "released");
  const todo = on.filter((j) => j.stage === "finished" || j.stage === "quoted");
  const needs = todo.length;
  const held = on.filter(isHeld);
  const sum = (list: Job[]) => list.reduce((n, j) => n + totalOf(j), 0);
  const all: Thing[] = [
    ...on.map((j) => ({ id: j.id, trade: j.trade, title: j.what, state: STATE[j.stage], money: naira(totalOf(j)), needs: j.stage === "finished" || j.stage === "quoted", fixed: j.stage === "finished" })),
    ...posted.map((r) => ({ id: `r${r.id}`, trade: r.trade, title: r.what.length > 34 ? `${r.what.slice(0, 32).trimEnd()}…` : r.what, state: "Waiting for prices", needs: false, fixed: false })),
  ];
  // A job that has just been finished stays open below, so you see it land.
  const job = jobs.find((j) => j.id === picked) ?? (posted.some((r) => `r${r.id}` === picked) ? undefined : on[0]);
  const request = job ? undefined : posted.find((r) => `r${r.id}` === picked) ?? posted[0];

  return (
    <>
      <Counter
        things={all}
        held={sum(held)}
        picked={job?.id ?? (request && `r${request.id}`)}
        onPick={setPicked}
        note={
          <>
            <h1>{needs ? `${things(needs)} ${needs === 1 ? "needs" : "need"} you` : on.length || posted.length ? "Nothing needs you today" : "Your counter is empty"}</h1>
            <p>{todo.length ? todo.slice(0, 2).map((j) => (j.stage === "finished" ? `Check ${firstName(j)}’s work.` : `Answer ${firstName(j)}’s price.`)).join(" ") : on.length ? "Everyone is getting on with it." : "Post a job and it’ll stand here."}</p>
          </>
        }
        end={
          <Link href="/requests/new" className="counter-add">
            <Plus aria-hidden className="size-6" strokeWidth={1.6} />
            Something else broken?
            <span className="underline decoration-1 underline-offset-4">Post a job</span>
          </Link>
        }
      />
      <div className="dash-wrap dash-main">
        <div className="panel min-w-0">
          {job ? <JobPanel key={job.id + job.stage} job={job} onAct={() => setPicked(job.id)} /> : request ? <RequestPanel request={request} /> : <p className="text-lg text-muted">When something breaks, post it. It’ll stand here until it’s fixed.</p>}
        </div>
        <Box
          title="Held for you to release"
          held={sum(held)}
          lines={held.map((j) => ({ id: j.id, trade: j.trade, fixed: j.stage === "finished", name: j.what, note: j.stage === "finished" ? `Goes to ${firstName(j)} ${j.paysOn}` : j.stage === "reported" ? "Stays held until it’s settled" : `${firstName(j)} is fixing it`, sum: naira(totalOf(j)), pays: j.stage === "reported" ? undefined : j.paysOn })).concat(on.filter((j) => j.stage === "quoted").map((j) => ({ id: j.id, trade: j.trade, fixed: false, name: j.what, note: `Not in yet. Accept ${firstName(j)}’s price first`, sum: naira(totalOf(j)), pays: undefined })))}
          more={[["To pay", naira(sum(on.filter((j) => j.stage === "quoted")))], ["Paid", naira(sum(done))]]}
        />
      </div>

      <NearNow />
      <Latest />
    </>
  );
}

function JobPanel({ job, onAct }: { job: Job; onAct: () => void }) {
  const [sure, setSure] = useState(false);
  const [ticked, setTicked] = useState<string[]>([]);
  const name = firstName(job);
  const total = naira(totalOf(job));
  const to = (stage: Stage) => {
    onAct();
    updateJob(job.id, () => ({ stage }));
  };
  const open = (
    <>
      <Link href={`/dashboard/messages?with=${job.id}`} className={job.stage === "working" || job.stage === "reported" ? MAIN : SECOND}>
        Message {name}
      </Link>
      <Link href={`/jobs/${job.id}`} className={SECOND}>
        {job.stage === "finished" ? "Something’s wrong" : "Open the job"}
      </Link>
    </>
  );
  const left = testsFor(job.trade).length - ticked.length;
  const said = job.messages.findLast((m) => m.from === "them" && m.text);
  const line = {
    quoted: `${job.record}.`,
    working: "When it’s done you get 72 hours to check it.",
    finished: `Try it before you pay. Report a problem and the money stays held.`,
    reported: "Your money stays held until it’s settled.",
    released: "Thanks for checking it. They’ll get your money today.",
  }[job.stage];
  return (
    <section aria-labelledby="now" className="dash-now">
      <p className="text-[15px] text-muted">{job.what}</p>
      <h2 id="now" aria-live="polite" className="mt-1 text-5xl tracking-[-0.035em] text-balance">
        {sure ? `Release ${total} to ${name}?` : nextUp(job)}
      </h2>
      <p className="mt-2 max-w-prose text-[15px] text-muted">{sure ? `You can’t take it back after this.${left ? ` There ${left === 1 ? "is 1 thing" : `are ${left} things`} you haven’t tried.` : ""}` : line}</p>
      <Steps
        at={AT[job.stage]}
        steps={[
          { name: "Price", when: job.stage === "quoted" ? "Up to you" : job.times.accepted },
          { name: "Paid in", when: job.stage === "quoted" ? undefined : job.times.paid },
          { name: "Fixing", when: job.stage === "quoted" ? undefined : `Due ${job.due}` },
          { name: "Your check", when: job.stage === "finished" ? "Now" : undefined },
          { name: `${name} paid`, when: job.stage === "released" ? job.times.released : undefined },
        ]}
      />
      <div className="now-grid">
        {job.stage === "finished" ? (
          <Compare trade={job.trade} what={job.what} />
        ) : (
          <div className="stage">
            <Picture trade={job.trade} fixed={job.stage === "released"} />
          </div>
        )}
        <div className="flex min-w-0 flex-col gap-6">
          {job.stage === "finished" && (
            <>
              <Checklist trade={job.trade} title="Try these first" ticked={ticked} onTick={setTicked} />
              <Countdown gone={job.gone ?? 0}>
                <b className="font-medium">{72 - (job.gone ?? 0)} hours left.</b> <span className="text-muted">Say nothing, and {name} is paid on {job.paysOn}.</span>
              </Countdown>
            </>
          )}
          {job.stage === "quoted" && (
            <dl className="split" aria-label="What the price covers">
              {[
                ["Parts", job.parts],
                ["Work", job.labour],
              ].map(([k, n]) => (
                <div key={k} style={{ flexGrow: Number(n) }}>
                  <dt>{k}</dt>
                  <dd>{naira(Number(n))}</dd>
                </div>
              ))}
            </dl>
          )}
          {job.stage !== "finished" && said && (
            <figure>
              <blockquote className="w-fit rounded-2xl rounded-bl-md bg-ground px-4 py-3 text-[15px]">{said.text}</blockquote>
              <figcaption className="mt-1.5 text-[13px] text-muted">
                {job.person}, {said.at}
              </figcaption>
            </figure>
          )}
          {job.stage === "quoted" && <p className="text-[15px] text-muted">Pay in now and it goes in the box. {name} can see it, but can’t take it until you say it’s done.</p>}
          <div className="mt-auto flex flex-wrap gap-2.5">
            {sure ? (
              <>
                <button type="button" className={MAIN} onClick={() => to("released")}>
                  Release {total}
                </button>
                <button type="button" className={SECOND} onClick={() => setSure(false)}>
                  Not yet
                </button>
              </>
            ) : (
              <>
                {job.stage === "finished" && (
                  <button type="button" className={MAIN} onClick={() => setSure(true)}>
                    It’s fixed. Pay {name}
                  </button>
                )}
                {job.stage === "quoted" && (
                  <button type="button" className={MAIN} onClick={() => to("working")}>
                    Accept and pay {total}
                  </button>
                )}
                {open}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function RequestPanel({ request: r }: { request: Request }) {
  return (
    <section aria-labelledby="now" className="dash-now">
      <p className="text-[15px] text-muted">
        {tradeOf(r.trade).label}, {r.spot}. {r.when}
      </p>
      <h2 id="now" className="mt-1 text-5xl tracking-[-0.035em] break-words text-balance">
        {r.what}
      </h2>
      <p className="mt-3 text-[15px] text-muted">Waiting for prices. They’ll arrive here, and you pick one.</p>
      <button type="button" onClick={() => takeDown(r.id)} className={`${TEXT} mt-3`}>
        Take it down
      </button>
    </section>
  );
}
