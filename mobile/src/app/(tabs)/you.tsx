import { router } from "expo-router";
import { ChevronDown, Heart } from "lucide-react-native";
import { useState } from "react";
import { Platform, ScrollView, StyleSheet, Switch, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CAMPUSES, PROS, tradeOf, WHEN, type CampusSlug } from "@/lib/campus";
import { setMe, setSide, toggleSaved, useDesk } from "@/lib/desk";
import { useSide } from "@/lib/news";
import { HALLS } from "@/lib/places";
import { signOut, useSession } from "@/lib/session";
import { naira } from "@/lib/words";
import { useBar } from "@/parts/bar";
import { Card } from "@/parts/card";
import { Choose } from "@/parts/choose";
import { C, FONT } from "@/theme";
import { Button, Press, T, Thing, tick } from "@/ui";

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
  const campus = CAMPUSES.find((c) => c.slug === me.campus)!;
  const people = PROS.filter((p) => saved.includes(p.id));
  return (
    <>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, backgroundColor: C.white, paddingBottom: space + 10 }}>
        <View style={{ position: "absolute", top: -600, left: 0, right: 0, height: 602, backgroundColor: C.brand }} />
        <View style={{ alignItems: "center", backgroundColor: C.brand, overflow: "hidden", paddingBottom: 34 }}>
          <Card blank={!user} name={user?.name ?? "Your name"} line={user?.email ?? "Sign in to put your name on it"} rows={[["Campus", campus.shortName], ["Near", me.hall]]} side={side} strap={top + 46} />
          <View style={{ alignSelf: "stretch", paddingHorizontal: 20, marginTop: 30, gap: 10 }}>
            {!user && (
              <Press onPress={() => router.push("/sign-in")} style={{ minHeight: 48, borderRadius: 99, backgroundColor: C.white, alignItems: "center", justifyContent: "center" }}>
                <T medium color={C.brand}>
                  Sign in or create an account
                </T>
              </Press>
            )}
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

        <View style={s.part}>
          <T size={21} accessibilityRole="header">
            Where to find you
          </T>
          {(
            [
              ["campus", "Campus", campus.shortName],
              ["hall", "Nearest place", me.hall],
            ] as const
          ).map(([k, name, value]) => (
            <Press key={k} sink={0.99} onPress={() => setChoosing(k)} accessibilityLabel={`${name}: ${value}. Change`} style={s.row}>
              <T muted>{name}</T>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <T medium>{value}</T>
                <ChevronDown color={C.muted} size={17} />
              </View>
            </Press>
          ))}
          <View style={s.row}>
            <T muted>Phone</T>
            <TextInput value={me.phone} onChangeText={(phone) => setMe({ phone: phone.replace(/[^\d+ ]/g, "").slice(0, 17) })} keyboardType="phone-pad" autoComplete="tel" placeholder="0803 000 0000" placeholderTextColor="#8c95ad" accessibilityLabel="Phone" style={{ flex: 1, height: 50, textAlign: "right", fontFamily: FONT.medium, fontSize: 16, color: C.ink }} />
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
                    {tradeOf(p.trade).label}, from {naira(p.startingPrice)}. {WHEN[p.availability]}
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
          <T size={13} muted style={{ marginTop: 6 }}>
            Your choices are kept. Alerts start when the app is connected.
          </T>
        </View>
        {user && (
          <Button kind="second" style={{ marginHorizontal: 20, marginTop: 28 }} onPress={() => void signOut()}>
            Sign out
          </Button>
        )}
      </ScrollView>
      <Choose open={choosing === "campus"} title="Your campus" all={CAMPUSES.map((c) => ({ id: c.slug as CampusSlug, name: c.name }))} on={me.campus} onPick={(c) => setMe({ campus: c })} onClose={() => setChoosing(null)} />
      <Choose open={choosing === "hall"} title="Nearest place" all={HALLS.map((h) => ({ id: h.name, name: h.name }))} on={me.hall} onPick={(hall) => setMe({ hall })} onClose={() => setChoosing(null)} />
    </>
  );
}

const s = StyleSheet.create({ part: { paddingHorizontal: 20, paddingTop: 28 }, row: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 14, borderBottomWidth: 1, borderBottomColor: C.line } });
