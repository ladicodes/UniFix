import { router, useLocalSearchParams } from "expo-router";
import { ArrowRight } from "lucide-react-native";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import type { TradeSlug } from "@/lib/campus";
import { isHeld, totalOf, useJobs, type Stage } from "@/lib/jobs";
import { useSide } from "@/lib/news";
import { useOffers } from "@/lib/offers";
import { useRequests } from "@/lib/requests";
import { isFixed, useShop, type Ask } from "@/lib/shop";
import { JOB_STATE, naira, SHOP_STATE, things } from "@/lib/words";
import { useBar } from "@/parts/bar";
import { BenchTag, JobTag, NextTag, RequestTag } from "@/parts/job";
import { Offer } from "@/parts/offer";
import { Ring, Room, Sign, Status, Who, type Standing } from "@/parts/room";
import { Vault } from "@/parts/vault";
import { C } from "@/theme";
import { Press, T, Thing } from "@/ui";

const ORDER: Stage[] = ["finished", "quoted", "working", "reported"];

export default function Counter() {
  return useSide() === "repairer" ? <Repairer /> : <Customer />;
}

/** What was tapped here, or what an alert pointed at, whichever came last. */
function usePicked() {
  const { thing } = useLocalSearchParams<{ thing?: string }>();
  const [tapped, setTapped] = useState<string>();
  return [thing || tapped, (id: string) => {
    setTapped(id);
    if (thing) router.setParams({ thing: "" });
  }] as const;
}

function Customer() {
  const jobs = useJobs();
  const { posted } = useRequests();
  const { bids } = useOffers();
  const [picked, pick] = usePicked();
  const space = useBar();
  const on = ORDER.flatMap((s) => jobs.filter((j) => j.stage === s));
  const todo = on.filter((j) => j.stage === "finished" || j.stage === "quoted").length;
  const held = on.filter(isHeld);
  // Something you've just paid for stays until you look at something else.
  const asked = jobs.find((j) => j.id === picked);
  const list = asked && !on.includes(asked) ? [asked, ...on] : on;
  const all: Standing[] = [
    ...list.map((j) => ({ id: j.id, trade: j.trade, what: j.what, label: `${j.what}. ${JOB_STATE[j.stage]}`, fixed: j.stage === "finished" || j.stage === "released", compare: j.stage === "finished" })),
    ...posted.map((r) => ({ id: `r${r.id}`, trade: r.trade, what: r.what, label: `${r.what}. ${bids[r.id]?.length ?? 0} offers` })),
    { id: "next", label: "Post a job" },
  ];
  const at = Math.max(0, all.findIndex((t) => t.id === picked));
  const job = list[at];
  const request = posted[at - list.length];
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
      <Room
        things={all}
        at={at}
        onAt={(i) => pick(all[i]!.id)}
        head={
          <>
            <Status>{todo ? `${things(todo)} ${todo === 1 ? "needs" : "need"} you` : list.length ? "Nothing needs you" : "Welcome"}</Status>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Ring />
              <Who />
            </View>
          </>
        }
        below={<Held title="Held until you say so" jobs={held.map((j) => ({ id: j.id, trade: j.trade, fixed: j.stage === "finished", sum: totalOf(j) }))} space={space} />}
      >
        {job ? <JobTag key={job.id + job.stage} job={job} onAct={() => pick(job.id)} /> : request ? <RequestTag key={request.id} request={request} /> : <NextTag empty={!list.length} />}
      </Room>
    </ScrollView>
  );
}

