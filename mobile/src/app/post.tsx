import { router } from "expo-router";
import { ArrowUp } from "lucide-react-native";
import { useRef, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CAMPUSES, guessTrade, TRADES, tradeOf, type TradeSlug } from "@/lib/campus";
import { inLagos } from "@/lib/lagos";
import { askToNotify } from "@/lib/notify";
import { askAround, askedFor, usualFor } from "@/lib/offers";
import { post, setDraft, setDraftCampus, useRequests } from "@/lib/requests";
import { naira } from "@/lib/words";
import { Choose } from "@/parts/choose";
import { type Box, CAMPUS_OPTIONS, Chevron, Drop, Options, PLACE_OPTIONS, useReveal } from "@/parts/drop";
import { Photos } from "@/parts/photos";
import { Price } from "@/parts/price";
import { Shelf } from "@/parts/shelf";
import { toast } from "@/parts/toast";
import { leave, Top } from "@/parts/top";
import { PickWhen, SOON, whenWords } from "@/parts/when";
import { C, FONT, SHADOW } from "@/theme";
import { Button, Press, T, thud, tick } from "@/ui";

/** What must be filled in, from the top of the page down, and what to call it when it isn’t. */
const NEEDED = { what: "what’s broken", trade: "what it’s closest to", spot: "where you are", price: "your price" } as const;

