import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Keyboard, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { Easing, FadeIn, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import Svg, { Path } from "react-native-svg";
import { firstName, totalOf, type Job } from "@/lib/jobs";
import { naira } from "@/lib/words";
import { useBack } from "@/lib/keys";
import { Logo } from "@/parts/logo";
import { C } from "@/theme";
import { VaultShuts } from "@/parts/vault";
import { Button, T, Thing, thud, tick } from "@/ui";

type Slip = { job: Job; /** in: held in the vault. out: released to them. */ kind: "in" | "out" };
let slip: Slip | null = null;
const listeners = new Set<() => void>();
const set = (to: Slip | null) => {
  slip = to;
  listeners.forEach((l) => l());
};
export const printReceipt = (job: Job, kind: Slip["kind"]) => set({ job, kind });
const useSlip = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => slip,
    () => null,
  );

/** A row of paper teeth, where it was torn. */
export const Torn = ({ width, color = C.paper, up }: { width: number; color?: string; up?: boolean }) => {
  const n = Math.max(1, Math.round(width / 13));
  const w = width / n;
  return (
    <Svg width={width} height={8} style={up ? { marginBottom: -1, transform: [{ rotate: "180deg" }] } : { marginTop: -1 }}>
      <Path d={`M0 0${Array.from({ length: n }, (_, i) => `L${(i + 0.5) * w} 8L${(i + 1) * w} 0`).join("")}Z`} fill={color} />
    </Svg>
  );
};

/** Money has moved. The printer on the counter says so, and you tear it off. */
export function Receipt() {
  const now = useSlip();
  return now && <Printer key={now.job.id + now.kind} {...now} />;
}

function Printer({ job, kind }: Slip) {
  const { top, bottom } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const [high, setHigh] = useState(0);
  const out = useSharedValue(still ? 1 : 0);
  const drop = useSharedValue(0);
  const name = firstName(job)!;
  const total = naira(totalOf(job));
  const wide = Math.min(340, width - 44);

  useEffect(() => {
    if (!high) return;
    Keyboard.dismiss();
    thud();
    if (still) return;
    // It comes out a line at a time.
    const lines = 9;
    out.value = withDelay(260, withSequence(...Array.from({ length: lines }, (_, i) => withDelay(i ? 45 : 0, withTiming((i + 1) / lines, { duration: 85, easing: Easing.out(Easing.quad) })))));
    const ticks = Array.from({ length: lines }, (_, i) => setTimeout(tick, 260 + i * 130));
    return () => ticks.forEach(clearTimeout);
  }, [high, out, still]);

  const close = () => set(null);
  const tear = () => {
    "worklet";
    drop.value = withTiming(1000, { duration: still ? 0 : 420, easing: Easing.in(Easing.quad) }, (ok) => ok && scheduleOnRN(close));
  };
  const done = useCallback(() => {
    drop.value = withTiming(1000, { duration: still ? 0 : 420, easing: Easing.in(Easing.quad) }, (ok) => ok && scheduleOnRN(set, null));
  }, [drop, still]);
  useBack(true, done);
  const pull = Gesture.Pan()
    .activeOffsetY(8)
    .onUpdate((e) => {
      drop.value = Math.max(0, e.translationY * 0.8);
    })
    .onEnd((e) => {
      if (e.translationY > 90 || e.velocityY > 700) tear();
      else drop.value = withSpring(0, { damping: 14, stiffness: 180 });
    });
  const paper = useAnimatedStyle(() => ({ transform: [{ translateY: -high * (1 - out.value) + drop.value }, { rotate: `${interpolate(drop.value, [0, 1000], [0, 16])}deg` }] }));
  const back = useAnimatedStyle(() => ({ opacity: interpolate(drop.value, [100, 800], [1, 0], "clamp") }));
  const rows = [
    ["Parts", naira(job.parts)],
    ["Work", naira(job.labour)],
  ];
  return (
    <Animated.View accessibilityViewIsModal entering={FadeIn.duration(180)} style={[StyleSheet.absoluteFill, { zIndex: 15 }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: C.brand }, back]} />
      <ScrollView scrollEnabled={high > 420} contentContainerStyle={{ flexGrow: 1, alignItems: "center", paddingTop: top + 54, paddingBottom: bottom + 120 }}>
        <View style={{ width: wide + 40, height: 26, borderRadius: 13, backgroundColor: "#1a35b0", justifyContent: "center", paddingHorizontal: 14, zIndex: 1 }}>
          <View style={{ height: 7, borderRadius: 4, backgroundColor: "#0a1a66" }} />
        </View>
        <View style={{ marginTop: -13, overflow: "hidden", width: wide + 40, alignItems: "center", flex: 1, zIndex: 2 }}>
          <GestureDetector gesture={pull}>
            <Animated.View onLayout={(e) => setHigh(e.nativeEvent.layout.height)} style={[{ width: wide, opacity: high ? 1 : 0 }, paper]}>
              <View style={{ backgroundColor: C.paper, paddingHorizontal: 22, paddingTop: 26, paddingBottom: 20 }}>
                <View style={{ alignItems: "center", gap: 12 }}>
                  <Logo height={22} />
                  {kind === "in" ? <VaultShuts held={totalOf(job)} size={176} /> : <Thing trade={job.trade} what={job.what} fixed size={148} live />}
                  <T size={24} accessibilityRole="header" style={{ textAlign: "center" }}>
                    {kind === "in" ? `${total} is in the vault` : `You paid ${name}`}
                  </T>
                  <T muted style={{ textAlign: "center" }}>
                    {kind === "in" ? `${name} can see it, but can’t take it until you say it’s done.` : "Thanks for checking it first."}
                  </T>
                </View>
                <View style={{ marginTop: 18 }}>
                  {[[job.what, ""], ...rows, [kind === "in" ? "Held" : "Paid", total]].map(([k, v], i) => (
                    <View key={k} style={s.line}>
                      <T medium={i === 0 || i === 3} style={{ flex: 1 }}>
                        {k}
                      </T>
                      <T medium={i === 3}>{v}</T>
                    </View>
                  ))}
                </View>
              </View>
              <Torn width={wide} />
            </Animated.View>
          </GestureDetector>
        </View>
      </ScrollView>
      <Animated.View style={[{ position: "absolute", left: 22, right: 22, bottom: Math.max(bottom, 18) }, back]}>
        <Button onPress={done}>Done</Button>
      </Animated.View>
    </Animated.View>
  );
}

const s = StyleSheet.create({ line: { flexDirection: "row", gap: 12, paddingVertical: 10, borderTopWidth: 1, borderStyle: "dashed", borderColor: "#d8d0bd" } });
