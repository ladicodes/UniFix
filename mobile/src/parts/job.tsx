import { router } from "expo-router";
import { Check } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Image } from "expo-image";
import { tradeOf, type TradeSlug } from "@/lib/campus";
import { firstName, nextUp, totalOf, updateJob, type Job, type Stage } from "@/lib/jobs";
import { THINGS } from "@/lib/pictures";
import { takeDown, type Request } from "@/lib/requests";
import { say, setStage, type ShopJob, type ShopStage } from "@/lib/shop";
import { naira, testsFor } from "@/lib/words";
import { C } from "@/theme";
import { Button, Panel, Press, T, TextLink, Thing, thud, tick } from "@/ui";

const AT: Record<Stage, number> = { quoted: 0, working: 2, finished: 3, reported: 3, released: 4 };
const SHOP_AT: Record<ShopStage, number> = { agreed: 1, working: 2, checking: 3 };

/** Where a job has got to. */
export const Steps = ({ steps, at }: { steps: string[]; at: number }) => (
  <View accessible accessibilityLabel={`Step ${at + 1} of ${steps.length}: ${steps[at]}`} style={{ flexDirection: "row", marginTop: 18, gap: 4 }}>
    {steps.map((name, i) => (
      <View key={name} style={{ flex: 1 }}>
        <View style={{ height: 4, borderRadius: 2, backgroundColor: i < at ? C.ink : i === at ? C.brand : C.line }} />
        <T size={12} medium={i === at} color={i === at ? C.brand : i < at ? C.ink : C.muted} maxFontSizeMultiplier={1.1} style={{ marginTop: 6 }}>
          {name}
        </T>
      </View>
    ))}
  </View>
);

/** Where the thing stands while you read about it. */
const Stage = ({ children }: { children: React.ReactNode }) => (
  <View style={s.stage}>
    <View style={s.bench} />
    {children}
  </View>
);

/** Before and after, with a line to drag between them. */
export function Compare({ trade, what }: { trade: TradeSlug; what: string }) {
  const [w, setW] = useState(0);
  const at = useSharedValue(0.5);
  const from = useSharedValue(0.5);
  const [said, setSaid] = useState(50);
  const move = (to: number) => {
    at.value = Math.min(1, Math.max(0, to));
    setSaid(Math.round(at.value * 100));
  };
  const drag = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .onStart(() => {
      from.value = at.value;
    })
    .onUpdate((e) => {
      if (w) at.value = Math.min(1, Math.max(0, from.value + e.translationX / w));
    })
    .onEnd(() => scheduleOnRN(setSaid, Math.round(at.value * 100)));
  const cut = useAnimatedStyle(() => ({ width: at.value * w }));
  const hand = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * w }] }));
  return (
    <GestureDetector gesture={drag}>
      <View
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={`${what}, before and after`}
        accessibilityValue={{ text: `${said}% before, ${100 - said}% after` }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) => move(at.value + (e.nativeEvent.actionName === "increment" ? 0.1 : -0.1))}
        style={s.stage}
      >
        <View style={s.bench} />
        <Image source={THINGS[`${trade}-fixed`]} style={s.pair} contentFit="contain" />
        <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, left: 0, overflow: "hidden", backgroundColor: "#dfe5f3" }, cut]}>
          <View style={[s.bench, { width: w }]} />
          <Image source={THINGS[trade]} style={[s.pair, { width: w }]} contentFit="contain" />
        </Animated.View>
        <Word at={at} w={w} side="left" />
        <Word at={at} w={w} side="right" />
        <Animated.View style={[s.hand, hand]}>
          <View style={s.grip} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
function Word({ at, side }: { at: SharedValue<number>; w: number; side: "left" | "right" }) {
  const show = useAnimatedStyle(() => ({ opacity: side === "left" ? (at.value > 0.24 ? 1 : 0) : at.value < 0.76 ? 1 : 0 }));
  return (
    <Animated.View style={[s.word, { [side]: 10 }, show]}>
      <T size={12}>{side === "left" ? "Before" : "After"}</T>
    </Animated.View>
  );
}

export const Checklist = ({ trade, title, ticked, onTick }: { trade: TradeSlug; title: string; ticked: string[]; onTick: (t: string[]) => void }) => (
  <View>
    <T medium>{title}</T>
    {testsFor(trade).map((t) => {
      const on = ticked.includes(t);
      return (
        <Press
          key={t}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: on }}
          accessibilityLabel={t}
          onPress={() => {
            tick();
            onTick(on ? ticked.filter((x) => x !== t) : [...ticked, t]);
          }}
          style={s.check}
        >
          <View style={[s.box, on && { backgroundColor: C.brand, borderColor: C.brand }]}>{on && <Check color={C.white} size={14} strokeWidth={3} />}</View>
          <T style={{ flex: 1 }}>{t}</T>
        </Press>
      );
    })}
  </View>
);

