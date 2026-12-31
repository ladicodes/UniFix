import { Image } from "expo-image";
import { router } from "expo-router";
import { Bell, ChevronRight, Plus } from "lucide-react-native";
import { useEffect, useRef } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { Easing, FadeOut, interpolate, SlideInUp, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import type { TradeSlug } from "@/lib/campus";
import { markRead, useDesk } from "@/lib/desk";
import { useNews, useSide } from "@/lib/news";
import { COUNTER, HOME } from "@/lib/pictures";
import { setOpen } from "@/lib/shop";
import { naira } from "@/lib/words";
import { useOpened } from "@/parts/intro";
import { C, SHADOW, SMALL_SHADOW } from "@/theme";
import { Cash, Press, T, thud, Thing, tick } from "@/ui";

export interface OnCounter {
  id: string;
  trade: TradeSlug;
  title: string;
  state: string;
  money?: string;
  fixed: boolean;
  /** Something is waiting on the person looking. */
  needs: boolean;
}
const TAG = { w: 172, h: 136 };
const SHAPE = `M${TAG.w * 0.24} 0H${TAG.w * 0.76}L${TAG.w} ${TAG.h * 0.17}V${TAG.h}H0V${TAG.h * 0.17}Z`;

/** Your real things on a counter, each with its paper tag over the edge. Everything is placed from the picture's height. */
export function Wall({ things, picked, onPick, title, text, held, open }: { things: OnCounter[]; picked?: string; onPick: (id: string) => void; title: string; text: string; held: number; open?: boolean }) {
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const h = Math.min(480, Math.max(360, height * 0.46)) + top * 0.4;
  const size = h * 0.47;
  const cell = Math.max(size, TAG.w + 14);
  const fixer = useSide() === "repairer";
  const row = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const first = useRef(true);
  const at = things.findIndex((t) => t.id === picked) + (fixer ? 1 : 0);
  useEffect(() => {
    row.current?.scrollTo({ x: Math.max(0, 16 + at * cell - (width - cell) / 2), animated: !first.current });
    first.current = false;
  }, [at, cell, width]);
  const closed = open === false;
  const dark = useSharedValue(closed ? 1 : 0);
  useEffect(() => {
    dark.value = withTiming(closed ? 1 : 0, { duration: 600 });
  }, [closed, dark]);
  const shade = useAnimatedStyle(() => ({ opacity: dark.value * 0.68 }));
  const dim = useAnimatedStyle(() => ({ opacity: 1 - dark.value * 0.6 }));
  const foot = h * 0.895;
  return (
    <View style={{ height: foot + TAG.h + 34 }}>
      <View style={{ height: h, overflow: "hidden" }}>
        <Image source={fixer ? COUNTER : HOME} style={{ position: "absolute", height: h, width: h * 4, left: (width - h * 4) / 2 }} />
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "#05070f" }, shade]} />
      </View>
      <ScrollView ref={row} horizontal showsHorizontalScrollIndicator={false} snapToInterval={cell} decelerationRate="fast" style={StyleSheet.absoluteFill} contentContainerStyle={{ paddingHorizontal: 16 }}>
        {fixer && (
          <View style={{ width: cell }}>
            <Sign open={!closed} top={foot} />
          </View>
        )}
        {things.map((t, i) => (
          <OnShow key={t.id} i={i} cell={cell} h={h} size={size} on={t.id === picked} label={`${t.title}. ${t.state}${t.money ? `. ${t.money}` : ""}`} onPress={() => onPick(t.id)} thing={<Animated.View style={dim}><Thing trade={t.trade} fixed={t.fixed} size={size} live /></Animated.View>} color={C.paper}>
            <Tag title={t.title} state={t.state} money={t.money} needs={t.needs} on={t.id === picked} />
          </OnShow>
        ))}
        <OnShow i={things.length} cell={cell} h={h} size={size} label={`Held, ${naira(held)}. See all your money`} onPress={() => router.navigate("/money")} thing={<Animated.View style={dim}><Cash held={held} size={size} /></Animated.View>} color={C.note}>
          <Tag title="Held" state={held ? "Locked until it’s fixed" : "Nothing in it"} money={naira(held)} />
        </OnShow>
        {!fixer && (
          <View style={{ width: cell }}>
            <Press onPress={() => router.push("/post")} accessibilityLabel="Something else broken? Post a job" style={[s.add, { top: foot }]}>
              <Plus color={C.brand} size={24} strokeWidth={1.6} />
              <View>
                <T>Something else broken?</T>
                <T style={{ textDecorationLine: "underline" }}>Post a job</T>
              </View>
            </Press>
          </View>
        )}
      </ScrollView>
      <View pointerEvents="box-none" style={{ position: "absolute", top: top + 8, left: 12, right: 12 }}>
        <NewsBar />
        <View pointerEvents="none" style={[s.note, closed && { backgroundColor: "#a58c43" }]}>
          <View style={s.pin} />
          <T size={19} medium accessibilityRole="header">
            {title}
          </T>
          <T size={14} style={{ marginTop: 3 }}>
            {text}
          </T>
        </View>
      </View>
    </View>
  );
}

