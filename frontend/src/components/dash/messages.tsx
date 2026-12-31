import { ArrowUp, Phone, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Chat, Talk } from "@/components/jobs/chat";
import { Link } from "@/components/link";
import { startCall, type Who } from "@/lib/call";
import { markSeen, useParam } from "@/lib/desk";
import { cn, initials } from "@/lib/format";
import { firstName, isHeld, totalOf, updateJob, type Message } from "@/lib/jobs";
import { useSide, useThreads } from "@/lib/news";
import { say } from "@/lib/shop";
import { Thing } from "./object";
import { JOB_STATE, MAIN, naira, SECOND, SHOP_STATE, TEXT } from "./parts";

type Thread = ReturnType<typeof useThreads>[number];
const sumOf = (t: Thread) => (t.job ? totalOf(t.job) : t.bench!.price);
const stateOf = (t: Thread) => (t.job ? JOB_STATE[t.job.stage] : SHOP_STATE[t.bench!.stage]);
const saidOf = (t: Thread, m: Message) => m.text ?? (m.call ? (m.call.video ? "Video call" : "Voice call") : m.kind === "quote" ? `I can do it for ${naira(sumOf(t))}.` : "Sent a photo");
const send = (t: Thread, m: Message) => (t.job ? updateJob(t.id, (j) => ({ messages: [...j.messages, m] })) : say(t.id, m));
const whoOf = (t: Thread): Who => ({ id: t.id, side: t.job ? "job" : "bench", person: t.person, about: t.about, trade: t.trade, fixed: t.fixed });
const small = (t: Thread) => `/room/thing-${t.trade}${t.fixed ? "-fixed" : ""}-small.avif`;

const Fresh = ({ n }: { n: number }) =>
  n > 0 && (
    <span className="nav-count">
      {n}
      <span className="sr-only"> new</span>
    </span>
  );

/** Things people say at each point. Tapping one puts it in the box to send or change. */
const QUICK = {
  quoted: ["When can you start?", "Is that with parts?"],
  working: ["How is it going?", "Is Friday still okay?"],
  finished: ["Where can I pick it up?", "It works, thank you."],
  reported: ["Can you look at it again?"],
  released: ["It’s still working well."],
  agreed: ["I’m on my way.", "Which room are you in?"],
  bench: ["It’s nearly done.", "The part is here."],
  checking: ["Is everything working?", "Take your time."],
};

