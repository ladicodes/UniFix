import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewProps, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { initials } from "@/lib/format";
import type { TradeSlug } from "@/lib/campus";
import { MOVES, THINGS } from "@/lib/pictures";
import { C, FONT } from "@/theme";

export const tick = () => Platform.OS !== "web" && void Haptics.selectionAsync();
export const thud = () => Platform.OS !== "web" && void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

type Words = TextProps & { size?: number; muted?: boolean; medium?: boolean; color?: string; style?: StyleProp<TextStyle> };
/** Text. Big sizes sit tighter, like on the site. */
export const T = ({ size = 15, muted, medium, color, style, ...rest }: Words) => (
  <Text maxFontSizeMultiplier={1.6} {...rest} style={[{ fontFamily: medium ? FONT.medium : FONT.normal, fontSize: size, lineHeight: Math.round(size * (size > 22 ? 1.18 : 1.42)), letterSpacing: size > 18 ? size * -0.03 : 0, color: color ?? (muted ? C.muted : C.ink) }, style]} />
);

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
/** Anything you can press. It gives a little under the finger. */
export function Press({ style, onPressIn, onPressOut, sink = 0.97, ...rest }: Omit<PressableProps, "style"> & { style?: StyleProp<ViewStyle>; sink?: number }) {
  const still = useReducedMotion();
  const by = useSharedValue(1);
  const give = useAnimatedStyle(() => ({ transform: [{ scale: by.value }] }));
  const to = (v: number) => {
    if (!still) by.value = withSpring(v, { damping: 18, stiffness: 420 });
  };
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      onPressIn={(e) => {
        to(sink);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        to(1);
        onPressOut?.(e);
      }}
      style={[style, give]}
    />
  );
}

export function Button({ children, kind = "main", icon, style, disabled, ...rest }: Omit<PressableProps, "style" | "children"> & { children: string; kind?: "main" | "second" | "blue"; icon?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Press {...rest} disabled={disabled} accessibilityLabel={rest.accessibilityLabel ?? children} style={[s.button, kind === "second" ? s.second : { backgroundColor: kind === "blue" ? C.brand : C.btn }, disabled && { opacity: 0.45 }, style]}>
      {icon}
      <T medium={kind !== "second"} color={kind === "second" ? C.ink : C.white}>
        {children}
      </T>
    </Press>
  );
}

export const TextLink = ({ children, color = C.brand, style, ...rest }: Omit<PressableProps, "style" | "children"> & { children: string; color?: string; style?: StyleProp<ViewStyle> }) => (
  <Press accessibilityRole="link" hitSlop={6} {...rest} style={[{ minHeight: 44, justifyContent: "center" }, style]}>
    <T color={color} style={{ textDecorationLine: "underline" }}>
      {children}
    </T>
  </Press>
);

export const Panel = ({ style, ...rest }: ViewProps) => <View {...rest} style={[s.panel, style]} />;

/** The thing itself, broken or fixed. Some of them move. */
export function Thing({ trade, fixed = false, size, live = false }: { trade: TradeSlug; fixed?: boolean; size: number; live?: boolean }) {
  const still = useReducedMotion();
  const name = `${trade}${fixed ? "-fixed" : ""}`;
  const moves = live && !still && MOVES[name];
  const [on, setOn] = useState(false);
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden style={{ width: size, height: size }}>
      <Image source={THINGS[name]} style={[StyleSheet.absoluteFill, { opacity: moves && on ? 0 : 1 }]} contentFit="contain" />
      {moves ? <Image source={moves} onDisplay={() => setOn(true)} style={[StyleSheet.absoluteFill, { opacity: on ? 1 : 0 }]} contentFit="contain" /> : null}
    </View>
  );
}
/** The locked box, with roughly as many notes in it as the sum. */
export const Cash = ({ held, size }: { held: number; size: number }) => <Image source={THINGS[`cash-${held === 0 ? 0 : held < 15000 ? 1 : held < 30000 ? 2 : 3}`]} style={{ width: size, height: size }} contentFit="contain" />;

export const Face = ({ name, size = 44, color = C.btn, ink = C.white }: { name: string; size?: number; color?: string; ink?: string }) => (
  <View aria-hidden style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: "center", justifyContent: "center" }}>
    <T size={size * 0.34} color={ink} maxFontSizeMultiplier={1}>
      {initials(name)}
    </T>
  </View>
);

export const Count = ({ n, style }: { n: number; style?: StyleProp<ViewStyle> }) =>
  n > 0 ? (
    <View style={[s.count, style]}>
      <T size={11} medium color={C.white} maxFontSizeMultiplier={1} accessibilityLabel={`${n} new`}>
        {n}
      </T>
    </View>
  ) : null;

/** A row of choices, one on at a time. */
export const Pills = <K extends string>({ all, on, onPick, words }: { all: readonly K[]; on: K; onPick: (k: K) => void; words?: (k: K) => string }) => (
  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
    {all.map((k) => (
      <Press
        key={k}
        accessibilityState={{ selected: k === on }}
        onPress={() => {
          tick();
          onPick(k);
        }}
        style={[s.pill, k === on && { backgroundColor: C.btn }]}
      >
        <T size={14} medium={k === on} color={k === on ? C.white : C.ink}>
          {words ? words(k) : k}
        </T>
      </Press>
    ))}
  </View>
);

const s = StyleSheet.create({
  button: { minHeight: 46, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingHorizontal: 20, borderRadius: 99 },
  second: { backgroundColor: C.white, borderWidth: 1, borderColor: "#b9c1d6" },
  panel: { backgroundColor: C.white, borderRadius: 22, padding: 18 },
  count: { minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" },
  pill: { minHeight: 40, justifyContent: "center", paddingHorizontal: 16, borderRadius: 99, backgroundColor: "#eceff6" },
});
