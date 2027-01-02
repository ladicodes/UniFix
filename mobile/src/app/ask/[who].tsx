import { Redirect, router, useLocalSearchParams } from "expo-router";
import { BadgeCheck, Star } from "lucide-react-native";
import { useRef, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { thingIn, tradeOf, WHEN, type CampusPro } from "@/lib/campus";
import { useDesk } from "@/lib/desk";
import { kindOf } from "@/lib/kinds";
import { PEOPLE } from "@/lib/lagos";
import { askToNotify } from "@/lib/notify";
import { askAround } from "@/lib/offers";
import { post } from "@/lib/requests";
import { Choose } from "@/parts/choose";
import { Chevron, Drop, PLACE_OPTIONS, useReveal, type Box } from "@/parts/drop";
import { Photos } from "@/parts/photos";
import { toast } from "@/parts/toast";
import { Top } from "@/parts/top";
import { PickWhen, SOON, whenWords } from "@/parts/when";
import { C, FONT } from "@/theme";
import { Button, Face, Press, T, Thing, thud, tick } from "@/ui";

export default function AskOne() {
  const { who, q } = useLocalSearchParams<{ who: string; q?: string }>();
  const pro = PEOPLE.find((p) => p.id === who);
  return pro ? <Ask pro={pro} typed={q ?? ""} /> : <Redirect href="/map" />;
}

/** Tell one person what's wrong, so the price they send is for your repair and not a guess. */
function Ask({ pro, typed }: { pro: CampusPro; typed: string }) {
  const { me } = useDesk();
  const { bottom } = useSafeAreaInsets();
  const first = pro.name.split(" ")[0]!;
  const [thing, setThing] = useState(() => {
    const said = thingIn(typed);
    // Searching for them by name or place isn't saying what's broken.
    return `${pro.name} ${pro.area} ${tradeOf(pro.trade).label}`.toLowerCase().includes(said.toLowerCase()) ? "" : said;
  });
  // Typing "washing machine" swaps these for a washing machine's.
  const kind = kindOf(thing, pro.trade);
  const { like, faults } = kind;
  const [ticked, setWrong] = useState<string[]>([]);
  const wrong = ticked.filter((f) => faults.includes(f));
  const [more, setMore] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [spot, setSpot] = useState(me.hall);
  const [when, setWhen] = useState(SOON);
  const [open, setOpen] = useState<"spot" | "when" | null>(null);
  const [tried, setTried] = useState(false);
  const { scroll, reveal, goTo } = useReveal();
  const thingBox = useRef<Box | null>(null);
  const wrongBox = useRef<Box | null>(null);
  const thingInput = useRef<React.ComponentRef<typeof TextInput>>(null);
  const noThing = !thing.trim();
  const noWrong = !wrong.length && !more.trim();

  const send = () => {
    setTried(true);
    if (noThing || noWrong) {
      thud();
      toast(noThing && noWrong ? "Say what it is and what’s wrong first." : noThing ? "Say what it is first." : "Say what’s wrong with it first.", true);
      const to = noThing ? thingBox.current : wrongBox.current;
      if (to) goTo(to);
      if (noThing) setTimeout(() => thingInput.current?.focus(), 380);
      else Keyboard.dismiss();
      return;
    }
    thud();
    const said = [wrong.join(", "), more.trim()].filter(Boolean).join(". ");
    const made = post({ what: `${thing.trim()}: ${said.charAt(0).toLowerCase()}${said.slice(1)}`, trade: pro.trade, campus: me.campus, spot, when: whenWords(when), photos, to: { id: pro.id, name: pro.name } });
    askAround(made.id);
    void askToNotify();
    toast(`Sent to ${first}. They’ll answer with a price.`);
    // The counter shows it too, for when they come back.
    router.dismissTo({ pathname: "/", params: { thing: `r${made.id}` } });
    router.push(`/offers/${made.id}`);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, backgroundColor: C.ground }}>
      <Top title={`Ask ${first} for a price`} />
      <ScrollView {...scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ padding: 14, paddingTop: 4, gap: 12, paddingBottom: 24 }}>
        <View style={[s.card, { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 }]}>
          <Face name={pro.name} size={48} color={C.brand} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <T medium>{pro.name}</T>
              {pro.verified && <BadgeCheck accessibilityLabel="ID checked" color={C.white} fill={C.brand} size={18} />}
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Star color={C.ink} fill={C.ink} size={12} />
              <T size={13}>
                {pro.rating}{" "}
                <T size={13} muted>
                  ({pro.reviewCount}). {WHEN[pro.availability]}
                </T>
              </T>
            </View>
          </View>
          <Thing trade={pro.trade} what={thing} size={60} />
        </View>

        <View ref={(it) => void (thingBox.current = it)} collapsable={false} style={s.card}>
          <T medium color={tried && noThing ? C.red : C.ink}>
            What is it?
          </T>
          <TextInput ref={thingInput} value={thing} onChangeText={setThing} maxLength={80} placeholder={like} placeholderTextColor="#8c95ad" accessibilityLabel="What is it?" returnKeyType="done" style={[s.input, tried && noThing && { borderColor: C.red }]} />
        </View>

        <View ref={(it) => void (wrongBox.current = it)} collapsable={false} style={s.card}>
          <T medium color={tried && noWrong ? C.red : C.ink}>
            What’s wrong with it?
          </T>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {faults.map((f) => {
              const on = wrong.includes(f);
              return (
                <Press
                  key={f}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => {
                    tick();
                    setWrong(on ? wrong.filter((x) => x !== f) : [...wrong, f]);
                  }}
                  style={[s.fault, on && { backgroundColor: C.btn }]}
                >
                  <T size={14} medium={on} color={on ? C.white : C.ink}>
                    {f}
                  </T>
                </Press>
              );
            })}
          </View>
          <TextInput value={more} onChangeText={setMore} multiline maxLength={400} placeholder="Anything else? When it started, what you’ve tried" placeholderTextColor="#8c95ad" accessibilityLabel="Anything else?" style={[s.input, { minHeight: 76, paddingTop: 12, lineHeight: 23, textAlignVertical: "top" }, tried && noWrong && { borderColor: C.red }]} />
          <Photos all={photos} onChange={setPhotos} />
        </View>

        <View style={[s.card, { gap: 0, paddingVertical: 6 }]}>
          <Press
            sink={0.99}
            accessibilityLabel={`Near ${spot}. Change`}
            onPress={() => {
              Keyboard.dismiss();
              setOpen("spot");
            }}
            style={{ minHeight: 52, flexDirection: "row", alignItems: "center", gap: 14 }}
          >
            <T muted>Near</T>
            <T medium numberOfLines={1} style={{ flex: 1, textAlign: "right" }}>
              {spot}
            </T>
            <Chevron open={open === "spot"} />
          </Press>
          <Drop
            label="When"
            value={whenWords(when)}
            line="top"
            open={open === "when"}
            onOpened={reveal}
            onToggle={() => {
              Keyboard.dismiss();
              setOpen(open === "when" ? null : "when");
            }}
          >
            <PickWhen on={when} onPick={setWhen} onDone={() => setOpen(null)} />
          </Drop>
        </View>
      </ScrollView>
      <View style={{ padding: 14, paddingBottom: Math.max(bottom, 14), backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line, gap: 7 }}>
        <Button onPress={send}>{`Send to ${first}`}</Button>
        <T size={13} muted style={{ textAlign: "center" }}>
          {first} reads it and sends a price. You decide after that.
        </T>
      </View>
      <Choose open={open === "spot"} title="Where in Lagos?" all={PLACE_OPTIONS} on={spot} onPick={setSpot} onClose={() => setOpen(null)} />
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  card: { padding: 16, gap: 11, borderRadius: 20, backgroundColor: C.white },
  input: { minHeight: 48, paddingHorizontal: 14, borderRadius: 13, borderWidth: 1, borderColor: "transparent", backgroundColor: C.ground, fontFamily: FONT.normal, fontSize: 16, color: C.ink },
  fault: { minHeight: 40, justifyContent: "center", paddingHorizontal: 14, borderRadius: 99, backgroundColor: "#eceff6" },
});
