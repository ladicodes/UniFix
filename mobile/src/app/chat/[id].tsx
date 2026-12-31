import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { ArrowUp, ChevronLeft, ImagePlus, Mic, Phone, Video } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { startCall } from "@/lib/call";
import { markSeen } from "@/lib/desk";
import { firstName, isHeld, totalOf, updateJob, type Job, type Message } from "@/lib/jobs";
import { useThreads } from "@/lib/news";
import { QUICK, send, stateOf, sumOf, whoOf, type Thread } from "@/lib/thread";
import { naira } from "@/lib/words";
import { C, FONT, SMALL_SHADOW } from "@/theme";
import { Button, Cash, Face, Press, T, Thing, thud, tick } from "@/ui";

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const thread = useThreads().find((t) => t.id === id);
  return thread ? <Talk thread={thread} /> : <Redirect href="/messages" />;
}

function Talk({ thread: t }: { thread: Thread }) {
  const { top, bottom } = useSafeAreaInsets();
  const [draft, setDraft] = useState("");
  const log = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const name = t.person.split(" ")[0]!;
  const count = t.messages.length;
  useEffect(() => void markSeen(t.id, count), [t.id, count]);
  const text = draft.trim();
  const say = () => {
    if (!text) return;
    tick();
    send(t, { from: "you", at: "Now", text });
    setDraft("");
  };
  const picture = async () => {
    const got = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7 });
    if (!got.canceled) send(t, { from: "you", at: "Now", photo: got.assets[0]!.uri });
  };
  const quick = QUICK[t.job ? t.job.stage : t.bench!.stage === "working" ? "bench" : t.bench!.stage];
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, backgroundColor: C.ground }}>
      <View style={{ paddingTop: top, backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, height: 60, paddingRight: 12 }}>
          <Press onPress={() => (router.canGoBack() ? router.back() : router.replace("/messages"))} accessibilityLabel="Back" style={{ width: 40, height: 44, marginLeft: 4, alignItems: "center", justifyContent: "center" }}>
            <ChevronLeft color={C.ink} size={24} />
          </Press>
          <Face name={t.person} size={40} color={C.brand} />
          <View style={{ flex: 1 }}>
            <T medium numberOfLines={1} accessibilityRole="header" style={{ fontSize: 16 }}>
              {t.person}
            </T>
            <T size={13} muted numberOfLines={1}>
              {t.job ? t.job.record : t.bench!.spot}
            </T>
          </View>
          {([false, true] as const).map((video) => (
            <Press key={String(video)} onPress={() => startCall(whoOf(t), video)} accessibilityLabel={video ? `Video call ${name}` : `Call ${name}`} style={s.key}>
              {video ? <Video color={C.ink} size={19} /> : <Phone color={C.ink} size={18} />}
            </Press>
          ))}
        </View>
        <Press sink={0.99} onPress={() => router.navigate({ pathname: "/", params: { thing: t.id } })} accessibilityLabel={`${t.about}. ${stateOf(t)}. See the job`} style={{ flexDirection: "row", alignItems: "center", gap: 10, height: 54, paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: C.line }}>
          <Thing trade={t.trade} fixed={t.fixed} size={40} />
          <View style={{ flex: 1 }}>
            <T medium numberOfLines={1}>
              {t.about}
            </T>
            <T size={13} muted>
              {stateOf(t)}
            </T>
          </View>
          <T>{naira(sumOf(t))}</T>
        </Press>
      </View>

      <ScrollView ref={log} onContentSizeChange={() => log.current?.scrollToEnd({ animated: false })} keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 14, gap: 4 }}>
        {t.messages.map((m, i) => (
          <Said key={i} m={m} thread={t} last={t.messages[i + 1]?.from !== m.from || t.messages[i + 1]?.at !== m.at} fresh={m.at === "Now"} />
        ))}
      </ScrollView>

      <View style={{ paddingBottom: Math.max(bottom, 10) }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingHorizontal: 14, paddingBottom: 10 }}>
          {quick.map((q) => (
            <Press key={q} onPress={() => setDraft(q)} style={{ height: 38, justifyContent: "center", paddingHorizontal: 14, borderRadius: 99, backgroundColor: C.white, borderWidth: 1, borderColor: "#c4d0fb" }}>
              <T size={14} color={C.brand}>
                {q}
              </T>
            </Press>
          ))}
        </ScrollView>
        <View style={s.composer}>
          <Press onPress={() => void picture()} accessibilityLabel="Send a photo" style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
            <ImagePlus color={C.brand} size={21} />
          </Press>
          <TextInput value={draft} onChangeText={setDraft} multiline placeholder={`Message ${name}`} placeholderTextColor={C.muted} accessibilityLabel={`Message ${name}`} style={{ flex: 1, maxHeight: 110, paddingVertical: 11, fontFamily: FONT.normal, fontSize: 16, color: C.ink }} />
          <Press onPress={say} disabled={!text} accessibilityLabel="Send" style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: text ? C.brand : C.btn, alignItems: "center", justifyContent: "center" }}>
            <ArrowUp color={C.white} size={20} />
          </Press>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Said({ m, thread: t, last, fresh }: { m: Message; thread: Thread; last: boolean; fresh: boolean }) {
  const own = m.from === "you";
  const name = t.person.split(" ")[0];
  let body: React.ReactNode;
  if (m.kind === "quote") body = t.job && <Quote job={t.job} />;
  else if (m.kind) body = <Shot label={m.kind === "photo-before" ? "Before" : "After"} thing={<Thing trade={t.trade} fixed={m.kind === "photo-after"} size={170} />} />;
  else if (m.photo) body = <Image source={{ uri: m.photo }} accessibilityLabel={own ? "Your photo" : `Photo from ${name}`} style={{ width: 210, height: 210, borderRadius: 18 }} contentFit="cover" />;
  else if (m.call)
    body = (
      <Press onPress={() => startCall(whoOf(t), m.call!.video)} accessibilityLabel={`${m.call.video ? "Video" : "Voice"} call, ${m.call.length ?? "no answer"}. Call again`} style={[s.bubble, { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.white }]}>
        <View style={[s.key, { width: 38, height: 38 }]}>{m.call.video ? <Video color={C.ink} size={17} /> : <Phone color={C.ink} size={16} />}</View>
        <View>
          <T medium>{m.call.video ? "Video call" : "Voice call"}</T>
          <T size={13} muted>
            {m.call.length ?? "No answer"}. Call again
          </T>
        </View>
      </Press>
    );
  else
    body = (
      <View style={[s.bubble, own ? s.own : { backgroundColor: C.white }, last && (own ? { borderBottomRightRadius: 5 } : { borderBottomLeftRadius: 5 })]}>
        {m.voice && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 9, paddingBottom: m.text ? 6 : 0 }}>
            <Mic color={own ? C.white : C.brand} size={16} />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 2, height: 20 }}>
              {[5, 9, 14, 8, 17, 12, 20, 10, 15, 7, 18, 12, 16, 9, 13, 6, 10, 5].map((h, i) => (
                <View key={i} style={{ width: 2.5, height: h, borderRadius: 2, backgroundColor: own ? C.white : C.brand }} />
              ))}
            </View>
            <T size={13} color={own ? C.white : C.muted}>
              {m.voice}
            </T>
          </View>
        )}
        {m.text && <T color={own ? C.white : C.ink}>{m.voice ? `“${m.text}”` : m.text}</T>}
      </View>
    );
  return (
    <>
      {m.day && (
        <View style={{ alignSelf: "center", marginVertical: 10, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 99, backgroundColor: "#dde3f1" }}>
          <T size={12}>{m.day}</T>
        </View>
      )}
      <Animated.View entering={fresh ? FadeInDown.duration(260) : undefined} style={{ maxWidth: "84%", alignSelf: own ? "flex-end" : "flex-start" }}>
        {body}
        {last && (
          <T size={12} muted style={{ alignSelf: own ? "flex-end" : "flex-start", marginTop: 3, marginBottom: 6, marginHorizontal: 4 }}>
            {m.at}
          </T>
        )}
      </Animated.View>
    </>
  );
}

