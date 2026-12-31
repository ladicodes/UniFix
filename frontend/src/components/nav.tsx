import { Link } from "@/components/link";
import { useLocation } from "react-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { ChevronDown, ChevronRight, CircleHelp, ClipboardList, Eye, Flag, Menu, UserPlus, Wallet, X, type LucideIcon } from "lucide-react";
import { findPros } from "@/lib/campus";
import { cn } from "@/lib/format";
import { useSession } from "@/lib/session";
import { setFind, useRequests, type Find } from "@/lib/requests";
import { Rail } from "./dash/rail";
import { Logo } from "./logo";
import { Arrow } from "./pill";
import { TRADE_ICONS } from "./trade-icons";

interface Item {
  href: string;
  icon: LucideIcon;
  title: string;
  text: string;
  find?: Find;
}
const trade = (slug: keyof typeof TRADE_ICONS, title: string, text: string): Item => ({ href: "/#repairers", icon: TRADE_ICONS[slug], title, text, find: { trade: slug, q: "" } });

const MENUS: { label: string; items: Item[]; feature?: boolean }[] = [
  {
    label: "Find help",
    feature: true,
    items: [
      trade("phone-repair", "Phones", "Screens, batteries, charging"),
      trade("laptop-repair", "Laptops", "Keyboards, storage, Windows"),
      trade("electrician", "Electrical", "Lights, sockets, fans"),
      trade("plumber", "Plumbing", "Taps, drains, toilets"),
      trade("laundry", "Laundry", "Wash, iron, bedding"),
      trade("tailor", "Tailoring", "Zips, hems, mending"),
    ],
  },
  {
    label: "Your money",
    items: [
      { href: "/#how", icon: Wallet, title: "Where it sits", text: "Follow ₦12,000 through a repair" },
      { href: "/#what-if", icon: Flag, title: "If it isn’t fixed", text: "Try each ending yourself" },
      { href: "/#help", icon: CircleHelp, title: "Questions", text: "Fees, delays and disputes" },
    ],
  },
  {
    label: "For repairers",
    items: [
      { href: "/join", icon: UserPlus, title: "Join UniFix", text: "Take jobs around your campus" },
      { href: "/#fixers", icon: Eye, title: "See the money first", text: "It’s held before you start" },
    ],
  },
];
const PLAIN = [{ href: "/#repairers", label: "Repairers" }];
const GLIDE = { type: "spring", stiffness: 420, damping: 38 } as const;

/** The dashboard has its own way around; every other page gets the bar. */
export function TopBar() {
  return /^\/(dashboard|jobs)(\/|$)/.test(useLocation().pathname) ? <Rail /> : <SiteBar />;
}