/** The 72 hours you have to check, one bar for each, tall by day and short by night. */
export const Countdown = ({ gone, children }: { gone: number; children: React.ReactNode }) => (
  <View>
    {children}
    <View aria-hidden style={{ flexDirection: "row", alignItems: "flex-end", gap: 1.5, height: 62, marginTop: 10 }}>
      {Array.from({ length: 72 }, (_, h) => {
        const clock = (14 + h) % 24;
        const night = clock < 6 || clock > 18;
        const light = Math.max(0, Math.sin(((clock - 6) / 13) * Math.PI));
        return <View key={h} style={{ flex: 1, height: `${32 + 68 * light}%`, borderRadius: 2, backgroundColor: h < gone ? (night ? "#1c37b4" : C.brand) : night ? "#aab6d3" : "#cdd6ea" }} />;
      })}
    </View>
  </View>
);

const Head = ({ over, title, text }: { over: string; title: string; text: string }) => (
  <View>
    <T size={14} muted>
      {over}
    </T>
    <T size={25} accessibilityRole="header" accessibilityLiveRegion="polite" style={{ marginTop: 3 }}>
      {title}
    </T>
    <T muted style={{ marginTop: 6 }}>
      {text}
    </T>
  </View>
);

/** A customer's job, with the one thing to do next. */
export function JobPanel({ job, onAct }: { job: Job; onAct: () => void }) {
  const [sure, setSure] = useState(false);
  const [ticked, setTicked] = useState<string[]>([]);
  const name = firstName(job)!;
  const total = naira(totalOf(job));
  const to = (stage: Stage) => {
    thud();
    onAct();
    updateJob(job.id, () => ({ stage }));
  };
  const left = testsFor(job.trade).length - ticked.length;
  const said = job.messages.findLast((m) => m.from === "them" && m.text);
  const line = {
    quoted: `${job.record}.`,
    working: "When it’s done you get 72 hours to check it.",
    finished: "Try it before you pay. Report a problem and the money stays held.",
    reported: "Your money stays held until it’s settled.",
    released: "Thanks for checking it. They’ll get your money today.",
  }[job.stage];
  return (
    <Animated.View entering={FadeInDown.duration(350)}>
      <Panel style={{ gap: 18 }}>
        <View>
          <Head over={job.what} title={sure ? `Release ${total} to ${name}?` : nextUp(job)} text={sure ? `You can’t take it back after this.${left ? ` There ${left === 1 ? "is 1 thing" : `are ${left} things`} you haven’t tried.` : ""}` : line} />
          <Steps at={AT[job.stage]} steps={["Price", "Paid in", "Fixing", "Your check", `${name} paid`]} />
        </View>
        {job.stage === "finished" ? (
          <Compare trade={job.trade} what={job.what} />
        ) : (
          <Stage>
            <Thing trade={job.trade} fixed={job.stage === "released"} size={190} live />
          </Stage>
        )}
        {job.stage === "finished" && (
          <>
            <Checklist trade={job.trade} title="Try these first" ticked={ticked} onTick={setTicked} />
            <Countdown gone={job.gone ?? 0}>
              <T>
                <T medium>{72 - (job.gone ?? 0)} hours left.</T>
                <T muted> Say nothing, and {name} is paid on {job.paysOn}.</T>
              </T>
            </Countdown>
          </>
        )}
        {job.stage === "quoted" && (
          <View style={{ flexDirection: "row", gap: 3 }}>
            {(
              [
                ["Parts", job.parts, C.ink],
                ["Work", job.labour, C.brand],
              ] as const
            ).map(([k, n, color]) => (
              <View key={k} style={{ flexGrow: Math.max(n, 1200), flexBasis: 0 }}>
                <View style={{ height: 8, borderRadius: 4, backgroundColor: color }} />
                <T size={13} muted style={{ marginTop: 6 }}>
                  {k}
                </T>
                <T>{naira(n)}</T>
              </View>
            ))}
          </View>
        )}
        {job.stage !== "finished" && said && (
          <View>
            <View style={s.said}>
              <T>{said.text}</T>
            </View>
            <T size={13} muted style={{ marginTop: 5 }}>
              {job.person}, {said.at}
            </T>
          </View>
        )}
        {job.stage === "quoted" && <T muted>Pay in now and it goes in the box. {name} can see it, but can’t take it until you say it’s done.</T>}
        <View style={{ gap: 9 }}>
          {sure ? (
            <>
              <Button onPress={() => to("released")}>{`Release ${total}`}</Button>
              <Button kind="second" onPress={() => setSure(false)}>
                Not yet
              </Button>
            </>
          ) : (
            <>
              {job.stage === "finished" && <Button onPress={() => setSure(true)}>{`It’s fixed. Pay ${name}`}</Button>}
              {job.stage === "quoted" && <Button onPress={() => to("working")}>{`Accept and pay ${total}`}</Button>}
              <Button kind={job.stage === "working" || job.stage === "reported" ? "main" : "second"} onPress={() => router.push(`/chat/${job.id}`)}>{`Message ${name}`}</Button>
              {(job.stage === "finished" || job.stage === "working") && (
                <TextLink
                  style={{ alignSelf: "center" }}
                  onPress={() => {
                    onAct();
                    updateJob(job.id, (j) => ({ stage: "reported", before: j.stage }));
                  }}
                >
                  Something’s wrong
                </TextLink>
              )}
              {job.stage === "reported" && (
                <TextLink
                  style={{ alignSelf: "center" }}
                  onPress={() => {
                    onAct();
                    updateJob(job.id, (j) => ({ stage: j.before ?? "working", before: undefined }));
                  }}
                >
                  It’s sorted. Take back the report
                </TextLink>
              )}
            </>
          )}
        </View>
      </Panel>
    </Animated.View>
  );
}

