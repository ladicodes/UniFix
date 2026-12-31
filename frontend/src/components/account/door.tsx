import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Shelf } from "@/components/account/shelf";
import { Tag, type TagHandle } from "@/components/account/tag";
import { Link } from "@/components/link";
import { EXPO } from "@/components/motion";
import { api, IS_DEMO } from "@/lib/api";
import { CAMPUSES } from "@/lib/campus";
import { cn } from "@/lib/format";
import { setSession } from "@/lib/session";

type Mode = "in" | "up";
type Field = "name" | "email" | "password";
/** The account API asks for a city, so the campus stands in for it. */
const CITY: Record<string, string> = { unilag: "Lagos", lasu: "Lagos", ui: "Ibadan", oau: "Ile-Ife", unn: "Nsukka", abu: "Zaria", uniben: "Benin City", covenant: "Ota" };
const DEMO_EMAIL = "adaeze@demo.unifix";
const MAIN = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-btn px-6 text-[15px] font-medium text-white hover:bg-btn-hover disabled:opacity-60";
const TEXT_LINK = "inline-flex min-h-11 items-center text-brand underline decoration-1 underline-offset-4 hover:decoration-2";
const STEPS = 4;

/** Sign in and sign up. Joining asks one thing at a time, and each answer is written on your tag. */
export function Door({ mode, fixer = false }: { mode: Mode; fixer?: boolean }) {
  const up = mode === "up";
  const [fixes, setFixes] = useState<boolean | null>(fixer || null);
  const [campus, setCampus] = useState("");
  const [v, setV] = useState<Record<Field, string>>({ name: "", email: "", password: "" });
  const [checked, setChecked] = useState(false);
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState(false);
  const [who, setWho] = useState<{ name: string; fixes: boolean } | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const tag = useRef<TagHandle>(null);
  const navigate = useNavigate();
  const { pathname, state } = useLocation();

  const wrong: Record<Field, string> = {
    name: v.name.trim().length > 1 ? "" : "Write your name.",
    email: /^\S+@\S+\.\S+$/.test(v.email.trim()) ? "" : "Write your full email, like ada@mail.com.",
    password: !up ? (v.password ? "" : "Write your password.") : v.password.length >= 10 ? "" : "Use at least 10 characters.",
  };

  // Steps live in the browser's history, so Back goes to the question before. Never past one that's unanswered.
  const asked = (state as { step?: number } | null)?.step;
  const reach = fixes === null ? 0 : wrong.name ? 1 : !campus ? 2 : 3;
  const step = up ? Math.min(asked ?? (fixer ? 1 : 0), reach) : 3;
  const go = (to: number) => {
    setChecked(false);
    setFailed("");
    void navigate(pathname, { state: { step: to } });
  };
  const back = () => (asked === step && step > (fixer ? 1 : 0) ? void navigate(-1) : go(step - 1));

  const view = who ? "done" : step;
  const before = useRef(view);
  useEffect(() => {
    if (before.current === view) return;
    before.current = view;
    tag.current?.knock(0.35);
  }, [view]);

  const set = (f: Field) => (value: string) => {
    setV((o) => ({ ...o, [f]: value }));
    setFailed("");
    tag.current?.knock(0.05);
  };
  const line = (f: Field) => ({ id: f, value: v[f], onValue: set(f), error: checked ? wrong[f] : "" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setChecked(true);
    const bad = (up && step === 1 ? (["name"] as const) : (["email", "password"] as const)).find((f) => wrong[f]);
    if (bad) return form.current?.querySelector<HTMLElement>(`#${bad}`)?.focus();
    if (up && step === 1) return go(2);
    setBusy(true);
    try {
      const email = v.email.trim();
      const user = up
        ? await api.signUp({ name: v.name.trim(), email, password: v.password, role: fixes ? "professional" : "customer", city: CITY[campus]!, country: "NG" })
        : await api.signIn(email, v.password);
      setSession(user);
      setWho({ name: user.name, fixes: user.role === "professional" });
    } catch (err) {
      setFailed(err instanceof TypeError ? "We couldn’t reach UniFix. Check your connection and try again." : err instanceof Error ? err.message : "That didn’t work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const asFixer = who ? who.fixes : Boolean(fixes);
  const uni = CAMPUSES.find((c) => c.slug === campus);
  const rows: [string, string | undefined][] = up
    ? [["Campus", uni?.shortName], ["Here to", fixes === null ? undefined : fixes ? "Fix things" : "Get things fixed"]]
    : [["Here to", who ? (who.fixes ? "Fix things" : "Get things fixed") : undefined]];

  return (
    <main className="door">
      <div className="door-form">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14, transition: { duration: 0.14, ease: "easeIn" } }}
            transition={{ duration: 0.5, ease: EXPO }}
            // Moves the keyboard and screen readers on to the new question.
            onAnimationStart={() => {
              if (before.current === view && document.activeElement === document.body) form.current?.querySelector<HTMLElement>("[data-first]")?.focus({ preventScroll: true });
            }}
          >
            {who ? (
              <div role="status">
                <h1>You’re in, {who.name.split(" ")[0]}.</h1>
                <p className="door-sub">
                  {who.fixes ? "Your counter is ready. Jobs you take will stand on it." : up ? "Find someone to fix it. You only pay once you’ve agreed a price." : "Your jobs are where you left them."}
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href={who.fixes ? "/dashboard" : up ? "/#repairers" : "/dashboard"} className={MAIN}>
                    {who.fixes ? "Open my counter" : up ? "Find a repairer" : "My jobs"} <ArrowRight aria-hidden className="size-4" />
                  </Link>
                  {!who.fixes && (
                    <Link href="/requests/new" className="inline-flex min-h-11 items-center rounded-full border border-muted/40 px-6 text-[15px] font-medium hover:border-ink">
                      Post a job
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <form ref={form} noValidate onSubmit={submit}>
                {up && (
                  <div className="mb-5 flex h-11 items-center gap-3 text-sm text-muted">
                    {step > 0 && (
                      <button type="button" aria-label="Back" onClick={back} className="-ml-3 grid size-11 place-items-center rounded-full text-ink hover:bg-white">
                        <ArrowLeft aria-hidden className="size-5" />
                      </button>
                    )}
                    <span>
                      {step + 1} of {STEPS}
                    </span>
                  </div>
                )}

                {step === 0 && (
                  <>
                    <h1>What brings you here?</h1>
                    <div className="mt-6 grid gap-2.5">
                      {[
                        { f: false, title: "Something’s broken", text: "Find someone on campus to fix it" },
                        { f: true, title: "I fix things", text: "Take jobs around your campus" },
                      ].map(({ f, title, text }) => (
                        <Pick key={title} on={fixes === f} first={!f} onPick={() => { setFixes(f); go(1); }}>
                          <span className="block font-medium">{title}</span>
                          <span className="block text-sm text-muted">{text}</span>
                        </Pick>
                      ))}
                    </div>
                  </>
                )}

                {step === 1 && (
                  <>
                    <h1>What’s your name?</h1>
                    <p className="door-sub">{fixes ? "Customers will see it on your prices." : "Repairers will see it on your jobs."}</p>
                    <div className="mt-6 grid gap-5">
                      <Line {...line("name")} label="First and last name" autoComplete="name" first />
                      <button className={cn(MAIN, "justify-self-start")}>
                        Next <ArrowRight aria-hidden className="size-4" />
                      </button>
                    </div>
                  </>
                )}

                {step === 2 && (
                  <>
                    <h1>Which campus?</h1>
                    <div className="mt-6 grid grid-cols-2 gap-2.5">
                      {CAMPUSES.map((c, i) => (
                        <Pick key={c.slug} on={campus === c.slug} first={!i} onPick={() => { setCampus(c.slug); go(3); }}>
                          <span className="block font-medium">{c.shortName}</span>
                          <span className="block text-[13px] leading-snug text-muted">{c.name}</span>
                        </Pick>
                      ))}
                    </div>
                  </>
                )}

                {step === 3 && (
                  <>
                    <h1>{up ? "How will you sign in?" : "Welcome back"}</h1>
                    <div className="mt-6 grid gap-4">
                      <Line {...line("email")} label="Email" type="email" autoComplete={up ? "email" : "username"} first />
                      <Line {...line("password")} label="Password" hint={up ? "At least 10 characters" : undefined} type="password" autoComplete={up ? "new-password" : "current-password"} />
                      {failed && (
                        <p role="alert" className="rounded-xl bg-white px-4 py-3 text-[15px]">
                          {failed}
                        </p>
                      )}
                      <button disabled={busy} className={cn(MAIN, "mt-1 w-full")}>
                        {busy ? "One moment" : up ? "Create my account" : "Sign in"}
                      </button>
                    </div>
                  </>
                )}

                <p className="mt-5 text-sm text-muted">
                  {up ? "Already have an account? " : "New here? "}
                  <Link href={up ? "/sign-in" : "/sign-up"} className={TEXT_LINK}>
                    {up ? "Sign in" : "Create an account"}
                  </Link>
                </p>
                {IS_DEMO && step === 3 && (
                  <p className="text-[13px] text-muted">
                    Preview: accounts stay in this browser, so don’t use a real password.{" "}
                    {!up && (
                      <button type="button" onClick={() => setV((o) => ({ ...o, email: DEMO_EMAIL, password: "demo-password" }))} className={TEXT_LINK}>
                        Fill in a demo account
                      </button>
                    )}
                  </p>
                )}
              </form>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <Shelf />
      <Tag ref={tag} name={who?.name ?? v.name.trim()} rows={rows} dark={asFixer} away={!up && !who} stamped={Boolean(who)} />
    </main>
  );
}

function Pick({ on, first, onPick, children }: { on: boolean; first: boolean; onPick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} data-first={first || undefined} onClick={onPick} className="pick">
      <span className="min-w-0">{children}</span>
      {on && <Check aria-hidden className="ml-auto size-4 shrink-0 text-brand" />}
    </button>
  );
}

function Line({ id, label, hint, value, onValue, error, first, type = "text", ...rest }: { id: string; label: string; hint?: string; value: string; onValue: (v: string) => void; error: string; first?: boolean; type?: string; autoComplete: string }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={shown ? "text" : type}
          value={value}
          data-first={first || undefined}
          onChange={(e) => onValue(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? `${id}-note` : undefined}
          className={cn("line-field", type === "password" && "pr-16")}
          {...rest}
        />
        {type === "password" && (
          <button type="button" aria-pressed={shown} aria-label="Show password" onClick={() => setShown(!shown)} className="absolute top-0 right-1 h-11 px-2.5 text-sm text-brand">
            {shown ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {(error || hint) && (
        <p id={`${id}-note`} className={cn("mt-1.5 text-sm", !error && "text-muted")}>
          {error || hint}
        </p>
      )}
    </div>
  );
}
