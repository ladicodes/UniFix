import { useEffect, useRef } from "react";
import { ScrollView, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { TRADES, type TradeSlug } from "@/lib/campus";
import { C } from "@/theme";
import { Press, T, Thing, tick } from "@/ui";

const CELL = 92;

/** Every kind of thing we fix, on a shelf. The one you mean steps forward, whether you tap it or only describe it. */
export function Shelf({ on, onPick }: { on: TradeSlug | null; onPick: (t: TradeSlug) => void }) {
  const { width } = useWindowDimensions();
  const row = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const at = TRADES.findIndex((t) => t.slug === on);
  useEffect(() => {
    if (at >= 0) row.current?.scrollTo({ x: Math.max(0, 12 + at * CELL - (width - CELL) / 2), animated: true });
  }, [at, width]);
  return (
    <View style={{ height: 158, backgroundColor: C.wall }}>
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 44, backgroundColor: "#d4a070" }} />
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 44, height: 5, backgroundColor: "#8f5c3f" }} />
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 27, backgroundColor: "#c28f5e" }} />
      <ScrollView ref={row} horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 12 }}>
        {TRADES.map((t) => (
          <Press
            key={t.slug}
            accessibilityRole="radio"
            accessibilityState={{ checked: t.slug === on }}
            accessibilityLabel={t.label}
            onPress={() => {
              tick();
              onPick(t.slug);
            }}
            style={{ width: CELL, height: 158, alignItems: "center", justifyContent: "flex-end" }}
          >
            <OnShelf trade={t.slug} on={t.slug === on} quiet={on !== null && t.slug !== on} />
            <View style={{ height: 27, justifyContent: "center" }}>
              <T size={12} medium={t.slug === on} color={C.ink} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                {t.label.replace(" repair", "").replace(" technician", "")}
              </T>
            </View>
          </Press>
        ))}
      </ScrollView>
    </View>
  );
}

function OnShelf({ trade, on, quiet }: { trade: TradeSlug; on: boolean; quiet: boolean }) {
  const still = useReducedMotion();
  const up = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    up.value = still ? (on ? 1 : 0) : withSpring(on ? 1 : 0, { damping: 11, stiffness: 170, mass: 0.7 });
  }, [on, still, up]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 1 + up.value * 0.42 }] }));
  return (
    <Animated.View style={[{ marginBottom: -2, opacity: quiet ? 0.5 : 1, transformOrigin: "50% 94%" }, style]}>
      <Thing trade={trade} size={76} live={on} />
    </Animated.View>
  );
}
