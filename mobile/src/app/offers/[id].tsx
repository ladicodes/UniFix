import { Redirect, router, useLocalSearchParams } from "expo-router";
import { ChevronLeft, Trash2 } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { tradeOf } from "@/lib/campus";
import { askedFor, askOthers, choose, forget, turnDown, useOffers, type Bid } from "@/lib/offers";
import { editRequest, takeDown, useRequests, type Request } from "@/lib/requests";
import { BidCard } from "@/parts/bid";
import { Quote } from "@/parts/quote";
import { Price } from "@/parts/price";
import { toast } from "@/parts/toast";
import { leave } from "@/parts/top";
import { C } from "@/theme";
import { Button, Pills, Press, SmallButton, T, Thing, thud, tick } from "@/ui";

const SORTS = ["Best rated", "Lowest price", "Nearest"] as const;
const BY: Record<(typeof SORTS)[number], (a: Bid, b: Bid) => number> = {
  "Best rated": (a, b) => b.pro.rating - a.pro.rating || b.pro.reviewCount - a.pro.reviewCount,
  "Lowest price": (a, b) => a.price - b.price || b.pro.rating - a.pro.rating,
  Nearest: (a, b) => a.minutes - b.minutes || b.pro.rating - a.pro.rating,
};

export default function Offers() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const request = useRequests().posted.find((r) => String(r.id) === id);
  return request ? <Live request={request} /> : <Redirect href="/" />;
}

