import { Check, ChevronDown, MapPin } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { type NativeScrollEvent, type NativeSyntheticEvent, ScrollView, StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { CAMPUSES, type CampusSlug } from "@/lib/campus";
import { PLACES } from "@/lib/lagos";
import { C } from "@/theme";
import { Press, T, tick } from "@/ui";

export type Box = React.ComponentRef<typeof View>;
const TIME = 240;
const EASE = { duration: TIME, easing: Easing.out(Easing.cubic) };

export interface Option<K extends string> {
  id: K;
  name: string;
  /** Goes in the tile at the front. A pin does if there's none. */
  tile?: string;
}
export const CAMPUS_OPTIONS: Option<CampusSlug>[] = CAMPUSES.map((c) => ({ id: c.slug, name: c.name, tile: c.shortName }));
export const PLACE_OPTIONS: Option<string>[] = PLACES.map((p) => ({ id: p.name, name: p.part ? `${p.name}, ${p.part}` : p.name }));

/** Opens and closes downwards, as tall as what's in it. */
export function Fold({ open, onOpened, children }: { open: boolean; onOpened?: (it: Box) => void; children: React.ReactNode }) {
  const still = useReducedMotion();
  const [there, setThere] = useState(open);
  const [high, setHigh] = useState(0);
  const height = useSharedValue(0);
  const box = useRef<Box>(null);
  const told = useRef(onOpened);
  useEffect(() => {
    told.current = onOpened;
  });
  if (open && !there) setThere(true);
  useEffect(() => {
    const to = open ? high : 0;
    height.value = still ? to : withTiming(to, EASE);
    const t = setTimeout(() => {
      if (!open) setThere(false);
      else if (high && box.current) told.current?.(box.current);
    }, still ? 30 : TIME + 20);
    return () => clearTimeout(t);
  }, [height, high, open, still]);
  const grow = useAnimatedStyle(() => ({ height: height.value }));
  return (
    <Animated.View style={[{ overflow: "hidden" }, grow]}>
      {there && (
        <View ref={box} collapsable={false} onLayout={(e) => setHigh(e.nativeEvent.layout.height)} style={{ position: "absolute", left: 0, right: 0, top: 0, paddingBottom: 14 }}>
          {children}
        </View>
      )}
    </Animated.View>
  );
}

export function Chevron({ open }: { open: boolean }) {
  const still = useReducedMotion();
  const turn = useSharedValue(open ? 180 : 0);
  useEffect(() => {
    turn.value = still ? (open ? 180 : 0) : withTiming(open ? 180 : 0, EASE);
  }, [open, still, turn]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  return (
    <Animated.View style={[s.chevron, open && { backgroundColor: C.tint }, spin]}>
      <ChevronDown color={open ? C.brand : C.muted} size={17} />
    </Animated.View>
  );
}

/** A row with its answer on the right. Press it and the choices open underneath. */
export function Drop({ label, value, open, onToggle, onOpened, line, children }: { label: string; value: string; open: boolean; onToggle: () => void; onOpened?: (it: Box) => void; /** Where the line between rows goes. */ line?: "top" | "bottom"; children: React.ReactNode }) {
  return (
    <View style={line === "top" ? s.top : line === "bottom" ? s.bottom : undefined}>
      <Press
        sink={0.99}
        accessibilityLabel={`${label}: ${value}`}
        accessibilityState={{ expanded: open }}
        onPress={() => {
          tick();
          onToggle();
        }}
        style={s.row}
      >
        <T muted>{label}</T>
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 8 }}>
          <T medium color={open ? C.brand : C.ink} numberOfLines={1} style={{ flexShrink: 1 }}>
            {value}
          </T>
          <Chevron open={open} />
        </View>
      </Press>
      <Fold open={open} onOpened={onOpened}>
        {children}
      </Fold>
    </View>
  );
}

/** The choices themselves. The one that's on is lifted out of the tray. */
export function Options<K extends string>({ all, on, onPick }: { all: Option<K>[]; on?: K | null; onPick: (id: K) => void }) {
  return (
    <View accessibilityRole="radiogroup" style={s.tray}>
      {all.map(({ id, name, tile }) => {
        const mine = id === on;
        return (
          <Press
            key={id}
            sink={0.985}
            accessibilityRole="radio"
            accessibilityState={{ checked: mine }}
            accessibilityLabel={name}
            onPress={() => {
              tick();
              onPick(id);
            }}
            style={[s.option, mine && s.mine]}
          >
            {tile ? (
              <View style={[s.tile, mine && { backgroundColor: C.brand }]}>
                <T size={11} medium color={mine ? C.white : C.brand} maxFontSizeMultiplier={1.1} numberOfLines={1}>
                  {tile}
                </T>
              </View>
            ) : (
              <MapPin color={mine ? C.brand : C.muted} size={18} strokeWidth={1.8} />
            )}
            <T size={14} medium={mine} style={{ flex: 1 }}>
              {name}
            </T>
            {mine && <Check color={C.brand} size={18} strokeWidth={2.4} />}
          </Press>
        );
      })}
    </View>
  );
}

/** Scrolls a page just enough to show something that opened near the bottom of it. `under` is how much of the page the tab bar covers. */
export function useReveal(under = 0) {
  const page = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const at = useRef(0);
  const reveal = (it: Box) => {
    const frame = page.current?.getNativeScrollRef();
    frame?.measureInWindow((_x, top, _w, high) =>
      it.measureInWindow((_a, y, _b, h) => {
        // Keep the row it belongs to on the screen too.
        const by = Math.min(y + h - (top + high - under) + 8, y - top - 62);
        if (by > 0) page.current?.scrollTo({ y: at.current + by, animated: true });
      }),
    );
  };
  /** Brings something to the top of the page, wherever it is. */
  const goTo = (it: Box) =>
    page.current?.getNativeScrollRef()?.measureInWindow((_x, top) => it.measureInWindow((_a, y) => page.current?.scrollTo({ y: Math.max(0, at.current + y - top - 14), animated: true })));
  const scroll = { ref: page, scrollEventThrottle: 32, onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => void (at.current = e.nativeEvent.contentOffset.y) };
  return { scroll, reveal, goTo };
}

const s = StyleSheet.create({
  row: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 14 },
  top: { borderTopWidth: 1, borderTopColor: C.line },
  bottom: { borderBottomWidth: 1, borderBottomColor: C.line },
  chevron: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  tray: { padding: 5, borderRadius: 15, backgroundColor: C.ground },
  option: { minHeight: 46, flexDirection: "row", alignItems: "center", gap: 11, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 11 },
  mine: { backgroundColor: C.white, boxShadow: "0px 2px 6px -2px rgba(11,18,48,0.22)" },
  tile: { width: 58, height: 28, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: "#dbe3fb" },
});
