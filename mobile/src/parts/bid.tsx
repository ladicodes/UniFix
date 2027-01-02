import { router, usePathname } from "expo-router";
import { BadgeCheck, Star } from "lucide-react-native";
import { useEffect, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import Animated, { FadeOutLeft, FadeOutUp, LinearTransition, SlideInDown, SlideInUp, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WHEN } from "@/lib/campus";
import { hush, useOffers, type Bid } from "@/lib/offers";
import { workOf } from "@/lib/records";
import { chime } from "@/lib/sound";
import { naira } from "@/lib/words";
import { Chevron, Fold } from "@/parts/drop";
import { useToast } from "@/parts/toast";
import { C, SMALL_SHADOW } from "@/theme";
import { Button, Face, Press, T, thud, tick } from "@/ui";

/** "Your price", "₦500 less" or "₦1,000 more". */
export const against = (price: number, yours?: number) => (!yours ? "" : price === yours ? "Your price" : `${naira(Math.abs(price - yours))} ${price < yours ? "less" : "more"}`);

const Stars = ({ bid: { pro } }: { bid: Bid }) => (
  <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
    <Star size={13} color={C.ink} fill={C.ink} />
    <T size={13} medium>
      {pro.rating.toFixed(1)}
    </T>
    <T size={13} muted>
      ({pro.reviewCount})
    </T>
  </View>
);

/** Someone who'll fix it, and for how much. */
export function BidCard({ bid, yours, onChoose, onNo }: { bid: Bid; yours?: number; onChoose: () => void; onNo: () => void }) {
  const [open, setOpen] = useState(false);
  const still = useReducedMotion();
  const { pro, price, minutes, note } = bid;
  const name = pro.name.split(" ")[0]!;
  const work = workOf(pro).slice(0, 3);
  const said = work[0]!.reviews.find((r) => r.stars === 5);
  const diff = against(price, yours);
  return (
    <Animated.View entering={still ? undefined : SlideInDown.duration(420)} exiting={still ? undefined : FadeOutLeft.duration(200)} layout={still ? undefined : LinearTransition.duration(260)}>
      <View style={s.card}>
        <Press
          sink={0.99}
          accessibilityLabel={`${pro.name}, rated ${pro.rating} by ${pro.reviewCount} people${pro.verified ? ", ID checked" : ""}. ${naira(price)}${diff ? `, ${diff}` : ""}. ${minutes} minutes away`}
          accessibilityState={{ expanded: open }}
          onPress={() => {
            tick();
            setOpen(!open);
          }}
          style={{ gap: 10 }}
        >
          <View style={{ flexDirection: "row", gap: 11 }}>
            <Face name={pro.name} size={46} color={C.brand} />
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <T medium numberOfLines={1} style={{ flexShrink: 1 }}>
                  {pro.name}
                </T>
                {pro.verified && <BadgeCheck color={C.white} fill={C.brand} size={18} />}
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 9 }}>
                <Stars bid={bid} />
                <T size={13} muted>
                  {minutes} min away
                </T>
              </View>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <T size={19} medium>
                {naira(price)}
              </T>
              {!!diff && (
                <T size={13} color={price <= (yours ?? 0) ? C.brand : C.muted}>
                  {diff}
                </T>
              )}
            </View>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <T size={14} style={{ flex: 1 }}>
              {note}
            </T>
            <Chevron open={open} />
          </View>
        </Press>
        <Fold open={open}>
          <View style={{ marginTop: 10, padding: 13, gap: 7, borderRadius: 13, backgroundColor: C.ground }}>
            {bid.parts > 0 && (
              <T size={14} medium>
                {naira(bid.parts)} parts, {naira(price - bid.parts)} work
              </T>
            )}
            {work.map((w) => (
              <View key={w.name} style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
                <T size={14} style={{ flex: 1 }}>
                  {w.name}
                </T>
                <T size={14} muted>
                  {w.jobs} {w.jobs === 1 ? "job" : "jobs"}, rated {w.rating.toFixed(1)}
                </T>
              </View>
            ))}
            {said && (
              <T size={14} style={{ marginTop: 4 }}>
                “{said.text}”
              </T>
            )}
            <T size={13} muted>
              {WHEN[pro.availability]}. {pro.verified ? "We’ve checked their ID." : "We haven’t checked their ID yet."}
            </T>
          </View>
        </Fold>
        <View style={{ flexDirection: "row", gap: 8, marginTop: open ? 0 : 12 }}>
          <Button kind="second" onPress={onNo} accessibilityLabel={`Say no to ${name}`} style={{ paddingHorizontal: 18 }}>
            No
          </Button>
          <Button onPress={onChoose} style={{ flex: 1 }}>{`Pick ${name}`}</Button>
        </View>
      </View>
    </Animated.View>
  );
}

/** Drops down over whatever you're doing when someone answers. */
export function OfferNote() {
  const { latest } = useOffers();
  const { top } = useSafeAreaInsets();
  const under = useToast() ? 64 : 0;
  const path = usePathname();
  const still = useReducedMotion();
  const to = latest ? `/offers/${latest.request.id}` : "";
  const there = path === to;
  const id = latest?.bid.id;
  useEffect(() => {
    if (!id) return;
    // In another app the phone's own note makes the sound.
    if (AppState.currentState === "active") chime("offer");
    thud();
    // On the offers page the card itself is the news.
    if (there) return void hush();
    const t = setTimeout(hush, 5000);
    return () => clearTimeout(t);
    // Going to or from the page isn't news.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  if (!latest || there) return null;
  const { bid, request } = latest;
  const diff = against(bid.price, request.estimate);
  return (
    <Animated.View key={bid.id} entering={still ? undefined : SlideInUp.duration(360)} exiting={still ? undefined : FadeOutUp.duration(200)} style={{ position: "absolute", top: top + 6 + under, left: 10, right: 10 }}>
      <Press
        accessibilityLiveRegion="polite"
        accessibilityLabel={`${bid.pro.name} offers to fix it for ${naira(bid.price)}. See offers`}
        onPress={() => {
          hush();
          router.navigate(to as "/");
        }}
        style={s.note}
      >
        <Face name={bid.pro.name} size={42} color={C.brand} />
        <View style={{ flex: 1 }}>
          <T medium numberOfLines={1}>
            {bid.pro.name.split(" ")[0]} offers {naira(bid.price)}
          </T>
          <T size={13} muted numberOfLines={1}>
            {diff ? `${diff}. ` : ""}Rated {bid.pro.rating.toFixed(1)}, {bid.minutes} min away
          </T>
        </View>
        <T size={14} medium color={C.brand}>
          See
        </T>
      </Press>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  card: { padding: 14, borderRadius: 18, backgroundColor: C.white, boxShadow: SMALL_SHADOW },
  note: { flexDirection: "row", alignItems: "center", gap: 11, padding: 11, paddingRight: 16, borderRadius: 18, backgroundColor: C.white, boxShadow: "0px 14px 34px -8px rgba(11,18,48,0.5), 0px 1px 3px rgba(11,18,48,0.16)" },
});
