import { Link } from "@/components/link";
import { useEffect, useRef, useState } from "react";
import { Camera, ChevronDown, X } from "lucide-react";
import { Footer } from "@/components/footer";
import { ProRow } from "@/components/home/pro-row";
import { CAMPUSES, findPros, guessTrade, TRADES, tradeOf, type CampusSlug, type TradeSlug } from "@/lib/campus";
import { cn, initials, money } from "@/lib/format";
import { post, setDraft, setDraftCampus, takeDown, useRequests, type Request } from "@/lib/requests";
import { useSession } from "@/lib/session";

const WHENS = ["Today", "This week", "No rush"];
const MOST_PHOTOS = 3;
const EXAMPLE = "My standing fan stopped turning. It hums but the blade won’t move.";
const MAIN = "inline-flex min-h-11 items-center justify-center rounded-full bg-btn px-7 text-[15px] font-medium text-white hover:bg-btn-hover";
const placeOf = (slug: CampusSlug) => CAMPUSES.find((c) => c.slug === slug)!.shortName;

/** Post a job. You write straight on to a sheet on the campus noticeboard. */
export function PostPage() {
  const { draft, campus, posted } = useRequests();
  const [picked, setPicked] = useState<TradeSlug | null>(null);
  const [spot, setSpot] = useState("");
  const [when, setWhen] = useState(WHENS[1]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [tried, setTried] = useState(false);
  const [doneId, setDoneId] = useState<number | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const done = posted.find((r) => r.id === doneId);

  const guess = guessTrade(draft);
  const trade = picked ?? guess;
  const noText = !draft.trim();
  const wrong = { what: noText ? "Say what’s broken." : "", trade: trade ? "" : "Pick the kind of work.", spot: spot.trim() ? "" : "Say where, so they know how far it is." };

  const add = (files: FileList | null) => {
    const images = [...(files ?? [])].filter((f) => f.type.startsWith("image/")).slice(0, MOST_PHOTOS - photos.length);
    setPhotos([...photos, ...images.map((f) => URL.createObjectURL(f))]);
  };
  const remove = (url: string) => {
    URL.revokeObjectURL(url);
    setPhotos(photos.filter((p) => p !== url));
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    const bad = (["what", "trade", "spot"] as const).find((k) => wrong[k]);
    if (bad || !trade) return form.current?.querySelector<HTMLElement>(`#${bad}`)?.focus();
    setDoneId(post({ what: draft.trim(), trade, campus, spot: spot.trim(), when, photos }).id);
    setPhotos([]);
    setSpot("");
    setPicked(null);
    setTried(false);
    scrollTo(0, 0);
  };

  if (done) return <Posted job={done} onUndo={() => takeDown(done.id)} />;

  const error = (k: keyof typeof wrong) =>
    tried && wrong[k] ? (
      <p id={`${k}-wrong`} className="mt-1.5 text-sm">
        {wrong[k]}
      </p>
    ) : null;
  const described = (k: keyof typeof wrong) => ({ "aria-invalid": Boolean(tried && wrong[k]), "aria-describedby": tried && wrong[k] ? `${k}-wrong` : undefined });

  const people = trade ? findPros({ campus, trade, q: "" }) : [];

  return (
    <main className="board">
      <form ref={form} noValidate onSubmit={submit} className="board-sheet">
        <Pin />
        <h1>
          <label htmlFor="what">What’s broken?</label>
        </h1>
        <textarea id="what" value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} maxLength={400} placeholder={EXAMPLE} {...described("what")} className="board-lines" />
        {error("what")}

        {/* The rest is one sentence with blanks to fill. */}
        <p className="board-say">
          It’s a job for{" "}
          <Blank label="Kind of work" id="trade" value={trade ?? ""} shown={trade ? `${/^[aeiou]/i.test(tradeOf(trade).one) ? "an" : "a"} ${tradeOf(trade).one}` : "pick one"} onChange={(x) => setPicked((x || null) as TradeSlug | null)} {...described("trade")}>
            <option value="">Pick one</option>
            {TRADES.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.label}
              </option>
            ))}
          </Blank>{" "}
          at{" "}
          <Blank label="Campus" id="campus" value={campus} shown={placeOf(campus)} onChange={(x) => setDraftCampus(x as CampusSlug)}>
            {CAMPUSES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Blank>
          , near{" "}
          <span className="board-spot">
            <span aria-hidden>{spot || "Jaja Hall"}</span>
            <input id="spot" aria-label="Hall or area" value={spot} onChange={(e) => setSpot(e.target.value)} maxLength={60} placeholder="Jaja Hall" {...described("spot")} />
          </span>
          . I’d like it done{" "}
          <Blank label="When" id="when" value={when} shown={when === "No rush" ? "whenever, no rush" : when.toLowerCase()} onChange={setWhen}>
            {WHENS.map((w) => (
              <option key={w}>{w}</option>
            ))}
          </Blank>
          .
        </p>
        {error("trade")}
        {error("spot")}

        <fieldset className="mt-6 min-w-0">
          <legend className="sr-only">Photos, up to {MOST_PHOTOS}</legend>
          <div className="flex flex-wrap items-center gap-3">
            {photos.map((p, i) => (
              <span key={p} className="board-print" style={{ rotate: `${[-3, 2, -1.5][i]}deg` }}>
                <img src={p} alt={`Your photo ${i + 1}`} />
                <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => remove(p)} className="absolute -top-4 -right-4 grid size-11 place-items-center">
                  <span className="grid size-6 place-items-center rounded-full bg-ink text-white">
                    <X aria-hidden className="size-3.5" />
                  </span>
                </button>
              </span>
            ))}
            {photos.length < MOST_PHOTOS && (
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-[#c9d2e6] px-4 text-sm font-medium transition-colors hover:border-ink has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-brand">
                <Camera aria-hidden className="size-4.5 text-brand" strokeWidth={1.8} />
                {photos.length ? "Add another" : "Add photos"}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    add(e.target.files);
                    e.target.value = "";
                  }}
                  className="sr-only"
                />
              </label>
            )}
            {!photos.length && <span className="text-sm text-muted">A photo gets you a fairer price.</span>}
          </div>
        </fieldset>

        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-dashed border-muted/40 pt-5">
          <button className={MAIN}>Post the job</button>
          <p className="max-w-[17rem] text-sm text-muted">Free to post. You agree a price first, and only then pay.</p>
        </div>
      </form>

      <aside className="board-note" aria-live="polite" key={trade ?? "none"}>
        <Pin yellow />
        {trade ? (
          <>
            <p className="font-medium">
              {people.length ? `${people.length} ${people.length === 1 ? tradeOf(trade).one : tradeOf(trade).people} will see it` : `No ${tradeOf(trade).people} at ${placeOf(campus)} yet`}
            </p>
            <ul className="mt-2">
              {people.slice(0, 3).map((p) => (
                <li key={p.id} className="flex min-h-10 items-center gap-2.5 text-sm">
                  <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-[10px] text-white">
                    {initials(p.name)}
                  </span>
                  <span className="min-w-0 truncate">{p.name}</span>
                  <span className="ml-auto shrink-0 text-[13px] text-ink/70">{money(p.startingPrice, "NGN")}+</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-[15px]">Write what’s broken, and we’ll work out who should see it.</p>
        )}
      </aside>
    </main>
  );
}

const Pin = ({ yellow = false }: { yellow?: boolean }) => <i aria-hidden className={cn("board-pin", yellow && "blue")} />;

/** A blank in the sentence: reads as text, opens as a list. */
function Blank({ label, shown, onChange, children, ...rest }: { label: string; shown: string; id: string; value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <span className="board-blank">
      <span aria-hidden>
        {shown}
        <ChevronDown className="ml-1 inline size-[.8em]" strokeWidth={2.2} />
      </span>
      <select aria-label={label} {...rest} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </span>
  );
}

/** Once it's up: who can answer it, and a way to take it back. */
function Posted({ job, onUndo }: { job: Request; onUndo: () => void }) {
  const user = useSession();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  const people = findPros({ campus: job.campus, trade: job.trade, q: "" });
  const trade = tradeOf(job.trade);
  const place = placeOf(job.campus);
  return (
    <>
      <main className="bg-white pb-20 md:pb-28">
        <section className="board board-up text-white">
          <div className="min-w-0">
            <h1 ref={title} tabIndex={-1} className="text-[clamp(1.75rem,2.8vw,2.5rem)] leading-[1.08] tracking-[-0.04em] outline-none">
              Your job is ready.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/85 md:text-xl md:leading-relaxed">
              This is a preview, so nobody has been told yet. In the real app, prices arrive in your chats and you pick one.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={user ? "/dashboard" : "/sign-up"} className="inline-flex min-h-12 items-center rounded-full bg-white px-6 text-[15px] font-medium text-brand hover:bg-ground focus-visible:outline-white">
                {user ? "See my jobs" : "Create an account"}
              </Link>
              <button type="button" onClick={onUndo} className="min-h-12 rounded-full border border-white/60 px-6 text-[15px] hover:border-white hover:bg-brand-deep focus-visible:outline-white">
                Take it down
              </button>
            </div>
          </div>
          <div className="board-sheet text-ink">
            <Pin />
            <div>
              <p className="text-sm text-muted">
                {trade.label}, {place}. {job.when}
              </p>
              <p className="mt-2 text-2xl leading-snug tracking-tight break-words">{job.what}</p>
              {job.photos.length > 0 && (
                <div className="flex gap-2 pt-5">
                  {job.photos.map((p, i) => (
                    <img key={p} src={p} alt={`Your photo ${i + 1}`} className="h-24 min-w-0 flex-1 rounded-xl object-cover" />
                  ))}
                </div>
              )}
              <p className="mt-4 text-[15px]">Near {job.spot}</p>
            </div>
          </div>
        </section>
        <section aria-labelledby="who" className="px-5 pt-16 md:px-8 md:pt-24 2xl:px-12">
          <h2 id="who" className="text-3xl tracking-tight text-balance md:text-4xl">
            {people.length > 0 ? `${people.length} ${people.length === 1 ? trade.one : trade.people} at ${place}` : `No ${trade.people} at ${place} yet`}
          </h2>
          <p className="mt-2 text-lg text-muted">{people.length > 0 ? "Don’t want to wait? Ask one of them directly." : "Your job stays up, so the first one to join can answer it."}</p>
          {people.length > 0 && (
            <ul className="mt-6 grid gap-2.5">
              {people.map((p) => (
                <li key={p.id}>
                  <ProRow pro={p} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
