import { router, useIsFocused } from "expo-router";
import { isFixed } from "@/lib/shop";
import { Phone, Search } from "lucide-react-native";
import { useState } from "react";
import { ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { startCall } from "@/lib/call";
import { firstName } from "@/lib/jobs";
import { doingWords, isOnline, stepOf, useLive } from "@/lib/live";
import { useThreads } from "@/lib/news";
import { saidOf, stateOf, sumOf, whoOf } from "@/lib/thread";
import { naira } from "@/lib/words";
import { useBar } from "@/parts/bar";
import { Ledge, onLedge, Who } from "@/parts/room";
import { Dots, Ticks } from "@/parts/typing";
import { C, FONT } from "@/theme";
import { Count, Face, Pills, Press, T, Thing } from "@/ui";

/** Everyone you're talking to, with the job being worked on as a card on top. */
export default function Messages() {
  const all = useThreads(true);
  const lives = useLive();
  const here = useIsFocused();
  const { top } = useSafeAreaInsets();
  const space = useBar();
  const [q, setQ] = useState("");
  const [only, setOnly] = useState<"All" | "New" | "Done">("All");
  const fresh = all.reduce((n, t) => n + t.fresh, 0);
  const typed = q.trim().toLowerCase();
  const list = all.filter((t) => (only === "All" || (only === "New" ? t.fresh > 0 : t.job?.stage === "released" || (!!t.bench && isFixed(t.bench)))) && [t.person, t.about, ...t.messages.map((m) => m.text ?? "")].join(" ").toLowerCase().includes(typed));
  const now = typed || only !== "All" ? undefined : all.find((t) => (t.job?.stage ?? t.bench?.stage) === "working");
  return (
    <View style={{ flex: 1, backgroundColor: C.white, paddingTop: top + 12 }}>
      <View style={{ paddingHorizontal: 16, gap: 12, paddingBottom: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <T size={27} accessibilityRole="header">
            Messages
          </T>
          <Who />
        </View>
        <View>
          <Search color={C.ink} size={18} style={{ position: "absolute", zIndex: 1, top: 14, left: 14 }} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search people or jobs" placeholderTextColor={C.muted} accessibilityLabel="Search messages" returnKeyType="search" clearButtonMode="while-editing" style={{ height: 46, paddingLeft: 42, paddingRight: 14, borderRadius: 12, backgroundColor: "#eceff6", fontFamily: FONT.normal, fontSize: 16, color: C.ink }} />
        </View>
        <Pills all={["All", "New", "Done"] as const} on={only} onPick={setOnly} words={(k) => (k === "New" && fresh ? `New ${fresh}` : k)} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingBottom: space }}>
        {now && (
          <Press sink={0.985} accessibilityLabel={`${now.about}, ${stateOf(now)}. Open the chat`} onPress={() => router.push(`/chat/${now.id}`)} style={{ marginHorizontal: 12, marginTop: 4, marginBottom: 12, borderRadius: 20, overflow: "hidden", backgroundColor: C.brand }}>
            <Ledge height={156} from={0.64} shop={!now.job}>
              <View style={{ position: "absolute", right: 4, top: onLedge(156, 158) }}>
                <Thing trade={now.trade} what={now.about} fixed={now.fixed} size={158} live={here} />
              </View>
              <View style={[{ width: "56%", padding: 16 }, !now.job && { width: "52%", margin: 10, padding: 10, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.88)" }]}>
                <T size={21}>{now.job ? `Back ${now.job.due}` : `Due ${now.bench!.due}`}</T>
                <T size={14} style={{ marginTop: 2 }}>
                  {now.job ? `${firstName(now.job)} is fixing your ${now.about}` : `${now.about} for ${now.person}`}
                </T>
              </View>
            </Ledge>
            <View style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 13 }}>
              <View style={{ height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.32)" }}>
                <View style={{ width: "50%", height: 4, borderRadius: 2, backgroundColor: C.white }} />
                {([0, 50, 100] as const).map((x) => (
                  <View key={x} style={{ position: "absolute", top: x === 50 ? -6 : -3, left: `${x}%`, marginLeft: x === 0 ? 0 : x === 50 ? -8 : -10, width: x === 50 ? 16 : 10, height: x === 50 ? 16 : 10, borderRadius: 8, backgroundColor: x === 100 ? "#8ea4f5" : C.white, borderWidth: x === 50 ? 4 : 0, borderColor: C.ink }} />
                ))}
              </View>
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 11 }}>
                {["Paid in", stateOf(now), now.job ? "Your check" : "Their check"].map((w, i) => (
                  <T key={w} size={13} medium={i === 1} color={C.white}>
                    {w}
                  </T>
                ))}
              </View>
            </View>
          </Press>
        )}
        {list.map((t) => {
          const m = t.messages.at(-1)!;
          const live = lives[t.id];
          const day = m.at === "Now" ? "Now" : t.messages.findLast((x) => x.day)?.day;
          return (
            <View key={t.id} style={{ flexDirection: "row", alignItems: "center", paddingLeft: 16, paddingRight: 14 }}>
              <Press sink={0.98} onPress={() => router.push(`/chat/${t.id}`)} accessibilityLabel={`${t.person}, ${t.about}. ${saidOf(t, m)}${t.fresh ? `. ${t.fresh} new` : ""}`} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 13, paddingVertical: 12 }}>
                <View>
                  <View style={{ width: 58, height: 58, borderRadius: 18, overflow: "hidden", backgroundColor: C.wall, alignItems: "center", justifyContent: "flex-end" }}>
                    <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 14, backgroundColor: "#d4a070" }} />
                    <Thing trade={t.trade} what={t.about} fixed={t.fixed} size={56} />
                  </View>
                  <View style={{ position: "absolute", right: -7, bottom: -5, padding: 2, borderRadius: 15, backgroundColor: C.white }}>
                    <Face name={t.person} size={23} color={C.brand} />
                    {isOnline(live, t.id) && <View accessibilityLabel="Online" style={{ position: "absolute", right: -1, bottom: -1, width: 11, height: 11, borderRadius: 6, borderWidth: 2, borderColor: C.white, backgroundColor: C.ink }} />}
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
                  {live?.doing ? (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <T color={C.brand}>{doingWords(live.doing)}</T>
                      <Dots size={4.5} color={C.brand} />
                    </View>
                  ) : (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                      {m.from === "you" && !m.call && <Ticks step={stepOf(live, t.messages, t.messages.length - 1)} size={16} />}
                      <T numberOfLines={1} muted={!t.fresh} style={{ flex: 1 }}>
                        {saidOf(t, m)}
                      </T>
                    </View>
                  )}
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
