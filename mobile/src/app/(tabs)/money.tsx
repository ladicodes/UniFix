import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import type { TradeSlug } from "@/lib/campus";
import { firstName, isHeld, totalOf, useJobs } from "@/lib/jobs";
import { useSide } from "@/lib/news";
import { useShop } from "@/lib/shop";
import { dayOf, naira, NOW } from "@/lib/words";
import { useBar } from "@/parts/bar";
import { Torn } from "@/parts/receipt";
import { Week } from "@/parts/week";
import { C } from "@/theme";
import { Cash, Pills, Press, T, Thing, thud, tick } from "@/ui";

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
const PALE = "rgba(255,255,255,0.78)";

/** Inside the cupboard: the box, what's in it and for whom. Under it, the statement. */
export default function Money() {
  const fixer = useSide() === "repairer";
  const jobs = useJobs();
  const { jobs: bench, week } = useShop();
  const { top } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const space = useBar();
  const [only, setOnly] = useState<State | "All">("All");
  const [picked, setPicked] = useState<string | null>(null);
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
  const inside = rows.filter((r) => r.state === "Held");
  const held = inside.reduce((n, r) => n + r.sum, 0);
  const one = inside.find((r) => r.id === picked);
  const moving = inside.filter((r) => r.pays).sort((a, b) => dayOf(a.pays!) - dayOf(b.pays!));
  const see = (r: Row) => r.trade && router.navigate({ pathname: "/", params: { thing: r.id } });

  const shake = useSharedValue(0);
  const rattle = () => {
    thud();
    if (!still) shake.value = withSequence(withTiming(-2.4, { duration: 50 }), withTiming(2.4, { duration: 70 }), withTiming(-1.6, { duration: 60 }), withSpring(0, { damping: 6, stiffness: 300, mass: 0.4 }));
  };
  const box = useAnimatedStyle(() => ({ transform: [{ rotate: `${shake.value}deg` }] }));
  const size = Math.min(width * 0.72, 300);
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, backgroundColor: C.white }}>
      <View style={{ position: "absolute", top: -600, left: 0, right: 0, height: 602, backgroundColor: C.gap }} />
      <View style={{ paddingTop: top + 18, backgroundColor: C.gap, overflow: "hidden" }}>
        <View accessibilityLiveRegion="polite" style={{ paddingHorizontal: 20, minHeight: 104 }}>
          <T color={PALE} accessibilityRole="header" numberOfLines={1}>
            {one ? one.name : fixer ? "Held for you" : "Held until you say so"}
          </T>
          <T size={42} color={C.white} style={{ marginTop: 2 }}>
            {naira(one?.sum ?? held)}
          </T>
          <T color={PALE} style={{ marginTop: 3 }}>
            {one ? (one.pays ? `${fixer ? "Yours" : `Goes to ${one.who}`} ${one.pays}` : "Stays put until it’s settled") : fixer ? "Yours once each customer has checked your work." : "Still yours. Nobody else can take it."}
          </T>
        </View>
        <View style={{ alignItems: "center", height: size * 0.86, justifyContent: "flex-end" }}>
          <View style={{ position: "absolute", bottom: 2, width: size * 0.7, height: 6, borderRadius: 3, backgroundColor: "rgba(5,7,15,0.6)", boxShadow: "0px 0px 22px 12px rgba(5,7,15,0.6)" }} />
          <Press sink={1} onPress={rattle} accessibilityLabel="The box. It’s locked">
            <Animated.View style={[{ marginBottom: -size * 0.03, transformOrigin: "50% 96%" }, box]}>
              <Cash held={one?.sum ?? held} size={size} />
            </Animated.View>
          </Press>
        </View>
        <View style={{ height: 12, backgroundColor: "#d4a070" }} />
        <View style={{ height: 12, backgroundColor: "#8f5c3f" }} />
        {inside.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, gap: 8, paddingHorizontal: 14, paddingTop: 16, paddingBottom: 20 }}>
            {inside.map((r) => {
              const on = r.id === picked;
              return (
                <Press
                  key={r.id}
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${r.name}, ${naira(r.sum)}`}
                  onPress={() => {
                    tick();
                    setPicked(on ? null : r.id);
                  }}
                  style={{ flexGrow: r.sum, minWidth: 112, height: 66, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 8, borderRadius: 6, borderLeftWidth: 5, borderRightWidth: 5, borderColor: on ? C.brand : "#9db2ee", backgroundColor: on ? C.white : "#dfe6fb" }}
                >
                  <Thing trade={r.trade!} fixed={r.fixed} size={42} />
                  <T medium maxFontSizeMultiplier={1.1}>
                    {naira(r.sum)}
                  </T>
                </Press>
              );
            })}
          </ScrollView>
        )}
        {fixer && (
          <View style={{ paddingHorizontal: 20, paddingBottom: 18 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <T color={PALE}>Paid out this week</T>
              <T color={C.white}>{naira(week.reduce((n, d) => n + d.paid, 0))}</T>
            </View>
            <Week week={week} light />
          </View>
        )}
        <Torn width={width} color={C.white} up />
      </View>

      <View style={{ backgroundColor: C.white, paddingHorizontal: 20, paddingTop: 16, paddingBottom: space + 10 }}>
        {moving.length > 0 && (
          <>
            <T size={21} accessibilityRole="header">
              When it moves
            </T>
            <T size={14} muted style={{ marginTop: 3, marginBottom: 8 }}>
              {fixer ? "Three days after you finish, or sooner if they say it’s good." : "Three days after they finish, or as soon as you say it’s good."}
            </T>
            {moving.map((r) => (
              <Press key={r.id} sink={0.99} onPress={() => see(r)} accessibilityLabel={`${r.pays}, ${naira(r.sum)}, ${r.name}`} style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 10 }}>
                <Dial trade={r.trade!} fixed={r.fixed} end={dayOf(r.pays!)} />
                <View style={{ flex: 1 }}>
                  <T style={{ fontSize: 17 }}>{r.pays!.replace(" at ", ", ")}</T>
                  <T size={14} muted numberOfLines={1}>
                    {fixer ? "From" : "To"} {r.who}, {r.name}
                  </T>
                </View>
                <T>{naira(r.sum)}</T>
              </Press>
            ))}
          </>
        )}
        <T size={21} accessibilityRole="header" style={{ marginTop: moving.length ? 26 : 0, marginBottom: 12 }}>
          Every payment
        </T>
        <Pills all={["All", ...states] as (State | "All")[]} on={showing} onPick={setOnly} />
        <View style={{ marginTop: 12 }}>
          {rows
            .filter((r) => showing === "All" || r.state === showing)
            .map((r) => (
              <Press key={r.id} sink={0.99} disabled={!r.trade} onPress={() => see(r)} style={{ flexDirection: "row", gap: 12, paddingVertical: 12, borderTopWidth: 1, borderStyle: "dashed", borderColor: "#c9d1e3" }}>
                <View style={{ flex: 1 }}>
                  <T numberOfLines={1}>{r.name}</T>
                  <T size={13} muted numberOfLines={1}>
                    {r.who}. {r.when}
                  </T>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <T>{naira(r.sum)}</T>
                  <T size={13} color={r.state === "Held" || r.state === "To pay" ? C.brand : C.muted}>
                    {r.state}
                  </T>
                </View>
              </Press>
            ))}
        </View>
      </View>
    </ScrollView>
  );
}

/** The thing inside a clock of its last three days: what's blue is the time still to go. */
function Dial({ trade, fixed, end }: { trade: TradeSlug; fixed: boolean; end: number }) {
  const left = Math.min(1, Math.max(0, (end - NOW) / 3));
  const round = 2 * Math.PI * 27;
  return (
    <View style={{ width: 60, height: 60, alignItems: "center", justifyContent: "center" }}>
      <Svg width={60} height={60} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={30} cy={30} r={27} fill={C.ground} stroke={C.line} strokeWidth={4} />
        <Circle cx={30} cy={30} r={27} fill="none" stroke={C.brand} strokeWidth={4} strokeLinecap="round" strokeDasharray={`${round * left} ${round}`} />
      </Svg>
      <Thing trade={trade} fixed={fixed} size={38} />
    </View>
  );
}
