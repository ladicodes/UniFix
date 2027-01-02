import Constants, { ExecutionEnvironment } from "expo-constants";
import { router } from "expo-router";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { deskNow } from "@/lib/desk";
import { answersComing, useLive } from "@/lib/live";
import { offersComing } from "@/lib/offers";
import { naira } from "@/lib/words";

// Notes on the phone's own screen, with our own sound. The app sets them up itself until the backend can send them.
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

/** What's about to happen, soonest first. A few at most, so a busy job doesn't fill the screen. */
const coming = () => {
  const { tell } = deskNow().me;
  return [
    ...(tell.prices ? offersComing() : []).map(({ request, bid, at }) => ({ at, title: `${bid.pro.name.split(" ")[0]} offers ${naira(bid.price)}`, body: `Rated ${bid.pro.rating.toFixed(1)}. ${request.what}`, to: `/offers/${request.id}` })),
    ...(tell.messages ? answersComing() : []).map(({ id, at, title, body }) => ({ at, title, body, to: `/chat/${id}` })),
  ]
    .sort((a, b) => a.at - b.at)
    .slice(0, 5);
};

/**
 * Tells you about offers and answers when you've left the app, and opens them when you press one.
 * The phone stops the app once you leave, so it's told what's coming on your way out, and shows it by itself.
 */
export function Notify() {
  const waiting = Object.keys(useLive()).length > 0;
  // You've written to someone, so there's an answer to hear about.
  useEffect(() => void (waiting && askToNotify()), [waiting]);
  useEffect(() => {
    if (!CAN) return;
    let turn = 0;
    const sub = AppState.addEventListener("change", (state) => {
      // Passing through on the way in or out, or the phone's own question on top.
      if (state === "inactive") return;
      const mine = ++turn;
      const list = state === "background" ? coming() : [];
      void load()
        .then(async (N) => {
          await N.cancelAllScheduledNotificationsAsync();
          if (!list.length || !(await N.getPermissionsAsync()).granted) return;
          for (const { at, title, body, to } of list) {
            // Back already.
            if (mine !== turn) return;
            await N.scheduleNotificationAsync({
              content: { title, body, sound: SOUND, data: { to } },
              trigger: { type: N.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.max(1, Math.round((at - Date.now()) / 1000)), channelId: CHANNEL },
            });
          }
        })
        .catch(() => {});
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!CAN) return;
    let sub: { remove: () => void } | undefined;
    let over = false;
    void load()
      .then((N) => {
        if (over) return;
        sub = N.addNotificationResponseReceivedListener((r) => {
          const to = r.notification.request.content.data?.to;
          if (typeof to === "string" && /^\/(offers|chat)\//.test(to)) router.navigate(to as "/");
        });
      })
      .catch(() => {});
    return () => {
      over = true;
      sub?.remove();
    };
  }, []);
  return null;
}
