import { useEffect, useState, useSyncExternalStore } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { cancelAnimation, Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import Svg, { Path } from "react-native-svg";
import { C } from "@/theme";
import { thud, tick } from "@/ui";

// The logo in its own units: the U, the piece that comes off it, and the rest of the name.
const U = "M6 5h13v20a5 5 0 0 0 10 0v-2.500L33 19l3 5.500 6-5V25a18 18 0 0 1-36 0z";
const PIECE = "M29 5h13v11l-5.500 4.500-3-5.500-4.500 4z";
const NAME = "M50 43V24.6V12.9H56.2L56 22.1H57Q57.8 18.7 59.2 16.5Q60.5 14.3 62.6 13.2Q64.8 12.1 67.6 12.1Q72.7 12.1 75.4 15.8Q78.1 19.4 78.1 27V43H70.8V27.8Q70.8 22.9 69.3 20.6Q67.8 18.3 65 18.3Q62.5 18.3 60.8 19.8Q59.1 21.4 58.3 23.8Q57.4 26.3 57.3 29.3V43ZM84.6 43V12.9H91.9V43ZM88.2 8.2Q86 8.2 84.9 7.2Q83.7 6.3 83.7 4.5Q83.7 2.7 84.9 1.8Q86 0.8 88.2 0.8Q90.5 0.8 91.7 1.8Q92.9 2.7 92.9 4.5Q92.9 6.3 91.7 7.2Q90.5 8.2 88.2 8.2ZM99.3 43V5H106.6V43ZM102.6 28.1V22H124.7V28.1ZM102.6 11.3V5H127V11.3ZM131.6 43V12.9H138.8V43ZM135.2 8.2Q133 8.2 131.8 7.2Q130.7 6.3 130.7 4.5Q130.7 2.7 131.8 1.8Q133 0.8 135.2 0.8Q137.5 0.8 138.7 1.8Q139.8 2.7 139.8 4.5Q139.8 6.3 138.7 7.2Q137.5 8.2 135.2 8.2ZM142.9 43 152.9 28 142.8 12.9H151.2L157.3 24.5H158.1L164.1 12.9H172.5L162.4 28L172.6 43H164.3L158.1 31.4H157.3L151.3 43Z";
const UNIT = 1.65;
/** The splash picture draws the mark at this many points to a unit, so the intro carries on from it without a jump. */
const FIRST = 2.7 / UNIT;

let over = false;
const waiting = new Set<() => void>();
const finish = () => {
  over = true;
  waiting.forEach((l) => l());
};
/** True once the shutter starts going up, so what's behind it can come on. */
export const useOpened = () =>
  useSyncExternalStore(
    (l) => {
      waiting.add(l);
      return () => void waiting.delete(l);
    },
    () => over,
    () => over,
  );

/** The logo breaks, gets fixed, and the shop's shutter goes up. Plays when the app opens; a tap skips it. */
export function Intro() {
  const still = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const [gone, setGone] = useState(false);
  const fall = useSharedValue(0); // the piece: 0 in place, 1 on the floor
  const shake = useSharedValue(0);
  const snap = useSharedValue(0); // sparks, then blue from the join outwards
  const name = useSharedValue(0);
  const up = useSharedValue(0); // the shutter

  useEffect(() => {
    const leave = () => {
      finish();
      up.value = withTiming(1, { duration: still ? 250 : 720, easing: Easing.bezier(0.7, 0, 0.2, 1) }, (done) => done && scheduleOnRN(setGone, true));
    };
    if (still) {
      snap.value = 1;
      name.value = 1;
      const t = setTimeout(leave, 700);
      return () => clearTimeout(t);
    }
    shake.value = withDelay(260, withSequence(withTiming(1, { duration: 50 }), withTiming(-1, { duration: 70 }), withTiming(0.6, { duration: 60 }), withTiming(0, { duration: 60 })));
    fall.value = withSequence(withDelay(330, withTiming(1, { duration: 620, easing: Easing.bounce })), withDelay(170, withTiming(0, { duration: 430, easing: Easing.bezier(0.5, -0.25, 0.3, 1) })));
    snap.value = withDelay(1530, withTiming(1, { duration: 620, easing: Easing.out(Easing.cubic) }));
    name.value = withDelay(1720, withTiming(1, { duration: 620, easing: Easing.bezier(0.16, 1, 0.3, 1) }));
    const at = [setTimeout(tick, 330), setTimeout(thud, 1540), setTimeout(leave, 2750)];
    return () => at.forEach(clearTimeout);
  }, [fall, name, shake, snap, still, up]);

  const skip = () => {
    if (over) return;
    [fall, shake, snap, name].forEach(cancelAnimation);
    finish();
    up.value = withTiming(1, { duration: 320 }, (done) => done && scheduleOnRN(setGone, true));
  };

  const shutter = useAnimatedStyle(() => (still ? { opacity: 1 - up.value } : { transform: [{ translateY: -up.value * (height + 40) }] }));
  const flood = useAnimatedStyle(() => ({ opacity: snap.value > 0 ? 1 : 0, transform: [{ scale: interpolate(snap.value, [0, 1], [0.02, 1]) }] }));
  // The mark starts big and in the middle, then makes room for the rest of the name.
  const logo = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(name.value, [0, 1], [63 * UNIT, 0]) + shake.value * 5 }] }));
  const mark = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(name.value, [0, 1], [FIRST, 1]) }] }));
  const piece = useAnimatedStyle(() => ({ transform: [{ translateX: fall.value * 13 * UNIT }, { translateY: fall.value * 25.5 * UNIT }, { rotate: `${fall.value * 74}deg` }] }));
  const rest = useAnimatedStyle(() => ({ width: name.value * 126 * UNIT, opacity: name.value }));
  if (gone) return null;
  const reach = Math.hypot(width, height) * 1.15;
  const [w, h] = [174 * UNIT, 48 * UNIT];
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { zIndex: 20 }, shutter]}>
      <Pressable accessibilityLabel="UniFix. Skip the intro" onPress={skip} style={{ flex: 1, overflow: "hidden", backgroundColor: C.ground, alignItems: "center", justifyContent: "center" }}>
        <Animated.View style={[{ position: "absolute", width: reach, height: reach, left: (width - reach) / 2, top: (height - reach) / 2, borderRadius: reach / 2, backgroundColor: C.brand }, flood]} />
        <Slats seen={name} height={height} />
        <Animated.View style={[{ width: w, height: h }, logo]}>
          <Animated.View style={[{ position: "absolute", width: h, height: h }, mark]}>
            <Sparks go={snap} />
            <Paint d={U} snap={snap} from={C.brand} to={C.white} />
            <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: "74% 26%" }, piece]}>
              <Paint d={PIECE} snap={snap} from="#8ea7ec" to="#b4c4ff" />
            </Animated.View>
          </Animated.View>
          <Animated.View style={[{ position: "absolute", left: h, height: h, overflow: "hidden" }, rest]}>
            <Svg width={126 * UNIT} height={h} viewBox="48 0 126 48">
              <Path d={NAME} fill={C.white} />
            </Svg>
          </Animated.View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

