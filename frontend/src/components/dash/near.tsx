import { Link } from "@/components/link";
import { findPros, tradeOf } from "@/lib/campus";
import { useDesk } from "@/lib/desk";
import { money } from "@/lib/format";
import { HALLS, spotOf, walk } from "@/lib/places";

/** A strip of the campus from above, with whoever is free and closest. */
export function NearNow() {
  const { me } = useDesk();
  const you = HALLS.find((h) => h.name === me.hall) ?? HALLS[0]!;
  const free = findPros({ campus: "unilag", trade: null, q: "" })
    .filter((p) => p.availability === "now")
    .map((p) => ({ p, far: walk(you.at, spotOf(p)!) }))
    .sort((a, b) => a.far - b.far);
  return (
    <section aria-labelledby="near" className="near">
      <img alt="" src="/city/campus.avif" srcSet="/city/campus-small.avif 1920w, /city/campus.avif 3200w" sizes="100vw" loading="lazy" width={3200} height={1900} />
      <div className="dash-wrap relative">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <h2 id="near" className="near-title">
            {free.length} people are free near {you.name}
          </h2>
          <Link href="/dashboard/map" className="inline-flex min-h-11 items-center rounded-full bg-white px-5 text-[15px] font-medium hover:bg-ground">
            Open the map
          </Link>
        </div>
        <ul className="near-list">
          {free.map(({ p, far }) => (
            <li key={p.id}>
              <Link href={`/dashboard/map?who=${p.id}`}>
                <img alt="" src={`/room/thing-${p.trade}-fixed-small.avif`} width={180} height={180} loading="lazy" />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{p.name}</span>
                  <span className="block truncate text-sm text-muted">
                    {tradeOf(p.trade).label}, {money(p.startingPrice, "NGN")}+
                  </span>
                  <span className="block text-sm text-brand">{far} min on foot</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
