import { Link } from "@/components/link";
import { useState } from "react";
import { Arrow } from "@/components/pill";
import { City } from "./city";

export function Hero({ onFind }: { onFind: (what: string) => void }) {
  const [what, setWhat] = useState("");

  return (
    <section className="hero">
      <City />
      <div className="hero-copy">
        <h1>
          <span className="line">
            <span>Get it fixed.</span>
          </span>
          <span className="line">
            <span>Pay when it’s done.</span>
          </span>
        </h1>
        <p>Trusted repairers around your campus. We hold your money safely until the job is done.</p>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            onFind(what);
          }}
          className="mx-auto mt-6 flex max-w-lg items-center rounded-full bg-white p-1.5 text-ink shadow-[0_18px_40px_-18px_rgb(11_18_48/0.6)] has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-3 has-[input:focus-visible]:outline-white md:mt-7"
        >
          <input
            value={what}
            onChange={(e) => setWhat(e.target.value)}
            aria-label="What’s broken?"
            placeholder="What’s broken?"
            enterKeyHint="search"
            maxLength={120}
            className="h-11 w-0 min-w-0 flex-1 rounded-full bg-transparent pr-2 pl-4 text-base placeholder:text-muted focus-visible:outline-none"
          />
          <button className="btn btn-dark pl-5! max-[25rem]:pr-5!">
            <span>
              Find <span className="max-sm:sr-only">a repairer</span>
            </span>
            <span className="contents max-[25rem]:hidden">
              <Arrow />
            </span>
          </button>
        </form>
        <div className="ctas mt-4!">
          <Link className="btn btn-glass" href="/join">
            I fix things
          </Link>
        </div>
      </div>
      <div aria-hidden className="city-space" />
    </section>
  );
}
