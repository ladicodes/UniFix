import { router } from "expo-router";
import { Check, MessageCircle, Phone, Star, Trash2, TriangleAlert } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { expectCall, startCall, type Who } from "@/lib/call";
import { tradeOf, type TradeSlug } from "@/lib/campus";
import { firstName, nextUp, totalOf, updateJob, type Job, type Stage } from "@/lib/jobs";
import { forget, useOffers } from "@/lib/offers";
import { takeDown, type Request } from "@/lib/requests";
import { finishJob, isFixed, setStage, type ShopJob, type ShopStage } from "@/lib/shop";
import { awaitAnswer, stopAnswer } from "@/lib/live";
import { chime } from "@/lib/sound";
import { kindOf, linesOf } from "@/lib/kinds";
import { naira } from "@/lib/words";
import { Lines } from "@/parts/quote";
import { printReceipt } from "@/parts/receipt";
import { Slide } from "@/parts/slide";
import { toast } from "@/parts/toast";
import { C } from "@/theme";
import { Button, Face, Press, SmallButton, T, thud, tick } from "@/ui";

const AT: Record<Stage, number> = { quoted: 0, working: 2, finished: 3, reported: 3, released: 5 };
const SHOP_AT: Record<ShopStage, number> = { agreed: 1, working: 2, checking: 3, paid: 5 };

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

export const Checklist = ({ what, trade, title, ticked, onTick }: { what: string; trade: TradeSlug; title: string; ticked: string[]; onTick: (t: string[]) => void }) => (
  <View>
    <T medium>{title}</T>
    {kindOf(what, trade).tests.map((t) => {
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
    // So there's something to answer: whoever you picked rings once, when they've been paid in.
    if (next === "working" && job.chosen) expectCall({ id: job.id, side: "job", person: job.person, about: job.what, trade: job.trade, fixed: false }, 12_000);
    printReceipt(job, next === "released" ? "out" : "in");
  };
  const left = kindOf(job.what, job.trade).tests.length - ticked.length;
  const said = job.messages.findLast((m) => m.from === "them" && m.text);
  const line = {
    quoted: `${job.record}.`,
    working: `When ${name} is done, mark it here. They’re paid once you’ve checked it.`,
    finished: "Try it before you pay. Report a problem and the money stays held.",
    reported: "Your money stays held until it’s settled.",
    released: `${name} gets ${total} today.`,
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
          <Checklist what={job.what} trade={job.trade} title="Try these first" ticked={ticked} onTick={setTicked} />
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
          <Lines lines={linesOf(job.what, job.trade, job.parts, job.labour)} />
          <View style={{ gap: 9 }}>
            <Slide warn={`${total} goes in the vault. ${name} can’t take it until you say it’s done.`} onDone={() => to("working")}>{`Slide to pay in ${total}`}</Slide>
            <T size={13} muted style={{ textAlign: "center" }}>
              It goes in the vault. {name} can’t take it until you say it’s done.
            </T>
          </View>
        </>
      )}
      {stage === "working" && (
        <Button
          onPress={() => {
            thud();
            onAct();
            // The demo stands still on a Thursday at 09:20, so 72 hours from now is always this.
            updateJob(job.id, () => ({ stage: "finished", marked: true, gone: 0, paysOn: "Sunday at 09:20", times: { ...times, done: "Just now" } }));
            toast(`Marked as completed. Try it, then pay ${name}.`);
          }}
        >
          Mark as completed
        </Button>
      )}
      {stage === "released" && <Rate name={name} stars={job.stars} onRate={(stars) => updateJob(job.id, () => ({ stars }))} />}
      {stage !== "finished" && stage !== "released" && said && <Quoted text={said.text!} who={job.person} at={said.at} />}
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

/** How it went, once they're paid. */
const Rate = ({ name, stars, onRate }: { name: string; stars?: number; onRate: (n: number) => void }) => (
  <View style={{ padding: 16, gap: 8, borderRadius: 15, backgroundColor: C.ground, alignItems: "center" }}>
    <T medium accessibilityLiveRegion="polite">
      {stars ? `You gave ${name} ${stars} ${stars === 1 ? "star" : "stars"}` : `How was ${name}?`}
    </T>
    <View accessibilityRole="radiogroup" style={{ flexDirection: "row" }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Press
          key={n}
          sink={0.85}
          accessibilityRole="radio"
          accessibilityState={{ checked: n === stars }}
          accessibilityLabel={`${n} ${n === 1 ? "star" : "stars"}`}
          onPress={() => {
            tick();
            onRate(n);
            toast("Thanks. That helps the next person choose.");
          }}
          style={{ width: 46, height: 46, alignItems: "center", justifyContent: "center" }}
        >
          <Star size={29} strokeWidth={1.6} color={n <= (stars ?? 0) ? C.brand : "#9aa4bd"} fill={n <= (stars ?? 0) ? C.brand : "transparent"} />
        </Press>
      ))}
    </View>
  </View>
);

