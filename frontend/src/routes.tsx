import { lazy, type ComponentType } from "react";
import { PROS, tradeOf } from "@/lib/campus";
import { JOB_IDS } from "@/lib/job-ids";
import { proOf } from "@/lib/records";

type Load = () => Promise<{ default: ComponentType }>;
type Page = { path: string; title: string; load: Load };

const PAGES: Page[] = [
  { path: "/", title: "UniFix", load: () => import("@/pages/home") },
  { path: "/sign-in", title: "Sign in | UniFix", load: () => import("@/pages/sign-in") },
  { path: "/sign-up", title: "Join | UniFix", load: () => import("@/pages/sign-up") },
  { path: "/join", title: "Join as a repairer | UniFix", load: () => import("@/pages/join") },
  ...[["", "Your counter"], ["/messages", "Messages"], ["/map", "Map"], ["/money", "Money"], ["/alerts", "Alerts"], ["/you", "You"]].map(([part, name]) => ({ path: `/dashboard${part}`, title: `${name} | UniFix`, load: () => import("@/pages/dashboard") })),
  { path: "/jobs", title: "My jobs | UniFix", load: () => import("@/pages/dashboard") },
  { path: "/jobs/:id", title: "Job | UniFix", load: () => import("@/pages/job") },
  { path: "/requests/new", title: "Post a job | UniFix", load: () => import("@/pages/post") },
  { path: "/pros/:id", title: "", load: () => import("@/pages/pro") },
];

export const ROUTES = PAGES.map((page) => ({ ...page, View: lazy(page.load) }));

const clean = (path: string) => path.replace(/[?#].*$/, "").replace(/(.)\/+$/, "$1") || "/";
const pageFor = (path: string) => PAGES.find((page) => new RegExp(`^${page.path.replace(":id", "[^/]+")}$`).test(clean(path)));

export function titleOf(path: string) {
  const at = clean(path);
  if (at.startsWith("/pros/")) {
    const pro = proOf(at.slice(6));
    return pro ? `${pro.name}, ${tradeOf(pro.trade).one} | UniFix` : "Not here | UniFix";
  }
  return pageFor(at)?.title ?? "Not here | UniFix";
}

/** Fetches a page's code before it's opened, so the click feels instant. */
export const warm = (path: string) => void pageFor(path)?.load().catch(() => {});

/** Every address the build writes out as finished HTML. */
export const PATHS = [
  ...PAGES.map((page) => page.path).filter((path) => !path.includes(":")),
  ...PROS.map((pro) => `/pros/${pro.id}`),
  ...JOB_IDS.map((id) => `/jobs/${id}`),
];
