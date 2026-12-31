import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router";
import { titleOf } from "@/routes";

/** Where each visited entry was scrolled to, so Back returns to the same spot. */
const spots = new Map<string, number>();

/** Runs when a page has arrived: sets the title, then goes to the top, the #section, or the old spot. */
export function Arrive() {
  const { key, pathname, hash } = useLocation();
  const how = useNavigationType();
  const last = useRef<string | null>(null);

  useLayoutEffect(() => {
    document.title = titleOf(pathname);
    const first = last.current === null;
    const same = last.current === pathname;
    last.current = pathname;
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (how === "POP" && spots.has(key)) window.scrollTo({ top: spots.get(key), behavior: "instant" });
    else if (target) target.scrollIntoView({ behavior: same ? "auto" : "instant" });
    else if (!first && !same) window.scrollTo({ top: 0, behavior: "instant" });

    const keep = () => void spots.set(key, window.scrollY);
    window.addEventListener("scroll", keep, { passive: true });
    return () => window.removeEventListener("scroll", keep);
  }, [key, pathname, hash, how]);

  return null;
}
