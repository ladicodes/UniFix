import { useEffect, useId } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import Svg, { ClipPath, Defs, G, Path } from "react-native-svg";

type Points = [number, number][];
interface Shape {
  /** The whole thing, on a 24 by 24 grid. */
  d: string;
  /** Where it broke, drawn past the edges. */
  crack: Points;
  /** The corners that close the crack round the piece, and round the rest. */
  piece: Points;
  rest: Points;
  /** Which way the piece came off. */
  off: [number, number];
}
// Most of them break where the logo's U does, at the top right.
const CORNER: Pick<Shape, "piece" | "rest" | "off"> = { piece: [[27, -3]], rest: [[27, 27], [-3, 27], [-3, -3]], off: [1.1, -1.1] };
const SHAPES = {
  wrench: {
    d: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6.3 6.3 0 0 1-8.1 8.2l-6.65 6.65a2.65 2.65 0 0 1-3.75-3.75l6.65-6.65a6.3 6.3 0 0 1 8.2-8.1l-3.12 4.42z",
    crack: [[0, 9.5], [8.9, 14.1], [7.3, 16.5], [16, 23]],
    piece: [[16, 26], [-3, 26]],
    rest: [[26, 23], [26, -3], [-3, -3]],
    off: [-1.1, 1.1],
  },
  pin: {
    d: "M12 1.8a8.2 8.2 0 0 0-8.2 8.2c0 5.2 5 9.4 7.2 11.8a1.35 1.35 0 0 0 2 0c2.2-2.4 7.2-6.6 7.2-11.8A8.2 8.2 0 0 0 12 1.8zM12 7.1a2.9 2.9 0 1 1 0 5.8a2.9 2.9 0 1 1 0-5.8z",
    crack: [[12.2, -3], [11.6, 5], [15.8, 4.8], [15.4, 9.6], [27, 10.6]],
    ...CORNER,
  },
  bubble: {
    d: "M6.7 3h10.6A4.7 4.7 0 0 1 22 7.7v5.6a4.7 4.7 0 0 1-4.7 4.7H11.3l-4.5 3.7A1.1 1.1 0 0 1 5 20.8v-3.1A4.7 4.7 0 0 1 2 13.3V7.7A4.7 4.7 0 0 1 6.7 3z",
    crack: [[13, -3], [12.2, 7], [16.6, 6.6], [16.2, 11.4], [27, 11.2]],
    ...CORNER,
  },
  wallet: {
    d: "M6 4h12a4 4 0 0 1 4 4v2.3h-5a3.2 3.2 0 0 0 0 6.4h5a4 4 0 0 1-4 3.8H6a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4zM17.2 12h4.8v3h-4.8a1.5 1.5 0 0 1 0-3z",
    crack: [[12.8, -3], [12, 7.4], [16, 6.8], [15.7, 9.5], [27, 9.3]],
    ...CORNER,
  },
} satisfies Record<string, Shape>;
export type GlyphName = keyof typeof SHAPES;

const line = (points: Points) => `M${points.map((p) => p.join(" ")).join("L")}z`;

/** The app's own icons. Like the logo, each has a piece broken off it. `mended` snaps the piece back on. */
export function Glyph({ name, size = 24, color, piece, mended }: { name: GlyphName; size?: number; color: string; piece: string; mended: boolean }) {
  const { d, crack, piece: round, rest, off }: Shape = SHAPES[name];
  const id = useId().replace(/\W/g, "");
  const still = useReducedMotion();
  const away = useSharedValue(mended ? 0 : 1);
  useEffect(() => {
    const to = mended ? 0 : 1;
    away.value = still ? to : mended ? withSpring(to, { damping: 11, stiffness: 260, mass: 0.7 }) : withTiming(to, { duration: 180 });
  }, [away, mended, still]);
  const x = (off[0] * size) / 24;
  const y = (off[1] * size) / 24;
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: away.value * x }, { translateY: away.value * y }] }));
  const part = (key: string, clip: Points, fill: string) => (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <ClipPath id={key}>
          <Path d={line(clip)} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${key})`}>
        <Path d={d} fill={fill} fillRule="evenodd" />
      </G>
    </Svg>
  );
  return (
    <View aria-hidden accessible={false} importantForAccessibility="no-hide-descendants" style={{ width: size, height: size }}>
      {part(`${id}a`, [...crack, ...rest], color)}
      <Animated.View style={[StyleSheet.absoluteFill, move]}>{part(`${id}b`, [...crack, ...round], piece)}</Animated.View>
    </View>
  );
}
