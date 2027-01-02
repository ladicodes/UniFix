import { Image } from "expo-image";
import { router, useIsFocused } from "expo-router";
import { Bell } from "lucide-react-native";
import { useEffect, useState } from "react";
import { StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import type { TradeSlug } from "@/lib/campus";
import { useDesk } from "@/lib/desk";
import { useNews, useSide } from "@/lib/news";
import { picOf } from "@/lib/kinds";
import { pictureOf } from "@/lib/more";
import { COUNTER, HOME } from "@/lib/pictures";
import { useSession } from "@/lib/session";
import { setOpen } from "@/lib/shop";
import { useOpened } from "@/parts/intro";
import { C, SMALL_SHADOW } from "@/theme";
import { Face, Press, T, thud, Thing, tick } from "@/ui";

export interface Standing {
  id: string;
  /** None for the empty space at the end, where a new job would go. */
  trade?: TradeSlug;
  /** What it is, in words. */
  what?: string;
  fixed?: boolean;
  /** Shows it broken and fixed, with a line to drag between them. */
  compare?: boolean;
  label: string;
}

/** The pictures are four times as wide as they are high. The bench's front edge and the cabinet doors, as parts of that. */
const WIDE = 4;
const EDGE = 0.9;
const DOORS = [0.0729, 0.1945, 0.3163, 0.4386, 0.5609, 0.6824, 0.8042, 0.9267];
/** How far the paper tag reaches up over the picture. */
const OVER = 34;

/**
 * Your room, with one thing at a time standing on the counter. Swipe and you walk along it.
 * What's said about the thing hangs off the edge on a paper tag, and everything under the counter is its cabinets.
 */
export function Room({ things, at, onAt, head, open = true, children, below }: { things: Standing[]; at: number; onAt: (i: number) => void; head: React.ReactNode; open?: boolean; children: React.ReactNode; below?: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const still = useReducedMotion();
  // Nothing moves while another page is on top.
  const here = useIsFocused();
  const opened = useOpened();
  const fixer = useSide() === "repairer";
  const h = Math.round(Math.min(620, Math.max(380, height * 0.55 + top * 0.5)));
  const size = Math.min(width * 0.86, h * 0.64);
  const step = Math.min(width, size * 1.3) * 0.66;
  const last = things.length - 1;
  const pos = useSharedValue(at);
  const from = useSharedValue(0);
  const walk = useSharedValue(still ? 0 : 1);
  const swing = useSharedValue(0);
  const dark = useSharedValue(open ? 0 : 1);

  useEffect(() => {
    if (still || !opened) return;
    walk.value = withTiming(0, { duration: 1100, easing: Easing.bezier(0.16, 1, 0.3, 1) });
    swing.value = withDelay(350, withSequence(withTiming(1.3, { duration: 200 }), withSpring(0, { damping: 4, stiffness: 60, mass: 0.8 })));
  }, [opened, still, swing, walk]);
  useEffect(() => {
    pos.value = still ? at : withSpring(at, { damping: 21, stiffness: 150, mass: 0.9 });
  }, [at, pos, still]);
  useEffect(() => {
    dark.value = withTiming(open ? 0 : 1, { duration: 600 });
  }, [dark, open]);

  const arrive = (i: number) => {
    if (i === at) return;
    tick();
    onAt(i);
  };
  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-12, 12])
    .onStart(() => {
      from.value = pos.value;
    })
    .onUpdate((e) => {
      const to = from.value - e.translationX / step;
      // It gives a little past either end, then pulls back.
      pos.value = to < 0 ? to * 0.3 : to > last ? last + (to - last) * 0.3 : to;
    })
    .onEnd((e) => {
      const start = Math.round(from.value);
      const to = Math.min(last, start + 1, Math.max(0, start - 1, Math.round(pos.value - (e.velocityX / step) * 0.18)));
      pos.value = withSpring(to, { damping: 21, stiffness: 150, mass: 0.9, velocity: -e.velocityX / step });
      if (!still) swing.value = withSequence(withTiming(e.velocityX > 0 ? -1.2 : 1.2, { duration: 130 }), withSpring(0, { damping: 4, stiffness: 70, mass: 0.8 }));
      scheduleOnRN(arrive, to);
    });

  const long = h * WIDE;
  const begin = (fixer ? 0.27 : 0.3) * long - width / 2;
  const along = useAnimatedStyle(() => ({ transform: [{ translateX: -Math.min(long - width, Math.max(0, begin + (pos.value - walk.value * 1.6) * width * 0.52)) }] }));
  const shade = useAnimatedStyle(() => ({ opacity: dark.value * 0.66 }));
  const sway = useAnimatedStyle(() => ({ transform: [{ rotate: `${swing.value}deg` }] }));
  const tagWide = width - 20;

  return (
    <View style={{ flexGrow: 1, overflow: "hidden", backgroundColor: C.cabinet }}>
      <View style={{ position: "absolute", left: 0, right: 0, top: -600, height: 602, backgroundColor: fixer ? C.board : C.wall }} />
      <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, left: 0, width: long }, along]}>
        {DOORS.map((d) => (
          <View key={d} style={{ position: "absolute", left: d * long - 2, width: 4, top: h * 0.95, bottom: 0, backgroundColor: C.gap }} />
        ))}
        <View style={{ height: h * 0.972, overflow: "hidden" }}>
          <Image source={fixer ? COUNTER : HOME} style={{ width: long, height: h }} />
        </View>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#05070f" }, shade]} />

      <GestureDetector gesture={pan} touchAction="pan-y">
        <View style={{ height: h - OVER }} accessible={false}>
          {things.map((t, i) => (
            <Stand key={t.id} i={i} pos={pos} walk={walk} dark={dark} step={step} style={{ position: "absolute", left: (width - size) / 2, top: h * 0.825 - size * 0.92, width: size, height: size }}>
              <Press sink={i === at ? 1 : 0.97} disabled={i === at && !!t.trade} accessibilityLabel={t.label} accessibilityState={{ selected: i === at }} onPress={() => (t.trade ? arrive(i) : i === at ? router.push("/post") : arrive(i))} style={StyleSheet.absoluteFill}>
                {t.compare && i === at ? <Compare name={picOf(t.what ?? "", t.trade!) ?? t.trade!} size={size} label={t.label} /> : t.trade ? <Thing trade={t.trade} what={t.what} fixed={t.fixed} size={size} live={here && i === at} /> : <Space size={size} />}
              </Press>
            </Stand>
          ))}
          <View pointerEvents="none" style={{ position: "absolute", top: h * EDGE - 15, left: 0, right: 0, flexDirection: "row", justifyContent: "center", gap: 6 }}>
            {things.length > 1 && things.map((t, i) => <Dot key={t.id} i={i} pos={pos} />)}
          </View>
        </View>
      </GestureDetector>

      <Animated.View style={[{ marginHorizontal: 10, transformOrigin: "50% 0%" }, sway]}>
        <View style={{ position: "absolute", zIndex: 1, top: -20, alignSelf: "center", width: 2, height: 35, backgroundColor: "#cfc5ac" }} />
        <Svg width={tagWide} height={OVER}>
          <Path d={`M${tagWide * 0.2} 0H${tagWide * 0.8}L${tagWide} ${OVER * 0.8}V${OVER + 1}H0V${OVER * 0.8}Z`} fill={C.white} />
          <Circle cx={tagWide / 2} cy={16} r={8} fill="#8a91a3" />
          <Circle cx={tagWide / 2} cy={16} r={5} fill={C.cabinet} />
        </Svg>
        <View style={{ marginTop: -1, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 22, backgroundColor: C.white, borderBottomLeftRadius: 5, borderBottomRightRadius: 5, boxShadow: "0px 12px 18px -8px rgba(11,18,48,0.5)" }}>{children}</View>
      </Animated.View>
      {below}

      <View pointerEvents="box-none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: top + 70, paddingTop: top + 6, paddingHorizontal: 12, flexDirection: "row", justifyContent: "space-between" }}>
        {head}
      </View>
    </View>
  );
}