/** One thing and its tag. It slides on, and the tag swings to a stop. */
function OnShow({ i, cell, h, size, on, label, onPress, thing, children, color }: { i: number; cell: number; h: number; size: number; on?: boolean; label: string; onPress: () => void; thing: React.ReactNode; children: React.ReactNode; color: string }) {
  const still = useReducedMotion();
  const opened = useOpened();
  const go = useSharedValue(still ? 1 : 0);
  const swing = useSharedValue(0);
  useEffect(() => {
    if (still || !opened) return;
    go.value = withDelay(120 + i * 90, withTiming(1, { duration: 850, easing: Easing.bezier(0.16, 1, 0.3, 1) }));
    swing.value = withDelay(500 + i * 90, withSequence(withTiming(5, { duration: 160 }), withSpring(0, { damping: 3.2, stiffness: 60, mass: 0.7 })));
  }, [go, i, opened, still, swing]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(go.value, [0, 1], [-cell * 2.2, 0]) }] }));
  const sway = useAnimatedStyle(() => ({ transform: [{ rotate: `${swing.value}deg` }] }));
  const foot = h * 0.895;
  return (
    <Press
      sink={0.985}
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={() => {
        tick();
        if (!still) swing.value = withSequence(withTiming(4, { duration: 110 }), withSpring(0, { damping: 3.4, stiffness: 80, mass: 0.6 }));
        onPress();
      }}
      style={{ width: cell }}
    >
      <Animated.View style={[{ position: "absolute", top: h * 0.805 - size * 0.86, left: (cell - size) / 2 }, slide]}>{thing}</Animated.View>
      <View style={{ position: "absolute", top: h * 0.835, left: cell / 2 - 1, width: 2, height: h * 0.06 + 14, backgroundColor: "#cfc5ac" }} />
      <Animated.View style={[{ position: "absolute", top: foot, left: (cell - TAG.w) / 2, width: TAG.w, height: TAG.h, transformOrigin: "50% 0%" }, sway]}>
        <Svg width={TAG.w} height={TAG.h + 8} style={{ position: "absolute" }}>
          <Path d={SHAPE} y={6} fill="#0b1230" opacity={0.1} />
          <Path d={SHAPE} fill={on ? C.brand : color} />
          <Circle cx={TAG.w / 2} cy={14} r={6} fill="#8a91a3" />
          <Circle cx={TAG.w / 2} cy={14} r={4} fill="#b9ad98" />
        </Svg>
        {children}
      </Animated.View>
    </Press>
  );
}

const Tag = ({ title, state, money, needs, on }: { title: string; state: string; money?: string; needs?: boolean; on?: boolean }) => (
  <View style={{ flex: 1, paddingTop: 27, paddingHorizontal: 14, paddingBottom: 11 }}>
    <T medium numberOfLines={2} color={on ? C.white : C.ink} style={{ lineHeight: 18 }} maxFontSizeMultiplier={1.15}>
      {title}
    </T>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 3 }}>
      {needs && <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: on ? C.white : C.brand }} />}
      <T size={13} numberOfLines={1} color={on ? C.white : needs ? C.brand : C.muted} maxFontSizeMultiplier={1.15}>
        {state}
      </T>
    </View>
    {money && (
      <T color={on ? C.white : C.ink} style={{ marginTop: "auto" }} maxFontSizeMultiplier={1.15}>
        {money}
      </T>
    )}
  </View>
);