/** A job you've posted, and who has answered so far. */
export function RequestTag({ request: r }: { request: Request }) {
  const bids = useOffers().bids[r.id] ?? [];
  const low = Math.min(...bids.map((b) => b.price));
  return (
    <Animated.View entering={FadeIn.duration(260)} style={{ gap: 18 }}>
      <Head
        over={`${tradeOf(r.trade).label}, ${r.spot}. ${r.when}`}
        money={r.estimate ? naira(r.estimate) : undefined}
        title={r.what}
        text={r.to && bids.length ? `${r.to.name.split(" ")[0]} can do it for ${naira(low)}.` : bids.length ? `${bids.length} ${bids.length === 1 ? "offer" : "offers"}, from ${naira(low)}.${r.paused ? " Paused." : ""}` : r.paused ? "Paused. Nobody new can answer." : r.to ? `Waiting for ${r.to.name.split(" ")[0]} to send a price.` : `Asking ${tradeOf(r.trade).people} near you.`}
      />
      {bids.length > 0 && (
        <View aria-hidden style={{ flexDirection: "row" }}>
          {bids.slice(0, 6).map((b, i) => (
            <View key={b.id} style={{ marginLeft: i ? -10 : 0, borderRadius: 23, borderWidth: 3, borderColor: C.white }}>
              <Face name={b.pro.name} size={40} color={i % 2 ? C.btn : C.brand} />
            </View>
          ))}
        </View>
      )}
      <View style={{ gap: 4 }}>
        <Button kind="blue" onPress={() => router.push(`/offers/${r.id}`)}>
          {r.to ? (bids.length ? "See the price" : "See what you sent") : bids.length ? "See offers" : "Watch for offers"}
        </Button>
        <SmallButton
          danger
          icon={<Trash2 color={C.red} size={15} />}
          style={{ alignSelf: "center", marginTop: 8 }}
          onPress={() => {
            takeDown(r.id);
            forget(r.id);
            toast("Job taken down.");
          }}
        >
          Take it down
        </SmallButton>
      </View>
    </Animated.View>
  );
}

/** What hangs under the empty space at the end of the counter. */
export const NextTag = ({ empty }: { empty: boolean }) => (
  <Animated.View entering={FadeIn.duration(260)} style={{ gap: 18 }}>
    <Head over="Room for one more" title={empty ? "What’s broken?" : "Something else broken?"} text="Say what’s wrong and name your price. Technicians nearby answer, and you pick one." />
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
    if (ticked.length < kindOf(job.what, job.trade).tests.length) return setShort(true);
    thud();
    awaitAnswer(job.id, job.messages.length, 10_000, { title: `${customer} is happy`, body: `${naira(job.price)} is yours.` });
    finishJob(job.id, `It’s done. I tested it: ${ticked.map((t) => t.toLowerCase()).join(", ")}.`, (j) => {
      chime("good");
      toast(`${j.customer} is happy. ${naira(j.price)} is yours.`);
    });
    toast(`${customer} has been told. They’ll try it now.`);
  };
  const gone = job.id === "redmi" ? 19 : 0;
  return (
    <Animated.View entering={FadeIn.duration(260)} style={{ gap: 20 }}>
      <Head
        over={`${job.what}, for ${customer}`}
        money={naira(job.price)}
        title={stage === "agreed" ? `${customer} has paid in. You can start.` : stage === "working" ? /no rush/i.test(job.due) ? "Finish it when you can." : /^(today|tomorrow|this week)/i.test(job.due) ? `Finish it ${job.due.toLowerCase()}.` : `Finish it by ${job.due}.` : stage === "paid" ? `You’re paid, ${naira(job.price)}.` : `${customer} is checking your work.`}
        text={stage === "paid" ? `${customer} tried it and said it’s good.` : stage === "checking" ? `If ${customer} says nothing, you’re paid on ${job.paysOn}.` : job.fault}
      />
      {stage === "working" && (
        <Checklist
          what={job.what}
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
        <Button
          kind="second"
          onPress={() => {
            stopAnswer(job.id);
            to("working");
          }}
        >
          It isn’t done yet
        </Button>
      )}
      <Reach name={customer} who={{ id: job.id, side: "bench", person: customer, about: job.what, trade: job.trade, fixed: isFixed(job) }} />
      <Track
        at={SHOP_AT[stage]}
        steps={[
          ["You agreed a price"],
          [`${customer} paid in`],
          [isFixed(job) ? "You fixed it" : "You fix it", isFixed(job) ? undefined : `Due ${job.due}`],
          [stage === "paid" ? `${customer} checked it` : `${customer} checks it`, stage === "paid" ? undefined : "72 hours"],
          ["You’re paid", stage === "paid" ? "Just now" : /^three/.test(job.paysOn) ? "3 days after" : `By ${job.paysOn.split(" at ")[0]}`],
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