/** People answering your job, as they do. */
function Live({ request: r }: { request: Request }) {
  const { top, bottom } = useSafeAreaInsets();
  const bids = useOffers().bids[r.id] ?? [];
  const [sort, setSort] = useState<(typeof SORTS)[number]>("Best rated");
  const { people } = tradeOf(r.trade);
  /** The one person who was asked, if it was only them. */
  const one = r.to?.name.split(" ")[0];
  const pick = (bid: Bid) => {
    thud();
    // Back to the counter first, since this page closes with the request.
    const thing = choose(r, bid);
    toast(`You picked ${bid.pro.name.split(" ")[0]}. Pay in and they start.`);
    router.dismissTo({ pathname: "/", params: { thing } });
  };
  const end = () => {
    takeDown(r.id);
    forget(r.id);
    toast("Job taken down.");
  };
  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingBottom: bottom + 24 }}>
        <View style={{ position: "absolute", top: -600, left: 0, right: 0, height: 602, backgroundColor: C.brand }} />
        <View style={{ paddingTop: top + 6, paddingBottom: 18, backgroundColor: C.brand, overflow: "hidden" }}>
          <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: 6, paddingRight: 20 }}>
            <Press onPress={leave} accessibilityLabel="Back" style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
              <ChevronLeft color={C.white} size={24} />
            </Press>
            <T color={C.white} numberOfLines={1} style={{ flex: 1 }}>
              {r.what}
            </T>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", minHeight: 142, paddingLeft: 20 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <T size={27} color={C.white} accessibilityRole="header" accessibilityLiveRegion="polite">
                {one ? (bids.length ? `${one} sent a price` : `Asking ${one}`) : bids.length ? `${bids.length} ${bids.length === 1 ? "offer" : "offers"}` : r.paused ? "Paused" : "Asking around"}
              </T>
              <T size={14} color="rgba(255,255,255,0.88)">
                {one ? (bids.length ? "Nothing is paid until you pick them." : "Only they can see it. They’ll answer with a price.") : r.paused ? "Nobody new can answer until you open it again." : `${askedFor(r)} ${people} near ${r.spot} can see it.`}
              </T>
            </View>
            <View style={{ width: 148, height: 142, alignItems: "center", justifyContent: "center" }}>
              {[0, 1, 2].map((i) => (
                <Wave key={i} i={i} on={!r.paused} />
              ))}
              <View style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: C.white, alignItems: "center", justifyContent: "center" }}>
                <Thing trade={r.trade} what={r.what} size={84} />
              </View>
            </View>
          </View>
          {!one && <View accessibilityRole="radiogroup" accessibilityLabel="Status" style={s.status}>
            {([false, true] as const).map((paused) => {
              const on = !!r.paused === paused;
              return (
                <Press
                  key={String(paused)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  onPress={() => {
                    tick();
                    if (on) return;
                    editRequest(r.id, { paused });
                    toast(paused ? "Paused. Nobody new can answer." : "Open again. Offers can come in.");
                  }}
                  style={[s.state, on && { backgroundColor: C.white }]}
                >
                  <T size={14} medium={on} color={on ? C.ink : C.white}>
                    {paused ? "Paused" : "Taking offers"}
                  </T>
                </Press>
              );
            })}
          </View>}
        </View>

        <View style={{ padding: 14, gap: 12 }}>
          {!one && <View style={{ padding: 14, gap: 9, borderRadius: 18, backgroundColor: C.white }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
              <T medium>Your price</T>
              <T size={13} muted style={{ marginTop: 2 }}>
                Raise it to get more offers
              </T>
            </View>
            <Price value={r.estimate ?? 0} onChange={(estimate) => editRequest(r.id, { estimate })} start={5000} />
          </View>}
          {bids.length > 1 && <Pills light all={SORTS} on={sort} onPick={setSort} />}
          {!bids.length && (
            <T muted style={{ textAlign: "center", paddingVertical: 26, paddingHorizontal: 20 }}>
              {one ? `You can leave this page. We’ll tell you when ${one} answers.` : r.paused ? "No offers yet." : "Offers land here. You can leave this page, and we’ll tell you when one comes."}
            </T>
          )}
          {[...bids].sort(BY[sort]).map((b) => r.to ? (
            <Quote key={b.id} title={`${one}’s price`} trade={r.trade} what={r.what} price={b.price} parts={b.parts} photo={r.photos[0]} when={`${r.when}, ${b.minutes} min away`} record={`Rated ${b.pro.rating} by ${b.pro.reviewCount} people`}>
              <Button onPress={() => pick(b)}>{`Pick ${one}`}</Button>
            </Quote>
          ) : (
            <BidCard key={b.id} bid={b} yours={r.estimate} onChoose={() => pick(b)} onNo={() => turnDown(r.id, b.id)} />
          ))}
          {one && (
            <View style={{ padding: 16, gap: 11, borderRadius: 18, backgroundColor: C.white }}>
              <View>
                <T medium>Want to compare?</T>
                <T size={14} muted>
                  Send the same thing to other {people} near {r.spot}.
                </T>
              </View>
              <Button
                kind="second"
                onPress={() => {
                  tick();
                  askOthers(r);
                  toast("Asking others too.");
                }}
              >
                Ask others too
              </Button>
            </View>
          )}
          <SmallButton danger icon={<Trash2 color={C.red} size={15} />} style={{ alignSelf: "center", marginTop: 6 }} onPress={end}>
            Take the job down
          </SmallButton>
        </View>
      </ScrollView>
    </View>
  );
}

/** A ring going out from the thing, while people are being asked. */
function Wave({ i, on }: { i: number; on: boolean }) {
  const still = useReducedMotion();
  const out = useSharedValue(0);
  useEffect(() => {
    out.value = 0;
    if (on && !still) out.value = withDelay(i * 900, withRepeat(withTiming(1, { duration: 2700, easing: Easing.out(Easing.quad) }), -1));
  }, [i, on, out, still]);
  const grow = useAnimatedStyle(() => ({ opacity: out.value ? 0.55 * (1 - out.value) : 0, transform: [{ scale: 1 + out.value * 1.1 }] }));
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", width: 104, height: 104, borderRadius: 52, borderWidth: 2, borderColor: C.white }, grow]} />;
}

const s = StyleSheet.create({
  status: { flexDirection: "row", marginHorizontal: 14, marginTop: 6, padding: 4, borderRadius: 99, backgroundColor: C.deep },
  state: { flex: 1, minHeight: 40, borderRadius: 99, alignItems: "center", justifyContent: "center" },
});