/** Say what's broken. The app works out who should see it as you type. */
export default function Post() {
  const { draft, campus } = useRequests();
  const { bottom } = useSafeAreaInsets();
  const [picked, setPicked] = useState<TradeSlug | null>(null);
  const [spot, setSpot] = useState("");
  const [when, setWhen] = useState(SOON);
  const [price, setPrice] = useState(0);
  const [photos, setPhotos] = useState<string[]>([]);
  const [tried, setTried] = useState(false);
  const [open, setOpen] = useState<"campus" | "spot" | "when" | null>(null);
  const { scroll, reveal, goTo } = useReveal();
  const parts = useRef<Partial<Record<keyof typeof NEEDED, Box | null>>>({});
  const whatInput = useRef<React.ComponentRef<typeof TextInput>>(null);
  const priceInput = useRef<React.ComponentRef<typeof TextInput>>(null);
  const spotInput = useRef<React.ComponentRef<typeof TextInput>>(null);
  const fold = (k: NonNullable<typeof open>) => ({
    open: open === k,
    onOpened: reveal,
    onToggle: () => {
      Keyboard.dismiss();
      setOpen(open === k ? null : k);
    },
  });
  // The map is of Lagos, so that's where we know the places.
  const known = inLagos(campus);
  // The words decide. Only when they name nothing we know does anyone have to choose.
  const guess = guessTrade(draft);
  const trade = draft.trim() ? (guess ?? picked) : null;
  const lost = !guess && (draft.trim().length > 14 || (tried && !!draft.trim()));
  const place = CAMPUSES.find((c) => c.slug === campus)!;
  const usual = trade ? usualFor(trade) : null;
  const wrong = { what: draft.trim() ? "" : "Say what’s broken.", trade: trade || !draft.trim() ? "" : "Name the thing, or tap the closest one.", spot: spot.trim() ? "" : "Say where, so they know how far it is.", price: price ? "" : "Name a price. They can ask for more or less." };

  const missing = (Object.keys(NEEDED) as (keyof typeof NEEDED)[]).filter((k) => wrong[k]);
  const jump = () => {
    const first = missing[0]!;
    setOpen(null);
    const it = parts.current[first];
    if (it) goTo(it);
    // Once it's on the screen, so the keyboard doesn't fight the scrolling.
    if (first === "trade") Keyboard.dismiss();
    else setTimeout(() => ({ what: whatInput, spot: spotInput, price: priceInput })[first].current?.focus(), 380);
  };
  const submit = () => {
    setTried(true);
    if (missing.length) {
      thud();
      toast(`Add ${missing.map((k) => NEEDED[k]).join(", ").replace(/, ([^,]*)$/, " and $1")} first.`, true);
      return jump();
    }
    if (!trade) return;
    thud();
    const made = post({ what: draft.trim(), trade, campus, spot: spot.trim(), when: whenWords(when), photos, estimate: price });
    askAround(made.id);
    void askToNotify();
    toast(`Posted. ${askedFor(made)} ${tradeOf(trade).people} can see it.`);
    leave();
    // The counter shows it too, for when they come back from the offers.
    router.navigate({ pathname: "/", params: { thing: `r${made.id}` } });
    router.push(`/offers/${made.id}`);
  };
  const error = (k: keyof typeof wrong) =>
    tried && wrong[k] ? (
      <T size={14} color={C.red} accessibilityLiveRegion="polite">
        {wrong[k]}
      </T>
    ) : null;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, backgroundColor: C.ground }}>
      <Top title="Post a job" close />
      <ScrollView {...scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingBottom: 24 }}>
        <Shelf on={trade} what={draft} />
        <View style={{ padding: 14, gap: 14 }}>
        <View ref={(it) => void (parts.current.what = it)} collapsable={false} style={s.paper}>
          <View style={s.pin} />
          <T size={25} accessibilityRole="header">
            What’s broken?
          </T>
          <TextInput ref={whatInput} value={draft} onChangeText={setDraft} multiline maxLength={400} placeholder="My standing fan stopped turning. It hums but the blade won’t move." placeholderTextColor="#8c95ad" accessibilityLabel="What’s broken?" style={{ minHeight: 92, fontFamily: FONT.normal, fontSize: 17, lineHeight: 26, color: C.ink, textAlignVertical: "top", borderBottomWidth: tried && wrong.what ? 2 : 1, borderBottomColor: tried && wrong.what ? C.red : "#b9d0f5" }} />
          {error("what")}
          <View ref={(it) => void (parts.current.trade = it)} collapsable={false} accessibilityLiveRegion="polite">
            {guess ? (
              <T size={14} color={C.brand}>
                Goes to {tradeOf(guess).people} near you
              </T>
            ) : lost ? (
              <Animated.View entering={FadeIn.duration(200)} style={{ gap: 9 }}>
                <T size={14} color={tried && wrong.trade ? C.red : C.ink}>
                  We don’t know that one yet. What is it closest to?
                </T>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7 }}>
                  {TRADES.map((t) => (
                    <Press
                      key={t.slug}
                      accessibilityState={{ selected: picked === t.slug }}
                      onPress={() => {
                        tick();
                        setPicked(t.slug);
                      }}
                      style={{ minHeight: 38, justifyContent: "center", paddingHorizontal: 13, borderRadius: 99, backgroundColor: picked === t.slug ? C.btn : "#eceff6" }}
                    >
                      <T size={13} color={picked === t.slug ? C.white : C.ink}>
                        {t.label}
                      </T>
                    </Press>
                  ))}
                </View>
              </Animated.View>
            ) : null}
          </View>
          <Photos all={photos} onChange={setPhotos} />
        </View>

        <View style={{ backgroundColor: C.white, borderRadius: 22, paddingHorizontal: 18, paddingVertical: 8 }}>
          <Drop label="Campus" value={place.shortName} {...fold("campus")}>
            <Options
              all={CAMPUS_OPTIONS}
              on={campus}
              onPick={(c) => {
                if (!inLagos(c) && PLACE_OPTIONS.some((h) => h.id === spot)) setSpot("");
                setDraftCampus(c);
                setOpen(null);
              }}
            />
          </Drop>
          <View ref={(it) => void (parts.current.spot = it)} collapsable={false} style={[s.next, tried && !!wrong.spot && { borderBottomWidth: 2, borderBottomColor: C.red }]}>
            <View style={s.row}>
              <T color={tried && wrong.spot ? C.red : C.muted}>Near</T>
              <TextInput ref={spotInput} value={spot} onChangeText={setSpot} onFocus={() => setOpen(null)} maxLength={60} placeholder="Jaja Hall" placeholderTextColor="#8c95ad" accessibilityLabel="Hall or area" style={{ flex: 1, minWidth: 0, height: 50, textAlign: "right", fontFamily: FONT.medium, fontSize: 16, color: open === "spot" ? C.brand : C.ink }} />
              {known && (
                <Press
                  accessibilityLabel="Places to pick from"
                  accessibilityState={{ expanded: open === "spot" }}
                  hitSlop={9}
                  onPress={() => {
                    tick();
                    fold("spot").onToggle();
                  }}
                  style={{ marginLeft: -6 }}
                >
                  <Chevron open={open === "spot"} />
                </Press>
              )}
            </View>
          </View>
          {tried && !!wrong.spot && <View style={{ paddingVertical: 8 }}>{error("spot")}</View>}
          <Drop label="When" value={whenWords(when)} line="top" {...fold("when")}>
            <PickWhen on={when} onPick={setWhen} onDone={() => setOpen(null)} />
          </Drop>
        </View>

        <View ref={(it) => void (parts.current.price = it)} collapsable={false} style={{ backgroundColor: C.white, borderRadius: 22, padding: 18, gap: 12 }}>
          <View>
            <T medium color={tried && wrong.price ? C.red : C.ink}>
              Your price
            </T>
            <T size={13} muted>
              {usual ? `Usually ${naira(usual[0])} to ${naira(usual[1])}. ` : ""}They can offer more or less.
            </T>
          </View>
          <Price ref={priceInput} value={price} onChange={setPrice} start={usual ? Math.round((usual[0] * 2) / 500) * 500 : 5000} wrong={tried && !!wrong.price} />
          {error("price")}
        </View>

        </View>
      </ScrollView>
      <View style={{ padding: 14, paddingBottom: Math.max(bottom, 14), backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line, gap: 7 }}>
        {tried && missing.length > 0 && (
          <Press sink={0.99} onPress={jump} accessibilityLiveRegion="polite" accessibilityLabel={`Still needed: ${missing.map((k) => NEEDED[k]).join(" and ")}. Go there`} style={{ minHeight: 44, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 13, backgroundColor: "#fdecea" }}>
            <T size={14} color={C.red} style={{ flex: 1 }}>
              Still needed: {missing.map((k) => NEEDED[k]).join(" and ")}
            </T>
            <ArrowUp color={C.red} size={17} />
          </Press>
        )}
        <Button onPress={submit}>Post the job</Button>
        <T size={13} muted style={{ textAlign: "center" }}>
          Free to post. You pick someone first, and only then pay.
        </T>
      </View>
      <Choose open={open === "spot"} title="Where in Lagos?" all={PLACE_OPTIONS} on={spot} onPick={setSpot} onClose={() => setOpen(null)} />
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  paper: { padding: 18, paddingTop: 30, gap: 10, borderRadius: 5, backgroundColor: C.paper, boxShadow: SHADOW },
  pin: { position: "absolute", top: 9, alignSelf: "center", width: 15, height: 15, borderRadius: 8, backgroundColor: C.brand, boxShadow: "2px 4px 5px rgba(11,18,48,0.4), inset 3px 3px 5px rgba(255,255,255,0.5)" },
  row: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 14 },
  next: { borderTopWidth: 1, borderTopColor: C.line },
});