/** A place on the counter. What's in it shrinks back as you walk past. */
function Stand({ i, pos, walk, dark, step, style, children }: { i: number; pos: SharedValue<number>; walk: SharedValue<number>; dark: SharedValue<number>; step: number; style: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const place = useAnimatedStyle(() => {
    const d = i - pos.value + walk.value * 1.6;
    return { opacity: (Math.abs(d) > 2.4 ? 0 : 1) * (1 - dark.value * 0.5), zIndex: Math.abs(d) < 0.5 ? 2 : 1, transform: [{ translateX: d * step }, { scale: interpolate(Math.abs(d), [0, 1], [1, 0.5], "clamp") }] };
  });
  return <Animated.View style={[style, { transformOrigin: "50% 92%" }, place]}>{children}</Animated.View>;
}

function Dot({ i, pos }: { i: number; pos: SharedValue<number> }) {
  const on = useAnimatedStyle(() => {
    const d = Math.min(1, Math.abs(i - pos.value));
    return { width: interpolate(d, [0, 1], [20, 6]), opacity: interpolate(d, [0, 1], [1, 0.6]) };
  });
  return <Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: C.white }, on]} />;
}

/** Room for the next thing that breaks. */
const Space = ({ size }: { size: number }) => (
  <View style={{ flex: 1, justifyContent: "flex-end", alignItems: "center", paddingBottom: size * 0.09 }}>
    <Svg width={size * 0.66} height={size * 0.66} viewBox="0 0 100 100">
      <Path d="M8 2H92A6 6 0 0 1 98 8V92A6 6 0 0 1 92 98H8A6 6 0 0 1 2 92V8A6 6 0 0 1 8 2Z" fill="rgba(255,255,255,0.45)" stroke={C.brand} strokeWidth={1.3} strokeDasharray="5 4" />
      <Path d="M50 38V62M38 50H62" stroke={C.brand} strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
  </View>
);