export const RequestPanel = ({ request: r }: { request: Request }) => (
  <Panel>
    <Head over={`${tradeOf(r.trade).label}, ${r.spot}. ${r.when}`} title={r.what} text="Waiting for prices. They’ll arrive here, and you pick one." />
    <TextLink onPress={() => takeDown(r.id)}>Take it down</TextLink>
  </Panel>
);

/** A repairer's job on the bench. */
export function BenchPanel({ job }: { job: ShopJob }) {
  const { stage, customer } = job;
  const [ticked, setTicked] = useState<string[]>([]);
  const [short, setShort] = useState(false);
  const to = (next: ShopStage) => {
    thud();
    setStage(job.id, next);
  };
  const done = () => {
    if (ticked.length < testsFor(job.trade).length) return setShort(true);
    say(job.id, { from: "you", at: "Now", text: `It’s done. I tested it: ${ticked.map((t) => t.toLowerCase()).join(", ")}.` });
    to("checking");
  };
  const gone = job.id === "redmi" ? 19 : 0;
  return (
    <Animated.View entering={FadeInDown.duration(350)}>
      <Panel style={{ gap: 18 }}>
        <View>
          <Head
            over={`${job.what}, for ${customer} at ${job.spot}`}
            title={stage === "agreed" ? `${customer} has paid in. You can start.` : stage === "working" ? `Finish it by ${job.due}.` : `${customer} is checking your work.`}
            text={stage === "checking" ? `If ${customer} says nothing, you’re paid on ${job.paysOn}.` : job.fault}
          />
          <Steps at={SHOP_AT[stage]} steps={["Agreed", "Paid in", "You fix it", "Their check", "You’re paid"]} />
        </View>
        <Stage>
          <Thing trade={job.trade} fixed={stage === "checking"} size={190} live />
        </Stage>
        {stage === "working" && (
          <Checklist
            trade={job.trade}
            title="Before you hand it back"
            ticked={ticked}
            onTick={(t) => {
              setTicked(t);
              setShort(false);
            }}
          />
        )}
        {stage === "agreed" && (
          <View style={{ gap: 8 }}>
            {[
              ["Pick up", job.spot],
              ["Held for you", naira(job.price)],
              ["Bring it back", job.due],
            ].map(([k, v]) => (
              <View key={k} style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <T muted>{k}</T>
                <T>{v}</T>
              </View>
            ))}
          </View>
        )}
        {stage === "checking" && (
          <Countdown gone={gone}>
            <T>
              <T medium>{72 - gone} hours left to check.</T>
              <T muted> Then {naira(job.price)} is yours.</T>
            </T>
          </Countdown>
        )}
        <View style={{ gap: 9 }}>
          {short && <T accessibilityLiveRegion="assertive">Tick what you’ve tested first. {customer} sees this list.</T>}
          {stage === "agreed" && <Button onPress={() => to("working")}>Start the job</Button>}
          {stage === "working" && <Button onPress={done}>It’s done</Button>}
          {stage === "checking" && (
            <Button kind="second" onPress={() => to("working")}>
              It isn’t done yet
            </Button>
          )}
          <Button kind="second" onPress={() => router.push(`/chat/${job.id}`)}>{`Message ${customer}`}</Button>
        </View>
      </Panel>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  stage: { height: 220, borderRadius: 18, overflow: "hidden", backgroundColor: "#dfe5f3", alignItems: "center", justifyContent: "flex-end", paddingBottom: 2 },
  bench: { position: "absolute", left: 0, right: 0, bottom: 0, height: 46, backgroundColor: C.wood, borderTopWidth: 5, borderTopColor: "#8f5c3f" },
  pair: { position: "absolute", left: 0, right: 0, bottom: 2, height: 190 },
  hand: { position: "absolute", left: -1.5, top: 0, bottom: 0, width: 3, backgroundColor: C.white, alignItems: "center", justifyContent: "center" },
  grip: { width: 30, height: 30, borderRadius: 15, borderWidth: 3, borderColor: C.white, backgroundColor: C.brand, boxShadow: "0px 3px 8px rgba(11,18,48,0.35)" },
  word: { position: "absolute", top: 10, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, backgroundColor: C.white },
  check: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 46, borderBottomWidth: 1, borderBottomColor: C.line },
  box: { width: 23, height: 23, borderRadius: 7, borderWidth: 1.5, borderColor: "#aeb8d0", alignItems: "center", justifyContent: "center" },
  said: { alignSelf: "flex-start", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, borderBottomLeftRadius: 5, backgroundColor: C.ground },
});
