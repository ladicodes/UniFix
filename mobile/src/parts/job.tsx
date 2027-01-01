import { router } from "expo-router";
import { Check, MessageCircle, Phone, TriangleAlert } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { startCall, type Who } from "@/lib/call";
import { tradeOf, type TradeSlug } from "@/lib/campus";
import { firstName, nextUp, totalOf, updateJob, type Job, type Stage } from "@/lib/jobs";
import { takeDown, type Request } from "@/lib/requests";
import { say, setStage, type ShopJob, type ShopStage } from "@/lib/shop";
import { naira, testsFor } from "@/lib/words";
import { printReceipt } from "@/parts/receipt";
import { Slide } from "@/parts/slide";
import { C } from "@/theme";
import { Button, Press, T, TextLink, thud, tick } from "@/ui";

const AT: Record<Stage, number> = { quoted: 0, working: 2, finished: 3, reported: 3, released: 5 };
const SHOP_AT: Record<ShopStage, number> = { agreed: 1, working: 2, checking: 3 };

/** Where a job has got to, down a line, with the times it has so far. */
const Track = ({ steps, at }: { steps: [name: string, when?: string][]; at: number }) => (
  <View>
    {steps.map(([name, when], i) => (
      <View key={name} accessible accessibilityLabel={`${name}${when ? `, ${when}` : ""}${i < at ? ", done" : i === at ? ", now" : ""}`} style={{ flexDirection: "row", gap: 13, minHeight: i === steps.length - 1 ? 24 : 40 }}>
        <View style={{ width: 18, alignItems: "center" }}>
          {i < steps.length - 1 && <View style={{ position: "absolute", top: 12, bottom: -12, width: 2, backgroundColor: i < at ? C.brand : C.line }} />}
          <View style={[s.stop, i < at && { backgroundColor: C.brand, borderColor: C.brand }, i === at && { borderColor: C.brand, borderWidth: 5 }]}>{i < at && <Check color={C.white} size={11} strokeWidth={3.5} />}</View>
        </View>
        <T medium={i === at} muted={i > at} style={{ flex: 1 }}>
          {name}
        </T>
        {when && (
          <T size={13} muted style={{ marginTop: 1 }}>
            {when}
          </T>
        )}
      </View>
    ))}
  </View>
);

/** What the tag says first: the thing and its price, then what happens next. */
const Head = ({ over, money, title, text }: { over: string; money?: string; title: string; text: string }) => (
  <View>
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 14 }}>
      <T muted style={{ flex: 1 }}>
        {over}
      </T>
      {money && <T medium>{money}</T>}
    </View>
    <T size={24} accessibilityRole="header" accessibilityLiveRegion="polite" style={{ marginTop: 8 }}>
      {title}
    </T>
    <T muted style={{ marginTop: 5 }}>
      {text}
    </T>
  </View>
);

/** The ways to reach someone, side by side. */
const Reach = ({ name, who, wrong }: { name: string; who: Who; wrong?: { words: string; onPress: () => void } }) => (
  <View style={{ flexDirection: "row", gap: 8 }}>
    {[
      { Icon: MessageCircle, words: "Message", label: `Message ${name}`, onPress: () => router.push(`/chat/${who.id}`) },
      { Icon: Phone, words: "Call", label: `Call ${name}`, onPress: () => startCall(who, false) },
      ...(wrong ? [{ Icon: TriangleAlert, words: wrong.words, label: wrong.words, onPress: wrong.onPress }] : []),
    ].map(({ Icon, words, label, onPress }) => (
      <Press key={label} accessibilityLabel={label} onPress={onPress} style={s.reach}>
        <Icon color={C.ink} size={19} strokeWidth={1.8} />
        <T size={13} maxFontSizeMultiplier={1.2} numberOfLines={1}>
          {words}
        </T>
      </Press>
    ))}
  </View>
);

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

/** A customer's job, with the one thing to do next. */
export function JobTag({ job, onAct }: { job: Job; onAct: () => void }) {
  const [ticked, setTicked] = useState<string[]>([]);
  const { stage, times } = job;
  const name = firstName(job)!;
  const total = naira(totalOf(job));
  const to = (next: Stage) => {
    thud();
    onAct();
    updateJob(job.id, () => ({ stage: next }));
    printReceipt(job, next === "released" ? "out" : "in");
  };
  const left = testsFor(job.trade).length - ticked.length;
  const said = job.messages.findLast((m) => m.from === "them" && m.text);
  const line = {
    quoted: `${job.record}.`,
    working: "When it’s done you get 72 hours to check it.",
    finished: "Try it before you pay. Report a problem and the money stays held.",
    reported: "Your money stays held until it’s settled.",
    released: "Thanks for checking it. They’ll get your money today.",
  }[stage];
  const wrong =
    stage === "finished" || stage === "working"
      ? { words: "Report", onPress: () => (onAct(), updateJob(job.id, (j) => ({ stage: "reported", before: j.stage }))) }
      : stage === "reported"
        ? { words: "It’s sorted", onPress: () => (onAct(), updateJob(job.id, (j) => ({ stage: j.before ?? "working", before: undefined }))) }
        : undefined;
  return (
    <Animated.View entering={FadeIn.duration(260)} style={{ gap: 20 }}>
      <Head over={job.what} money={total} title={nextUp(job)} text={line} />
      {stage === "finished" && (
        <>
          <Checklist trade={job.trade} title="Try these first" ticked={ticked} onTick={setTicked} />
          <View style={{ gap: 9 }}>
            <Slide warn={`${name} gets ${total}. You can’t take it back after this.`} onDone={() => to("released")}>{`Slide to pay ${name}`}</Slide>
            <T size={13} muted style={{ textAlign: "center" }}>
              {left ? `${left === 1 ? "1 thing" : `${left} things`} left to try. ` : ""}You can’t take it back after this.
            </T>
          </View>
        </>
      )}
      {stage === "quoted" && (
        <>
          <Split parts={job.parts} labour={job.labour} />
          <View style={{ gap: 9 }}>
            <Slide warn={`${total} goes in the box. ${name} can’t take it until you say it’s done.`} onDone={() => to("working")}>{`Slide to pay in ${total}`}</Slide>
            <T size={13} muted style={{ textAlign: "center" }}>
              It goes in the box. {name} can’t take it until you say it’s done.
            </T>
          </View>
        </>
      )}
      {stage !== "finished" && said && <Quoted text={said.text!} who={job.person} at={said.at} />}
      <Reach name={name} who={{ id: job.id, side: "job", person: job.person, about: job.what, trade: job.trade, fixed: stage === "finished" }} wrong={wrong} />
      {stage === "finished" && (
        <Countdown gone={job.gone ?? 0}>
          <T>
            <T medium>{72 - (job.gone ?? 0)} hours left.</T>
            <T muted> Say nothing, and {name} is paid on {job.paysOn}.</T>
          </T>
        </Countdown>
      )}
      <Track
        at={AT[stage]}
        steps={[
          [`${name} sent a price`],
          ["You paid in", AT[stage] > 1 ? times.paid : undefined],
          [AT[stage] > 2 ? `${name} fixed it` : `${name} fixes it`, AT[stage] > 2 ? times.done : `Due ${job.due}`],
          ["You check it", AT[stage] === 3 ? "72 hours" : undefined],
          [`${name} is paid`],
        ]}
      />
    </Animated.View>
  );
}

