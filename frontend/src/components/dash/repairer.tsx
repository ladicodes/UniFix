import { useState } from "react";
import { Link } from "@/components/link";
import { useParam } from "@/lib/param";
import { cn } from "@/lib/format";
import { offer, say, setOpen, setStage, useShop, type Ask, type ShopJob, type ShopStage } from "@/lib/shop";
import { Box, Week } from "./box";
import { Counter } from "./counter";
import { ImagePlus } from "lucide-react";
import { Checklist, Countdown, testsFor } from "./check";
import { Latest } from "./messages";
import { Thing as Picture } from "./object";
import { MAIN, naira, SECOND, SHOP_STATE as STATE, Steps, TEXT, things } from "./parts";

const AT: Record<ShopStage, number> = { agreed: 1, working: 2, checking: 3, paid: 5 };

export function Repairer() {
  const { open, jobs, asks, week } = useShop();
  const linked = useParam("thing");
  const [chosen, setPicked] = useState<string | null>(null);
  const picked = chosen ?? linked ?? jobs[0]?.id;
  const job = jobs.find((j) => j.id === picked);
  const held = jobs.reduce((n, j) => n + j.price, 0);
  const todo = jobs.filter((j) => j.stage !== "checking").length;
  return (
    <>
      <Counter
        things={jobs.map((j) => ({ id: j.id, trade: j.trade, title: j.what, state: STATE[j.stage], money: naira(j.price), needs: j.stage === "agreed", fixed: j.stage === "checking" }))}
        held={held}
        dark={!open}
        picked={picked}
        onPick={setPicked}
        note={
          <>
            <h1>{things(todo)} to fix</h1>
            <p>{open ? `${asks.filter((a) => !a.offer).length} more people nearby need help.` : "You’re closed. Nobody new can ask you."}</p>
          </>
        }
        end={
          <button type="button" role="switch" aria-checked={open} aria-label="Taking new jobs" onClick={() => setOpen(!open)} className={cn("shop-sign", !open && "shut")}>
            <span aria-hidden className="shop-board">
              {[["Open", "Taking new jobs"], ["Closed", "Not taking jobs"]].map(([word, means]) => (
                <span key={word}>
                  {word}
                  <small>{means}</small>
                </span>
              ))}
            </span>
            <span aria-hidden className="shop-switch">
              <i />
              {open ? "Tap to close" : "Tap to open"}
            </span>
          </button>
        }
      />
      <div className="dash-wrap dash-main">
        <div className="panel min-w-0">{job && <Bench key={job.id + job.stage} job={job} />}</div>
        <Box
          title="Held for you"
          held={held}
          lines={jobs.map((j) => ({ id: j.id, trade: j.trade, fixed: j.stage === "checking", name: j.what, note: j.stage === "checking" ? `Yours ${j.paysOn}, or sooner` : `Due ${j.due}`, sum: naira(j.price), pays: j.paysOn }))}
          more={[["Paid out this week", naira(week.reduce((n, d) => n + d.paid, 0))]]}
        >
          <Week week={week} />
        </Box>
      </div>

      <section aria-labelledby="asks" className="dash-wrap pb-5">
        <div className="panel">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6">
          <h2 id="asks" className="text-3xl tracking-tight">
            Broken near you
          </h2>
          <Link href="/dashboard/map" className={TEXT}>
            See them on the map
          </Link>
        </div>
        {open ? (
          <ul className="mt-4 divide-y divide-line border-t border-line">
            {asks.map((a) => (
              <AskRow key={a.id} ask={a} />
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-[15px] text-muted">
            You’re closed, so new jobs go to other people.{" "}
            <button type="button" onClick={() => setOpen(true)} className={TEXT}>
              Open again
            </button>
          </p>
        )}
        </div>
      </section>
      <Latest />
    </>
  );
}

function Bench({ job }: { job: ShopJob }) {
  const { stage, customer } = job;
  const [ticked, setTicked] = useState<string[]>([]);
  const [short, setShort] = useState(false);
  const [photo, setPhoto] = useState("");
  return (
    <section aria-labelledby="now" className="dash-now">
      <p className="text-[15px] text-muted">
        {job.what}, for {customer} at {job.spot}
      </p>
      <h2 id="now" aria-live="polite" className="mt-1 text-5xl tracking-[-0.035em] text-balance">
        {stage === "agreed" ? `${customer} has paid in. You can start.` : stage === "working" ? `Finish it by ${job.due}.` : `${customer} is checking your work.`}
      </h2>
      <p className="mt-2 max-w-prose text-[15px] text-muted">{stage === "checking" ? `If ${customer} says nothing, you’re paid on ${job.paysOn}.` : job.fault}</p>
      <Steps at={AT[stage]} steps={[{ name: "Price agreed" }, { name: "Paid in", when: naira(job.price) }, { name: "You fix it", when: `Due ${job.due}` }, { name: `${customer} checks`, when: "Up to 72 hours" }, { name: "You’re paid" }]} />
      <div className="now-grid">
        <div className="stage">
          <Picture trade={job.trade} fixed={stage === "checking"} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          {stage === "working" && <Checklist trade={job.trade} title="Before you hand it back" ticked={ticked} onTick={(t) => { setTicked(t); setShort(false); }} />}
          {stage === "agreed" && (
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-8 gap-y-2.5 text-[15px] [&_dt]:text-muted">
              <dt>Pick up</dt>
              <dd>
                {job.spot},{" "}
                <Link href={`/dashboard/map?who=${job.id}`} className="text-brand underline decoration-1 underline-offset-4 hover:decoration-2">
                  see it on the map
                </Link>
              </dd>
              <dt>Held for you</dt>
              <dd>{naira(job.price)}</dd>
              <dt>Bring it back</dt>
              <dd>{job.due}</dd>
            </dl>
          )}
          {stage === "checking" && (
            <Countdown gone={job.id === "redmi" ? 19 : 0}>
              <b className="font-medium">{job.id === "redmi" ? 53 : 72} hours left to check.</b> <span className="text-muted">Then {naira(job.price)} is yours.</span>
            </Countdown>
          )}
          {photo && <img src={photo} alt="Your photo of the finished work" className="h-28 w-fit rounded-xl object-cover" />}
          <div className="mt-auto">
            {short && (
              <p role="alert" className="mb-3 text-[15px]">
                Tick what you’ve tested first. {customer} sees this list.
              </p>
            )}
            <div className="flex flex-wrap gap-2.5">
              {stage === "agreed" && (
                <button type="button" className={MAIN} onClick={() => setStage(job.id, "working")}>
                  Start the job
                </button>
              )}
              {stage === "working" && (
                <>
                  <button
                    type="button"
                    className={MAIN}
                    onClick={() => {
                      if (ticked.length < testsFor(job.trade).length) return setShort(true);
                      if (photo) say(job.id, { from: "you", at: "Now", photo });
                      say(job.id, { from: "you", at: "Now", text: `It’s done. I tested it: ${ticked.map((t) => t.toLowerCase()).join(", ")}.` });
                      setStage(job.id, "checking");
                    }}
                  >
                    It’s done
                  </button>
                  <label className={`${SECOND} cursor-pointer gap-2 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-brand`}>
                    <ImagePlus aria-hidden className="size-4 text-brand" />
                    {photo ? "Change photo" : "Add a photo"}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file?.type.startsWith("image/")) setPhoto(URL.createObjectURL(file));
                        e.target.value = "";
                      }}
                    />
                  </label>
                </>
              )}
              {stage === "checking" && (
                <button type="button" className={SECOND} onClick={() => setStage(job.id, "working")}>
                  It isn’t done yet
                </button>
              )}
              <Link href={`/dashboard/messages?with=${job.id}`} className={SECOND}>
                Message {customer}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const AskRow = ({ ask: a }: { ask: Ask }) => (
  <li className="ask">
    <img alt="" src={`/room/thing-${a.trade}-small.avif`} width={180} height={180} loading="lazy" className="size-18 md:size-21" />
    <div className="min-w-0">
      <p className="text-xl leading-snug">{a.what}</p>
      <p className="mt-1 text-sm text-muted">
        {a.customer}, {a.spot}. {a.when}. Usually {naira(a.usual[0])} to {naira(a.usual[1])}
      </p>
    </div>
    <div className="ask-end">
      <Offer ask={a} />
    </div>
  </li>
);

/** Name your price for a job nobody has taken yet. */
export function Offer({ ask: a }: { ask: Ask }) {
  const [price, setPrice] = useState("");
  const [wrong, setWrong] = useState(false);
  const n = Number(price.replace(/\D/g, ""));
  if (a.offer)
    return (
      <p role="status" className="text-[15px]">
        You said <b className="font-medium">{naira(a.offer)}</b>.
        <button type="button" onClick={() => offer(a.id, undefined)} className={`${TEXT} ml-2`}>
          Change
        </button>
      </p>
    );
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (n) offer(a.id, n);
        else setWrong(true);
      }}
    >
      <div className="flex gap-2">
        <input
          inputMode="numeric"
          aria-label={`Your price for ${a.customer}, in naira`}
          aria-invalid={wrong}
          aria-describedby={wrong ? `${a.id}-wrong` : undefined}
          placeholder="₦ Your price"
          value={price}
          onChange={(e) => {
            const digits = Number(e.target.value.replace(/\D/g, "").slice(0, 8));
            setPrice(digits ? `₦${digits.toLocaleString("en-NG")}` : "");
            setWrong(false);
          }}
          className="line-field mt-0! w-34!"
        />
        <button className={SECOND}>Send</button>
      </div>
      {wrong && (
        <p id={`${a.id}-wrong`} className="mt-1.5 text-sm">
          Write a price first.
        </p>
      )}
    </form>
  );
}
