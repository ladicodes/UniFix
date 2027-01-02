import { THINGS } from "@/lib/pictures";

/** Things only the app shows, made by scripts/vault.py. */
const MORE: Record<string, number> = {
  washer: require("../../assets/things/washer.webp"),
  "washer-fixed": require("../../assets/things/washer-fixed.webp"),
  fridge: require("../../assets/things/fridge.webp"),
  "fridge-fixed": require("../../assets/things/fridge-fixed.webp"),
  tv: require("../../assets/things/tv.webp"),
  "tv-fixed": require("../../assets/things/tv-fixed.webp"),
};
export const pictureOf = (name: string) => MORE[name] ?? THINGS[name];
