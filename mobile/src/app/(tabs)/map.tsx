import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { ChevronDown, Heart, LocateFixed, Search, Star, X } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Linking, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { cancelAnimation, Easing, FadeInDown, FadeOutDown, useAnimatedStyle, useReducedMotion, useSharedValue, withDecay, withTiming, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { findPros, tradeOf, WHEN, type CampusPro, type TradeSlug } from "@/lib/campus";
import { setMe, toggleSaved, useDesk } from "@/lib/desk";
import { useSide } from "@/lib/news";
import { CAMPUS } from "@/lib/pictures";
import { HALLS, JOB_SPOTS, route, spotOf, type Spot } from "@/lib/places";
import { setDraft } from "@/lib/requests";
import { useShop, type Ask } from "@/lib/shop";
import { naira } from "@/lib/words";
import { useBar } from "@/parts/bar";
import { Choose } from "@/parts/choose";
import { Offer } from "@/parts/offer";
import { C, FONT, SHADOW, SMALL_SHADOW } from "@/theme";
import { Button, Press, T, Thing, tick } from "@/ui";

interface Pin {
  id: string;
  trade: TradeSlug;
  at: Spot;
  title: string;
  line: string;
  free: boolean;
  pro?: CampusPro;
  ask?: Ask;
}
const [W, H] = [3200, 1900];

/** The campus, to move around in with your fingers. Customers see who can fix things, repairers see what's broken. */
export default function Around() {
  const fixer = useSide() === "repairer";
  const { me, saved } = useDesk();
  const { asks } = useShop();
  const { who } = useLocalSearchParams<{ who?: string }>();
  const { top } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [q, setQ] = useState("");
  const [trade, setTrade] = useState<TradeSlug | null>(null);
  const [tapped, setTapped] = useState<string | null>(null);
  /** The card in the middle of the row. The map goes to it, without opening it. */
  const [near, setNear] = useState<string | null>(null);
  const space = useBar();
  const [halls, setHalls] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const picked = who || tapped;
  const pick = useCallback(
    (id: string | null) => {
      setTapped(id);
      if (who) router.setParams({ who: "" });
    },
    [who],
  );
  const you = HALLS.find((h) => h.name === me.hall) ?? HALLS[0]!;

  const typed = q.trim().toLowerCase();
  const everyone: Pin[] = useMemo(
    () =>
      fixer
        ? asks.map((a) => ({ id: a.id, trade: a.trade, at: JOB_SPOTS[a.id]!, title: a.what, line: `${a.when}. Usually ${naira(a.usual[0])} to ${naira(a.usual[1])}`, free: !a.offer, ask: a }))
        : findPros({ campus: "unilag", trade: null, q }).flatMap((p) => {
            const at = spotOf(p);
            return at ? [{ id: p.id, trade: p.trade, at, title: p.name, line: `${tradeOf(p.trade).label}, from ${naira(p.startingPrice)}`, free: p.availability === "now", pro: p }] : [];
          }),
    [asks, fixer, q],
  );
  const pins = everyone.filter((p) => (!trade || p.trade === trade) && (!fixer || `${p.title} ${tradeOf(p.trade).label}`.toLowerCase().includes(typed)));
  const on = pins.find((p) => p.id === picked);
  const way = useMemo(() => (on ? route(you.at, on.at) : undefined), [on, you]);
  const kinds = [...new Set(everyone.map((p) => p.trade))];

  // ---- Moving around. x and y are where the picture's corner is; z is points per pixel of it.
  const still = useReducedMotion();
  const least = size.h ? Math.max(size.w / W, size.h / H) : 0.3;
  const most = 1.5;
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const z = useSharedValue(0.3);
  /** With a card open the map may slide up further, so the person isn't behind it. */
  const pad = useSharedValue(0);
  const was = useSharedValue({ x: 0, y: 0, z: 1, fx: 0, fy: 0 });
  const go = useCallback(
    (at: Spot, zoom: number, low = 0.5, more = 0) => {
      if (!size.h) return;
      const to = Math.min(most, Math.max(least, zoom));
      const X = Math.min(0, Math.max(size.w - W * to, size.w / 2 - (at[0] / 100) * W * to));
      pad.value = more;
      const Y = Math.min(0, Math.max(size.h - H * to - more, size.h * low - (at[1] / 100) * H * to));
      const how = { duration: still ? 0 : 750, easing: Easing.bezier(0.22, 0.8, 0.2, 1) };
      z.value = withTiming(to, how);
      x.value = withTiming(X, how);
      y.value = withTiming(Y, how);
    },
    [least, pad, size, still, x, y, z],
  );
  useEffect(() => {
    if (on && way) {
      const far = Math.max(6, (Math.abs(on.at[0] - you.at[0]) / 100) * W, (Math.abs(on.at[1] - you.at[1]) / 100) * H);
      const zoom = Math.min(1, Math.max(least, (Math.min(size.w, size.h * 0.34) * 0.7) / far));
      // Too far apart to fit both? Then it leans towards them, not you.
      const lean = far * zoom > size.w * 0.7 ? 0.68 : 0.5;
      go([on.at[0] * lean + you.at[0] * (1 - lean), on.at[1] * lean + you.at[1] * (1 - lean)], zoom, 0.36, size.h * 0.35);
    } else if (!near) go(you.at, 0.52, 0.44);
    // Only when someone else is picked, not every time the list is made again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on?.id, you, go]);

  const passing = (px: number) => {
    const p = pins[Math.min(pins.length - 1, Math.max(0, Math.round(px / (width * 0.72 + 9))))];
    if (!p || p.id === near || (!near && px < 20)) return;
    tick();
    setNear(p.id);
    go(p.at, 0.72, 0.44);
  };

  const pan = Gesture.Pan()
    .averageTouches(true)
    .onStart(() => {
      cancelAnimation(x);
      cancelAnimation(y);
    })
    .onChange((e) => {
      x.value = Math.min(0, Math.max(size.w - W * z.value, x.value + e.changeX));
      y.value = Math.min(0, Math.max(size.h - H * z.value - pad.value, y.value + e.changeY));
    })
    .onEnd((e) => {
      x.value = withDecay({ velocity: e.velocityX, clamp: [size.w - W * z.value, 0] });
      y.value = withDecay({ velocity: e.velocityY, clamp: [size.h - H * z.value - pad.value, 0] });
    });
  const pinch = Gesture.Pinch()
    .onStart((e) => {
      cancelAnimation(z);
      cancelAnimation(x);
      cancelAnimation(y);
      was.value = { x: x.value, y: y.value, z: z.value, fx: e.focalX, fy: e.focalY };
    })
    .onUpdate((e) => {
      const to = Math.min(most, Math.max(least, was.value.z * e.scale));
      const by = to / z.value;
      // The place between your fingers stays between them.
      x.value = Math.min(0, Math.max(size.w - W * to, e.focalX - (e.focalX - x.value) * by));
      y.value = Math.min(0, Math.max(size.h - H * to - pad.value, e.focalY - (e.focalY - y.value) * by));
      z.value = to;
    });
  const twice = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd((e) => {
      const to = Math.min(most, z.value * 1.8);
      const by = to / z.value;
      x.value = withTiming(Math.min(0, Math.max(size.w - W * to, e.x - (e.x - x.value) * by)));
      y.value = withTiming(Math.min(0, Math.max(size.h - H * to - pad.value, e.y - (e.y - y.value) * by)));
      z.value = withTiming(to);
    });
  const ground = useAnimatedStyle(() => ({ transformOrigin: "0% 0%", transform: [{ translateX: x.value }, { translateY: y.value }, { scale: z.value }] }));
  const line = way && `M${way.line.map(([a, b]) => `${Math.round((a / 100) * W)} ${Math.round((b / 100) * H)}`).join("L")}`;

  return (
    <View style={{ flex: 1, overflow: "hidden", backgroundColor: "#5d6b52" }} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <GestureDetector gesture={Gesture.Simultaneous(pan, pinch, twice)}>
        <View style={StyleSheet.absoluteFill} collapsable={false}>
          <Animated.View style={[{ width: W, height: H }, ground]}>
            <Image source={CAMPUS} style={StyleSheet.absoluteFill} accessibilityLabel="Map of the University of Lagos campus" />
            {line && (
              <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={StyleSheet.absoluteFill}>
                <Path d={line} stroke={C.white} strokeWidth={17} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <Path d={line} stroke={C.brand} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            )}
          </Animated.View>
          <Mark at={you.at} x={x} y={y} z={z}>
            <View style={s.you} />
          </Mark>
          {[...pins].sort((a, b) => a.at[1] - b.at[1]).map((p) => (
            <Mark key={p.id} at={p.at} x={x} y={y} z={z} up={p.id === picked || (!on && p.id === near)}>
              <Press
                accessibilityLabel={`${p.title}. ${p.line}`}
                accessibilityState={{ selected: p.id === picked }}
                onPress={() => {
                  tick();
                  pick(p.id);
                }}
                style={[s.pin, p.free && { borderColor: C.brand }, !on && p.id === near && { borderColor: C.brand, transform: [{ scale: 1.25 }] }, p.id === picked && s.pinOn]}
              >
                <Thing trade={p.trade} size={p.id === picked ? 52 : 36} />
              </Press>
              {(p.id === picked || (!on && p.id === near)) && (
                <Animated.View entering={FadeInDown.duration(200)} pointerEvents="none" style={s.name}>
                  <T size={12} medium numberOfLines={1} maxFontSizeMultiplier={1.1}>
                    {p.pro ? p.title.split(" ")[0] : p.ask!.customer}, {naira(p.pro?.startingPrice ?? p.ask!.usual[0])}
                  </T>
                </Animated.View>
              )}
            </Mark>
          ))}
        </View>
      </GestureDetector>

      <View pointerEvents="box-none" style={{ position: "absolute", top: top + 10, left: 0, right: 0, gap: 9 }}>
        <View style={s.search}>
          <Search color={C.ink} size={19} />
          <TextInput value={q} onChangeText={setQ} placeholder={fixer ? "Laptop, generator, fan" : "What’s broken?"} placeholderTextColor={C.muted} accessibilityLabel={fixer ? "Search jobs" : "Search people"} returnKeyType="search" style={{ flex: 1, height: 50, fontFamily: FONT.normal, fontSize: 16, color: C.ink }} />
          <Press onPress={() => setHalls(true)} accessibilityLabel={`From ${you.name}. Change`} style={{ flexDirection: "row", alignItems: "center", gap: 3, height: 44, maxWidth: 130 }}>
            <T size={13} color={C.brand} numberOfLines={1} style={{ flexShrink: 1 }}>
              {you.name}
            </T>
            <ChevronDown color={C.brand} size={15} />
          </Press>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7, paddingHorizontal: 12 }}>
          {kinds.map((k) => (
            <Press
              key={k}
              accessibilityState={{ selected: trade === k }}
              onPress={() => {
                tick();
                setTrade(trade === k ? null : k);
              }}
              style={[s.kind, trade === k && { backgroundColor: C.btn }]}
            >
              <Thing trade={k} size={26} />
              <T size={13} color={trade === k ? C.white : C.ink}>
                {tradeOf(k).label.split(" ")[0]}
              </T>
            </Press>
          ))}
        </ScrollView>
      </View>

      <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: space - 8 }}>
        <View pointerEvents="box-none" style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingHorizontal: 12, paddingBottom: 9 }}>
          <Press accessibilityRole="link" onPress={() => void Linking.openURL("https://www.openstreetmap.org/copyright")} style={{ paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8, backgroundColor: "rgba(11,18,48,0.72)" }}>
            <T size={11} color={C.white}>
              Sample people. © OpenStreetMap
            </T>
          </Press>
          <Press onPress={() => go(you.at, 0.52, 0.44)} accessibilityLabel="Back to where you are" style={s.round}>
            <LocateFixed color={C.ink} size={20} />
          </Press>
        </View>
        {on && way ? (
          <Animated.View key={on.id} entering={FadeInDown.duration(320)} exiting={FadeOutDown.duration(180)} style={s.card}>
            <One pin={on} minutes={way.minutes} by={way.by[0]} saved={saved.includes(on.id)} onClose={() => pick(null)} />
          </Animated.View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={width * 0.72 + 9} decelerationRate="fast" scrollEventThrottle={32} onScroll={(e) => passing(e.nativeEvent.contentOffset.x)} contentContainerStyle={{ gap: 9, paddingLeft: 12, paddingRight: width * 0.28 - 21, paddingBottom: 12 }}>
            {pins.map((p) => (
              <Press key={p.id} onPress={() => pick(p.id)} accessibilityLabel={`${p.title}. ${p.line}`} style={{ width: width * 0.72, flexDirection: "row", alignItems: "center", gap: 11, padding: 11, borderRadius: 18, backgroundColor: C.white, boxShadow: SMALL_SHADOW }}>
                <Thing trade={p.trade} size={50} />
                <View style={{ flex: 1 }}>
                  <T medium numberOfLines={1}>
                    {p.title}
                  </T>
                  <T size={13} muted numberOfLines={1}>
                    {p.line}
                  </T>
                </View>
              </Press>
            ))}
            {pins.length === 0 && (
              <View style={{ width: width - 24, padding: 16, borderRadius: 18, backgroundColor: C.white }}>
                <T>Nobody here matches that. Try fewer words.</T>
              </View>
            )}
          </ScrollView>
        )}
      </View>
      <Choose open={halls} title="Where are you?" all={HALLS.map((h) => ({ id: h.name, name: h.name }))} on={you.name} onPick={(hall) => setMe({ hall })} onClose={() => setHalls(false)} />
    </View>
  );
}

