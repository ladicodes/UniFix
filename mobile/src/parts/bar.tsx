import { router, type Tabs } from "expo-router";
import { Map, MessageCircle, Plus, Wallet, Wrench } from "lucide-react-native";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSide, useThreads } from "@/lib/news";
import { C } from "@/theme";
import { Count, Press, T, tick } from "@/ui";

const TABS = [
  { name: "index", title: "Counter", Icon: Wrench },
  { name: "map", title: "Map", Icon: Map },
  { name: "messages", title: "Messages", Icon: MessageCircle },
  { name: "money", title: "Money", Icon: Wallet },
] as const;
const HIGH = 62;

/** How much of the bottom of a page sits under the bar. */
export const useBar = () => HIGH + Math.max(useSafeAreaInsets().bottom, 12) + 14;

type Props = Parameters<NonNullable<React.ComponentProps<typeof Tabs>["tabBar"]>>[0];

/** The way around the app. It floats over the page, and the blue slides to where you are. */
export function Bar({ state, emitter, navigateToTab }: Props) {
  const { bottom } = useSafeAreaInsets();
  const still = useReducedMotion();
  const customer = useSide() === "customer";
  const fresh = useThreads().reduce((n, t) => n + t.fresh, 0);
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
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 12, right: 12, bottom: Math.max(bottom, 12) }}>
      <View accessibilityRole="tablist" onLayout={(e) => setWidth(e.nativeEvent.layout.width - 12)} style={s.bar}>
        <Animated.View style={[{ position: "absolute", left: 6, top: 6, bottom: 6, width: cell, borderRadius: 25, backgroundColor: C.brand }, slide]} />
        {TABS.flatMap(({ name, title, Icon }, i) => {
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
                <Icon color={on ? C.white : C.ink} size={21} strokeWidth={1.8} />
                {name === "messages" && <Count n={fresh} style={{ position: "absolute", top: -7, right: -13, backgroundColor: on ? C.ink : C.brand }} />}
              </View>
              <T size={11} color={on ? C.white : C.muted} maxFontSizeMultiplier={1.15} numberOfLines={1}>
                {title}
              </T>
            </Press>
          );
          if (i !== 2 || !customer) return [tab];
          return [
            <View key="post" style={s.tab}>
              <Press sink={0.9} accessibilityLabel="Post a job" onPress={() => router.push("/post")} style={s.post}>
                <Plus color={C.white} size={24} strokeWidth={2} />
              </Press>
            </View>,
            tab,
          ];
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { height: HIGH, flexDirection: "row", padding: 6, borderRadius: HIGH / 2, backgroundColor: C.white, boxShadow: "0px 12px 30px -6px rgba(11,18,48,0.42), 0px 1px 3px rgba(11,18,48,0.16)" },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", gap: 2 },
  post: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.btn, alignItems: "center", justifyContent: "center" },
});
