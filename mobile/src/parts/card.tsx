import { Image } from "expo-image";
import { User } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { initials } from "@/lib/format";
import { Logo } from "@/parts/logo";
import { C } from "@/theme";
import { T } from "@/ui";

const W = 236;
const H = 318;
const LOOSE = { damping: 2.6, stiffness: 42, mass: 0.9 };

/** Your card on its strap. Push it and it swings; change sides and it turns round. */
export function Card({ name, line, rows, side, strap, small, blank, photo }: { name: string; line: string; rows: [string, string][]; side: "customer" | "repairer"; strap: number; small?: boolean; /** Nobody's name is on it yet. */ blank?: boolean; photo?: string }) {
  const still = useReducedMotion();
  const by = small ? 0.62 : 1;
  const [shown, setShown] = useState(side);
  const angle = useSharedValue(0);
  const turn = useSharedValue(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      if (!still) angle.value = withDelay(120, withSequence(withTiming(7, { duration: 260, easing: Easing.out(Easing.quad) }), withSpring(0, LOOSE)));
      return;
    }
    if (still) return setShown(side);
    turn.value = withSequence(withTiming(90, { duration: 170, easing: Easing.in(Easing.quad) }), withTiming(-90, { duration: 0 }), withSpring(0, { damping: 13, stiffness: 120 }));
    const t = setTimeout(() => setShown(side), 170);
    return () => clearTimeout(t);
  }, [angle, side, still, turn]);
  const push = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .failOffsetY([-16, 16])
    .onUpdate((e) => {
      angle.value = Math.max(-32, Math.min(32, (-Math.atan2(e.translationX, strap + H * by * 0.6) * 180) / Math.PI));
    })
    .onEnd((e) => {
      angle.value = still ? withTiming(0) : withSpring(0, { ...LOOSE, velocity: -e.velocityX * 0.12 });
    });
  const swing = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value}deg` }] }));
  const flip = useAnimatedStyle(() => ({ transform: [{ perspective: 900 }, { rotateY: `${turn.value}deg` }] }));
  const fixer = shown === "repairer";
  const ink = fixer ? C.white : C.ink;
  const soft = fixer ? "rgba(255,255,255,0.75)" : C.muted;
  // Bars drawn from the name, so two people's cards don't look the same.
  const bars = Array.from({ length: 34 }, (_, i) => 1 + ((name.charCodeAt(i % name.length) * (i + 7)) % 4));
  return (
    <GestureDetector gesture={push} touchAction="pan-y">
      <Animated.View accessible accessibilityLabel={`${name}, ${line}. ${rows.map((r) => r.join(" ")).join(". ")}`} style={[{ width: W * by, height: strap + H * by, alignItems: "center", transformOrigin: "50% 0%" }, swing]}>
        <View style={{ position: "absolute", top: -300, width: 20 * by, height: strap + 300 - 8, backgroundColor: C.ink }} />
        <View style={{ position: "absolute", top: strap - 16, zIndex: 1, width: 26 * by, height: 30 * by, borderRadius: 7, borderWidth: 3, borderColor: "#aab2c5", backgroundColor: "#dfe3ec" }} />
        <View style={{ position: "absolute", top: strap, width: W * by, height: H * by }}>
          <Animated.View style={[s.card, { transform: [{ scale: by }] }]}>
            <Animated.View style={[s.face, { backgroundColor: fixer ? C.ink : C.white }, flip]}>
              <View style={{ alignSelf: "center", width: 46, height: 9, borderRadius: 5, backgroundColor: fixer ? "#2a3358" : "#d5dbe8" }} />
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 14 }}>
                <Logo height={17} color={fixer ? C.white : C.brand} />
                <T size={12} color={soft} maxFontSizeMultiplier={1}>
                  {fixer ? "Repairer" : "Customer"}
                </T>
              </View>
              <View style={{ flexDirection: "row", gap: 12, marginTop: 16, alignItems: "flex-end" }}>
                <View style={{ width: 82, height: 98, borderRadius: 8, backgroundColor: C.brand, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                  {blank ? (
                    <User color={C.white} size={44} strokeWidth={1.4} />
                  ) : (
                    <T size={31} color={C.white} maxFontSizeMultiplier={1}>
                      {initials(name)}
                    </T>
                  )}
                  {!!photo && <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" />}
                </View>
                <View style={{ flex: 1 }}>
                  <T size={19} color={ink} numberOfLines={3} accessibilityRole="header" maxFontSizeMultiplier={1}>
                    {name}
                  </T>
                </View>
              </View>
              <T size={12} color={soft} numberOfLines={1} maxFontSizeMultiplier={1} style={{ marginTop: 8 }}>
                {line}
              </T>
              <View style={{ flexDirection: "row", gap: 12, marginTop: 12 }}>
                {rows.map(([k, v]) => (
                  <View key={k} style={{ flex: 1 }}>
                    <T size={11} color={soft} maxFontSizeMultiplier={1}>
                      {k}
                    </T>
                    <T size={13} medium color={ink} numberOfLines={1} maxFontSizeMultiplier={1}>
                      {v}
                    </T>
                  </View>
                ))}
              </View>
              <View style={{ flexDirection: "row", gap: 2, height: 28, marginTop: "auto" }}>
                {bars.map((w, i) => (
                  <View key={i} style={{ flexGrow: w, height: 28, backgroundColor: i % 2 ? "transparent" : ink }} />
                ))}
              </View>
            </Animated.View>
          </Animated.View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const s = StyleSheet.create({
  card: { width: W, height: H, transformOrigin: "0% 0%" },
  face: { flex: 1, borderRadius: 16, padding: 18, paddingTop: 20, boxShadow: "0px 22px 34px -12px rgba(5,7,15,0.6)" },
});