/** Something standing on the ground. It moves with the map but keeps its own size. */
function Mark({ at, x, y, z, up, children }: { at: Spot; x: SharedValue<number>; y: SharedValue<number>; z: SharedValue<number>; up?: boolean; children: React.ReactNode }) {
  const [px, py] = [(at[0] / 100) * W, (at[1] / 100) * H];
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: x.value + px * z.value }, { translateY: y.value + py * z.value }] }));
  return (
    <Animated.View pointerEvents="box-none" style={[{ position: "absolute", left: -70, top: -40, width: 140, height: 80, alignItems: "center", justifyContent: "center", zIndex: up ? 2 : 1 }, place]}>
      {children}
    </Animated.View>
  );
}

function One({ pin, minutes, by, saved, onClose }: { pin: Pin; minutes: number; by?: string; saved: boolean; onClose: () => void }) {
  const { pro, ask } = pin;
  const first = pin.title.split(" ")[0];
  return (
    <>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ width: 88, height: 88, borderRadius: 16, overflow: "hidden", backgroundColor: "#dfe5f3", alignItems: "center", justifyContent: "flex-end" }}>
          <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 19, backgroundColor: C.wood }} />
          <Thing trade={pin.trade} size={84} live />
        </View>
        <View style={{ flex: 1 }}>
          <T size={19} accessibilityRole="header">
            {pin.title}
          </T>
          {pro ? (
            <>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
                <Star color={C.ink} fill={C.ink} size={13} />
                <T size={14}>
                  {pro.rating} <T size={14} muted>({pro.reviewCount}). {WHEN[pro.availability]}</T>
                </T>
              </View>
              <T size={13} muted style={{ marginTop: 2 }}>
                {pro.lastJob}
              </T>
            </>
          ) : (
            <T size={13} muted style={{ marginTop: 3 }}>
              {ask!.customer}, {ask!.spot}. {ask!.when}
            </T>
          )}
        </View>
        <Press onPress={onClose} accessibilityLabel="Close" style={{ width: 40, height: 40, margin: -8, alignItems: "center", justifyContent: "center" }}>
          <X color={C.muted} size={20} />
        </Press>
      </View>
      <View style={{ flexDirection: "row", marginTop: 13, paddingVertical: 11, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line }}>
        {[
          ["On foot", `${minutes} min`],
          ["Along", by ?? "Campus paths"],
          pro ? ["From", naira(pro.startingPrice)] : ["Usually", naira(ask!.usual[0])],
        ].map(([k, v]) => (
          <View key={k} style={{ flex: 1 }}>
            <T size={12} muted>
              {k}
            </T>
            <T size={14} medium numberOfLines={1}>
              {v}
            </T>
          </View>
        ))}
      </View>
      <View style={{ marginTop: 13 }}>
        {pro ? (
          <View style={{ flexDirection: "row", gap: 9 }}>
            <Button
              style={{ flex: 1 }}
              onPress={() => {
                setDraft("");
                router.push({ pathname: "/post", params: { trade: pin.trade } });
              }}
            >{`Ask ${first} for a price`}</Button>
            <Press
              accessibilityLabel={saved ? `Forget ${first}` : `Save ${first}`}
              accessibilityState={{ selected: saved }}
              onPress={() => {
                tick();
                toggleSaved(pin.id);
              }}
              style={[s.round, { boxShadow: undefined, borderWidth: 1, borderColor: "#b9c1d6" }]}
            >
              <Heart color={saved ? C.brand : C.ink} fill={saved ? C.brand : "transparent"} size={20} />
            </Press>
          </View>
        ) : (
          <Offer ask={ask!} />
        )}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  you: { width: 22, height: 22, borderRadius: 11, borderWidth: 5, borderColor: C.white, backgroundColor: C.ink, boxShadow: SMALL_SHADOW },
  pin: { width: 46, height: 46, borderRadius: 23, borderWidth: 3, borderColor: C.white, backgroundColor: "#eef2ff", alignItems: "center", justifyContent: "center", boxShadow: SMALL_SHADOW },
  pinOn: { width: 66, height: 66, borderRadius: 33, borderWidth: 4, borderColor: C.brand, backgroundColor: C.white },
  name: { position: "absolute", top: 76, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99, backgroundColor: C.white, boxShadow: SMALL_SHADOW },
  search: { flexDirection: "row", alignItems: "center", gap: 10, marginHorizontal: 12, paddingHorizontal: 15, borderRadius: 16, backgroundColor: C.white, boxShadow: SHADOW },
  kind: { flexDirection: "row", alignItems: "center", gap: 5, height: 40, paddingLeft: 7, paddingRight: 13, borderRadius: 99, backgroundColor: C.white, boxShadow: SMALL_SHADOW },
  round: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.white, alignItems: "center", justifyContent: "center", boxShadow: SMALL_SHADOW },
  card: { margin: 10, marginTop: 0, padding: 15, borderRadius: 24, backgroundColor: C.white, boxShadow: SHADOW },
});