/** The bar on the site's pages. It starts as part of the page and becomes a white island once you scroll. */
function SiteBar() {
  const path = useLocation().pathname.replace(/(.)\/$/, "$1");
  const user = useSession();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const closing = useRef(0);
  const [hot, setHot] = useState<string | null>(null);
  const [spot, setSpot] = useState({ x: 0, w: 0, h: 0 });
  const panel = useRef<HTMLDivElement>(null);
  const { campus } = useRequests();
  const menu = MENUS.find((m) => m.label === open);
  const island = scrolled || sheet || path !== "/";
  const account = user ? { href: "/dashboard", label: "Open UniFix" } : { href: "/sign-in", label: "Sign in" };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(null);
      setSheet(false);
    };
    const onPointer = (e: PointerEvent) => !bar.current?.contains(e.target as Node) && setOpen(null);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      clearTimeout(closing.current);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = sheet ? "hidden" : "";
    return () => void (document.body.style.overflow = "");
  }, [sheet]);

  // The panel is one piece that slides and resizes under whichever word is open.
  useLayoutEffect(() => {
    const at = bar.current?.querySelector<HTMLElement>('[aria-expanded="true"].nav-word');
    const inside = panel.current;
    if (!at || !inside) return;
    const [w, h] = [inside.offsetWidth, inside.offsetHeight];
    const pill = at.offsetParent!.getBoundingClientRect();
    const middle = at.offsetLeft + at.offsetWidth / 2;
    const x = Math.min(Math.max(middle - w / 2, 16 - pill.left), innerWidth - 16 - w - pill.left);
    setSpot({ x, w, h });
  }, [open]);

  const show = (label: string | null) => {
    clearTimeout(closing.current);
    setOpen(label);
  };
  // A short wait, so crossing the gap between the bar and the panel doesn't close it.
  const leave = () => {
    clearTimeout(closing.current);
    closing.current = window.setTimeout(() => setOpen(null), 160);
  };
  const go = (item: Item) => {
    if (item.find) setFind(item.find);
    show(null);
    setSheet(false);
  };

  return (
    <MotionConfig reducedMotion="user">
      <header ref={bar} className={cn("landing l-nav", island && "island")}>
        <div className="l-nav-in">
          <Link className="l-brand" href="/" onClick={() => setSheet(false)}>
            <Logo className="h-7 text-brand md:h-8" />
          </Link>
          <nav className="l-pill" aria-label="Main" onPointerEnter={() => clearTimeout(closing.current)} onPointerLeave={(e) => {
              setHot(null);
              if (e.pointerType === "mouse") leave();
            }}>
            {MENUS.map((m) => (
              <button
                key={m.label}
                type="button"
                className="nav-word"
                aria-expanded={open === m.label}
                onPointerEnter={(e) => {
                  if (e.pointerType !== "mouse") return;
                  setHot(m.label);
                  show(m.label);
                }}
                onClick={(e) => show((e.nativeEvent as PointerEvent).pointerType !== "mouse" && open === m.label ? null : m.label)}
              >
                {(hot ?? open) === m.label && <motion.span layoutId="nav-hot" className="nav-hot" transition={GLIDE} />}
                {m.label} <ChevronDown aria-hidden className={cn("size-3.5 opacity-60 transition-transform duration-300", open === m.label && "rotate-180")} />
              </button>
            ))}
            {PLAIN.map((l) => (
              <Link key={l.href} href={l.href} onPointerEnter={() => {
                setHot(l.label);
                show(null);
              }} onClick={() => setFind({ trade: null, q: "" })} aria-current={path.startsWith("/pros") ? "true" : undefined}>
                {hot === l.label && <motion.span layoutId="nav-hot" className="nav-hot" transition={GLIDE} />}
                {l.label}
                {path.startsWith("/pros") && <span aria-hidden className="nav-here" />}
              </Link>
            ))}
            <AnimatePresence>
              {menu && (
                <motion.div className="mega-wrap" initial={{ opacity: 0, y: -8, x: spot.x }} animate={{ opacity: 1, y: 0, x: spot.x }} exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }} transition={{ ...GLIDE, opacity: { duration: 0.18 } }}>
                  <motion.div className="mega" initial={false} animate={spot.w ? { width: spot.w, height: spot.h } : undefined} transition={GLIDE}>
                    <motion.div ref={panel} key={menu.label} className={cn("mega-in", !menu.feature && "slim")} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
                      <div className={cn("mega-items", menu.items.length > 4 && "two")}>
                        {menu.items.map((item) => {
                          const free = item.find ? findPros({ campus, trade: item.find.trade, q: "" }).filter((p) => p.availability === "now").length : 0;
                          return (
                            <Link key={item.title} className="mega-item" href={item.href} onClick={() => go(item)}>
                              <span className="mega-icon">
                                <item.icon aria-hidden className="size-5" strokeWidth={1.7} />
                              </span>
                              <span>
                                <b>{item.title}</b>
                                <small>{item.text}</small>
                              </span>
                              {free > 0 && <em>{free} free</em>}
                            </Link>
                          );
                        })}
                      </div>
                      {menu.feature && (
                        <Link className="mega-feature" href="/requests/new" onClick={() => show(null)}>
                          <b>Not sure who to ask?</b>
                          <span>Post the job once and let the prices come to you.</span>
                          <span aria-hidden className="torn-off absolute -right-4 -bottom-3 left-8 block h-26 rotate-[-7deg] rounded-t-2xl bg-white p-4 text-ink">
                            <ClipboardList className="size-5 text-brand" />
                            <span className="mt-1.5 block text-sm leading-tight font-medium">My standing fan stopped turning</span>
                          </span>
                        </Link>
                      )}
                    </motion.div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </nav>
          <div className="l-nav-right">
              <Link className="btn btn-dark btn-sm" href={account.href} onClick={() => setSheet(false)}>
                {account.label} <Arrow />
              </Link>
            <button type="button" className="l-menu" aria-label={sheet ? "Close menu" : "Open menu"} aria-expanded={sheet} onClick={() => setSheet(!sheet)}>
              {sheet ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
            </button>
          </div>
        </div>
      </header>
      {sheet && (
        <div className="landing l-sheet lg:hidden">
          <nav aria-label="Menu">
            {[
              { href: "/#repairers", label: "Repairers" },
              { href: "/#how", label: "Where your money sits" },
              { href: "/#what-if", label: "If it isn’t fixed" },
              { href: "/#help", label: "Questions" },
              { href: "/join", label: "I fix things" },
              account,
            ].map((l) => (
              <Link key={l.label} href={l.href} onClick={() => setSheet(false)}>
                {l.label} <ChevronRight aria-hidden className="size-5" />
              </Link>
            ))}
          </nav>
          <Link className="btn btn-dark" href="/requests/new" onClick={() => setSheet(false)}>
            Post a job <Arrow />
          </Link>
        </div>
      )}
    </MotionConfig>
  );
}