const Shot = ({ label, thing }: { label: string; thing: React.ReactNode }) => (
  <View accessible accessibilityLabel={`Photo, ${label.toLowerCase()}`} style={{ width: 210, height: 190, borderRadius: 18, overflow: "hidden", backgroundColor: "#dfe5f3", alignItems: "center", justifyContent: "flex-end" }}>
    <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 42, backgroundColor: C.wood }} />
    {thing}
    <View style={{ position: "absolute", top: 10, left: 10, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99, backgroundColor: C.white }}>
      <T size={12}>{label}</T>
    </View>
  </View>
);

/** The price, as a receipt in the chat. */
function Quote({ job }: { job: Job }) {
  const total = naira(totalOf(job));
  const name = firstName(job);
  return (
    <View style={{ width: 262 }}>
      <View style={s.receipt}>
        <T style={{ textAlign: "center", paddingBottom: 8 }}>{job.what}</T>
        {[
          ["Parts", naira(job.parts)],
          ["Work", naira(job.labour)],
        ].map(([k, v]) => (
          <View key={k} style={s.line}>
            <T>{k}</T>
            <T>{v}</T>
          </View>
        ))}
        <View style={s.line}>
          <T medium style={{ fontSize: 17 }}>
            Total
          </T>
          <T medium style={{ fontSize: 17 }}>
            {total}
          </T>
        </View>
        {job.stage === "quoted" && (
          <Button
            style={{ marginTop: 10 }}
            onPress={() => {
              thud();
              updateJob(job.id, () => ({ stage: "working" }));
            }}
          >{`Accept and pay ${total}`}</Button>
        )}
      </View>
      {job.stage !== "quoted" && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 8 }}>
          <Cash held={isHeld(job) ? totalOf(job) : 0} size={42} />
          <T size={14} style={{ flex: 1 }}>
            {isHeld(job) ? "You accepted. It’s in the box." : `You released it to ${name}.`}
          </T>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  key: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#eceff6", alignItems: "center", justifyContent: "center" },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 19 },
  own: { backgroundColor: C.brand },
  receipt: { padding: 16, borderRadius: 4, backgroundColor: C.paper, boxShadow: SMALL_SHADOW },
  line: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderTopWidth: 1, borderStyle: "dashed", borderColor: "#d8d0bd" },
  composer: { flexDirection: "row", alignItems: "flex-end", marginHorizontal: 12, padding: 5, borderRadius: 27, backgroundColor: C.white, boxShadow: SMALL_SHADOW },
});
