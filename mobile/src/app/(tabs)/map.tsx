import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { ArrowLeft, ChevronDown, Heart, LocateFixed, MapPin, Search, Star, X } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { tradeOf, WHEN, type CampusPro, type TradeSlug } from "@/lib/campus";
import { setMe, toggleSaved, useDesk } from "@/lib/desk";
import { between, farWords, findNear, JOBS, PLACES, placeOf, pointOf, type Point } from "@/lib/lagos";
import { useBack, useKeys } from "@/lib/keys";
import { useSide } from "@/lib/news";
import { useShop, type Ask } from "@/lib/shop";
import { naira } from "@/lib/words";
import { useBar } from "@/parts/bar";
import { Choose } from "@/parts/choose";
import { CityMap, Credit, type City } from "@/parts/city";
import { PLACE_OPTIONS } from "@/parts/drop";
import { Who } from "@/parts/room";
import { Offer } from "@/parts/offer";
import { C, FONT, SHADOW, SMALL_SHADOW } from "@/theme";
import { Button, Press, T, Thing, tick } from "@/ui";

interface Pin {
  id: string;
  trade: TradeSlug;
  at: Point;
  title: string;
  line: string;
  free: boolean;
  pro?: CampusPro;
  ask?: Ask;
}

/** Lagos, to move around in with your fingers. Customers see who can fix things, repairers see what's broken. */
export default function Around() {
  const fixer = useSide() === "repairer";
  const { me, saved } = useDesk();
  const { asks } = useShop();
  const { who } = useLocalSearchParams<{ who?: string }>();
  const { top } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [q, setQ] = useState("");
  const [trade, setTrade] = useState<TradeSlug | null>(null);
  const [tapped, setTapped] = useState<string | null>(null);
  /** The card in the middle of the row. The map goes to it, without opening it. */
  const [near, setNear] = useState<string | null>(null);
  const space = useBar();
  const [halls, setHalls] = useState(false);
  /** While you type, what's found is a list right under the box, and the keyboard never covers it. */
  const [typing, setTyping] = useState(false);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const done = useCallback(() => {
    setTyping(false);
    input.current?.blur();
    Keyboard.dismiss();
  }, []);
  const keys = useKeys();
  const [here, setHere] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setHere(true);
      return () => {
        setHere(false);
        done();
      };
    }, [done]),
  );
  const picked = who || tapped;
  const pick = useCallback(
    (id: string | null) => {
      setTapped(id);
      if (who) router.setParams({ who: "" });
    },
    [who],
  );
  const back = useCallback(() => (typing ? done() : pick(null)), [done, pick, typing]);
  useBack(here && (typing || !!picked), back);
  const you = placeOf(me.hall) ?? PLACES[0]!;

  const typed = q.trim().toLowerCase();
  const everyone: Pin[] = useMemo(
    () =>
      fixer
        ? asks.map((a) => ({ id: a.id, trade: a.trade, at: JOBS[a.id]!, title: a.what, line: `${a.when}. Usually ${naira(a.usual[0])} to ${naira(a.usual[1])}`, free: !a.offer, ask: a }))
        : findNear(q).flatMap((p) => {
            const at = pointOf(p);
            return at ? [{ id: p.id, trade: p.trade, at, title: p.name, line: `${tradeOf(p.trade).label}, ${p.area}`, free: p.availability === "now", pro: p }] : [];
          }),
    [asks, fixer, q],
  );
  const pins = everyone.filter((p) => (!trade || p.trade === trade) && (!fixer || `${p.title} ${tradeOf(p.trade).label}`.toLowerCase().includes(typed)));
  const on = pins.find((p) => p.id === picked);
  const way = useMemo(() => (on ? between(you.at, on.at) : undefined), [on, you]);
  const kinds = [...new Set(everyone.map((p) => p.trade))];

  const map = useRef<City>(null);
  const [ready, setReady] = useState(false);
  const home = useCallback(() => map.current?.go(you.at, 13.6, { top: top + 110, bottom: space + 70, left: 0, right: 0 }), [space, top, you]);
  useEffect(() => {
    if (!ready) return;
    if (on) map.current?.both(you.at, on.at, { top: top + 150, bottom: space + 300, left: 60, right: 60 });
    else if (!near) home();
    // Only when someone else is picked, not every time the list is made again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on?.id, you, ready]);

  const passing = (px: number) => {
    const p = pins[Math.min(pins.length - 1, Math.max(0, Math.round(px / (width * 0.72 + 9))))];
    if (!p || p.id === near || (!near && px < 20)) return;
    tick();
    setNear(p.id);
    map.current?.go(p.at, 15, { top: top + 110, bottom: space + 70, left: 0, right: 0 });
  };

  return (
    <View style={{ flex: 1, overflow: "hidden" }}>
      <CityMap
        ref={map}
        style={StyleSheet.absoluteFill}
        here={here}
        you={you.at}
        to={on?.at}
        onReady={() => setReady(true)}
        onPin={(id) => {
          tick();
          pick(id);
        }}
        pins={pins.map((p) => ({ id: p.id, trade: p.trade, at: p.at, free: p.free, on: p.id === picked || (!on && p.id === near), name: p.pro ? p.title.split(" ")[0]! : p.ask!.customer, label: `${p.title}. ${p.line}` }))}
      />

      {/* No fade: on the web a fading copy can stay behind and take the next tap. */}
      {typing && (
        <View style={[StyleSheet.absoluteFill, { zIndex: 1, backgroundColor: C.white }]}>
          <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingTop: top + 72, paddingHorizontal: 16, paddingBottom: space + 10 }}>
            <T size={13} muted style={{ paddingVertical: 8 }}>
              {typed ? `${pins.length} ${pins.length === 1 ? "match" : "matches"}` : fixer ? "Jobs in Lagos" : "People in Lagos"}
            </T>
            {[...pins]
              .sort((a, b) => between(you.at, a.at).km - between(you.at, b.at).km)
              .map((p) => (
                <Press
                  key={p.id}
                  sink={0.99}
                  accessibilityLabel={`${p.title}. ${p.line}. See on the map`}
                  onPress={() => {
                    tick();
                    done();
                    pick(p.id);
                  }}
                  style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 9, borderTopWidth: 1, borderTopColor: C.line }}
                >
                  <Thing trade={p.trade} size={46} />
                  <View style={{ flex: 1 }}>
                    <T medium numberOfLines={1}>
                      {p.title}
                    </T>
                    <T size={13} muted numberOfLines={1}>
                      {p.line}
                    </T>
                  </View>
                  <T size={13} muted>
                    {farWords(between(you.at, p.at).km)}
                  </T>
                </Press>
              ))}
            {pins.length === 0 && <T style={{ paddingVertical: 12 }}>Nobody here matches that. Try fewer words.</T>}
          </ScrollView>
        </View>
      )}
      <View pointerEvents="box-none" style={{ position: "absolute", zIndex: 2, top: top + 10, left: 0, right: 0, gap: 9 }}>
        <View style={[s.search, typing && { boxShadow: undefined, backgroundColor: C.ground }]}>
          {typing ? (
            <Press onPress={done} accessibilityLabel="Back to the map" hitSlop={8} style={{ width: 32, height: 44, marginLeft: -5, alignItems: "center", justifyContent: "center" }}>
              <ArrowLeft color={C.ink} size={21} />
            </Press>
          ) : (
            <Search color={C.ink} size={19} />
          )}
          <TextInput
            ref={input}
            value={q}
            onChangeText={setQ}
            onFocus={() => {
              setTyping(true);
              pick(null);
            }}
            onSubmitEditing={done}
            placeholder={fixer ? "Laptop, generator, fan" : "What’s broken?"}
            placeholderTextColor={C.muted}
            accessibilityLabel={fixer ? "Search jobs" : "Search people"}
            returnKeyType="search"
            style={[{ flex: 1, minWidth: 0, height: 52, fontFamily: FONT.normal, fontSize: 16, color: C.ink }, Platform.OS === "web" && ({ outlineStyle: "none" } as object)]}
          />
          {!!q && (
            <Press
              onPress={() => {
                setQ("");
                pick(null);
              }}
              accessibilityLabel="Clear the search"
              hitSlop={8}
              style={{ width: 34, height: 44, alignItems: "center", justifyContent: "center" }}
            >
              <X color={C.muted} size={19} />
            </Press>
          )}
          {!typing && <Who plain />}
        </View>
        {!typing && <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 7, paddingHorizontal: 12 }}>
          <Press onPress={() => setHalls(true)} accessibilityLabel={`From ${you.name}. Change`} style={[s.kind, { paddingLeft: 11 }]}>
            <MapPin color={C.brand} size={16} />
            <T size={13} medium>
              {you.name}
            </T>
            <ChevronDown color={C.brand} size={15} />
          </Press>
          {kinds.map((k) => (
            <Press
              key={k}
              accessibilityState={{ selected: trade === k }}
              onPress={() => {
                tick();
                setTrade(trade === k ? null : k);
              }}
              style={[s.kind, trade === k && { backgroundColor: C.btn }]}
            >
              <Thing trade={k} size={26} />
              <T size={13} color={trade === k ? C.white : C.ink}>
                {tradeOf(k).label.split(" ")[0]}
              </T>
            </Press>
          ))}
        </ScrollView>}
      </View>

      {!typing && <KeyboardAvoidingView pointerEvents="box-none" behavior="padding" style={[StyleSheet.absoluteFill, { justifyContent: "flex-end" }]}>
      <View pointerEvents="box-none" style={{ marginBottom: keys ? 0 : space - 8 }}>
        <View pointerEvents="box-none" style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 10, paddingHorizontal: 12, paddingBottom: 9 }}>
          <Credit />
          <Press onPress={home} accessibilityLabel="Back to where you are" style={s.round}>
            <LocateFixed color={C.ink} size={20} />
          </Press>
        </View>
        {on && way ? (
          <Animated.View key={on.id} entering={FadeInDown.duration(320)} style={s.card}>
            <One pin={on} way={way} typed={q} saved={saved.includes(on.id)} onClose={() => pick(null)} />
          </Animated.View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={width * 0.72 + 9} decelerationRate="fast" scrollEventThrottle={32} onScroll={(e) => passing(e.nativeEvent.contentOffset.x)} contentContainerStyle={{ gap: 9, paddingLeft: 12, paddingRight: width * 0.28 - 21, paddingBottom: 12 }}>
            {pins.map((p) => (
              <Press key={p.id} onPress={() => pick(p.id)} accessibilityLabel={`${p.title}. ${p.line}`} style={{ width: width * 0.72, flexDirection: "row", alignItems: "center", gap: 11, padding: 11, borderRadius: 18, backgroundColor: C.white, boxShadow: SMALL_SHADOW }}>
                <Thing trade={p.trade} size={50} />
                <View style={{ flex: 1 }}>
                  <T medium numberOfLines={1}>
                    {p.title}
                  </T>
                  <T size={13} muted numberOfLines={1}>
                    {p.line}
                  </T>
                </View>
              </Press>
            ))}
            {pins.length === 0 && (
              <View style={{ width: width - 24, padding: 16, borderRadius: 18, backgroundColor: C.white }}>
                <T>Nobody here matches that. Try fewer words.</T>
              </View>
            )}
          </ScrollView>
        )}
      </View>
      </KeyboardAvoidingView>}
      <Choose open={halls} title="Where in Lagos?" all={PLACE_OPTIONS} on={you.name} onPick={(hall) => setMe({ hall })} onClose={() => setHalls(false)} />
    </View>
  );
}