/** What the price is made of. */
const Split = ({ parts, labour }: { parts: number; labour: number }) => (
  <View style={{ flexDirection: "row", gap: 3 }}>
    {(
      [
        ["Parts", parts, C.ink],
        ["Work", labour, C.brand],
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
);

const Quoted = ({ text, who, at }: { text: string; who: string; at: string }) => (
  <View>
    <View style={s.said}>
      <T>{text}</T>
    </View>
    <T size={13} muted style={{ marginTop: 5 }}>
      {who}, {at}
    </T>
  </View>
);

export const RequestTag = ({ request: r }: { request: Request }) => (
  <Animated.View entering={FadeIn.duration(260)} style={{ gap: 6 }}>
    <Head over={`${tradeOf(r.trade).label}, ${r.spot}. ${r.when}`} title={r.what} text="Waiting for prices. They’ll arrive here, and you pick one." />
    <TextLink onPress={() => takeDown(r.id)}>Take it down</TextLink>
  </Animated.View>
);

/** What hangs under the empty space at the end of the counter. */
export const NextTag = ({ empty }: { empty: boolean }) => (
  <Animated.View entering={FadeIn.duration(260)} style={{ gap: 18 }}>
    <Head over="Room for one more" title={empty ? "What’s broken?" : "Something else broken?"} text="Say what’s wrong and take a photo. People nearby send you a price, and posting is free." />
    <Button kind="blue" onPress={() => router.push("/post")}>
      Post a job
    </Button>
  </Animated.View>
);

/** A repairer's job on the bench. */
export function BenchTag({ job }: { job: ShopJob }) {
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
    <Animated.View entering={FadeIn.duration(260)} style={{ gap: 20 }}>
      <Head
        over={`${job.what}, for ${customer}`}
        money={naira(job.price)}
        title={stage === "agreed" ? `${customer} has paid in. You can start.` : stage === "working" ? `Finish it by ${job.due}.` : `${customer} is checking your work.`}
        text={stage === "checking" ? `If ${customer} says nothing, you’re paid on ${job.paysOn}.` : job.fault}
      />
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
      {stage === "checking" && (
        <Countdown gone={gone}>
          <T>
            <T medium>{72 - gone} hours left to check.</T>
            <T muted> Then {naira(job.price)} is yours.</T>
          </T>
        </Countdown>
      )}
      {short && <T accessibilityLiveRegion="assertive">Tick what you’ve tested first. {customer} sees this list.</T>}
      {stage === "agreed" && <Button onPress={() => to("working")}>Start the job</Button>}
      {stage === "working" && <Button onPress={done}>It’s done</Button>}
      {stage === "checking" && (
        <Button kind="second" onPress={() => to("working")}>
          It isn’t done yet
        </Button>
      )}
      <Reach name={customer} who={{ id: job.id, side: "bench", person: customer, about: job.what, trade: job.trade, fixed: stage === "checking" }} />
      <Track
        at={SHOP_AT[stage]}
        steps={[
          ["You agreed a price"],
          [`${customer} paid in`],
          [stage === "checking" ? "You fixed it" : "You fix it", stage === "checking" ? undefined : `Due ${job.due}`],
          [`${customer} checks it`, "72 hours"],
          ["You’re paid", `By ${job.paysOn.split(" at ")[0]}`],
        ]}
      />
    </Animated.View>
  );
}

const s = StyleSheet.create({
  stop: { width: 18, height: 18, marginTop: 2, borderRadius: 9, borderWidth: 2, borderColor: "#c3cbdd", backgroundColor: C.white, alignItems: "center", justifyContent: "center" },
  reach: { flex: 1, height: 58, gap: 3, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: C.ground },
  check: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 46, borderBottomWidth: 1, borderBottomColor: C.line },
  box: { width: 23, height: 23, borderRadius: 7, borderWidth: 1.5, borderColor: "#aeb8d0", alignItems: "center", justifyContent: "center" },
  said: { alignSelf: "flex-start", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, borderBottomLeftRadius: 5, backgroundColor: C.ground },
});