/** The board on the counter's edge. It flips, and it says what a tap will do. */
function Sign({ open, top }: { open: boolean; top: number }) {
  const turn = useSharedValue(open ? 0 : 1);
  useEffect(() => {
    turn.value = withSpring(open ? 0 : 1, { damping: 13, stiffness: 90 });
  }, [open, turn]);
  const front = useAnimatedStyle(() => ({ opacity: turn.value < 0.5 ? 1 : 0, transform: [{ perspective: 600 }, { rotateX: `${turn.value * 180}deg` }] }));
  const back = useAnimatedStyle(() => ({ opacity: turn.value < 0.5 ? 0 : 1, transform: [{ perspective: 600 }, { rotateX: `${turn.value * 180 - 180}deg` }] }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(turn.value, [0, 1], [20, 0]) }] }));
  return (
    <Press
      accessibilityRole="switch"
      accessibilityState={{ checked: open }}
      accessibilityLabel="Taking new jobs"
      onPress={() => {
        thud();
        setOpen(!open);
      }}
      style={{ position: "absolute", top, alignSelf: "center", width: TAG.w }}
    >
      <View style={{ height: 88 }}>
        {(
          [
            [front, C.brand, "Open", "Taking new jobs"],
            [back, C.ink, "Closed", "Not taking jobs"],
          ] as const
        ).map(([turned, color, word, means]) => (
          <Animated.View key={word} style={[StyleSheet.absoluteFill, s.board, { backgroundColor: color }, turned]}>
            <View style={s.rim}>
              <T size={26} color={C.white} maxFontSizeMultiplier={1}>
                {word}
              </T>
              <T size={13} color={C.white} maxFontSizeMultiplier={1.1}>
                {means}
              </T>
            </View>
          </Animated.View>
        ))}
      </View>
      <View style={s.switch}>
        <View style={[s.track, { backgroundColor: open ? C.brand : "#67718c" }]}>
          <Animated.View style={[s.knob, knob]} />
        </View>
        <T size={14} medium maxFontSizeMultiplier={1.15}>
          {open ? "Tap to close" : "Tap to open"}
        </T>
      </View>
    </Press>
  );
}

/** What's new, up on the wall. Nothing hangs there once you've read it all. */
function NewsBar() {
  const { read } = useDesk();
  const news = useNews().filter((n) => !read.includes(n.id));
  const newest = news[0];
  const opened = useOpened();
  if (!newest || !opened) return null;
  return (
    <Animated.View entering={SlideInUp.delay(450).duration(600)} exiting={FadeOut} style={s.news}>
      <Press accessibilityLabel={`${news.length} new alerts. See all`} onPress={() => router.push("/alerts")} style={s.newsTop}>
        <Bell color={C.white} size={18} />
        <T medium color={C.white} style={{ flex: 1 }}>
          {news.length} new {news.length === 1 ? "alert" : "alerts"}
        </T>
        <T size={14} color={C.white} style={{ textDecorationLine: "underline" }}>
          See all
        </T>
      </Press>
      <Press
        onPress={() => {
          markRead([newest.id]);
          openNews(newest.href);
        }}
        style={s.newsOne}
      >
        <Thing trade={newest.trade} fixed={newest.fixed} size={34} />
        <T numberOfLines={1} style={{ flex: 1 }}>
          {newest.title}
        </T>
        <ChevronRight color={C.muted} size={16} />
      </Press>
    </Animated.View>
  );
}

/** The site's alerts point at its own pages. The app's are the same, minus /dashboard. */
export const openNews = (href: string) => router.navigate((href.replace("/dashboard", "").replace(/^\??$/, "/").replace(/^\?/, "/?") || "/") as "/");

const s = StyleSheet.create({
  add: { position: "absolute", alignSelf: "center", width: TAG.w, height: TAG.h, justifyContent: "space-between", padding: 14, borderWidth: 1.5, borderStyle: "dashed", borderColor: "#9aa8cc", borderRadius: 10, backgroundColor: C.white },
  note: { alignSelf: "flex-start", maxWidth: 240, marginTop: 12, marginLeft: 6, paddingTop: 24, paddingHorizontal: 16, paddingBottom: 12, backgroundColor: C.note, transform: [{ rotate: "-1.4deg" }], boxShadow: SHADOW },
  pin: { position: "absolute", top: 5, alignSelf: "center", width: 15, height: 15, borderRadius: 8, backgroundColor: C.brand, boxShadow: "2px 4px 5px rgba(11,18,48,0.4), inset 3px 3px 5px rgba(255,255,255,0.5)" },
  board: { borderRadius: 12, padding: 4, boxShadow: SMALL_SHADOW },
  rim: { flex: 1, borderRadius: 9, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.65)", alignItems: "center", justifyContent: "center" },
  switch: { flexDirection: "row", alignItems: "center", gap: 10, height: 40, marginTop: 8, padding: 6, borderRadius: 99, backgroundColor: C.white, boxShadow: SMALL_SHADOW },
  track: { width: 48, height: 28, borderRadius: 14, padding: 3 },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: C.white },
  news: { borderRadius: 16, overflow: "hidden", backgroundColor: C.white, boxShadow: SHADOW },
  newsTop: { flexDirection: "row", alignItems: "center", gap: 8, height: 44, paddingHorizontal: 14, backgroundColor: C.brand },
  newsOne: { flexDirection: "row", alignItems: "center", gap: 8, height: 46, paddingLeft: 8, paddingRight: 12 },
});
