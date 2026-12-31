import { ChevronRight, Heart } from "lucide-react";
import { useState } from "react";
import { Tag } from "@/components/account/tag";
import map from "@/components/home/city.json";
import { Link } from "@/components/link";
import { CAMPUSES, PROS, tradeOf, WHEN, type CampusSlug, type TradeSlug } from "@/lib/campus";
import { markRead, setMe, toggleSaved, useDesk, type Me } from "@/lib/desk";
import { cn, money } from "@/lib/format";
import { useNews, useSide, useThreads } from "@/lib/news";
import { HALLS, JOB_SPOTS, spotOf, walk, type Spot } from "@/lib/places";
import { useSession } from "@/lib/session";
import { useShop } from "@/lib/shop";
import { Thing } from "./object";
import { MAIN, TEXT, things } from "./parts";

const DO: Record<string, string> = { finished: "Check it", quoted: "See the price", new: "Send a price", agreed: "Start the job", working: "See the job", checking: "See the job", reported: "See the job", released: "See the job" };

/** What has happened. What needs you stands on a bench of its own; the rest is a log. */
export function Alerts() {
  const news = useNews();
  const { read } = useDesk();
  const fresh = news.filter((n) => !read.includes(n.id));
  const old = news.filter((n) => read.includes(n.id));
  return (
    <div className="dash-wrap dash-page alerts">
      <div className="flex flex-wrap items-center justify-between gap-x-6">
        <h1 className="text-5xl tracking-[-0.035em]">{fresh.length ? `${things(fresh.length)} to look at` : "You’re all caught up"}</h1>
        {fresh.length > 0 && (
          <button type="button" onClick={() => markRead(news.map((n) => n.id))} className={TEXT}>
            Mark all as read
          </button>
        )}
      </div>
      {fresh.length > 0 && (
        <ul aria-label="New" className="alerts-new">
          {fresh.map((n) => (
            <li key={n.id}>
              <Link href={n.href} onClick={() => markRead([n.id])}>
                <span className="alerts-says">
                  <span className="block text-sm text-muted">{n.when}</span>
                  <span className="mt-1 block text-3xl leading-tight tracking-tight text-balance">{n.title}</span>
                  <span className="mt-1.5 block text-[15px] text-muted">{n.text}</span>
                  <span className={cn(MAIN, "mt-5")}>{DO[n.id.split(":")[1]!] ?? "Open"}</span>
                </span>
                <Thing trade={n.trade} fixed={n.fixed} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="alerts-low">
        <section aria-labelledby="earlier" className="panel">
          <h2 id="earlier" className="text-3xl tracking-tight">Earlier</h2>
          {old.length ? (
            <ol className="alerts-log">
              {old.map((n) => (
                <li key={n.id}>
                  <time>{n.when}</time>
                  <Link href={n.href}>
                    <img alt="" src={`/room/thing-${n.trade}${n.fixed ? "-fixed" : ""}-small.avif`} width={180} height={180} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{n.title}</span>
                      <span className="block text-[15px] text-muted">{n.text}</span>
                    </span>
                    <ChevronRight aria-hidden className="size-4.5 shrink-0 text-muted" />
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-2 text-[15px] text-muted">Alerts you’ve read will be kept here.</p>
          )}
        </section>
        <Tell />
      </div>
    </div>
  );
}

const TELL = [
  { key: "prices", mine: "Someone sends a price", theirs: "A customer pays in", stage: ["quoted", "agreed"] },
  { key: "messages", mine: "Someone messages you", theirs: "Someone messages you", stage: [] },
  { key: "checks", mine: "A job is ready to check", theirs: "Something breaks near you", stage: ["finished", "new"] },
] as const;

/** What we tell you about, with the last time each one happened. */
function Tell() {
  const fixer = useSide() === "repairer";
  const { me } = useDesk();
  const news = useNews();
  const threads = useThreads();
  /** The last time each alert would have gone off. */
  const last = (key: string, stages: readonly string[]) => {
    if (key === "messages") {
      const t = threads.find((x) => x.messages.at(-1)?.from === "them" && x.messages.at(-1)?.text);
      return t && { trade: t.trade, fixed: t.fixed, text: `${t.person.split(" ")[0]}: “${t.messages.at(-1)!.text}”` };
    }
    const n = news.find((x) => stages.some((st) => x.id.endsWith(`:${st}`)));
    return n && { trade: n.trade, fixed: n.fixed, text: n.title };
  };

  return (
    <section aria-labelledby="tell" className="panel">
      <h2 id="tell" className="flex min-h-11 items-center text-3xl tracking-tight">Tell me when</h2>
      <div className="you-tell">
        {TELL.map(({ key, mine, theirs, stage }) => {
          const was = last(key, stage);
          return (
            <label key={key}>
              {was && <img alt="" src={`/room/thing-${was.trade}${was.fixed ? "-fixed" : ""}-small.avif`} width={180} height={180} />}
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{fixer ? theirs : mine}</span>
                {was && <span className="block truncate text-sm text-muted">{was.text}</span>}
              </span>
              <input type="checkbox" role="switch" className="switch" checked={me.tell[key]} onChange={(e) => setMe({ tell: { ...me.tell, [key]: e.target.checked } })} />
            </label>
          );
        })}
      </div>
    </section>
  );
}

/** Your corner of the campus from above. It moves when you do. */
function Corner({ at, people }: { at: Spot; people: { id: string; trade: TradeSlug; name: string; at: Spot; far: number }[] }) {
  const stop = map.stops.find((s) => s.at[0] === at[0] && s.at[1] === at[1])!;
  return (
    <div aria-hidden className="corner" style={{ "--x": at[0] / 100, "--y": at[1] / 100 } as React.CSSProperties}>
      <div className="corner-world">
        <img alt="" src="/city/campus-small.avif" width={1920} height={1140} />
        <img key={stop.id} alt="" src={`/city/${stop.id}.avif`} className="corner-close" style={{ left: `${stop.box[0]}%`, top: `${stop.box[1]}%`, width: `${map.close * 100}%` }} />
        {people.map((p) => (
          <span key={p.id} className="corner-pin" style={{ left: `${p.at[0]}%`, top: `${p.at[1]}%` }}>
            <img alt="" src={`/room/thing-${p.trade}-fixed-small.avif`} width={180} height={180} />
            <b>{p.name}, {p.far} min</b>
          </span>
        ))}
        <span className="corner-you" style={{ left: `${at[0]}%`, top: `${at[1]}%` }}>
          <b>You</b>
        </span>
      </div>
    </div>
  );
}

/** Your details, who you've saved, and what we tell you about. */
export function You() {
  const user = useSession();
  const fixer = useSide() === "repairer";
  const { me, saved } = useDesk();
  const { jobs: bench } = useShop();
  // Only what you've changed, so details kept on this device still show up after the page loads.
  const [edits, setEdits] = useState<Partial<Me>>({});
  const [said, setSaid] = useState("");
  const draft = { ...me, ...edits };
  const edit = (part: Partial<Me>) => setEdits({ ...edits, ...part });
  const phone = draft.phone.replace(/[\s-]/g, "");
  const wrong = phone && !/^(\+?\d{10,14})$/.test(phone);
  const mapped = draft.campus === "unilag";
  const you = HALLS.find((h) => h.name === draft.hall) ?? HALLS[0]!;

  const near = PROS.flatMap((p) => {
    const at = mapped && p.campuses.includes("unilag") ? spotOf(p) : undefined;
    return at ? [{ ...p, at, far: walk(you.at, at) }] : [];
  }).sort((a, b) => a.far - b.far);
  const people = PROS.filter((p) => saved.includes(p.id));
  const maybe = near.filter((p) => p.availability === "now" && !saved.includes(p.id)).slice(0, Math.max(0, 4 - people.length));
  const pins = fixer
    ? bench.map((j) => ({ id: j.id, trade: j.trade, name: j.customer, at: JOB_SPOTS[j.id]!, far: walk(you.at, JOB_SPOTS[j.id]!) }))
    : near.filter((p) => p.availability === "now").slice(0, 5).map((p) => ({ id: p.id, trade: p.trade, name: p.name.split(" ")[0]!, at: p.at, far: p.far }));

  return (
    <div className="dash-wrap dash-page you">
      <section aria-label="Your details" className="you-top">
        {mapped && <Corner at={you.at} people={pins} />}
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (wrong) return setSaid("");
            setMe(edits);
            setEdits({});
            setSaid("Saved on this device.");
          }}
          onChange={() => setSaid("")}
          className="you-form"
        >
          <div className="min-w-0">
            <h1 className="text-4xl tracking-[-0.03em] wrap-anywhere">{user?.name ?? "You"}</h1>
            <p className="mt-0.5 text-[15px] wrap-anywhere text-muted">{user ? user.email : "You’re looking around without an account."}</p>
          </div>
          <div>
            <label htmlFor="campus" className="field-label">Campus</label>
            <select id="campus" value={draft.campus} onChange={(e) => edit({ campus: e.target.value as CampusSlug, hall: e.target.value === "unilag" ? HALLS[0]!.name : "" })} className="line-field">
              {CAMPUSES.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="hall" className="field-label">Nearest place</label>
            {mapped ? (
              <select id="hall" value={you.name} onChange={(e) => edit({ hall: e.target.value })} className="line-field">
                {HALLS.map((h) => (
                  <option key={h.name}>{h.name}</option>
                ))}
              </select>
            ) : (
              <>
                <input id="hall" value={draft.hall} maxLength={40} onChange={(e) => edit({ hall: e.target.value })} aria-describedby="hall-note" className="line-field" />
                <p id="hall-note" className="mt-1.5 text-sm text-muted">Only UNILAG is on the map so far.</p>
              </>
            )}
          </div>
          <div>
            <label htmlFor="phone" className="field-label">Phone</label>
            <input id="phone" type="tel" autoComplete="tel" value={draft.phone} onChange={(e) => edit({ phone: e.target.value })} aria-invalid={Boolean(wrong)} aria-describedby="phone-note" className="line-field" />
            <p id="phone-note" className="mt-1.5 text-sm text-muted">{wrong ? "That number looks too short or too long." : fixer ? "Shared once a customer has paid in." : "Shared with a repairer once you’ve accepted a price."}</p>
          </div>
          <div className="flex items-center gap-4">
            <button className={MAIN}>Save</button>
            <p role="status" className="text-sm text-muted">{said}</p>
          </div>
        </form>
        {/* The tag from when you joined. It changes as you type. */}
        <div className="you-tag">
          <Tag name={user?.name ?? "You"} dark={fixer} away={false} stamped={false} rows={[["Campus", CAMPUSES.find((c) => c.slug === draft.campus)!.shortName], ["Near", draft.hall]]} />
        </div>
      </section>

      <div className="you-low">
        <section aria-labelledby="saved" className="panel you-shelf">
          <div className="flex flex-wrap items-center justify-between gap-x-6">
            <h2 id="saved" className="text-3xl tracking-tight">{fixer ? "People you’re fixing for" : "People you saved"}</h2>
            <Link href="/dashboard/map" className={TEXT}>Open the map</Link>
          </div>
          <ul>
            {fixer
              ? bench.map((j) => (
                  <li key={j.id}>
                    <Link href={`/dashboard/messages?with=${j.id}`} className="you-stand">
                      <img alt="" src={`/room/thing-${j.trade}${j.stage === "checking" ? "-fixed" : ""}.avif`} width={720} height={720} />
                      <span className="block font-medium">{j.customer}</span>
                      <span className="block text-sm text-muted">{j.what}</span>
                      <span className="block text-sm text-muted">{j.spot}</span>
                    </Link>
                  </li>
                ))
              : [...people, ...maybe].map((p) => {
                  const kept = saved.includes(p.id);
                  const far = near.find((n) => n.id === p.id)?.far;
                  return (
                    <li key={p.id} data-kept={kept || undefined}>
                      <Link href={`/pros/${p.id}`} className="you-stand">
                        <img alt="" src={`/room/thing-${p.trade}-fixed.avif`} width={720} height={720} />
                        <span className="block font-medium">{p.name}</span>
                        <span className="block text-sm text-muted">{tradeOf(p.trade).label}</span>
                        <span className="block text-sm text-muted">From {money(p.startingPrice, "NGN")}</span>
                        <span className="block text-sm text-muted">{WHEN[p.availability]}{far !== undefined && `, ${far} min`}</span>
                      </Link>
                      <button type="button" aria-pressed={kept} aria-label={`Save ${p.name}`} onClick={() => toggleSaved(p.id)}>
                        <Heart aria-hidden className={cn("size-4.5", kept && "fill-current")} />
                      </button>
                    </li>
                  );
                })}
          </ul>
          {!fixer && maybe.length > 0 && <p className="mt-4 text-sm text-muted">{people.length ? "A filled heart is someone you saved. The others are free now and closest to you." : "Nobody saved yet. These people are free now and closest to you."}</p>}
        </section>

        <Tell />
      </div>
    </div>
  );
}