/** All your chats, the open one, and the job it's about. On a phone it's one at a time. */
export function Messages() {
  const all = useThreads();
  const side = useSide();
  const navigate = useNavigate();
  const asked = useParam("with");
  const [q, setQ] = useState("");
  const [only, setOnly] = useState<"All" | "New" | "Done">("All");
  const fresh = all.reduce((n, t) => n + t.fresh, 0);
  const open = all.find((t) => t.id === asked);
  const shown = open ?? all[0];
  const list = all.filter((t) => (only === "All" || (only === "New" ? t.fresh > 0 || t === open : t.job?.stage === "released" || t.bench?.stage === "checking")) && [t.person, t.about, ...t.messages.map((m) => m.text ?? "")].join(" ").toLowerCase().includes(q.trim().toLowerCase()));
  // Opening a chat reads it. The first one is only a suggestion until you pick it.
  useEffect(() => {
    if (open) markSeen(open.id, open.messages.length);
  }, [open]);
  /** The one being worked on, as a card on top: like a trip on its way. */
  const now = q.trim() || only !== "All" ? undefined : all.find((t) => (t.job?.stage ?? t.bench?.stage) === "working");
  const accept = (id: string) => updateJob(id, () => ({ stage: "working" }));
  const chat = shown && {
    open: true,
    className: "chat h-full",
    back: () => void navigate("/dashboard/messages"),
    quick: QUICK[shown.job ? shown.job.stage : shown.bench!.stage === "working" ? "bench" : shown.bench!.stage],
    bar: (
      <Link href={`/dashboard?thing=${shown.id}`} className="chat-bar">
        <img alt="" src={small(shown)} width={180} height={180} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{shown.about}</span>
          <span className="block truncate text-sm text-muted">{stateOf(shown)}</span>
        </span>
        <span className="tabular-nums">{naira(sumOf(shown))}</span>
      </Link>
    ),
  };

  return (
    <div className={cn("inbox", open && "one", side === "repairer" && "shop")}>
      <section aria-labelledby="inbox" className={cn("inbox-list", open && "max-lg:hidden")}>
        <div className="inbox-top">
          <h1 id="inbox" className="text-4xl tracking-[-0.03em]">
            Messages
          </h1>
          <div className="relative mt-3">
            <Search aria-hidden className="absolute top-3.5 left-3.5 size-4.5" />
            <input type="search" aria-label="Search messages" placeholder="Search people or jobs" value={q} onChange={(e) => setQ(e.target.value)} className="inbox-search" />
          </div>
          <div role="group" aria-label="Show" className="inbox-pills">
            {(["All", "New", "Done"] as const).map((k) => (
              <button key={k} type="button" aria-pressed={only === k} onClick={() => setOnly(k)}>
                {k}
                {k === "New" && fresh > 0 && ` ${fresh}`}
              </button>
            ))}
          </div>
        </div>
        <div className="inbox-scroll">
          {now && (
            <Link href={`/dashboard/messages?with=${now.id}`} className="trip-now">
              <span className="min-w-0 flex-1">
                <span className="block text-2xl leading-tight tracking-tight">{now.job ? `Back ${now.job.due}` : `Due ${now.bench!.due}`}</span>
                <span className="mt-0.5 block text-[15px] text-muted">{now.job ? `${firstName(now.job)} is fixing your ${now.about}` : `${now.about} for ${now.person}`}</span>
              </span>
              <img alt="" src={small(now).replace("-small", "")} width={720} height={720} />
              <span aria-hidden className="trip-bar">
                <i />
                <i />
                <i className="going" />
                <i />
              </span>
              <span className="flex w-full justify-between text-[13px] text-muted">
                <span>Paid in</span>
                <span>{stateOf(now)}</span>
                <span>Your check</span>
              </span>
            </Link>
          )}
          <ul className="people">
            {list.map((t) => {
              const m = t.messages.at(-1)!;
              const day = m.at === "Now" ? "Now" : t.messages.findLast((x) => x.day)?.day;
              return (
                <li key={t.id}>
                  <Link href={`/dashboard/messages?with=${t.id}`} aria-current={t === shown ? "true" : undefined}>
                    <span aria-hidden className="people-face">
                      {initials(t.person)}
                      <img alt="" src={small(t)} width={180} height={180} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span className="truncate font-medium">{t.person}</span>
                        <span className="shrink-0 text-[13px] text-muted">{day === "Today" ? m.at : day}</span>
                      </span>
                      <span className={cn("block truncate text-[15px]", t.fresh ? "text-ink" : "text-muted")}>
                        {m.from === "you" && !m.call && "You: "}
                        {saidOf(t, m)}
                      </span>
                      <span className="block truncate text-[13px] text-muted">
                        {t.about}, {naira(sumOf(t))}
                      </span>
                    </span>
                    <Fresh n={t.fresh} />
                  </Link>
                  <button type="button" onClick={() => startCall(whoOf(t), false)} aria-label={`Call ${t.person}`} className="round-key">
                    <Phone aria-hidden className="size-4.5" />
                  </button>
                </li>
              );
            })}
          </ul>
          {list.length === 0 && <p className="px-5 py-6 text-[15px] text-muted">{q.trim() ? `Nothing matches “${q}”.` : only === "New" ? "You’ve read everything." : "Nothing finished yet."}</p>}
        </div>
      </section>
      <div className={cn("min-h-0 min-w-0", !open && "max-lg:hidden")}>
        {shown && chat && (shown.job ? <Chat key={shown.id} job={shown.job} onAccept={() => accept(shown.id)} {...chat} /> : <Talk key={shown.id} who={whoOf(shown)} person={shown.person} about={shown.bench!.spot} trade={shown.trade} messages={shown.messages} onSay={(m) => say(shown.id, m)} {...chat} />)}
      </div>
      {shown && <About key={shown.id} thread={shown} onAccept={() => accept(shown.id)} />}
    </div>
  );
}

