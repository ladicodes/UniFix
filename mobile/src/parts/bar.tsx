import { router, type Tabs } from "expo-router";
import { Plus } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useKeys } from "@/lib/keys";
import { useSide, useThreads } from "@/lib/news";
import { Glyph } from "@/parts/glyph";
import { C } from "@/theme";
import { Count, Press, T, tick } from "@/ui";

const TABS = [
  { name: "index", title: "Counter", icon: "wrench" },
  { name: "map", title: "Map", icon: "pin" },
  { name: "messages", title: "Messages", icon: "bubble" },
  { name: "money", title: "Money", icon: "wallet" },
] as const;
const HIGH = 62;
/** How far the post button stands above the bar, and how big it is. */
const LIFT = 26;
const ROUND = 64;

/** How much of the bottom of a page sits under the bar. */
export const useBar = () => HIGH + Math.max(useSafeAreaInsets().bottom, 12) + LIFT + 6;

type Props = Parameters<NonNullable<React.ComponentProps<typeof Tabs>["tabBar"]>>[0];

/** The way around the app. It floats over the page, and the blue slides to where you are. */
export function Bar({ state, emitter, navigateToTab }: Props) {
  const { bottom } = useSafeAreaInsets();
  const still = useReducedMotion();
  const customer = useSide() === "customer";
  const fresh = useThreads(true).reduce((n, t) => n + t.fresh, 0);
  const keys = useKeys();
  const [width, setWidth] = useState(0);
  const here = TABS.findIndex((t) => t.name === state.routes[state.index]?.name);
  const spaces = customer ? 5 : 4;
  const cell = width / spaces;
  const slot = customer && here > 1 ? here + 1 : here;
  const x = useSharedValue(0);
  const seen = useSharedValue(0);
  useEffect(() => {
    if (!cell) return;
    seen.value = withTiming(here < 0 ? 0 : 1, { duration: 160 });
    if (here < 0) return;
    x.value = still || seen.value === 0 ? slot * cell : withSpring(slot * cell, { damping: 19, stiffness: 210, mass: 0.8 });
  }, [cell, here, seen, slot, still, x]);
  const slide = useAnimatedStyle(() => ({ opacity: seen.value, transform: [{ translateX: x.value }] }));
  // Android moves the page up, and the bar would sit on what you're typing.
  if (keys && Platform.OS === "android") return null;
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 12, right: 12, paddingTop: LIFT, bottom: Math.max(bottom, 12) }}>
      <View accessibilityRole="tablist" onLayout={(e) => setWidth(e.nativeEvent.layout.width - 12)} style={s.bar}>
        <Animated.View style={[{ position: "absolute", left: 6, top: 6, bottom: 6, width: cell, borderRadius: 25, backgroundColor: C.brand }, slide]} />
        {TABS.flatMap(({ name, title, icon }, i) => {
          const on = i === here;
          const tab = (
            <Press
              key={name}
              sink={0.92}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={name === "messages" && fresh ? `${title}, ${fresh} new` : title}
              onPress={() => {
                tick();
                const route = state.routes.find((r) => r.name === name)!;
                const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!on && !event.defaultPrevented) navigateToTab(route.key);
              }}
              style={s.tab}
            >
              <View>
                <Glyph name={icon} size={23} color={on ? C.white : C.ink} piece={on ? "#b3c3ff" : "#8ea7ec"} mended={on} />
                {name === "messages" && <Count n={fresh} style={{ position: "absolute", top: -9, right: -20, backgroundColor: on ? C.ink : C.brand }} />}
              </View>
              <T size={11} color={on ? C.white : C.muted} maxFontSizeMultiplier={1.15} numberOfLines={1}>
                {title}
              </T>
            </Press>
          );
          // The space under the raised button
          return i === 2 && customer ? [<View key="post" style={s.tab} />, tab] : [tab];
        })}
      </View>
      {customer && cell > 0 && (
        <Press
          sink={0.92}
          accessibilityLabel="Post a job"
          onPress={() => {
            tick();
            router.push("/post");
          }}
          style={[s.post, { left: 6 + 2.5 * cell - ROUND / 2 }]}
        >
          <Plus color={C.white} size={28} strokeWidth={2} />
        </Press>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  bar: { height: HIGH, flexDirection: "row", padding: 6, borderRadius: HIGH / 2, backgroundColor: C.white, boxShadow: "0px 12px 30px -6px rgba(11,18,48,0.42), 0px 1px 3px rgba(11,18,48,0.16)" },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", gap: 2 },
  post: { position: "absolute", top: 0, width: ROUND, height: ROUND, borderRadius: ROUND / 2, borderWidth: 5, borderColor: C.white, backgroundColor: C.btn, alignItems: "center", justifyContent: "center", boxShadow: "0px 10px 20px -6px rgba(11,18,48,0.5)" },
});
