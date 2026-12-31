import { useEffect, useRef, useState } from "react";
import { ArrowUp, ChevronLeft, ImagePlus, Phone, Video } from "lucide-react";
import { Cash } from "@/components/dash/box";
import { Receipt } from "@/components/dash/parts";
import { startCall, type Who } from "@/lib/call";
import type { TradeSlug } from "@/lib/campus";
import { cn, initials, money } from "@/lib/format";
import { isHeld, totalOf, updateJob, type Job, type Message } from "@/lib/jobs";
import { VoiceNote } from "./attachments";

interface Shell {
  open: boolean;
  className?: string;
  back?: () => void;
  /** Sits under the name, saying which job this is. */
  bar?: React.ReactNode;
  quick?: string[];
}

/** The chat for one job. The price sits in it as a receipt, so what was agreed is next to what was said. */
export const Chat = ({ job, onAccept, ...rest }: { job: Job; onAccept: () => void } & Shell) => (
  <Talk who={{ id: job.id, side: "job", person: job.person, about: job.what, trade: job.trade, fixed: job.stage === "finished" || job.stage === "released" }} person={job.person} about={job.record} trade={job.trade} messages={job.messages} onSay={(m) => updateJob(job.id, (j) => ({ messages: [...j.messages, m] }))} quote={<Quote job={job} onAccept={onAccept} />} {...rest} />
);

