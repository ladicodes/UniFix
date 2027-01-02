import { router, type Tabs } from "expo-router";
import { Plus } from "lucide-react-native";
import { useEffect } from "react";
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { useDesk } from "@/lib/desk";
import { useKeys } from "@/lib/keys";
import { useSide, useThreads } from "@/lib/news";
import { useSession } from "@/lib/session";
import { Glyph } from "@/parts/glyph";
import { C } from "@/theme";
import { Count, Face, Press, T, tick } from "@/ui";

const TABS = [
  { name: "index", title: "Counter", icon: "wrench" },
  { name: "map", title: "Map", icon: "pin" },
  { name: "messages", title: "Messages", icon: "bubble" },
  { name: "money", title: "Money", icon: "wallet" },
  // Your own face, instead of an icon.
  { name: "profile", title: "Profile", icon: null },
] as const;
const HIGH = 62;
/** The post button, and the gap between it and the dip it sits in. Its middle is level with the top of the bar. */
const ROUND = 60;
const GAP = 9;
const LIFT = ROUND / 2;
/** What's behind the icon of the page you're on. */
const ON = { width: 58, height: 32 };
const CURVE = 24;

const under = (bottom: number) => Math.max(bottom, 8);
/** How much of the bottom of a page sits under the bar. */
export const useBar = () => HIGH + under(useSafeAreaInsets().bottom) + LIFT + 8;

/** The bar's edge: round at both ends, with a dip in the middle for the button to sit in. */
function edge(width: number, high: number, dip: boolean) {
  const x = width / 2;
  const r = LIFT + GAP;
  // Where the round part of the dip starts, and the way it's heading there, so the two curves meet without a corner.
  const w = r * 0.95;
  const y = Math.sqrt(r * r - w * w);
  const [lean, drop] = [(y / r) * 10, (w / r) * 10];
  const cut = dip ? `H${x - w - 22}C${x - w - 9} 0 ${x - w - lean} ${y - drop} ${x - w} ${y}A${r} ${r} 0 0 0 ${x + w} ${y}C${x + w + lean} ${y - drop} ${x + w + 9} 0 ${x + w + 22} 0` : "";
  return `M0 ${high}V${CURVE}Q0 0 ${CURVE} 0${cut}H${width - CURVE}Q${width} 0 ${width} ${CURVE}V${high}Z`;
}

type Props = Parameters<NonNullable<React.ComponentProps<typeof Tabs>["tabBar"]>>[0];

/** The way around the app. Five places, with posting a job in the middle for customers. */
export function Bar({ state, emitter, navigateToTab }: Props) {
  const { bottom } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const customer = useSide() === "customer";
  const fresh = useThreads(true).reduce((n, t) => n + t.fresh, 0);
  const keys = useKeys();
  const user = useSession();
  const { photo } = useDesk().me;
  // A customer's money is a step inside their profile, and on the counter. A repairer's is somewhere they go every day.
  const tabs = customer ? TABS.filter((t) => t.name !== "money") : TABS;
  const name = state.routes[state.index]?.name;
  const here = tabs.findIndex((t) => t.name === (customer && name === "money" ? "profile" : name));
  const cell = (width - 12) / 5;
  const slot = customer && here > 1 ? here + 1 : here;
  const to = 6 + slot * cell + (cell - ON.width) / 2;
  const x = useSharedValue(to);
  const seen = useSharedValue(here < 0 ? 0 : 1);
  useEffect(() => {
    seen.value = withTiming(here < 0 ? 0 : 1, { duration: 160 });
    if (here < 0) return;
    x.value = still || seen.value === 0 ? to : withSpring(to, { damping: 20, stiffness: 230, mass: 0.8 });
  }, [here, seen, still, to, x]);
  const slide = useAnimatedStyle(() => ({ opacity: seen.value, transform: [{ translateX: x.value }] }));
  // Android moves the page up, and the bar would sit on what you're typing.
  if (keys && Platform.OS === "android") return null;
  const high = HIGH + under(bottom);
  const shape = edge(width, high, customer);
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingTop: LIFT }}>
      <View style={{ height: high }}>
        <Svg aria-hidden pointerEvents="none" width={width} height={high + LIFT} viewBox={`0 ${-LIFT} ${width} ${high + LIFT}`} style={{ position: "absolute", top: -LIFT, left: 0 }}>
          {/* A shadow that follows the dip. The phone's own can only follow a box. */}
          {[24, 21, 18, 15, 12, 9, 6, 3].map((w) => (
            <Path key={w} d={shape} fill="none" stroke="#0b1230" strokeOpacity={0.012} strokeWidth={w} />
          ))}
          <Path d={shape} fill={C.white} />
        </Svg>
        <Animated.View style={[{ position: "absolute", left: 0, top: 8, ...ON, borderRadius: ON.height / 2, backgroundColor: C.tint }, slide]} />
        <View accessibilityRole="tablist" style={{ height: HIGH, flexDirection: "row", paddingHorizontal: 6 }}>
          {tabs.flatMap(({ name, title, icon }, i) => {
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
                  if (route.key !== state.routes[state.index]?.key && !event.defaultPrevented) navigateToTab(route.key);
                }}
                style={s.tab}
              >
                <View style={{ height: ON.height, alignItems: "center", justifyContent: "center" }}>
                  {icon ? (
                    <Glyph name={icon} size={23} color={on ? C.brand : "#3f4968"} piece={on ? "#7f9af6" : "#9aa6c6"} mended={on} />
                  ) : (
                    <View style={{ padding: 1.5, borderRadius: 15, borderWidth: 1.5, borderColor: on ? C.brand : "transparent" }}>
                      <Face name={user?.name ?? "U F"} size={22} color={on ? C.brand : "#3f4968"} photo={photo} />
                    </View>
                  )}
                  {name === "messages" && <Count n={fresh} style={{ position: "absolute", top: -3, left: 15, height: 19, minWidth: 19, borderWidth: 2, borderColor: on ? C.tint : C.white }} />}
                </View>
                <T size={11} medium={on} color={on ? C.brand : C.muted} maxFontSizeMultiplier={1.15} numberOfLines={1}>
                  {title}
                </T>
              </Press>
            );
            // The space the button hangs over
            return i === 2 && customer ? [<View key="post" style={s.tab} />, tab] : [tab];
          })}
        </View>
      </View>
      {customer && (
        <Press
          sink={0.9}
          accessibilityLabel="Post a job"
          onPress={() => {
            tick();
            router.push("/post");
          }}
          style={[s.post, { left: (width - ROUND) / 2 }]}
        >
          <Plus color={C.white} size={27} strokeWidth={2.2} />
        </Press>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  tab: { flex: 1, alignItems: "center", paddingTop: 8, gap: 1 },
  post: { position: "absolute", top: 0, width: ROUND, height: ROUND, borderRadius: ROUND / 2, backgroundColor: C.brand, alignItems: "center", justifyContent: "center", boxShadow: "0px 8px 18px -4px rgba(47,84,235,0.55)" },
});
