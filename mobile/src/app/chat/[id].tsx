import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { ArrowRight, ArrowUp, ChevronLeft, ImagePlus, Mic, Phone, ReceiptText, Video } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { startCall } from "@/lib/call";
import { markSeen } from "@/lib/desk";
import { firstName, isHeld, totalOf, updateJob, type Job, type Message } from "@/lib/jobs";
import { sumOfLines, type Price } from "@/lib/kinds";
import { doingWords, hereWords, isOnline, stepOf, useLive, write, type Step } from "@/lib/live";
import { useThreads } from "@/lib/news";
import { QUICK, stateOf, sumOf, whoOf, type Thread } from "@/lib/thread";
import { naira } from "@/lib/words";
import { C, FONT, SMALL_SHADOW } from "@/theme";
import { Quote } from "@/parts/quote";
import { printReceipt } from "@/parts/receipt";
import { Dots, Ticks, Typing } from "@/parts/typing";
import { MicKey, Recorder, Voice } from "@/parts/voice";
import { Vault } from "@/parts/vault";
import { Button, Face, Press, T, Thing, thud, tick } from "@/ui";

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const thread = useThreads(true).find((t) => t.id === id);
  return thread ? <Talk thread={thread} /> : <Redirect href="/messages" />;
}

function Talk({ thread: t }: { thread: Thread }) {
  const { top, bottom } = useSafeAreaInsets();
  const [draft, setDraft] = useState("");
  const [talking, setTalking] = useState(false);
  const box = useRef<React.ComponentRef<typeof TextInput>>(null);
  const log = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const name = t.person.split(" ")[0]!;
  const count = t.messages.length;
  useEffect(() => void markSeen(t.id, count), [t.id, count]);
  const live = useLive()[t.id];
  const spot = (t.ask ?? t.bench)?.spot;
  const text = draft.trim();
  const say = () => {
    if (!text) return;
    tick();
    write(t, { from: "you", at: "Now", text });
    setDraft("");
  };
  const picture = async () => {
    const got = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7 });
    if (!got.canceled) write(t, { from: "you", at: "Now", photo: got.assets[0]!.uri });
  };
  const quick = QUICK[t.job ? t.job.stage : t.ask ? "ask" : t.bench!.stage === "working" ? "bench" : t.bench!.stage];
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
            {live?.doing ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <T size={13} color={C.brand} numberOfLines={1}>
                  {doingWords(live.doing)}
                </T>
                <Dots size={4} color={C.brand} />
              </View>
            ) : (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                {isOnline(live, t.id) && <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.brand }} />}
                <T size={13} muted numberOfLines={1} style={{ flexShrink: 1 }}>
                  {hereWords(live, t.id)}
                  {spot ? `, ${spot}` : ""}
                </T>
              </View>
            )}
          </View>
          {([false, true] as const).map((video) => (
            <Press key={String(video)} onPress={() => startCall(whoOf(t), video)} accessibilityLabel={video ? `Video call ${name}` : `Call ${name}`} style={s.key}>
              {video ? <Video color={C.ink} size={19} /> : <Phone color={C.ink} size={18} />}
            </Press>
          ))}
        </View>
        <Press sink={0.99} onPress={() => router.navigate(t.ask ? { pathname: "/map", params: { who: t.id } } : { pathname: "/", params: { thing: t.id } })} accessibilityLabel={`${t.about}. ${stateOf(t)}. See the job`} style={{ flexDirection: "row", alignItems: "center", gap: 10, height: 54, paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: C.line }}>
          <Thing trade={t.trade} what={t.about} fixed={t.fixed} size={40} />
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

      <ScrollView ref={log} onContentSizeChange={() => log.current?.scrollToEnd({ animated: false })} keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 14, gap: 4 }}>
        {t.messages.map((m, i) => (
          <Said key={i} m={m} step={stepOf(live, t.messages, i)} thread={t} last={t.messages[i + 1]?.from !== m.from || t.messages[i + 1]?.at !== m.at} fresh={m.at === "Now"} onAsk={(text) => (setDraft(text), box.current?.focus())} />
        ))}
        {live?.doing && <Typing doing={live.doing} name={name} />}
      </ScrollView>

      <View style={{ paddingBottom: Math.max(bottom, 10) }}>
        {t.ask && !t.ask.messages.some((m) => m.price) && (
          <Press sink={0.985} onPress={() => router.push(`/quote/${t.id}`)} accessibilityLabel={`Make ${name} a price`} style={{ marginHorizontal: 12, marginBottom: 10, minHeight: 62, flexDirection: "row", alignItems: "center", gap: 11, paddingLeft: 14, paddingRight: 9, borderRadius: 18, backgroundColor: C.brand }}>
            <ReceiptText color={C.white} size={22} strokeWidth={1.8} />
            <View style={{ flex: 1 }}>
              <T medium color={C.white}>
                Make {name} a price
              </T>
              {!!t.ask.estimate && (
                <T size={13} color="rgba(255,255,255,0.85)">
                  They hoped for {naira(t.ask.estimate)}
                </T>
              )}
            </View>
            <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: C.white }}>
              <ArrowRight color={C.brand} size={19} />
            </View>
          </Press>
        )}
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
          {talking ? (
            <Recorder onStop={() => setTalking(false)} onSend={(note) => write(t, { from: "you", at: "Now", ...note })} />
          ) : (
            <>
              <Press onPress={() => void picture()} accessibilityLabel="Send a photo" style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
                <ImagePlus color={C.brand} size={21} />
              </Press>
              <TextInput ref={box} value={draft} onChangeText={setDraft} multiline numberOfLines={Platform.OS === "web" ? 1 : undefined} placeholder={`Message ${name}`} placeholderTextColor={C.muted} accessibilityLabel={`Message ${name}`} style={{ flex: 1, maxHeight: 110, paddingVertical: 11, fontFamily: FONT.normal, fontSize: 16, color: C.ink }} />
              {text ? (
                <Press onPress={say} accessibilityLabel="Send" style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" }}>
                  <ArrowUp color={C.white} size={20} />
                </Press>
              ) : (
                <MicKey
                  onPress={() => {
                    Keyboard.dismiss();
                    setTalking(true);
                  }}
                />
              )}
            </>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Said({ m, step, thread: t, last, fresh, onAsk }: { /** How far it has got, if it’s yours. */ step: Step; /** Puts words in the message box. */ onAsk: (text: string) => void; m: Message; thread: Thread; last: boolean; fresh: boolean }) {
  const own = m.from === "you";
  const name = t.person.split(" ")[0];
  let body: React.ReactNode;
  if (m.kind === "quote") body = t.job ? <TheirPrice job={t.job} onAsk={onAsk} /> : m.price && <YourPrice price={m.price} thread={t} last={m === t.messages.findLast((x) => x.price)} />;
  else if (m.kind) body = <Shot label={m.kind === "photo-before" ? "Before" : "After"} thing={<Thing trade={t.trade} what={t.about} fixed={m.kind === "photo-after"} size={170} />} />;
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
        {m.voice && m.sound && <Voice sound={m.sound} voice={m.voice} levels={m.levels} own={own} />}
        {m.voice && !m.sound && (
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
      <Animated.View entering={fresh ? FadeInDown.duration(260) : undefined} style={{ maxWidth: m.kind === "quote" ? 340 : "84%", width: m.kind === "quote" ? "94%" : undefined, alignSelf: own ? "flex-end" : "flex-start" }}>
        {body}
        {last && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4, alignSelf: own ? "flex-end" : "flex-start", marginTop: 3, marginBottom: 6, marginHorizontal: 4 }}>
            <T size={12} muted>
              {m.at}
            </T>
            {own && !m.call && <Ticks step={step} />}
          </View>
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

/** Their price, in the chat, until it's paid in. */
function TheirPrice({ job, onAsk }: { job: Job; onAsk: (text: string) => void }) {
  const sum = totalOf(job);
  const name = firstName(job)!;
  return (
    <Quote title={`${name}’s price`} trade={job.trade} what={job.what} price={sum} parts={job.parts} photo={job.messages.find((m) => m.from === "you" && m.photo)?.photo} when={/^when/i.test(job.due) ? "No rush" : `Ready ${job.due}`} record={job.record}>
      {job.stage === "quoted" ? (
        <>
          <Button
            onPress={() => {
              thud();
              updateJob(job.id, () => ({ stage: "working" }));
              printReceipt(job, "in");
            }}
          >{`Accept and pay ${naira(sum)}`}</Button>
          <Button kind="second" onPress={() => onAsk(`Can you do it for ${naira(Math.round((sum * 0.85) / 100) * 100)}?`)}>
            Ask for less
          </Button>
        </>
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginHorizontal: -6, paddingRight: 12, minHeight: 58, borderRadius: 14, backgroundColor: C.tint }}>
          <View style={{ width: 58, height: 58, alignItems: "center", justifyContent: "center" }}>
            <Vault held={0} size={66} open={!isHeld(job)} />
          </View>
          <T size={14} medium style={{ flex: 1 }}>
            {isHeld(job) ? "You accepted. It’s in the vault." : `You released it to ${name}.`}
          </T>
        </View>
      )}
    </Quote>
  );
}

/** The price you sent, and what has come of it. */
function YourPrice({ price, thread: t, last }: { price: Price; thread: Thread; last: boolean }) {
  const waiting = !!t.ask;
  return (
    <View style={!last && { opacity: 0.55 }}>
      <Quote title={last ? "Your price" : "Your first price"} trade={t.trade} what={t.about} price={sumOfLines(price.lines)} written={price} photo={t.messages.find((m) => m.from === "them" && m.photo)?.photo}>
        {!last ? (
          <T size={14} muted>
            You changed this one.
          </T>
        ) : waiting ? (
          <>
            <View accessibilityLiveRegion="polite" style={s.state}>
              <ActivityIndicator color={C.brand} />
              <T size={14} medium style={{ flex: 1 }}>
                Waiting for {t.person}
              </T>
            </View>
            <Button kind="second" onPress={() => router.push(`/quote/${t.id}`)}>
              Change the price
            </Button>
          </>
        ) : (
          <View accessibilityLiveRegion="polite" style={[s.state, { paddingLeft: 0, gap: 4 }]}>
            <View style={{ width: 58, height: 58, alignItems: "center", justifyContent: "center" }}>
              <Vault held={0} size={66} />
            </View>
            <T size={14} medium style={{ flex: 1 }}>
              {t.person} said yes and paid in. It’s held for you.
            </T>
          </View>
        )}
      </Quote>
    </View>
  );
}

const s = StyleSheet.create({
  state: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 11, paddingHorizontal: 14, marginHorizontal: -6, borderRadius: 14, backgroundColor: C.tint },
  key: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#eceff6", alignItems: "center", justifyContent: "center" },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 19 },
  own: { backgroundColor: C.brand },
  composer: { flexDirection: "row", alignItems: "flex-end", marginHorizontal: 12, padding: 5, borderRadius: 27, backgroundColor: C.white, boxShadow: SMALL_SHADOW },
});
