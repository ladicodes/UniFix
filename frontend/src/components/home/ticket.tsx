import { BadgeCheck, Check } from "lucide-react";

/** The tear, as [how far along, how deep in px]. Both halves are cut from the same line, so they fit back together. */
const TEAR = [[0, 9], [6, 3], [11, 12], [17, 7], [22, 16], [29, 8], [33, 13], [40, 2], [46, 10], [51, 5], [57, 17], [63, 9], [68, 14], [75, 4], [80, 11], [87, 6], [93, 15], [100, 8]] as const;
const DEEP = 18;

/** A cut-out for each half: torn on the right or left on wide screens, and on the top or bottom on phones. */
const cut = (you: boolean, grow: number) => {
  const wide = TEAR.map(([t, d]) => `${you ? `calc(100% - ${d - grow}px)` : `${DEEP - d - grow}px`} ${t}%`);
  const tall = TEAR.map(([t, d]) => `${t}% ${you ? `${DEEP - d - grow}px` : `calc(100% - ${d - grow}px)`}`);
  return {
    "--cut-wide": `polygon(${you ? "0 0," : "100% 0,"}${wide.join(",")},${you ? "0 100%" : "100% 100%"})`,
    "--cut-tall": `polygon(${you ? "" : "0 0,"}${tall.join(",")},${you ? "100% 100%,0 100%" : "100% 0"})`,
  } as React.CSSProperties;
};
export const CUTS = { you: [cut(true, 3), cut(true, 0)], them: [cut(false, 3), cut(false, 0)] };

export function Head({ name, whose, checked }: { name: string; whose: string; checked?: boolean }) {
  return (
    <div className="flex min-h-11 shrink-0 items-center gap-1.5 border-b border-dashed border-muted/50 px-4 lg:min-h-12 lg:px-5">
      <span className="truncate font-medium lg:text-lg">{name}</span>
      {checked && <BadgeCheck aria-hidden className="size-5 shrink-0 fill-brand text-white" />}
      <span className="ml-auto shrink-0 text-sm text-muted">{whose}</span>
    </div>
  );
}

/** The stamp that lands across the seam once both halves are back together. */
export const Stamp = ({ children = "Fixed" }: { children?: React.ReactNode }) => (
  <span className="inline-flex items-center gap-2 rounded-xl border-4 border-brand bg-white/85 px-4 py-1 text-2xl tracking-tight text-brand lg:px-6 lg:py-2 lg:text-5xl">
    <Check aria-hidden className="size-[0.85em]" /> {children}
  </span>
);
