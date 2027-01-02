import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";

// Made by scripts/vault.py. The door is on its own, so it can swing in front of whatever is inside.
const SAFE = [require("../../assets/vault/safe-0.webp"), require("../../assets/vault/safe-1.webp"), require("../../assets/vault/safe-2.webp"), require("../../assets/vault/safe-3.webp")] as number[];
const SHUT = require("../../assets/vault/shut.webp") as number;
const OPEN = require("../../assets/vault/open.webp") as number;
/** Every step of the door, 5 across and 4 down. */
const SWING = require("../../assets/vault/swing.webp") as number;
const STEPS = 20;
const ACROSS = 5;
/** The picture leaves room on the left for the open door, so a shut vault stands this far right of the middle. */
const ASIDE = 0.133;

/** The vault, with roughly as many notes in it as the sum. Its wheel turns and the door swings when `open` changes. */
export function Vault({ held, size, open = false }: { held: number; size: number; open?: boolean }) {
  const still = useReducedMotion();
  const at = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    const to = open ? 1 : 0;
    at.value = still ? to : withTiming(to, { duration: 1250, easing: Easing.linear });
  }, [at, open, still]);
  const shut = useAnimatedStyle(() => ({ opacity: at.value === 0 ? 1 : 0 }));
  const wide = useAnimatedStyle(() => ({ opacity: at.value === 1 ? 1 : 0 }));
  const step = useAnimatedStyle(() => {
    const i = Math.round(at.value * (STEPS - 1));
    return { opacity: at.value > 0 && at.value < 1 ? 1 : 0, transform: [{ translateX: -(i % ACROSS) * size }, { translateY: -Math.floor(i / ACROSS) * size }] };
  });
  const over = useAnimatedStyle(() => {
    const k = Math.max(0, (at.value - 0.38) / 0.62);
    return { transform: [{ translateX: -ASIDE * size * (1 - k * k * (3 - 2 * k)) }] };
  });
  const fill = { width: size, height: size };
  return (
    <Animated.View aria-hidden pointerEvents="none" style={[fill, over]}>
      <Image source={SAFE[held <= 0 ? 0 : held < 15000 ? 1 : held < 30000 ? 2 : 3]} style={fill} contentFit="contain" />
      <Animated.View style={[StyleSheet.absoluteFill, shut]}>
        <Image source={SHUT} style={fill} contentFit="contain" />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, wide]}>
        <Image source={OPEN} style={fill} contentFit="contain" />
      </Animated.View>
      <View style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}>
        <Animated.View style={[{ width: size * ACROSS, height: (size * STEPS) / ACROSS }, step]}>
          <Image source={SWING} style={StyleSheet.absoluteFill} contentFit="fill" />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

/** Money going in: the vault stands open, then shuts on it. */
export function VaultShuts({ held, size }: { held: number; size: number }) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setOpen(false), 1300);
    return () => clearTimeout(t);
  }, []);
  return <Vault held={held} size={size} open={open} />;
}
