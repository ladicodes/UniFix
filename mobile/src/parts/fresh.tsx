import { RefreshCw } from "lucide-react-native";
import { useEffect } from "react";
import { AppState } from "react-native";
import Animated, { FadeOutUp, SlideInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Updates from "expo-updates";
import { useOpened } from "@/parts/intro";
import { C } from "@/theme";
import { Press, T, thud } from "@/ui";

/** Looks for a newer app when you open it or come back to it, gets it quietly, and offers it once it's here. */
export function Fresh() {
  const { top } = useSafeAreaInsets();
  const opened = useOpened();
  const { isUpdatePending } = Updates.useUpdates();
  useEffect(() => {
    // Off in Expo Go and while developing: there the app already comes straight from the computer.
    if (!Updates.isEnabled || __DEV__) return;
    const look = async () => {
      try {
        if ((await Updates.checkForUpdateAsync()).isAvailable) await Updates.fetchUpdateAsync();
      } catch {
        // No signal. It looks again next time.
      }
    };
    void look();
    const back = AppState.addEventListener("change", (s) => s === "active" && void look());
    return () => back.remove();
  }, []);
  if (!isUpdatePending || !opened) return null;
  return (
    <Animated.View entering={SlideInUp.duration(450)} exiting={FadeOutUp} style={{ position: "absolute", top: top + 58, left: 0, right: 0, alignItems: "center", zIndex: 10 }} pointerEvents="box-none">
      <Press
        accessibilityLabel="A new version is ready. Restart to use it"
        onPress={() => {
          thud();
          void Updates.reloadAsync();
        }}
        style={{ height: 46, flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 18, borderRadius: 23, backgroundColor: C.ink, boxShadow: "0px 10px 24px -6px rgba(5,7,15,0.6)" }}
      >
        <RefreshCw color={C.white} size={17} />
        <T color={C.white}>New version ready. Tap to restart</T>
      </Press>
    </Animated.View>
  );
}
