import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { firstName, isHeld, totalOf, useJobs, type Job, type Stage } from "@/lib/jobs";
import { useSide } from "@/lib/news";
import { useRequests } from "@/lib/requests";
import { setOpen, useShop, type Ask } from "@/lib/shop";
import { JOB_STATE, naira, SHOP_STATE, things } from "@/lib/words";
import { BenchPanel, JobPanel, RequestPanel } from "@/parts/job";
import { Wall, type OnCounter } from "@/parts/wall";
import { Offer } from "@/parts/offer";
import { Week } from "@/parts/week";
import { C } from "@/theme";
import { Button, Cash, Panel, Press, T, TextLink, Thing } from "@/ui";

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
  const [picked, pick] = usePicked();
  const on = ORDER.flatMap((s) => jobs.filter((j) => j.stage === s));
  const todo = on.filter((j) => j.stage === "finished" || j.stage === "quoted");
  const sum = (list: Job[]) => list.reduce((n, j) => n + totalOf(j), 0);
  const held = sum(on.filter(isHeld));
  const all: OnCounter[] = [
    ...on.map((j) => ({ id: j.id, trade: j.trade, title: j.what, state: JOB_STATE[j.stage], money: naira(totalOf(j)), needs: todo.includes(j), fixed: j.stage === "finished" })),
    ...posted.map((r) => ({ id: `r${r.id}`, trade: r.trade, title: r.what, state: "Waiting for prices", needs: false, fixed: false })),
  ];
  const job = jobs.find((j) => j.id === picked) ?? (posted.some((r) => `r${r.id}` === picked) ? undefined : on[0]);
  const request = job ? undefined : (posted.find((r) => `r${r.id}` === picked) ?? posted[0]);
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
      <Wall
        things={all}
        picked={job?.id ?? (request && `r${request.id}`)}
        onPick={pick}
        held={held}
        title={todo.length ? `${things(todo.length)} ${todo.length === 1 ? "needs" : "need"} you` : on.length || posted.length ? "Nothing needs you today" : "Your counter is empty"}
        text={todo.length ? todo.slice(0, 2).map((j) => (j.stage === "finished" ? `Check ${firstName(j)}’s work.` : `Answer ${firstName(j)}’s price.`)).join(" ") : on.length ? "Everyone is getting on with it." : "Post a job and it’ll stand here."}
      />
      <View style={{ gap: 12, paddingHorizontal: 12 }}>
        {job ? <JobPanel key={job.id + job.stage} job={job} onAct={() => pick(job.id)} /> : request ? <RequestPanel request={request} /> : null}
        <Held title="Held for you to release" held={held} rows={[["To pay", naira(sum(on.filter((j) => j.stage === "quoted")))], ["Paid", naira(sum(jobs.filter((j) => j.stage === "released")))]]} />
        <Button kind="blue" onPress={() => router.push("/post")}>
          Post a job
        </Button>
      </View>
    </ScrollView>
  );
}

function Repairer() {
  const { open, jobs, asks, week } = useShop();
  const [picked, pick] = usePicked();
  const job = jobs.find((j) => j.id === picked) ?? jobs[0];
  const held = jobs.reduce((n, j) => n + j.price, 0);
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
        <Wall
          open={open}
          things={jobs.map((j) => ({ id: j.id, trade: j.trade, title: j.what, state: SHOP_STATE[j.stage], money: naira(j.price), needs: j.stage === "agreed", fixed: j.stage === "checking" }))}
          picked={job?.id}
          onPick={pick}
          held={held}
          title={`${things(jobs.filter((j) => j.stage !== "checking").length)} to fix`}
          text={open ? `${asks.filter((a) => !a.offer).length} more people nearby need help.` : "You’re closed. Nobody new can ask you."}
        />
        <View style={{ gap: 12, paddingHorizontal: 12 }}>
          {job && <BenchPanel key={job.id + job.stage} job={job} />}
          <Held title="Held for you" held={held} rows={[["Paid out this week", naira(week.reduce((n, d) => n + d.paid, 0))]]}>
            <Week week={week} light />
          </Held>
          <Panel>
            <T size={21} accessibilityRole="header">
              Broken near you
            </T>
            {open ? (
              asks.map((a) => <AskRow key={a.id} ask={a} />)
            ) : (
              <>
                <T muted style={{ marginTop: 6 }}>
                  You’re closed, so new jobs go to other people.
                </T>
                <TextLink onPress={() => setOpen(true)}>Open again</TextLink>
              </>
            )}
          </Panel>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** What's being held, and the box it's in. */
const Held = ({ title, held, rows, children }: { title: string; held: number; rows: [string, string][]; children?: React.ReactNode }) => (
  <Press sink={0.985} accessibilityLabel={`${title}, ${naira(held)}. All your money`} onPress={() => router.navigate("/money")} style={{ borderRadius: 22, padding: 18, backgroundColor: C.ink, overflow: "hidden" }}>
    <View style={{ position: "absolute", right: -6, top: 0 }}>
      <Cash held={held} size={132} />
    </View>
    <T size={14} color="rgba(255,255,255,0.75)">
      {title}
    </T>
    <T size={31} color={C.white} style={{ marginTop: 2 }}>
      {naira(held)}
    </T>
    <View style={{ height: 34 }} />
    {children}
    <View style={{ flexDirection: "row", gap: 28, marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.16)" }}>
      {rows.map(([k, v]) => (
        <View key={k}>
          <T size={13} color="rgba(255,255,255,0.7)">
            {k}
          </T>
          <T color={C.white}>{v}</T>
        </View>
      ))}
    </View>
  </Press>
);

/** A job nobody has taken yet, and your price for it. */
const AskRow = ({ ask: a }: { ask: Ask }) => (
  <View style={{ paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line, gap: 10 }}>
    <View style={{ flexDirection: "row", gap: 12 }}>
      <Thing trade={a.trade} size={62} />
      <View style={{ flex: 1 }}>
        <T style={{ fontSize: 16 }}>{a.what}</T>
        <T size={13} muted style={{ marginTop: 3 }}>
          {a.customer}, {a.spot}. {a.when}. Usually {naira(a.usual[0])} to {naira(a.usual[1])}
        </T>
      </View>
    </View>
    <Offer ask={a} />
  </View>
);
