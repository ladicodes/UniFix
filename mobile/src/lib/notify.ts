import Constants, { ExecutionEnvironment } from "expo-constants";
import { router } from "expo-router";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { useOffers } from "@/lib/offers";
import { naira } from "@/lib/words";

// Notes on the phone's own screen, with our own sound. They come from the app itself until the backend can send them,
// so they only arrive while the phone still lets the app run.
const SOUND = "unifix_notify.wav";
const CHANNEL = "offers";
// Expo Go on Android has no notifications, and neither does the browser preview.
const CAN = Platform.OS !== "web" && !(Platform.OS === "android" && Constants.executionEnvironment === ExecutionEnvironment.StoreClient);
const load = () => import("expo-notifications");

/** Ask if we may. Worth doing when there's a reason, like just after posting a job. */
export async function askToNotify() {
  if (!CAN) return;
  try {
    const N = await load();
    // Android ties the sound to the channel, and keeps the first one it's given.
    if (Platform.OS === "android") await N.setNotificationChannelAsync(CHANNEL, { name: "Offers and jobs", importance: N.AndroidImportance.HIGH, sound: SOUND, vibrationPattern: [0, 60, 70, 60, 110, 180] });
    const now = await N.getPermissionsAsync();
    if (!now.granted && now.canAskAgain) await N.requestPermissionsAsync();
  } catch {
    // They'll still see it in the app.
  }
}

/** Tells you about offers when you're in another app, and opens them when you press one. */
export function useNotify() {
  const { latest } = useOffers();
  useEffect(() => {
    if (!CAN || !latest || AppState.currentState === "active") return;
    const { bid, request } = latest;
    void load()
      .then(async (N) => {
        if (!(await N.getPermissionsAsync()).granted) return;
        await N.scheduleNotificationAsync({
          content: { title: `${bid.pro.name.split(" ")[0]} offers ${naira(bid.price)}`, body: `Rated ${bid.pro.rating.toFixed(1)}. ${request.what}`, sound: SOUND, data: { to: `/offers/${request.id}` } },
          trigger: Platform.OS === "android" ? { channelId: CHANNEL } : null,
        });
      })
      .catch(() => {});
  }, [latest]);
  useEffect(() => {
    if (!CAN) return;
    let sub: { remove: () => void } | undefined;
    let over = false;
    void load()
      .then((N) => {
        if (over) return;
        sub = N.addNotificationResponseReceivedListener((r) => {
          const to = r.notification.request.content.data?.to;
          if (typeof to === "string" && to.startsWith("/offers/")) router.navigate(to as "/");
        });
      })
      .catch(() => {});
    return () => {
      over = true;
      sub?.remove();
    };
  }, []);
}