function Repairer() {
  const { open, jobs, asks } = useShop();
  const [picked, pick] = usePicked();
  const space = useBar();
  const at = Math.max(0, jobs.findIndex((j) => j.id === picked));
  const job = jobs[at]!;
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ flexGrow: 1 }}>
        <Room
          things={jobs.map((j) => ({ id: j.id, trade: j.trade, fixed: isFixed(j), label: `${j.what}. ${SHOP_STATE[j.stage]}` }))}
          at={at}
          onAt={(i) => pick(jobs[i]!.id)}
          open={open}
          head={
            <>
              <Ring />
              <Sign open={open} />
              <Who />
            </>
          }
          below={
            <>
              <View style={{ marginTop: 30 }}>
                <T size={21} color={C.white} accessibilityRole="header" style={{ paddingHorizontal: 20 }}>
                  {open ? "Broken near you" : "You’re closed"}
                </T>
                <T color="rgba(255,255,255,0.85)" style={{ paddingHorizontal: 20, marginTop: 3 }}>
                  {open ? "Take their price or send yours. If they pick you, they pay in first." : "New jobs go to other people until you turn the sign round."}
                </T>
                {open && (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" decelerationRate="fast" snapToInterval={292} contentContainerStyle={{ gap: 12, paddingHorizontal: 16, paddingTop: 20, paddingBottom: 26 }}>
                    {asks.map((a, i) => (
                      <AskNote key={a.id} ask={a} lean={[-1, 0.8, -0.6][i % 3]!} />
                    ))}
                  </ScrollView>
                )}
              </View>
              <Held title="Held for you" jobs={jobs.filter((j) => j.stage !== "paid").map((j) => ({ id: j.id, trade: j.trade, fixed: isFixed(j), sum: j.price }))} space={space} />
            </>
          }
        >
          <BenchTag key={job.id + job.stage} job={job} />
        </Room>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** What's being held, in the vault under the counter. */
function Held({ title, jobs, space }: { title: string; jobs: { id: string; trade: TradeSlug; fixed: boolean; sum: number }[]; space: number }) {
  const held = jobs.reduce((n, j) => n + j.sum, 0);
  return (
    <Press sink={0.985} accessibilityLabel={`${title}, ${naira(held)}. All your money`} onPress={() => router.navigate("/money")} style={{ marginTop: 22, paddingHorizontal: 20, paddingBottom: space + 6, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
      <View style={{ paddingBottom: 16 }}>
        <T color="rgba(255,255,255,0.85)">{title}</T>
        <T size={31} color={C.white} style={{ marginTop: 2 }}>
          {naira(held)}
        </T>
        <View style={{ alignSelf: "flex-start", marginTop: 13, minHeight: 40, flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 16, paddingRight: 12, borderRadius: 99, backgroundColor: C.white }}>
          <T size={14} medium>
            See your money
          </T>
          <ArrowRight color={C.brand} size={17} strokeWidth={2.2} />
        </View>
      </View>
      <View style={{ width: 138, height: 142, alignItems: "center", justifyContent: "flex-end", overflow: "hidden", backgroundColor: C.gap, borderRadius: 10, boxShadow: "inset 0px 8px 16px rgba(5,7,15,0.55)" }}>
        <Vault held={held} size={172} />
      </View>
    </Press>
  );
}

/** A job nobody has taken yet, on a note, and your price for it. */
const AskNote = ({ ask: a, lean }: { ask: Ask; lean: number }) => (
  <View style={{ width: 280, padding: 16, paddingTop: 22, backgroundColor: C.paper, justifyContent: "space-between", gap: 12, transform: [{ rotate: `${lean}deg` }], boxShadow: "0px 10px 18px -6px rgba(11,18,48,0.55)" }}>
    <View style={{ position: "absolute", top: -9, alignSelf: "center", width: 74, height: 20, backgroundColor: "rgba(255,217,104,0.92)" }} />
    <View style={{ flexDirection: "row", gap: 10 }}>
      <View style={{ flex: 1 }}>
        <T size={13} muted>
          {a.customer}, {a.spot}. {a.when}
        </T>
        <T style={{ fontSize: 16, marginTop: 4 }}>{a.what}</T>
        <T size={13} muted style={{ marginTop: 6 }}>
          {a.estimate ? `${a.customer} would pay ${naira(a.estimate)}. ` : ""}Usually {naira(a.usual[0])} to {naira(a.usual[1])}
        </T>
      </View>
      <Thing trade={a.trade} what={a.what} size={84} />
    </View>
    <Offer ask={a} />
  </View>
);
