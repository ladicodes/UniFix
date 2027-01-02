import { Check, TriangleAlert } from "lucide-react-native";
import { useEffect, useSyncExternalStore } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeOutUp, SlideInUp, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { chime } from "@/lib/sound";
import { C } from "@/theme";
import { Press, T } from "@/ui";

interface Toast {
  id: number;
  text: string;
  wrong: boolean;
}
let now: Toast | null = null;
let count = 0;
const listeners = new Set<() => void>();
const set = (to: Toast | null) => {
  now = to;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Say something briefly, over whatever's on the screen. `wrong` is for what stopped you. */
export const toast = (text: string, wrong = false) => {
  chime(wrong ? "wrong" : "good");
  set({ id: ++count, text, wrong });
};
export const useToast = () => useSyncExternalStore(subscribe, () => now, () => null);

/** Where they show: once for the whole app, and once inside any page that opens over it. They come from the top, clear of the keyboard. */
export function Toasts({ top: fixed }: { top?: number }) {
  const t = useToast();
  const { top } = useSafeAreaInsets();
  const still = useReducedMotion();
  useEffect(() => {
    if (!t) return;
    const end = setTimeout(() => now?.id === t.id && set(null), t.wrong ? 4200 : 3000);
    return () => clearTimeout(end);
  }, [t]);
  if (!t) return null;
  const Icon = t.wrong ? TriangleAlert : Check;
  return (
    <Animated.View key={t.id} pointerEvents="box-none" entering={still ? undefined : SlideInUp.duration(300)} exiting={still ? undefined : FadeOutUp.duration(180)} style={{ position: "absolute", top: fixed ?? top + 8, left: 14, right: 14, zIndex: 10, alignItems: "center" }}>
      <Press accessibilityRole="alert" accessibilityLiveRegion="assertive" accessibilityHint="Press to close" onPress={() => set(null)} style={s.toast}>
        <View style={[s.mark, { backgroundColor: t.wrong ? C.red : C.brand }]}>
          <Icon color={C.white} size={15} strokeWidth={2.6} />
        </View>
        <T size={14} color={C.white} style={{ flexShrink: 1 }}>
          {t.text}
        </T>
      </Press>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  toast: { maxWidth: 460, minHeight: 48, flexDirection: "row", alignItems: "center", gap: 11, paddingVertical: 10, paddingLeft: 11, paddingRight: 18, borderRadius: 16, backgroundColor: C.ink, boxShadow: "0px 14px 30px -8px rgba(11,18,48,0.55)" },
  mark: { width: 28, height: 28, borderRadius: 9, alignItems: "center", justifyContent: "center" },
});
