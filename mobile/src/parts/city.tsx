import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";
import { Keyboard, Linking, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import type { TradeSlug } from "@/lib/campus";
import type { Point } from "@/lib/lagos";
import { PINS } from "@/lib/pins";
import { CityFrame, type Frame } from "@/parts/cityframe";
import { C } from "@/theme";
import { Press, T } from "@/ui";

export interface CityPin {
  id: string;
  trade: TradeSlug;
  at: Point;
  /** Under the pin, when it's the one that's on. */
  name: string;
  label: string;
  free?: boolean;
  on?: boolean;
}
interface Pad {
  top: number;
  bottom: number;
  left: number;
  right: number;
}
export interface City {
  go: (at: Point, zoom: number, pad: Pad) => void;
  /** Shows two places at once. */
  both: (a: Point, b: Point, pad: Pad) => void;
}

/** A real map of Lagos, to move around in. It doesn't go past the edge of the state. */
export function CityMap({ ref, pins, you, to, onPin, onReady, here = true, style }: { ref?: Ref<City>; pins: CityPin[]; you: Point; /** Draws a line from you to here. */ to?: Point; onPin?: (id: string) => void; onReady?: () => void; /** Whether you’re looking at it. It can load before you are. */ here?: boolean; style?: StyleProp<ViewStyle> }) {
  const frame = useRef<Frame>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [again, setAgain] = useState(0);
  const send = (m: object) => frame.current?.send(JSON.stringify(m));
  useImperativeHandle(ref, () => ({ go: (at, zoom, pad) => send({ type: "go", at, zoom, pad }), both: (a, b, pad) => send({ type: "both", a, b, pad }) }), []);
  const art = useMemo(() => Object.fromEntries(Object.entries(PINS).filter(([k]) => pins.some((p) => p.trade === k))), [pins]);
  const shown = JSON.stringify({ type: "show", you, to, pins: pins.map((p) => ({ ...p, art: p.trade })), art });
  useEffect(() => {
    if (state === "ready") frame.current?.send(shown);
  }, [shown, state]);
  useEffect(() => {
    if (state !== "loading") return;
    const t = setTimeout(() => setState("failed"), 20_000);
    return () => clearTimeout(t);
  }, [state, again]);
  // It gave up while nobody was looking, so try again now that somebody is.
  const looked = useRef(here);
  useEffect(() => {
    const came = here && !looked.current;
    looked.current = here;
    if (!came || state !== "failed") return;
    setState("loading");
    setAgain((n) => n + 1);
  }, [here, state]);
  const hear = (text: string) => {
    let m: { type?: string; id?: string };
    try {
      m = JSON.parse(text);
    } catch {
      return;
    }
    if (m.type === "ready") {
      setState("ready");
      onReady?.();
    } else if (m.type === "failed") setState("failed");
    else if (m.type === "touch") Keyboard.dismiss();
    else if (m.type === "pin" && m.id) onPin?.(m.id);
  };
  return (
    <View style={[{ backgroundColor: "#e9edf6" }, style]}>
      <CityFrame key={again} ref={frame} onHear={hear} onFail={() => setState("failed")} />
      {state !== "ready" && (
        <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center", gap: 12, padding: 30, backgroundColor: "#e9edf6" }]}>
          <T muted accessibilityLiveRegion="polite" style={{ textAlign: "center" }}>
            {state === "failed" ? "The map didn’t load. You can still use the list." : "Opening Lagos"}
          </T>
          {state === "failed" && (
            <Press
              onPress={() => {
                setState("loading");
                setAgain(again + 1);
              }}
              style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 18, borderRadius: 99, backgroundColor: C.white }}
            >
              <T medium color={C.brand}>
                Try again
              </T>
            </Press>
          )}
        </View>
      )}
    </View>
  );
}

/** Who drew it. The map's makers ask for this to be in sight. */
export const Credit = () => (
  <Press accessibilityRole="link" hitSlop={8} onPress={() => void Linking.openURL("https://www.openstreetmap.org/copyright")} style={{ flexShrink: 1, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8, backgroundColor: "rgba(11,18,48,0.72)" }}>
    <T size={10} color={C.white}>
      Sample people. OpenFreeMap © OpenMapTiles © OpenStreetMap
    </T>
  </Press>
);