function One({ pin, way, typed, saved, onClose }: { pin: Pin; way: ReturnType<typeof between>; /** What they searched for, so they don’t have to say it twice. */ typed: string; saved: boolean; onClose: () => void }) {
  const { pro, ask } = pin;
  const first = pin.title.split(" ")[0];
  return (
    <>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ width: 88, height: 88, borderRadius: 16, overflow: "hidden", backgroundColor: "#dfe5f3", alignItems: "center", justifyContent: "flex-end" }}>
          <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 19, backgroundColor: C.wood }} />
          <Thing trade={pin.trade} size={84} live />
        </View>
        <View style={{ flex: 1 }}>
          <T size={19} accessibilityRole="header">
            {pin.title}
          </T>
          {pro ? (
            <>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
                <Star color={C.ink} fill={C.ink} size={13} />
                <T size={14}>
                  {pro.rating} <T size={14} muted>({pro.reviewCount})</T>
                </T>
              </View>
              <T size={13} muted style={{ marginTop: 2 }}>
                {pro.lastJob}
              </T>
            </>
          ) : (
            <T size={13} muted style={{ marginTop: 3 }}>
              {ask!.customer}, {ask!.spot}. {ask!.when}
            </T>
          )}
        </View>
        <Press onPress={onClose} accessibilityLabel="Close" style={{ width: 40, height: 40, margin: -8, alignItems: "center", justifyContent: "center" }}>
          <X color={C.muted} size={20} />
        </Press>
      </View>
      <View style={{ flexDirection: "row", marginTop: 13, paddingVertical: 11, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line }}>
        {[
          [way.walk ? "On foot" : "By road", `About ${way.minutes} min`],
          ["Distance", farWords(way.km)],
          pro ? ["Ready", WHEN[pro.availability]] : ["Usually", naira(ask!.usual[0])],
        ].map(([k, v]) => (
          <View key={k} style={{ flex: 1 }}>
            <T size={12} muted>
              {k}
            </T>
            <T size={14} medium numberOfLines={1}>
              {v}
            </T>
          </View>
        ))}
      </View>
      <View style={{ marginTop: 13 }}>
        {pro ? (
          <View style={{ flexDirection: "row", gap: 9 }}>
            <Button
              style={{ flex: 1 }}
              onPress={() => router.push({ pathname: "/ask/[who]", params: { who: pin.id, q: typed } })}
            >{`Ask ${first} for a price`}</Button>
            <Press
              accessibilityLabel={saved ? `Forget ${first}` : `Save ${first}`}
              accessibilityState={{ selected: saved }}
              onPress={() => {
                tick();
                toggleSaved(pin.id);
              }}
              style={[s.round, { boxShadow: undefined, borderWidth: 1, borderColor: "#b9c1d6" }]}
            >
              <Heart color={saved ? C.brand : C.ink} fill={saved ? C.brand : "transparent"} size={20} />
            </Press>
          </View>
        ) : (
          <Offer ask={ask!} />
        )}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  search: { flexDirection: "row", alignItems: "center", gap: 10, marginHorizontal: 12, paddingLeft: 15, paddingRight: 7, borderRadius: 18, backgroundColor: C.white, boxShadow: SHADOW },
  kind: { flexDirection: "row", alignItems: "center", gap: 5, height: 40, paddingLeft: 7, paddingRight: 13, borderRadius: 99, backgroundColor: C.white, boxShadow: SMALL_SHADOW },
  round: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.white, alignItems: "center", justifyContent: "center", boxShadow: SMALL_SHADOW },
  card: { margin: 10, marginTop: 0, padding: 15, borderRadius: 24, backgroundColor: C.white, boxShadow: SHADOW },
});
