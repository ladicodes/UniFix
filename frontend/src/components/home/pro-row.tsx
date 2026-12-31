import { Link } from "@/components/link";
import { BadgeCheck } from "lucide-react";
import { tradeOf, type CampusPro } from "@/lib/campus";
import { cn, initials, money } from "@/lib/format";
import { workOf } from "@/lib/records";

/** One person in the directory. The bar is their whole record, split by kind of repair, so you can compare people by eye. */
export function ProRow({ pro }: { pro: CampusPro }) {
  const [most, ...rest] = workOf(pro);
  return (
    <Link href={`/pros/${pro.id}`} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-4 rounded-[1.75rem] bg-ground p-3.5 transition-colors hover:bg-[#e6ebf7] md:px-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)_auto] lg:gap-x-10">
      <span className="flex min-w-0 items-center gap-3 sm:gap-4">
        <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-white transition-colors group-hover:bg-brand">
          {initials(pro.name)}
        </span>
        <span className="min-w-0">
          <span className="block text-xl leading-tight font-medium tracking-[-0.03em] decoration-1 sm:text-2xl underline-offset-4 group-hover:underline">
            {pro.name}
            {pro.verified && <BadgeCheck aria-label="ID checked" className="ml-1.5 inline size-5 -translate-y-0.5 fill-brand text-white" />}
          </span>
          <span className="mt-0.5 block text-muted">
            {tradeOf(pro.trade).label}, {pro.area}. Rated {pro.rating.toFixed(1)}
          </span>
        </span>
      </span>
      <span className="text-right lg:order-last lg:w-32">
        <span className="block text-sm text-muted">from</span>
        <span className="block text-xl leading-tight font-medium tracking-[-0.03em] tabular-nums sm:text-2xl">{money(pro.startingPrice, "NGN")}</span>
      </span>
      <span className="col-span-2 flex h-15 gap-1 lg:col-span-1">
        {[most, ...rest].map((w, i) => (
          <span
            key={w.name}
            style={{ flexGrow: w.jobs }}
            className={cn("flex min-w-10 basis-0 flex-col justify-between rounded-2xl px-3 py-2 leading-none sm:min-w-24 sm:px-3", ["bg-brand text-white", "bg-[#a9beff]", "bg-[#c3d2ff]", "bg-[#dce5ff]"][i])}
          >
            <span className={cn("text-[13px]", i > 0 && "sr-only sm:not-sr-only")}>{w.name}</span>
            <span className={cn("mt-auto font-medium tracking-[-0.03em] tabular-nums", i ? "text-lg" : "text-2xl leading-none lg:text-3xl lg:leading-none")}>
              {w.jobs}
              <span className="sr-only"> jobs</span>
            </span>
          </span>
        ))}
      </span>
    </Link>
  );
}