/** One part of the mark, blue on pale, then white once the blue has spread behind it. */
function Paint({ d, snap, from, to }: { d: string; snap: SharedValue<number>; from: string; to: string }) {
  const lit = useAnimatedStyle(() => ({ opacity: interpolate(snap.value, [0.02, 0.2], [0, 1], "clamp") }));
  return (
    <>
      <Svg viewBox="0 0 48 48" style={StyleSheet.absoluteFill}>
        <Path d={d} fill={from} />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, lit]}>
        <Svg viewBox="0 0 48 48" style={StyleSheet.absoluteFill}>
          <Path d={d} fill={to} />
        </Svg>
      </Animated.View>
    </>
  );
}

/** Short lines flying out from the join as it closes. */
const Sparks = ({ go }: { go: SharedValue<number> }) => (
  <View style={{ position: "absolute", left: "74%", top: "40%" }}>
    {Array.from({ length: 10 }, (_, i) => (
      <Spark key={i} go={go} angle={i * 36 + 12} far={34 + (i % 3) * 12} />
    ))}
  </View>
);
function Spark({ go, angle, far }: { go: SharedValue<number>; angle: number; far: number }) {
  const fly = useAnimatedStyle(() => ({
    opacity: go.value === 0 ? 0 : interpolate(go.value, [0, 0.25, 0.75], [1, 1, 0], "clamp"),
    transform: [{ rotate: `${angle}deg` }, { translateX: interpolate(go.value, [0, 0.75], [8, far], "clamp") }, { scaleX: interpolate(go.value, [0, 0.75], [1, 0.2], "clamp") }],
  }));
  return <Animated.View style={[{ position: "absolute", width: 13, height: 3, borderRadius: 2, backgroundColor: C.note }, fly]} />;
}

/** The ribs of a shop's roller shutter. */
function Slats({ seen, height }: { seen: SharedValue<number>; height: number }) {
  const show = useAnimatedStyle(() => ({ opacity: seen.value }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, show]}>
      {Array.from({ length: Math.ceil(height / 46) }, (_, i) => (
        <View key={i} style={{ height: 46, borderBottomWidth: 2, borderBottomColor: "rgba(11,18,48,0.13)", borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.1)" }} />
      ))}
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 14, backgroundColor: C.deep }} />
    </Animated.View>
  );
}