/** The thing you're talking about, beside the chat. */
function About({ thread: t, onAccept }: { thread: Thread; onAccept: () => void }) {
  const { job, bench } = t;
  const name = t.person.split(" ")[0];
  const held = job ? isHeld(job) : true;
  const facts: [string, string][] = job
    ? [
        ["Parts", naira(job.parts)],
        ["Work", naira(job.labour)],
        job.stage === "released" ? ["Paid", job.times.released] : ["Back to you", job.due],
      ]
    : [
        ["Pick up", bench!.spot],
        ["Due", bench!.due],
        ["You’re paid by", bench!.paysOn],
      ];
  return (
    <aside aria-label={t.about} className="about">
      <div className="about-card">
        <i aria-hidden className="board-pin blue" />
        <h2 className="text-xl leading-tight tracking-tight">{t.about}</h2>
        <p className="mt-0.5 text-[15px] text-brand">{stateOf(t)}</p>
        <dl>
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
          <div className="text-lg">
            <dt>{held ? "In the box" : job?.stage === "released" ? `Paid to ${name}` : "To pay"}</dt>
            <dd>{naira(sumOf(t))}</dd>
          </div>
        </dl>
        <div className="mt-3 grid gap-2">
          {job?.stage === "quoted" && (
            <button type="button" onClick={onAccept} className={MAIN}>
              Accept and pay
            </button>
          )}
          <Link href={`/dashboard?thing=${t.id}`} className={job?.stage === "finished" || bench?.stage === "agreed" ? MAIN : SECOND}>
            {job?.stage === "finished" ? `Check ${firstName(job)}’s work` : bench?.stage === "agreed" ? "Start the job" : "See the job"}
          </Link>
        </div>
      </div>
      <div className="about-bench">
        <Thing trade={t.trade} fixed={t.fixed} />
      </div>
    </aside>
  );
}

/** On the counter, the things themselves pass on what was said. You can answer from here. */
export function Latest() {
  const all = useThreads();
  return (
    <section aria-labelledby="said" className="dash-wrap pb-8">
      <div className="panel p-0!">
        <div className="flex flex-wrap items-center justify-between gap-x-6 px-5 pt-4 md:px-7 md:pt-5">
          <h2 id="said" className="text-3xl tracking-tight">
            Messages
          </h2>
          <Link href="/dashboard/messages" className={TEXT}>
            See all {all.length}
          </Link>
        </div>
        <ul className="says">
          {all.slice(0, 3).map((t) => (
            <Says key={t.id} thread={t} />
          ))}
        </ul>
      </div>
    </section>
  );
}

function Says({ thread: t }: { thread: Thread }) {
  const [draft, setDraft] = useState("");
  const m = t.messages.at(-1)!;
  const name = t.person.split(" ")[0];
  return (
    <li>
      <Link href={`/dashboard/messages?with=${t.id}`} className="says-top">
        <span key={t.messages.length} className={cn("says-bubble", m.from === "you" && "own", t.fresh > 0 && "fresh")}>
          <span className="line-clamp-3">{saidOf(t, m)}</span>
          <span className="says-when">
            {m.from === "you" ? "You, " : ""}
            {m.at === "Now" ? "now" : m.at}
          </span>
        </span>
        <Thing trade={t.trade} fixed={t.fixed} className="says-thing" />
      </Link>
      <div className="says-foot">
        <p className="flex min-w-0 items-center gap-2">
          <span className="truncate font-medium">{t.person}</span>
          <Fresh n={t.fresh} />
        </p>
        <p className="truncate text-sm text-muted">{t.about}</p>
        <form
          className="says-reply"
          onSubmit={(e) => {
            e.preventDefault();
            const text = draft.trim();
            if (!text) return;
            send(t, { from: "you", at: "Now", text });
            markSeen(t.id, t.messages.length + 1);
            setDraft("");
          }}
        >
          <input value={draft} onChange={(e) => setDraft(e.target.value)} aria-label={`Reply to ${name}`} placeholder={`Reply to ${name}`} autoComplete="off" enterKeyHint="send" />
          <button aria-label={`Send to ${name}`}>
            <ArrowUp aria-hidden className="size-4.5" />
          </button>
        </form>
      </div>
    </li>
  );
}