/** Broken on the left of the line, fixed on the right. It sweeps across once, then it's yours to drag. */
function Compare({ name, size, label }: { name: string; size: number; label: string }) {
  const still = useReducedMotion();
  const opened = useOpened();
  const [said, setSaid] = useState(50);
  const at = useSharedValue(still ? 0.5 : 0.92);
  const from = useSharedValue(0);
  useEffect(() => {
    if (!still && opened) at.value = withDelay(900, withSequence(withTiming(0.12, { duration: 900, easing: Easing.inOut(Easing.cubic) }), withTiming(0.5, { duration: 600, easing: Easing.out(Easing.cubic) })));
  }, [at, opened, still]);
  const drag = Gesture.Pan()
    .hitSlop({ horizontal: 14, vertical: 30 })
    .activeOffsetX([-2, 2])
    .failOffsetY([-16, 16])
    .onStart(() => {
      from.value = at.value;
    })
    .onUpdate((e) => {
      at.value = Math.min(0.95, Math.max(0.05, from.value + e.translationX / size));
    })
    .onEnd(() => scheduleOnRN(setSaid, Math.round(at.value * 100)));
  const move = (by: number) => {
    at.value = Math.min(0.95, Math.max(0.05, at.value + by));
    setSaid(Math.round(at.value * 100));
  };
  const left = useAnimatedStyle(() => ({ width: at.value * size }));
  const right = useAnimatedStyle(() => ({ left: at.value * size }));
  const back = useAnimatedStyle(() => ({ transform: [{ translateX: -at.value * size }] }));
  const hand = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * size }] }));
  const before = useAnimatedStyle(() => ({ opacity: interpolate(at.value, [0.2, 0.34], [0, 1], "clamp") }));
  const after = useAnimatedStyle(() => ({ opacity: interpolate(at.value, [0.66, 0.8], [1, 0], "clamp") }));
  const fill = { width: size, height: size };
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={`${label}, before and after`}
      accessibilityValue={{ text: `${said}% before, ${100 - said}% after` }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => move(e.nativeEvent.actionName === "increment" ? 0.1 : -0.1)}
      style={fill}
    >
      <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, right: 0, overflow: "hidden" }, right]}>
        <Animated.View style={[fill, back]}>
          <Image source={pictureOf(`${name}-fixed`)} style={fill} contentFit="contain" />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, left: 0, overflow: "hidden" }, left]}>
        <Image source={pictureOf(name)} style={fill} contentFit="contain" />
      </Animated.View>
      <Animated.View style={[s.word, { left: 0 }, before]}>
        <T size={12}>Before</T>
      </Animated.View>
      <Animated.View style={[s.word, { right: 0 }, after]}>
        <T size={12}>After</T>
      </Animated.View>
      <GestureDetector gesture={drag} touchAction="pan-y">
        <Animated.View style={[{ position: "absolute", left: -22, top: size * 0.06, height: size * 0.9, width: 44, alignItems: "center", justifyContent: "center" }, hand]}>
          <View style={{ position: "absolute", top: 0, bottom: 0, width: 3, borderRadius: 2, backgroundColor: C.white, boxShadow: "0px 0px 6px rgba(11,18,48,0.35)" }} />
          <View style={s.grip}>
            <View style={s.groove} />
            <View style={s.groove} />
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

