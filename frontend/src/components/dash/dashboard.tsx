import { useLocation } from "react-router";
import { setSide } from "@/lib/desk";
import { cn } from "@/lib/format";
import { useSide } from "@/lib/news";
import { signOut, useSession } from "@/lib/session";
import { Around } from "./around";
import { Customer } from "./customer";
import { Messages } from "./messages";
import { Money } from "./money";
import { SECOND } from "./parts";
import { Repairer } from "./repairer";
import { Alerts, You } from "./you";

const PARTS: Record<string, React.ComponentType> = { messages: Messages, map: Around, money: Money, alerts: Alerts, you: You };

/** What you see once you're signed in. Customers and repairers stand at the same counter, on different sides. */
export function Dashboard() {
  const user = useSession();
  const side = useSide();
  const part = useLocation().pathname.split("/")[2] ?? "";
  const Part = PARTS[part] ?? (side === "repairer" ? Repairer : Customer);
  // The map and the chats fill the screen, so there's no foot to put this in.
  const full = part === "map" || part === "messages";
  return (
    <main className="dash" data-part={part || "counter"}>
      <Part key={side} />
      {!full && (
        <footer className="dash-wrap dash-foot">
          <div role="group" aria-label="See it as a" className="sides">
            {(["customer", "repairer"] as const).map((s) => (
              <button key={s} type="button" aria-pressed={side === s} onClick={() => setSide(s)}>
                {s === "customer" ? "Customer" : "Repairer"}
              </button>
            ))}
          </div>
          <p className="min-w-0 flex-1 basis-56">This is a preview. The people, jobs and money are made up.</p>
          {user && (
            <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
              <span className="min-w-0 break-all">{user.email}</span>
              <button type="button" onClick={() => void signOut()} className={cn(SECOND, "text-ink")}>
                Sign out
              </button>
            </div>
          )}
        </footer>
      )}
    </main>
  );
}