/** A conversation with one person. */
export function Talk({ who, person, about, trade, messages, onSay, quote, open, className, back, bar, quick }: { who: Who; person: string; about: string; trade: TradeSlug; messages: Message[]; onSay: (m: Message) => void; quote?: React.ReactNode } & Shell) {
  const [draft, setDraft] = useState("");
  const log = useRef<HTMLOListElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const name = person.split(" ")[0];
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages.length, open]);

  return (
    <section aria-label={`Chat with ${person}`} className={cn("flex min-h-0 flex-col overflow-hidden", !bar && "rounded-[2.25rem] bg-white", className)}>
      <header className="flex items-center gap-3 border-b border-line px-4 py-3.5 md:px-5">
        {back && (
          <button type="button" onClick={back} aria-label="All messages" className="-mx-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-ground lg:hidden">
            <ChevronLeft aria-hidden className="size-5" />
          </button>
        )}
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-white">{initials(person)}</span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg leading-tight font-medium">{person}</h2>
          <p className="truncate text-muted">{about}</p>
        </div>
        <button type="button" onClick={() => startCall(who, false)} aria-label={`Call ${name}`} className="round-key">
          <Phone aria-hidden className="size-4.5" />
        </button>
        <button type="button" onClick={() => startCall(who, true)} aria-label={`Video call ${name}`} className="round-key">
          <Video aria-hidden className="size-5" />
        </button>
      </header>
      {bar}
      <ol ref={log} tabIndex={0} aria-label="Messages" className="chat-log flex min-h-0 flex-1 flex-col overflow-y-auto p-4 focus-visible:-outline-offset-3 md:p-5">
        {messages.map((m, i) => {
          const own = m.from === "you";
          const next = messages[i + 1];
          const day = m.day ?? (m.at === "Now" && messages[i - 1]?.at !== "Now" && messages.findLast((x) => x.day)?.day !== "Today" ? "Today" : undefined);
          // A run of messages from one person shows its time once, at the end.
          const ends = !next || next.from !== m.from || Boolean(next.day) || (next.at === "Now") !== (m.at === "Now");
          return (
            <li key={i} className={cn("flex w-full flex-col gap-1", own ? "items-end" : "items-start", i === 0 && "mt-auto", ends ? "mb-4" : "mb-1")}>
              {day && <p className="chat-day">{day}</p>}
              <span className="sr-only">{own ? "You" : name}</span>
              {m.kind === "quote" && quote}
              {m.call && (
                <button type="button" onClick={() => startCall(who, m.call!.video)} className="chat-call">
                  <span aria-hidden className="round-key">{m.call.video ? <Video className="size-5" /> : <Phone className="size-4.5" />}</span>
                  <span>
                    <span className="block font-medium">{m.call.video ? "Video call" : "Voice call"}</span>
                    <span className="block text-sm text-muted">{m.call.length ?? "No answer"}. Call again</span>
                  </span>
                </button>
              )}
              {(m.kind === "photo-before" || m.kind === "photo-after") && (
                <div className="stage chat-photo">
                  <img alt={m.kind === "photo-after" ? "Photo of it fixed" : "Photo of it broken"} src={`/room/thing-${trade}${m.kind === "photo-after" ? "-fixed" : ""}.avif`} width={720} height={720} />
                </div>
              )}
              {m.photo && <img src={m.photo} alt="Photo you sent" className="max-h-64 max-w-[62%] rounded-2xl object-cover" />}
              {m.voice && <VoiceNote own={own} length={m.voice} />}
              {m.text && (
                <p className={cn("max-w-[82%] leading-snug break-words md:max-w-[34rem]", m.voice ? "px-1 text-[15px] text-muted" : cn("rounded-2xl px-4 py-2.5", own ? "bg-brand text-white" : "bg-white", ends && (own ? "rounded-br-md" : "rounded-bl-md")))}>
                  {m.voice ? `“${m.text}”` : m.text}
                </p>
              )}
              {ends && <time className="px-1 text-xs text-muted">{m.at}</time>}
            </li>
          );
        })}
      </ol>
      {quick && !draft && (
        <ul aria-label="Quick replies" className="chat-quick">
          {quick.map((t) => (
            <li key={t}>
              <button
                type="button"
                onClick={() => {
                  setDraft(t);
                  field.current?.focus();
                }}
              >
                {t}
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const text = draft.trim();
          if (!text) return;
          onSay({ from: "you", at: "Now", text });
          setDraft("");
        }}
        className="flex items-center gap-2 border-t border-line p-2.5"
      >
        <label className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-full text-brand hover:bg-ground has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-brand">
          <ImagePlus aria-hidden className="size-5" strokeWidth={1.8} />
          <input
            type="file"
            accept="image/*"
            aria-label="Send a photo"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file?.type.startsWith("image/")) onSay({ from: "you", at: "Now", photo: URL.createObjectURL(file) });
              e.target.value = "";
            }}
          />
        </label>
        <input
          ref={field}
          id="message"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-label={`Message ${name}`}
          placeholder={`Message ${name}`}
          autoComplete="off"
          enterKeyHint="send"
          className="h-12 min-w-0 flex-1 rounded-xl bg-ground px-4 text-base placeholder:text-muted"
        />
        <button aria-label="Send" className="grid size-12 shrink-0 place-items-center rounded-full bg-btn text-white hover:bg-btn-hover">
          <ArrowUp aria-hidden className="size-5" />
        </button>
      </form>
    </section>
  );
}

/** Parts, work, one total, one button. */
function Quote({ job, onAccept }: { job: Job; onAccept: () => void }) {
  const total = money(totalOf(job), "NGN");
  return (
    <div className="chat-quote">
      <Receipt title={job.what} lines={[{ name: "Parts", sum: money(job.parts, "NGN") }, { name: "Work", sum: money(job.labour, "NGN") }]} total={["Total", total]} />
      {job.stage === "quoted" ? (
        <button type="button" onClick={onAccept} className="mt-3 h-12 w-full rounded-full bg-btn font-medium text-white hover:bg-btn-hover">
          Accept and pay {total}
        </button>
      ) : (
        <p className="mt-1 flex items-center gap-2 text-[15px]">
          <Cash held={isHeld(job) ? totalOf(job) : 0} className="-my-1 size-14" />
          {isHeld(job) ? "You accepted. It’s in the box." : "You accepted, and it’s been paid."}
        </p>
      )}
    </div>
  );
}
