import { ChevronsRight } from "lucide-react-native";
import { useState } from "react";
import { Alert, Platform, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { C } from "@/theme";
import { T, tick } from "@/ui";

const KNOB = 50;

/** For moving money. You push it all the way across, so it can't happen by accident. */
export function Slide({ children, warn, onDone }: { children: string; /** Asked first when the screen is read out, where sliding doesn't work. */ warn: string; onDone: () => void }) {
  const [room, setRoom] = useState(0);
  const x = useSharedValue(0);
  const from = useSharedValue(0);
  const ready = useSharedValue(false);
  const done = useSharedValue(false);
  const drag = Gesture.Pan()
    .activeOffsetX([-4, 4])
    .failOffsetY([-14, 14])
    .onStart(() => {
      from.value = x.value;
    })
    .onUpdate((e) => {
      if (done.value) return;
      x.value = Math.min(room, Math.max(0, from.value + e.translationX));
      const now = room > 0 && x.value > room * 0.9;
      if (now !== ready.value) {
        ready.value = now;
        scheduleOnRN(tick);
      }
    })
    .onEnd(() => {
      if (done.value) return;
      if (!ready.value) {
        x.value = withSpring(0, { damping: 17, stiffness: 190 });
        return;
      }
      done.value = true;
      x.value = withTiming(room, { duration: 90 });
      scheduleOnRN(onDone);
    });
  // A tap shows which way it goes.
  const hint = Gesture.Tap().onEnd(() => {
    if (!done.value) x.value = withSequence(withTiming(46, { duration: 190, easing: Easing.out(Easing.cubic) }), withSpring(0, { damping: 11, stiffness: 170 }));
  });
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const fill = useAnimatedStyle(() => ({ width: x.value + KNOB + 8 }));
  const words = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [0, Math.max(1, room * 0.55)], [1, 0], "clamp") }));
  return (
    <GestureDetector gesture={Gesture.Exclusive(drag, hint)} touchAction="pan-y">
      <View
        onLayout={(e) => setRoom(e.nativeEvent.layout.width - KNOB - 8)}
        accessible
        accessibilityRole="button"
        accessibilityLabel={children}
        accessibilityActions={[{ name: "activate" }]}
        onAccessibilityAction={() => (Platform.OS === "web" ? onDone() : Alert.alert(`${children}?`, warn, [{ text: "Not yet", style: "cancel" }, { text: "Yes", onPress: onDone }]))}
        style={s.track}
      >
        <Animated.View style={[s.fill, fill]} />
        <Animated.View style={[{ paddingLeft: KNOB + 14, paddingRight: 16 }, words]}>
          <T medium color={C.white} style={{ textAlign: "center" }}>
            {children}
          </T>
        </Animated.View>
        <Animated.View style={[s.knob, knob]}>
          <ChevronsRight color={C.brand} size={24} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const s = StyleSheet.create({
  track: { minHeight: KNOB + 8, justifyContent: "center", borderRadius: 29, backgroundColor: C.btn, overflow: "hidden" },
  fill: { position: "absolute", left: 0, top: 0, bottom: 0, borderRadius: 29, backgroundColor: C.brand },
  knob: { position: "absolute", left: 4, top: 4, bottom: 4, width: KNOB, borderRadius: 25, backgroundColor: C.white, alignItems: "center", justifyContent: "center" },
});
