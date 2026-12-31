import { ArrowLeftRight, Bell, Ellipsis, LogIn, LogOut, Map as MapIcon, MessageCircle, Plus, UserRound, Wallet, Wrench } from "lucide-react";
import { motion } from "motion/react";
import { useLocation } from "react-router";
import { Link } from "@/components/link";
import { Logo, Mark } from "@/components/logo";
import { setSide, useDesk } from "@/lib/desk";
import { useParam } from "@/lib/param";
import { initials } from "@/lib/format";
import { useNews, useSide, useThreads } from "@/lib/news";
import { signOut, useSession } from "@/lib/session";
import { JOB_STATE, SHOP_STATE } from "./parts";

const PLACES = [
  { href: "/dashboard", label: "Counter", icon: Wrench },
  { href: "/dashboard/map", label: "Map", icon: MapIcon },
  { href: "/dashboard/messages", label: "Messages", icon: MessageCircle },
  { href: "/dashboard/money", label: "Money", icon: Wallet },
];
const Count = ({ n }: { n: number }) =>
  n > 0 && (
    <span className="nav-count">
      {n}
      <span className="sr-only"> new</span>
    </span>
  );

/** The way around once you're inside: a rail down the side on a computer, a plain bar and tabs on a phone. */
export function Rail() {
  const path = useLocation().pathname.replace(/(.)\/$/, "$1");
  const user = useSession();
  const { read, me } = useDesk();
  const news = useNews().filter((n) => !read.includes(n.id)).length;
  const threads = useThreads();
  const going = threads.filter((t) => t.job?.stage !== "released").slice(0, 3);
  const unread = threads.reduce((n, t) => n + t.fresh, 0);
  const fixer = useSide() === "repairer";
  const chatting = Boolean(useParam("with")) && path === "/dashboard/messages";
  const job = path.startsWith("/jobs/");
  const here = (href: string) => (href === "/dashboard" ? path === href || path.startsWith("/jobs") : path === href);
  const you = { href: "/dashboard/you", label: "You", icon: UserRound };
  const alerts = { href: "/dashboard/alerts", label: "Alerts", icon: Bell };
  const at = [...PLACES, alerts, you].find((p) => here(p.href));
  const face = user && (
    <span aria-hidden className="rail-face">
      {initials(user.name)}
    </span>
  );
  return (
    <>
      <header className="rail">
        <Link href="/" className="rail-mark">
          <Logo className="wide h-7 text-brand" />
          <Mark className="slim size-8 text-brand" />
        </Link>
        <nav aria-label="Dashboard">
          {[...PLACES, alerts].map((p) => (
            <Link key={p.href} href={p.href} aria-current={here(p.href) ? "page" : undefined}>
              {here(p.href) && <motion.span layoutId="rail-here" initial={false} className="rail-here" transition={{ type: "spring", stiffness: 480, damping: 40 }} />}
              <p.icon aria-hidden className="size-5" strokeWidth={1.8} />
              <span className="flex-1">{p.label}</span>
              <Count n={p.label === "Messages" ? unread : p.label === "Alerts" ? news : 0} />
            </Link>
          ))}
        </nav>
        {!fixer && (
          <Link href="/requests/new" className="rail-new">
            <Plus aria-hidden className="size-5" />
            Post a job
          </Link>
        )}
        {going.length > 0 && (
          <section aria-labelledby="going" className="rail-going">
            <h2 id="going">{fixer ? "On your bench" : "Getting fixed"}</h2>
            <ul>
              {going.map((t) => (
                <li key={t.id}>
                  <Link href={`/dashboard?thing=${t.id}`}>
                    <img alt="" src={`/room/thing-${t.trade}${t.fixed ? "-fixed" : ""}-small.avif`} width={180} height={180} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{t.about}</span>
                      <span className="block truncate text-[13px] text-muted">{t.job ? JOB_STATE[t.job.stage] : SHOP_STATE[t.bench!.stage]}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <div key={path} className="rail-you">
          <button type="button" popoverTarget="you-menu" aria-label="Your account">
            <i aria-hidden className="rail-string" />
            <span className="rail-tag">
              <span className="block truncate text-lg leading-tight tracking-tight">{user ? user.name : "Your name here"}</span>
              <span className="mt-0.5 block truncate text-[13px] text-white/80">{user ? me.hall : "You’re looking around"}</span>
              <span className="mt-3 flex items-center justify-between border-t border-white/25 pt-2 text-[13px]">
                {fixer ? "Repairer" : "Customer"}
                <Ellipsis aria-hidden className="size-4.5" />
              </span>
            </span>
            {face ?? (
              <span aria-hidden className="rail-face">
                <UserRound className="size-4.5" />
              </span>
            )}
          </button>
          <div id="you-menu" popover="auto" className="rail-menu">
            {user && <p className="truncate px-3 pt-1.5 pb-2 text-[13px] text-muted">{user.email}</p>}
            <Link href={you.href}>
              <UserRound aria-hidden /> Your details
            </Link>
            <button
              type="button"
              onClick={() => {
                document.getElementById("you-menu")?.hidePopover();
                setSide(fixer ? "customer" : "repairer");
              }}
            >
              <ArrowLeftRight aria-hidden /> See the {fixer ? "customer" : "repairer"} side
            </button>
            {user ? (
              <button type="button" onClick={() => void signOut()}>
                <LogOut aria-hidden /> Sign out
              </button>
            ) : (
              <Link href="/sign-in">
                <LogIn aria-hidden /> Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      <header className="appbar">
        <Link href="/" aria-label="UniFix home" className="grid size-11 place-items-center">
          <Mark className="size-7 text-brand" />
        </Link>
        <p className="flex-1 text-lg font-medium">{job ? "Job" : at?.label}</p>
        <Link href={alerts.href} aria-label={news ? `Alerts, ${news} new` : "Alerts"} aria-current={here(alerts.href) ? "page" : undefined} className="nav-bell">
          <Bell aria-hidden className="size-5" strokeWidth={1.8} />
          {news > 0 && (
            <span aria-hidden className="nav-count">
              {news}
            </span>
          )}
        </Link>
        {user ? (
          <Link href={you.href} aria-label="You" className="grid size-11 place-items-center">
            {face}
          </Link>
        ) : (
          <Link href="/sign-in" className="inline-flex min-h-11 items-center px-2 text-[15px] font-medium text-brand">
            Sign in
          </Link>
        )}
      </header>
      {!job && !chatting && (
        <nav aria-label="Dashboard" className="tabs">
          {[...PLACES, you].map((p) => (
            <Link key={p.href} href={p.href} aria-current={here(p.href) ? "page" : undefined}>
              <p.icon aria-hidden className="size-5" strokeWidth={1.8} />
              {p.label}
              {p.label === "Messages" && <Count n={unread} />}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
