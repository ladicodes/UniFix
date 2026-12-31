import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { Camera, ChevronDown, X } from "lucide-react-native";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CAMPUSES, findPros, guessTrade, TRADES, tradeOf, type CampusSlug, type TradeSlug } from "@/lib/campus";
import { post, setDraft, setDraftCampus, useRequests } from "@/lib/requests";
import { naira } from "@/lib/words";
import { Choose } from "@/parts/choose";
import { leave, Top } from "@/parts/top";
import { C, FONT, SHADOW } from "@/theme";
import { Button, Face, Pills, Press, T, Thing, thud } from "@/ui";

const WHENS = ["Today", "This week", "No rush"] as const;
const MOST = 3;

/** Say what's broken. The app works out who should see it as you type. */
export default function Post() {
  const { draft, campus } = useRequests();
  const { trade: asked } = useLocalSearchParams<{ trade?: TradeSlug }>();
  const { bottom } = useSafeAreaInsets();
  const [picked, setPicked] = useState<TradeSlug | null>(asked ?? null);
  const [spot, setSpot] = useState("");
  const [when, setWhen] = useState<(typeof WHENS)[number]>("This week");
  const [photos, setPhotos] = useState<string[]>([]);
  const [tried, setTried] = useState(false);
  const [choosing, setChoosing] = useState<"trade" | "campus" | null>(null);
  const trade = picked ?? guessTrade(draft);
  const place = CAMPUSES.find((c) => c.slug === campus)!;
  const people = trade ? findPros({ campus, trade, q: "" }) : [];
  const wrong = { what: draft.trim() ? "" : "Say what’s broken.", trade: trade ? "" : "Pick the kind of work.", spot: spot.trim() ? "" : "Say where, so they know how far it is." };

  const add = async (camera: boolean) => {
    if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return;
    const how = { mediaTypes: ["images" as const], quality: 0.7 };
    const got = camera ? await ImagePicker.launchCameraAsync(how) : await ImagePicker.launchImageLibraryAsync({ ...how, allowsMultipleSelection: true, selectionLimit: MOST - photos.length });
    if (!got.canceled) setPhotos([...photos, ...got.assets.map((a) => a.uri)].slice(0, MOST));
  };
  const submit = () => {
    setTried(true);
    if (!trade || wrong.what || wrong.spot) return;
    thud();
    const made = post({ what: draft.trim(), trade, campus, spot: spot.trim(), when, photos });
    leave();
    router.navigate({ pathname: "/", params: { thing: `r${made.id}` } });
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
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 14, gap: 14, paddingBottom: 24 }}>
        <View style={s.paper}>
          <View style={s.pin} />
          <T size={25} accessibilityRole="header">
            What’s broken?
          </T>
          <TextInput value={draft} onChangeText={setDraft} multiline maxLength={400} placeholder="My standing fan stopped turning. It hums but the blade won’t move." placeholderTextColor="#8c95ad" accessibilityLabel="What’s broken?" style={{ minHeight: 92, fontFamily: FONT.normal, fontSize: 17, lineHeight: 26, color: C.ink, textAlignVertical: "top", borderBottomWidth: 1, borderBottomColor: "#b9d0f5" }} />
          {error("what")}
          <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap", marginTop: 4 }}>
            {photos.map((p, i) => (
              <Animated.View key={p} entering={ZoomIn.duration(220)} style={{ padding: 5, paddingBottom: 14, backgroundColor: C.white, boxShadow: SHADOW, transform: [{ rotate: `${[-3, 2, -1.5][i]}deg` }] }}>
                <Image source={{ uri: p }} accessibilityLabel={`Your photo ${i + 1}`} style={{ width: 74, height: 74 }} contentFit="cover" />
                <Press onPress={() => setPhotos(photos.filter((x) => x !== p))} accessibilityLabel={`Remove photo ${i + 1}`} hitSlop={10} style={{ position: "absolute", top: -7, right: -7, width: 24, height: 24, borderRadius: 12, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}>
                  <X color={C.white} size={14} />
                </Press>
              </Animated.View>
            ))}
          </View>
          {photos.length < MOST && (
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button kind="second" icon={<Camera color={C.brand} size={18} />} onPress={() => void add(true)}>
                Take a photo
              </Button>
              <Button kind="second" onPress={() => void add(false)}>
                Pick one
              </Button>
            </View>
          )}
          {!photos.length && (
            <T size={13} muted>
              A photo gets you a fairer price.
            </T>
          )}
        </View>

        <View style={{ backgroundColor: C.white, borderRadius: 22, paddingHorizontal: 18, paddingVertical: 8 }}>
          <Press sink={0.99} onPress={() => setChoosing("trade")} accessibilityLabel={`Kind of work: ${trade ? tradeOf(trade).label : "not picked"}. Change`} style={s.row}>
            <T muted>Kind of work</T>
            <View style={s.value}>
              {trade && <Thing trade={trade} size={30} />}
              <T medium>{trade ? tradeOf(trade).label : "Pick one"}</T>
              <ChevronDown color={C.muted} size={17} />
            </View>
          </Press>
          {error("trade")}
          <Press sink={0.99} onPress={() => setChoosing("campus")} accessibilityLabel={`Campus: ${place.name}. Change`} style={[s.row, s.next]}>
            <T muted>Campus</T>
            <View style={s.value}>
              <T medium>{place.shortName}</T>
              <ChevronDown color={C.muted} size={17} />
            </View>
          </Press>
          <View style={[s.row, s.next]}>
            <T muted>Near</T>
            <TextInput value={spot} onChangeText={setSpot} maxLength={60} placeholder="Jaja Hall" placeholderTextColor="#8c95ad" accessibilityLabel="Hall or area" style={{ flex: 1, height: 50, textAlign: "right", fontFamily: FONT.medium, fontSize: 16, color: C.ink }} />
          </View>
          {error("spot")}
          <View style={[s.next, { paddingVertical: 13, gap: 10 }]}>
            <T muted>When</T>
            <Pills all={WHENS} on={when} onPick={setWhen} />
          </View>
        </View>

        {trade && (
          <Animated.View key={trade} entering={FadeIn.duration(260)} style={{ padding: 16, borderRadius: 4, backgroundColor: C.note, boxShadow: SHADOW, transform: [{ rotate: "0.6deg" }] }}>
            <T medium>{people.length ? `${people.length} ${people.length === 1 ? tradeOf(trade).one : tradeOf(trade).people} will see it` : `No ${tradeOf(trade).people} at ${place.shortName} yet`}</T>
            {people.slice(0, 3).map((p) => (
              <View key={p.id} style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 9 }}>
                <Face name={p.name} size={30} />
                <T size={14} style={{ flex: 1 }}>
                  {p.name}
                </T>
                <T size={13}>from {naira(p.startingPrice)}</T>
              </View>
            ))}
          </Animated.View>
        )}
      </ScrollView>
      <View style={{ padding: 14, paddingBottom: Math.max(bottom, 14), backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line, gap: 7 }}>
        <Button onPress={submit}>Post the job</Button>
        <T size={13} muted style={{ textAlign: "center" }}>
          Free to post. You agree a price first, and only then pay.
        </T>
      </View>
      <Choose open={choosing === "trade"} title="What kind of work is it?" all={TRADES.map((t) => ({ id: t.slug as TradeSlug, name: t.label }))} on={trade} onPick={setPicked} onClose={() => setChoosing(null)} />
      <Choose open={choosing === "campus"} title="Which campus?" all={CAMPUSES.map((c) => ({ id: c.slug as CampusSlug, name: c.name }))} on={campus} onPick={setDraftCampus} onClose={() => setChoosing(null)} />
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  paper: { padding: 18, paddingTop: 30, gap: 10, borderRadius: 5, backgroundColor: C.paper, boxShadow: SHADOW },
  pin: { position: "absolute", top: 9, alignSelf: "center", width: 15, height: 15, borderRadius: 8, backgroundColor: C.brand, boxShadow: "2px 4px 5px rgba(11,18,48,0.4), inset 3px 3px 5px rgba(255,255,255,0.5)" },
  row: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 14 },
  next: { borderTopWidth: 1, borderTopColor: C.line },
  value: { flexDirection: "row", alignItems: "center", gap: 7 },
});
