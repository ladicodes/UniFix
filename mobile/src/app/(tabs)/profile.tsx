import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { Camera, ChevronRight, Heart, LogOut } from "lucide-react-native";
import { useState } from "react";
import { Platform, ScrollView, StyleSheet, Switch, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { endCall } from "@/lib/call";
import { CAMPUSES, tradeOf, WHEN } from "@/lib/campus";
import { setMe, setSide, toggleSaved, useDesk } from "@/lib/desk";
import { PEOPLE } from "@/lib/lagos";
import { isHeld, totalOf, useJobs } from "@/lib/jobs";
import { useSide } from "@/lib/news";
import { setSession, signOut, useSession } from "@/lib/session";
import { useShop } from "@/lib/shop";
import { chime } from "@/lib/sound";
import { naira } from "@/lib/words";
import { useBar } from "@/parts/bar";
import { Card } from "@/parts/card";
import { Choose } from "@/parts/choose";
import { CAMPUS_OPTIONS, Chevron, Drop, Options, PLACE_OPTIONS, useReveal } from "@/parts/drop";
import { toast } from "@/parts/toast";
import { Vault } from "@/parts/vault";
import { C, FONT } from "@/theme";
import { Press, T, Thing, tick } from "@/ui";

const TELL = [
  { id: "prices", name: "Prices", note: "When someone answers your job" },
  { id: "messages", name: "Messages", note: "When someone writes to you" },
  { id: "checks", name: "Things to check", note: "When a repair is done, and before the 72 hours end" },
] as const;

export default function You() {
  const user = useSession();
  const side = useSide();
  const { me, saved } = useDesk();
  const { top } = useSafeAreaInsets();
  const space = useBar();
  const [choosing, setChoosing] = useState<"campus" | "hall" | null>(null);
  const { scroll, reveal } = useReveal(space);
  const fold = (k: "campus") => ({ open: choosing === k, onOpened: reveal, onToggle: () => setChoosing(choosing === k ? null : k) });
  const campus = CAMPUSES.find((c) => c.slug === me.campus)!;
  const jobs = useJobs();
  const { jobs: bench, week } = useShop();
  const mine = side === "customer";
  const paid = jobs.filter((j) => j.stage === "released");
  const held = mine ? jobs.filter(isHeld).reduce((n, j) => n + totalOf(j), 0) : bench.filter((j) => j.stage !== "paid").reduce((n, j) => n + j.price, 0);
  const facts: [string, string][] = mine
    ? [
        [String(paid.length), "Fixed"],
        [String(jobs.length - paid.length), "On the counter"],
        [naira(paid.reduce((n, j) => n + totalOf(j), 0)), "Paid out"],
      ]
    : [
        [String(bench.filter((j) => j.stage !== "paid").length), "On the counter"],
        [String(bench.filter((j) => j.stage === "checking").length), "Being checked"],
        [naira(week.reduce((n, d) => n + d.paid, 0)), "This week"],
      ];
  const [name, setName] = useState(user?.name ?? "");
  const rename = () => {
    const next = name.trim().replace(/\s+/g, " ");
    if (!user || next === user.name) return;
    if (!next) return setName(user.name);
    setSession({ ...user, name: next });
    setName(next);
    toast("Name changed.");
  };
  const picture = async () => {
    const got = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (got.canceled) return;
    setMe({ photo: got.assets[0]!.uri });
    toast("Photo changed.");
  };
  const people = PEOPLE.filter((p) => saved.includes(p.id));
  return (
    <>
      <ScrollView {...scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, backgroundColor: C.white, paddingBottom: space + 10 }}>
        <View style={{ position: "absolute", top: -600, left: 0, right: 0, height: 602, backgroundColor: C.brand }} />
        <View style={{ alignItems: "center", backgroundColor: C.brand, overflow: "hidden", paddingBottom: 34 }}>
          <Card blank={!user} name={user?.name ?? "Your name"} line={user?.email ?? ""} rows={[["Campus", campus.shortName], ["Near", me.hall]]} side={side} strap={top + 46} photo={me.photo} />
          <T size={19} color={C.white} accessibilityRole="header" style={{ position: "absolute", top: top + 12, left: 20 }}>
            Profile
          </T>
          <Press onPress={() => void picture()} accessibilityLabel={me.photo ? "Change your photo" : "Add a photo of you"} style={{ marginTop: 22, minHeight: 42, flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 14, paddingRight: 17, borderRadius: 99, backgroundColor: C.white }}>
            <Camera color={C.brand} size={18} />
            <T size={14} medium>
              {me.photo ? "Change photo" : "Add a photo"}
            </T>
          </Press>
          <View style={{ alignSelf: "stretch", paddingHorizontal: 20, marginTop: 18, gap: 10 }}>
            <View style={{ flexDirection: "row", padding: 4, borderRadius: 99, backgroundColor: C.deep }}>
              {(["customer", "repairer"] as const).map((k) => (
                <Press
                  key={k}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: k === side }}
                  onPress={() => {
                    tick();
                    setSide(k);
                  }}
                  style={{ flex: 1, height: 42, borderRadius: 99, alignItems: "center", justifyContent: "center", backgroundColor: k === side ? C.white : "transparent" }}
                >
                  <T size={14} medium={k === side} color={k === side ? C.ink : C.white}>
                    {k === "customer" ? "I need repairs" : "I fix things"}
                  </T>
                </Press>
              ))}
            </View>
            <T size={13} color="rgba(255,255,255,0.85)" style={{ textAlign: "center" }}>
              Preview. A real account decides this for you.
            </T>
          </View>
        </View>

        <View style={{ paddingHorizontal: 14, paddingTop: 14, gap: 10 }}>
          <View style={{ flexDirection: "row", borderRadius: 18, backgroundColor: C.ground }}>
            {facts.map(([n, what], i) => (
              <View key={what} accessible style={[{ flex: 1, alignItems: "center", paddingVertical: 14 }, i > 0 && { borderLeftWidth: 1, borderLeftColor: C.line }]}>
                <T size={19} medium numberOfLines={1}>
                  {n}
                </T>
                <T size={13} muted numberOfLines={1}>
                  {what}
                </T>
              </View>
            ))}
          </View>
          <Press sink={0.985} onPress={() => router.navigate("/money")} accessibilityLabel={`Your vault, ${naira(held)} held`} style={{ height: 88, flexDirection: "row", alignItems: "center", gap: 6, paddingRight: 16, borderRadius: 18, overflow: "hidden", backgroundColor: C.gap }}>
            <View style={{ width: 96, height: 88, alignItems: "center", justifyContent: "center" }}>
              <Vault held={held} size={104} />
            </View>
            <View style={{ flex: 1 }}>
              <T size={13} color="rgba(255,255,255,0.8)">
                {side === "customer" ? "Held until you say so" : "Held for you"}
              </T>
              <T size={21} color={C.white}>
                {naira(held)}
              </T>
            </View>
            <ChevronRight color={C.white} size={20} />
          </Press>
        </View>

        <View style={s.part}>
          <T size={21} accessibilityRole="header">
            Your details
          </T>
          <View style={s.row}>
            <T muted>Name</T>
            <TextInput value={name} onChangeText={setName} onEndEditing={rename} onBlur={rename} maxLength={60} autoComplete="name" autoCapitalize="words" returnKeyType="done" accessibilityLabel="Your name" style={{ flex: 1, height: 50, textAlign: "right", fontFamily: FONT.medium, fontSize: 16, color: C.ink }} />
          </View>
          <View style={s.row}>
            <T muted>Email</T>
            <T numberOfLines={1} style={{ flexShrink: 1 }}>
              {user?.email}
            </T>
          </View>
          <Drop label="Campus" value={campus.shortName} line="bottom" {...fold("campus")}>
            <Options
              all={CAMPUS_OPTIONS}
              on={me.campus}
              onPick={(c) => {
                setMe({ campus: c });
                setChoosing(null);
              }}
            />
          </Drop>
          <Press sink={0.99} accessibilityLabel={`Nearest place: ${me.hall}. Change`} onPress={() => setChoosing("hall")} style={s.row}>
            <T muted>Nearest place</T>
            <View style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 8 }}>
              <T medium numberOfLines={1} style={{ flexShrink: 1 }}>
                {me.hall}
              </T>
              <Chevron open={choosing === "hall"} />
            </View>
          </Press>
          <View style={s.row}>
            <T muted>Phone</T>
            <TextInput value={me.phone} onChangeText={(phone) => setMe({ phone: phone.replace(/[^\d+ ]/g, "").slice(0, 17) })} keyboardType="phone-pad" returnKeyType="done" autoComplete="tel" placeholder="0803 000 0000" placeholderTextColor="#8c95ad" accessibilityLabel="Phone" style={{ flex: 1, height: 50, textAlign: "right", fontFamily: FONT.medium, fontSize: 16, color: C.ink }} />
          </View>
        </View>

        <View style={s.part}>
          <T size={21} accessibilityRole="header">
            People you saved
          </T>
          {people.length === 0 && (
            <T muted style={{ marginTop: 6 }}>
              Tap the heart on someone in the map, and they’ll be here.
            </T>
          )}
          {people.map((p) => (
            <View key={p.id} style={{ flexDirection: "row", alignItems: "center" }}>
              <Press sink={0.98} onPress={() => router.navigate({ pathname: "/map", params: { who: p.id } })} accessibilityLabel={`${p.name}, ${tradeOf(p.trade).one}. See on the map`} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 }}>
                <Thing trade={p.trade} fixed size={52} />
                <View style={{ flex: 1 }}>
                  <T medium>{p.name}</T>
                  <T size={13} muted>
                    {tradeOf(p.trade).label}, {p.area}. {WHEN[p.availability]}
                  </T>
                </View>
              </Press>
              <Press onPress={() => toggleSaved(p.id)} accessibilityLabel={`Forget ${p.name}`} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
                <Heart color={C.brand} fill={C.brand} size={20} />
              </Press>
            </View>
          ))}
        </View>

        <View style={s.part}>
          <T size={21} accessibilityRole="header">
            Tell me about
          </T>
          {TELL.map((t) => (
            <View key={t.id} style={s.row}>
              <View style={{ flex: 1, paddingVertical: 9 }}>
                <T>{t.name}</T>
                <T size={13} muted>
                  {t.note}
                </T>
              </View>
              <Switch
                value={me.tell[t.id]}
                accessibilityLabel={t.name}
                trackColor={{ true: C.brand, false: "#c7cede" }}
                thumbColor={C.white}
                {...(Platform.OS === "web" && { activeThumbColor: C.white })}
                onValueChange={(on) => {
                  tick();
                  setMe({ tell: { ...me.tell, [t.id]: on } });
                }}
              />
            </View>
          ))}
          <View style={s.row}>
            <View style={{ flex: 1, paddingVertical: 9 }}>
              <T>Sounds</T>
              <T size={13} muted>
                For offers and messages inside the app
              </T>
            </View>
            <Switch
              value={me.sounds}
              accessibilityLabel="Sounds"
              trackColor={{ true: C.brand, false: "#c7cede" }}
              thumbColor={C.white}
              {...(Platform.OS === "web" && { activeThumbColor: C.white })}
              onValueChange={(sounds) => {
                setMe({ sounds });
                if (sounds) chime("offer");
              }}
            />
          </View>
          <T size={13} muted style={{ marginTop: 6 }}>
            Your choices are kept. Alerts start when the app is connected.
          </T>
        </View>
        {user && (
          <Press
            accessibilityLabel="Log out"
            onPress={() => {
              endCall();
              void signOut();
            }}
            style={{ marginHorizontal: 20, marginTop: 28, minHeight: 48, flexDirection: "row", gap: 9, alignItems: "center", justifyContent: "center", borderRadius: 99, backgroundColor: C.red }}
          >
            <LogOut color={C.white} size={18} strokeWidth={2.1} />
            <T medium color={C.white}>
              Log out
            </T>
          </Press>
        )}
      </ScrollView>
      <Choose open={choosing === "hall"} title="Where in Lagos?" all={PLACE_OPTIONS} on={me.hall} onPick={(hall) => setMe({ hall })} onClose={() => setChoosing(null)} />
    </>
  );
}

const s = StyleSheet.create({ part: { paddingHorizontal: 20, paddingTop: 28 }, row: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 14, borderBottomWidth: 1, borderBottomColor: C.line } });