/** How many things want you. */
export const Status = ({ children }: { children: string }) => (
  <View style={[s.pill, { flexShrink: 1, paddingLeft: 16 }]}>
    <T medium numberOfLines={1} maxFontSizeMultiplier={1.2}>
      {children}
    </T>
  </View>
);

/** You. It's in the same corner of every tab, and opens your profile. */
export function Who({ plain }: { /** Inside something that's already white. */ plain?: boolean }) {
  const user = useSession();
  const { photo } = useDesk().me;
  return (
    <Press
      onPress={() => {
        tick();
        router.navigate("/profile");
      }}
      accessibilityLabel="Your profile"
      hitSlop={4}
      style={[{ width: plain ? 38 : 44, height: plain ? 38 : 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: C.white }, !plain && { boxShadow: SMALL_SHADOW }]}
    >
      <Face name={user?.name ?? "U F"} size={38} color={C.brand} photo={photo} />
    </Press>
  );
}

/** Alerts. Blue while there's something you haven't read, and it rings once when it arrives. */
export function Ring() {
  const { read } = useDesk();
  const n = useNews().filter((x) => !read.includes(x.id)).length;
  const still = useReducedMotion();
  const opened = useOpened();
  const turn = useSharedValue(0);
  useEffect(() => {
    if (n && opened && !still) turn.value = withDelay(1100, withSequence(withTiming(16, { duration: 90 }), withSpring(0, { damping: 3, stiffness: 190, mass: 0.5 })));
  }, [n, opened, still, turn]);
  const ring = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  return (
    <Press onPress={() => router.push("/alerts")} accessibilityLabel={n ? `${n} new ${n === 1 ? "alert" : "alerts"}` : "Alerts"} style={[s.pill, { paddingLeft: 12, paddingRight: n ? 13 : 12, gap: 6 }, n > 0 && { backgroundColor: C.brand }]}>
      <Animated.View style={[{ transformOrigin: "50% 0%" }, ring]}>
        <Bell color={n ? C.white : C.ink} size={20} strokeWidth={1.9} />
      </Animated.View>
      {n > 0 && (
        <T medium color={C.white} maxFontSizeMultiplier={1.2}>
          {n}
        </T>
      )}
    </Press>
  );
}

