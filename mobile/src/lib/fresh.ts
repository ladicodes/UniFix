import * as Updates from "expo-updates";
import { useEffect } from "react";
import { AppState } from "react-native";
import { callNow } from "@/lib/call";

/** Away this long, and coming back is as good as opening it again. */
const AWAY = 30 * 60_000;

/**
 * Keeps the app up to date without a word. It looks for a newer one when you open it or come back to it and
 * gets it in the background. You're in the new one the next time it opens, or when you return after a while.
 */
export function useFresh() {
  useEffect(() => {
    // Off in Expo Go and while developing: there the app already comes straight from the computer.
    if (!Updates.isEnabled || __DEV__) return;
    let here = false;
    let left = 0;
    const look = async () => {
      if (here) return;
      try {
        if ((await Updates.checkForUpdateAsync()).isAvailable) here = (await Updates.fetchUpdateAsync()).isNew;
      } catch {
        // No signal. It looks again next time.
      }
    };
    void look();
    const turn = AppState.addEventListener("change", (s) => {
      if (s === "background") left = Date.now();
      if (s !== "active" || !left) return;
      const away = Date.now() - left;
      left = 0;
      if (here && away > AWAY && !callNow()) void Updates.reloadAsync().catch(() => {});
      else void look();
    });
    return () => turn.remove();
  }, []);
}
