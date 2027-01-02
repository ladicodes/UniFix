import { Check, CheckCheck, Mic } from "lucide-react-native";
import { useEffect } from "react";
import { AppState, StyleSheet, View } from "react-native";
import { router, usePathname } from "expo-router";
import Animated, { cancelAnimation, Easing, FadeInDown, interpolate, SlideInUp, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { doingWords, hushSaid, useSaid, type Doing, type Step } from "@/lib/live";
import { chime } from "@/lib/sound";
import { C } from "@/theme";
import { Face, Press, T, thud } from "@/ui";

/** Their bubble, before there's anything in it. */
export function Typing({ doing, name }: { doing: Doing; name: string }) {
  const still = useReducedMotion();
  return (
    <Animated.View key={doing} entering={still ? undefined : FadeInDown.duration(220)} accessible accessibilityLiveRegion="polite" accessibilityLabel={`${name} is ${doingWords(doing).toLowerCase()}`} style={s.bubble}>
      {doing === "recording" && <Mic color={C.brand} size={16} />}
      <Dots tall={doing === "recording"} />
    </Animated.View>
  );
}

/** Three dots that take turns. For a voice note they're bars, moving like a voice. */
export function Dots({ size = 7, color = C.muted, tall }: { size?: number; color?: string; tall?: boolean }) {
  const still = useReducedMotion();
  const go = useSharedValue(0);
  useEffect(() => {
    if (!still) go.value = withRepeat(withTiming(1, { duration: 1150, easing: Easing.linear }), -1);
    return () => cancelAnimation(go);
  }, [go, still]);
  return (
    <View aria-hidden style={{ flexDirection: "row", alignItems: "center", gap: tall ? 3 : size * 0.6, height: tall ? 20 : size * 2 }}>
      {(tall ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2]).map((i) => (
        <Dot key={i} i={i} go={go} size={size} color={tall ? C.brand : color} tall={tall} still={still} />
      ))}
    </View>
  );
}
function Dot({ i, go, size, color, tall, still }: { i: number; go: SharedValue<number>; size: number; color: string; tall?: boolean; still: boolean }) {
  const look = useAnimatedStyle(() => {
    const t = (go.value - i * 0.13 + 1) % 1;
    const up = still ? 0 : interpolate(t, [0, 0.18, 0.4, 1], [0, 1, 0, 0]);
    return tall ? { height: 5 + 13 * up, opacity: 1 } : { opacity: still ? 0.7 : 0.4 + 0.6 * up, transform: [{ translateY: -size * 0.55 * up }] };
  });
  return <Animated.View style={[{ width: tall ? 2.5 : size, height: tall ? 5 : size, borderRadius: size / 2, backgroundColor: color }, look]} />;
}

const STEP: Record<Step, string> = { sent: "Sent", delivered: "Delivered", seen: "Seen" };
/** How far your message has got. */
export const Ticks = ({ step, size = 15 }: { step: Step; size?: number }) => {
  const Icon = step === "sent" ? Check : CheckCheck;
  return (
    <View accessible accessibilityLabel={STEP[step]}>
      <Icon color={step === "seen" ? C.brand : "#8c95ad"} size={size} strokeWidth={2.3} />
    </View>
  );
};

/** Someone answered while you were on another page. In their chat there's only the sound. */
export function SaidNote() {
  const said = useSaid();
  const path = usePathname();
  const { top } = useSafeAreaInsets();
  const still = useReducedMotion();
  const to = said && `/chat/${said.thread.id}`;
  const there = path === to;
  const n = said?.n;
  useEffect(() => {
    if (!n) return;
    if (AppState.currentState === "active") chime("said");
    if (there) return void hushSaid();
    thud();
    const t = setTimeout(hushSaid, 5000);
    return () => clearTimeout(t);
    // Going to or from the chat isn't news.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
  if (!said || there) return null;
  const { thread, message: m } = said;
  const text = m.text ?? (m.kind ? "Sent a photo" : "");
  return (
    <Animated.View key={n} entering={still ? undefined : SlideInUp.duration(340)} style={{ position: "absolute", top: top + 6, left: 10, right: 10 }}>
      <Press
        accessibilityLiveRegion="polite"
        accessibilityLabel={`${thread.person} says: ${text}. Open the chat`}
        onPress={() => {
          hushSaid();
          router.navigate(to as "/");
        }}
        style={s.note}
      >
        <Face name={thread.person} size={42} color={C.brand} />
        <View style={{ flex: 1 }}>
          <T medium numberOfLines={1}>
            {thread.person}
          </T>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            {!!m.voice && <Mic color={C.brand} size={14} />}
            <T size={14} muted numberOfLines={1} style={{ flex: 1 }}>
              {m.voice ? `Voice note, ${m.voice}` : text}
            </T>
          </View>
        </View>
        <T size={14} medium color={C.brand}>
          Reply
        </T>
      </Press>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  bubble: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 9, height: 42, paddingHorizontal: 16, marginTop: 2, borderRadius: 19, borderBottomLeftRadius: 5, backgroundColor: C.white },
  note: { flexDirection: "row", alignItems: "center", gap: 11, padding: 11, paddingRight: 16, borderRadius: 18, backgroundColor: C.white, boxShadow: "0px 14px 34px -8px rgba(11,18,48,0.5), 0px 1px 3px rgba(11,18,48,0.16)" },
});