/** The board hanging over the counter. Tap it and it turns round. */
export function Sign({ open }: { open: boolean }) {
  const { top } = useSafeAreaInsets();
  const still = useReducedMotion();
  const turn = useSharedValue(open ? 0 : 1);
  const swing = useSharedValue(0);
  useEffect(() => {
    turn.value = still ? (open ? 0 : 1) : withSpring(open ? 0 : 1, { damping: 13, stiffness: 90 });
  }, [open, still, turn]);
  const front = useAnimatedStyle(() => ({ opacity: turn.value < 0.5 ? 1 : 0, transform: [{ perspective: 600 }, { rotateY: `${turn.value * 180}deg` }] }));
  const back = useAnimatedStyle(() => ({ opacity: turn.value < 0.5 ? 0 : 1, transform: [{ perspective: 600 }, { rotateY: `${turn.value * 180 - 180}deg` }] }));
  const sway = useAnimatedStyle(() => ({ transform: [{ rotate: `${swing.value}deg` }] }));
  return (
    <Animated.View style={[{ width: 138, height: top + 74, marginTop: -top - 6, transformOrigin: "50% 0%" }, sway]}>
      {[24, 112].map((x) => (
        <View key={x} style={{ position: "absolute", left: x, top: 0, width: 2, height: top + 18, backgroundColor: "#7d869c" }} />
      ))}
      <Press
        accessibilityRole="switch"
        accessibilityState={{ checked: open }}
        accessibilityLabel="Taking new jobs"
        onPress={() => {
          thud();
          setOpen(!open);
          if (!still) swing.value = withSequence(withTiming(5, { duration: 120 }), withSpring(0, { damping: 3.4, stiffness: 70, mass: 0.7 }));
        }}
        style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 62 }}
      >
        {(
          [
            [front, C.brand, "Open", "Tap to close"],
            [back, C.ink, "Closed", "Tap to open"],
          ] as const
        ).map(([turned, color, word, means]) => (
          <Animated.View key={word} style={[StyleSheet.absoluteFill, s.sign, { backgroundColor: color }, turned]}>
            <View style={s.rim}>
              <T size={21} color={C.white} maxFontSizeMultiplier={1} style={{ lineHeight: 24 }}>
                {word}
              </T>
              <T size={12} color={C.white} maxFontSizeMultiplier={1.1}>
                {means}
              </T>
            </View>
          </Animated.View>
        ))}
      </Press>
    </Animated.View>
  );
}

/** A short stretch of the same room, for pages that only need a shelf of it. `from` is how far along to start, 0 to 1. */
export function Ledge({ height, from = 0.62, shop, style, children }: { height: number; from?: number; shop?: boolean; style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  const high = height / 0.545;
  return (
    <View style={[{ height, overflow: "hidden", backgroundColor: shop ? C.board : C.wall }, style]}>
      <Image source={shop ? COUNTER : HOME} style={{ position: "absolute", top: -0.34 * high, left: -from * WIDE * high, width: WIDE * high, height: high }} />
      {children}
    </View>
  );
}
/** Where something's feet go on a Ledge, from its top, for something `size` high. */
export const onLedge = (height: number, size: number) => height * 0.86 - size * 0.92;

/** The site's alerts point at its own pages. The app's are the same, minus /dashboard. */
export const openNews = (href: string) => router.navigate((href.replace("/dashboard", "").replace(/^\??$/, "/").replace(/^\?/, "/?") || "/") as "/");

const s = StyleSheet.create({
  word: { position: "absolute", top: "12%", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, backgroundColor: C.white, boxShadow: SMALL_SHADOW },
  grip: { width: 38, height: 38, borderRadius: 19, borderWidth: 3, borderColor: C.white, backgroundColor: C.brand, boxShadow: "0px 3px 10px rgba(11,18,48,0.45)", flexDirection: "row", gap: 4, alignItems: "center", justifyContent: "center" },
  groove: { width: 2, height: 12, borderRadius: 1, backgroundColor: C.white },
  pill: { height: 44, flexDirection: "row", alignItems: "center", gap: 10, paddingLeft: 4, paddingRight: 16, borderRadius: 22, backgroundColor: C.white, boxShadow: SMALL_SHADOW },
  sign: { borderRadius: 10, padding: 4, boxShadow: SMALL_SHADOW, backfaceVisibility: "hidden" },
  rim: { flex: 1, borderRadius: 7, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.6)", alignItems: "center", justifyContent: "center" },
});
