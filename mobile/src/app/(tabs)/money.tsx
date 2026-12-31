import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { TradeSlug } from "@/lib/campus";
import { firstName, isHeld, totalOf, useJobs } from "@/lib/jobs";
import { useSide } from "@/lib/news";
import { useShop } from "@/lib/shop";
import { dayOf, DAYS, naira, NOW } from "@/lib/words";
import { Week } from "@/parts/week";
import { C } from "@/theme";
import { Cash, Panel, Pills, Press, T, Thing } from "@/ui";

type State = "Held" | "To pay" | "Paid" | "Paid out";
interface Row {
  id: string;
  /** None for a day's payout, which can cover several jobs. */
  trade?: TradeSlug;
  fixed: boolean;
  name: string;
  who: string;
  sum: number;
  state: State;
  when: string;
  /** When it leaves the box if nobody says anything. */
  pays?: string;
}

/** Every naira: what's held, when it moves, and what has moved. */
export default function Money() {
  const fixer = useSide() === "repairer";
  const jobs = useJobs();
  const { jobs: bench, week } = useShop();
  const { top } = useSafeAreaInsets();
  const [only, setOnly] = useState<State | "All">("All");
  const rows: Row[] = fixer
    ? [
        ...bench.map((j): Row => ({ id: j.id, trade: j.trade, fixed: j.stage === "checking", name: j.what, who: j.customer, sum: j.price, state: "Held", when: j.stage === "checking" ? `Yours ${j.paysOn}` : `Due ${j.due}`, pays: j.paysOn })),
        ...week.filter((d) => d.paid).reverse().map((d): Row => ({ id: d.day, fixed: true, name: "Finished work", who: "Paid to you", sum: d.paid, state: "Paid out", when: d.day })),
      ]
    : [...jobs]
        .sort((a, b) => Number(isHeld(b)) - Number(isHeld(a)))
        .map((j): Row => ({ id: j.id, trade: j.trade, fixed: j.stage === "finished" || j.stage === "released", name: j.what, who: firstName(j)!, sum: totalOf(j), state: isHeld(j) ? "Held" : j.stage === "released" ? "Paid" : "To pay", when: j.stage === "released" ? j.times.released : j.stage === "quoted" ? "Not paid yet" : j.times.paid, pays: j.stage === "released" || j.stage === "reported" ? undefined : j.paysOn }));
  const states = [...new Set(rows.map((r) => r.state))];
  const showing = only !== "All" && states.includes(only) ? only : "All";
  const held = rows.filter((r) => r.state === "Held").reduce((n, r) => n + r.sum, 0);
  const moving = rows.filter((r) => r.pays).sort((a, b) => dayOf(a.pays!) - dayOf(b.pays!));
  const see = (r: Row) => r.trade && router.navigate({ pathname: "/", params: { thing: r.id } });
  return (
    <ScrollView contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 12, paddingBottom: 24, gap: 12 }}>
      <T size={27} accessibilityRole="header" style={{ paddingHorizontal: 4 }}>
        Money
      </T>
      <View style={{ minHeight: 216, borderRadius: 24, padding: 20, backgroundColor: C.ink, overflow: "hidden" }}>
        <View style={{ position: "absolute", right: -14, bottom: -14 }}>
          <Cash held={held} size={190} />
        </View>
        <T size={14} color="rgba(255,255,255,0.75)">
          {fixer ? "Held for you" : "Held in the box"}
        </T>
        <T size={39} color={C.white} style={{ marginTop: 2 }}>
          {naira(held)}
        </T>
        <T size={14} color="rgba(255,255,255,0.75)" style={{ width: "52%", marginTop: 8 }}>
          {fixer ? "Paid out job by job, once each customer has checked your work." : "Still yours. Nobody can take it until you say the job is done."}
        </T>
      </View>

      {fixer && (
        <Panel>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
            <T size={19}>Paid out this week</T>
            <T size={19}>{naira(week.reduce((n, d) => n + d.paid, 0))}</T>
          </View>
          <Week week={week} />
        </Panel>
      )}

      {moving.length > 0 && (
        <Panel>
          <T size={19} accessibilityRole="header">
            When it moves
          </T>
          <View aria-hidden style={{ flexDirection: "row", marginTop: 12 }}>
            {DAYS.map((d, i) => (
              <T key={d} size={11} muted={i > 0} style={{ flex: 1 }} maxFontSizeMultiplier={1}>
                {i === 0 ? "Today" : d.slice(0, 3)}
              </T>
            ))}
          </View>
          {moving.map((r) => {
            const end = dayOf(r.pays!);
            const done = Math.max(NOW, end - 3);
            const pc = (d: number) => `${(d / 7) * 100}%` as const;
            return (
              <Press key={r.id} sink={0.99} onPress={() => see(r)} accessibilityLabel={`${r.name}, ${naira(r.sum)}, goes on ${r.pays}`} style={{ paddingVertical: 11, borderTopWidth: 1, borderTopColor: C.line, marginTop: 6 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Thing trade={r.trade!} fixed={r.fixed} size={32} />
                  <T numberOfLines={1} style={{ flex: 1 }}>
                    {r.name}
                  </T>
                  <T>{naira(r.sum)}</T>
                </View>
                <View style={{ height: 10, marginTop: 7, borderRadius: 5, backgroundColor: C.ground }}>
                  {done > NOW && <View style={{ position: "absolute", height: 10, borderRadius: 5, left: pc(NOW), width: pc(done - NOW), backgroundColor: C.ink }} />}
                  <View style={{ position: "absolute", height: 10, borderRadius: 5, left: pc(done), width: pc(end - done), backgroundColor: C.brand }} />
                </View>
                <T size={13} muted style={{ marginTop: 5 }}>
                  {fixer ? "Yours" : `To ${r.who}`} {r.pays}
                </T>
              </Press>
            );
          })}
          <View style={{ flexDirection: "row", gap: 16, marginTop: 4 }}>
            {[
              [C.ink, "Being fixed"],
              [C.brand, "72 hours to check"],
            ].map(([c, w]) => (
              <View key={w} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <View style={{ width: 16, height: 6, borderRadius: 3, backgroundColor: c }} />
                <T size={12} muted>
                  {w}
                </T>
              </View>
            ))}
          </View>
        </Panel>
      )}

      <Panel>
        <T size={19} accessibilityRole="header" style={{ marginBottom: 12 }}>
          Every payment
        </T>
        <Pills all={["All", ...states] as (State | "All")[]} on={showing} onPick={setOnly} />
        <View style={{ marginTop: 8 }}>
          {rows
            .filter((r) => showing === "All" || r.state === showing)
            .map((r) => (
              <Press key={r.id} sink={0.99} disabled={!r.trade} onPress={() => see(r)} style={{ flexDirection: "row", alignItems: "center", gap: 11, paddingVertical: 10 }}>
                {r.trade ? <Thing trade={r.trade} fixed={r.fixed} size={44} /> : <Cash held={r.sum} size={44} />}
                <View style={{ flex: 1 }}>
                  <T medium numberOfLines={1}>
                    {r.name}
                  </T>
                  <T size={13} muted numberOfLines={1}>
                    {r.who}. {r.when}
                  </T>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <T>{naira(r.sum)}</T>
                  <T size={13} color={r.state === "Held" ? C.brand : C.muted}>
                    {r.state}
                  </T>
                </View>
              </Press>
            ))}
        </View>
      </Panel>
    </ScrollView>
  );
}
