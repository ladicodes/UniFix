import { router } from "expo-router";
import { Phone, Search } from "lucide-react-native";
import { useState } from "react";
import { ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { startCall } from "@/lib/call";
import { firstName } from "@/lib/jobs";
import { useThreads } from "@/lib/news";
import { saidOf, stateOf, sumOf, whoOf } from "@/lib/thread";
import { naira } from "@/lib/words";
import { C, FONT, SMALL_SHADOW } from "@/theme";
import { Count, Face, Pills, Press, T, Thing } from "@/ui";

/** Everyone you're talking to, with the job being worked on as a card on top. */
export default function Messages() {
  const all = useThreads();
  const { top } = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const [only, setOnly] = useState<"All" | "New" | "Done">("All");
  const fresh = all.reduce((n, t) => n + t.fresh, 0);
  const typed = q.trim().toLowerCase();
  const list = all.filter((t) => (only === "All" || (only === "New" ? t.fresh > 0 : t.job?.stage === "released" || t.bench?.stage === "checking")) && [t.person, t.about, ...t.messages.map((m) => m.text ?? "")].join(" ").toLowerCase().includes(typed));
  const now = typed || only !== "All" ? undefined : all.find((t) => (t.job?.stage ?? t.bench?.stage) === "working");
  return (
    <View style={{ flex: 1, backgroundColor: C.white, paddingTop: top + 12 }}>
      <View style={{ paddingHorizontal: 16, gap: 12, paddingBottom: 12 }}>
        <T size={27} accessibilityRole="header">
          Messages
        </T>
        <View>
          <Search color={C.ink} size={18} style={{ position: "absolute", zIndex: 1, top: 14, left: 14 }} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search people or jobs" placeholderTextColor={C.muted} accessibilityLabel="Search messages" returnKeyType="search" clearButtonMode="while-editing" style={{ height: 46, paddingLeft: 42, paddingRight: 14, borderRadius: 12, backgroundColor: "#eceff6", fontFamily: FONT.normal, fontSize: 16, color: C.ink }} />
        </View>
        <Pills all={["All", "New", "Done"] as const} on={only} onPick={setOnly} words={(k) => (k === "New" && fresh ? `New ${fresh}` : k)} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingBottom: 20 }}>
        {now && (
          <Press sink={0.98} accessibilityLabel={`${now.about}, ${stateOf(now)}. Open the chat`} onPress={() => router.push(`/chat/${now.id}`)} style={{ margin: 16, marginTop: 4, padding: 16, borderRadius: 18, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, boxShadow: SMALL_SHADOW }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                <T size={21}>{now.job ? `Back ${now.job.due}` : `Due ${now.bench!.due}`}</T>
                <T muted style={{ marginTop: 2 }}>
                  {now.job ? `${firstName(now.job)} is fixing your ${now.about}` : `${now.about} for ${now.person}`}
                </T>
              </View>
              <Thing trade={now.trade} fixed={now.fixed} size={96} live />
            </View>
            <View style={{ flexDirection: "row", gap: 4, marginTop: 8 }}>
              {[C.btn, C.btn, C.brand, C.line].map((c, i) => (
                <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: c }} />
              ))}
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 7 }}>
              {["Paid in", stateOf(now), "Your check"].map((w) => (
                <T key={w} size={13} muted>
                  {w}
                </T>
              ))}
            </View>
          </Press>
        )}
        {list.map((t) => {
          const m = t.messages.at(-1)!;
          const day = m.at === "Now" ? "Now" : t.messages.findLast((x) => x.day)?.day;
          return (
            <View key={t.id} style={{ flexDirection: "row", alignItems: "center", paddingLeft: 16, paddingRight: 14 }}>
              <Press sink={0.98} onPress={() => router.push(`/chat/${t.id}`)} accessibilityLabel={`${t.person}, ${t.about}. ${saidOf(t, m)}${t.fresh ? `. ${t.fresh} new` : ""}`} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 13, paddingVertical: 12 }}>
                <View>
                  <Face name={t.person} size={50} />
                  <View style={{ position: "absolute", right: -7, bottom: -3, padding: 2, borderRadius: 15, backgroundColor: C.white }}>
                    <Thing trade={t.trade} fixed={t.fixed} size={23} />
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
                    <T medium numberOfLines={1} style={{ fontSize: 16, flexShrink: 1 }}>
                      {t.person}
                    </T>
                    <T size={13} muted>
                      {day === "Today" ? m.at : day}
                    </T>
                  </View>
                  <T numberOfLines={1} muted={!t.fresh}>
                    {m.from === "you" && !m.call ? "You: " : ""}
                    {saidOf(t, m)}
                  </T>
                  <T size={13} muted numberOfLines={1}>
                    {t.about}, {naira(sumOf(t))}
                  </T>
                </View>
                <Count n={t.fresh} />
              </Press>
              <Press onPress={() => startCall(whoOf(t), false)} accessibilityLabel={`Call ${t.person}`} style={{ width: 44, height: 44, marginLeft: 10, borderRadius: 22, backgroundColor: "#eceff6", alignItems: "center", justifyContent: "center" }}>
                <Phone color={C.ink} size={18} />
              </Press>
            </View>
          );
        })}
        {list.length === 0 && (
          <T muted style={{ padding: 16 }}>
            {typed ? `Nothing matches “${q}”.` : only === "New" ? "You’ve read everything." : "Nothing finished yet."}
          </T>
        )}
      </ScrollView>
    </View>
  );
}
