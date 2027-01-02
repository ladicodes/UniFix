import { Redirect, router, useLocalSearchParams } from "expo-router";
import { Check, Plus, X } from "lucide-react-native";
import { useRef, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from "react-native";
import Animated, { FadeIn, LinearTransition, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { kindOf, linesOf, sumOfLines, type Line } from "@/lib/kinds";
import { sendTo } from "@/lib/price";
import { useShop, type Ask } from "@/lib/shop";
import { chime } from "@/lib/sound";
import { naira } from "@/lib/words";
import { against } from "@/parts/bid";
import { Drop, useReveal } from "@/parts/drop";
import { toast } from "@/parts/toast";
import { Top } from "@/parts/top";
import { PickWhen, whenWords, type When } from "@/parts/when";
import { C, FONT } from "@/theme";
import { Button, Press, T, Thing, thud, tick } from "@/ui";

export default function MakePrice() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ask = useShop().asks.find((a) => a.id === id);
  return ask ? <Make key={ask.id} ask={ask} /> : <Redirect href={`/chat/${id}`} />;
}

interface Row extends Line {
  key: number;
  /** You typed its name yourself. */
  own?: boolean;
}
let next = 1;
const WAYS = ["Comes to you", "Collects it and brings it back", "You bring it"];
const MOST = 9_999_999;

/** A repairer's price, line by line. What's on it comes from the thing: a laptop has hinges, a washing machine has a drain pump. */
function Make({ ask: a }: { ask: Ask }) {
  const { bottom } = useSafeAreaInsets();
  const still = useReducedMotion();
  const about = `${a.thing}: ${a.what}`;
  const kind = kindOf(about, a.trade);
  const before = a.messages.findLast((m) => m.price)?.price;
  const [rows, setRows] = useState<Row[]>(() => {
    // Filled in to start from, at what they hoped to pay. Every line can be changed.
    const sum = a.estimate ?? Math.round((a.usual[0] + a.usual[1]) / 200) * 100;
    const parts = Math.round((sum * (kind.parts.length ? 0.45 : 0.1)) / 100) * 100;
    return (before?.lines ?? linesOf(about, a.trade, parts, sum - parts)).map((l) => ({ ...l, key: next++ }));
  });
  const [when, setWhen] = useState<When>(() => ({ day: new Date(new Date().setHours(0, 0, 0, 0) + 864e5), part: "Any time" }));
  const ways = [kind.how, ...WAYS.filter((w) => !kind.how.startsWith(w))];
  const [how, setHow] = useState(before?.how ?? kind.how);
  const [off, setOff] = useState<string[]>(before ? kind.with.filter((w) => !before.with.includes(w)) : []);
  const [note, setNote] = useState(before?.note ?? "");
  const [open, setOpen] = useState(false);
  const [tried, setTried] = useState(false);
  const { scroll, reveal, goTo } = useReveal();
  const linesBox = useRef<React.ComponentRef<typeof View>>(null);
  const inputs = useRef<Record<number, React.ComponentRef<typeof TextInput> | null>>({});
  const total = sumOfLines(rows);
  const bad = (r: Row) => !r.sum || !r.name.trim();
  const more = [...new Set([...kind.parts.map(([, name]) => name), kind.part])].filter((name) => !rows.some((r) => r.name === name));
  const set = (key: number, part: Partial<Row>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...part } : r)));
  const add = (row: Omit<Row, "key">) => {
    tick();
    const made = { ...row, key: next++ };
    // Parts stay above the work.
    setRows((all) => (row.part ? [...all.filter((r) => r.part), made, ...all.filter((r) => !r.part)] : [...all, made]));
    setTimeout(() => inputs.current[made.key]?.focus(), 120);
  };
  const send = () => {
    setTried(true);
    const wrong = rows.find(bad);
    if (wrong || !rows.length) {
      thud();
      toast(!rows.length ? "Add at least one line first." : !wrong!.name.trim() ? "Say what that line is for." : `Put a price on “${wrong!.name}”, or take it off.`, true);
      if (linesBox.current) goTo(linesBox.current);
      if (wrong) setTimeout(() => inputs.current[wrong.key]?.focus(), 380);
      return;
    }
    thud();
    sendTo(a, { lines: rows.map(({ name, sum, part }) => ({ name: name.trim(), sum, part })), when: `Ready ${whenWords(when).replace(/^(Today|Tomorrow|This week)/, (w) => w.toLowerCase())}`.replace("Ready No rush", "No rush"), how, with: kind.with.filter((w) => !off.includes(w)), note: note.trim() || undefined });
    // The chat is where the answer comes.
    if (router.canGoBack()) router.back();
    router.navigate(`/chat/${a.id}`);
  };
  const diff = against(total, a.estimate);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, backgroundColor: C.ground }}>
      <Top title={`Price for ${a.customer}`} close />
      <ScrollView {...scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ padding: 14, paddingTop: 4, paddingBottom: 24, gap: 12 }}>
        <View style={[s.card, { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 }]}>
          <View style={{ flex: 1 }}>
            <T medium>{a.thing}</T>
            <T size={14} muted style={{ marginTop: 2 }}>
              {a.what}
            </T>
          </View>
          <Thing trade={a.trade} what={a.thing} size={84} />
        </View>

        <View ref={linesBox} collapsable={false} style={s.card}>
          <T medium>What it costs</T>
          <View>
            {rows.map((r, i) => (
              <Animated.View key={r.key} layout={still ? undefined : LinearTransition.duration(200)} entering={still ? undefined : FadeIn.duration(200)} style={[s.line, i > 0 && { borderTopWidth: 1, borderTopColor: C.line }]}>
                <View style={{ flex: 1 }}>
                  {r.own ? (
                    <TextInput value={r.name} onChangeText={(name) => set(r.key, { name })} maxLength={40} placeholder="What it’s for" placeholderTextColor="#8c95ad" accessibilityLabel="What this line is for" returnKeyType="done" style={{ height: 44, fontFamily: FONT.normal, fontSize: 15, color: C.ink }} />
                  ) : (
                    <T size={15}>{r.name}</T>
                  )}
                  {!r.own && (
                    <T size={12} muted>
                      {r.part ? "Part" : "Work"}
                    </T>
                  )}
                </View>
                <View style={[s.sum, tried && bad(r) && { borderColor: C.red }]}>
                  <TextInput
                    ref={(it) => void (inputs.current[r.key] = it)}
                    value={r.sum ? `₦${r.sum.toLocaleString("en-NG")}` : ""}
                    onChangeText={(t) => set(r.key, { sum: Math.min(MOST, Number(t.replace(/\D/g, ""))) })}
                    keyboardType="number-pad"
                    returnKeyType="done"
                    placeholder="₦0"
                    placeholderTextColor="#8c95ad"
                    accessibilityLabel={`Price for ${r.name || "this line"}, in naira`}
                    maxFontSizeMultiplier={1.2}
                    style={{ flex: 1, minWidth: 0, height: 42, textAlign: "right", fontFamily: FONT.medium, fontSize: 16, color: C.ink }}
                  />
                </View>
                <Press
                  onPress={() => {
                    tick();
                    setRows(rows.filter((x) => x.key !== r.key));
                  }}
                  accessibilityLabel={`Take off ${r.name || "this line"}`}
                  hitSlop={6}
                  style={{ width: 32, height: 42, marginRight: -8, alignItems: "center", justifyContent: "center" }}
                >
                  <X color={C.muted} size={17} />
                </Press>
              </Animated.View>
            ))}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7 }}>
            {more.map((name) => (
              <Press key={name} onPress={() => add({ name, sum: 0, part: true })} accessibilityLabel={`Add ${name}`} style={s.add}>
                <Plus color={C.brand} size={15} strokeWidth={2.3} />
                <T size={13}>{name}</T>
              </Press>
            ))}
            <Press onPress={() => add({ name: "", sum: 0, part: false, own: true })} accessibilityLabel="Add something else" style={s.add}>
              <Plus color={C.brand} size={15} strokeWidth={2.3} />
              <T size={13}>Something else</T>
            </Press>
          </View>
        </View>

        <View style={s.card}>
          <T medium>How it gets done</T>
          <View accessibilityRole="radiogroup" style={{ gap: 2 }}>
            {ways.map((w) => (
              <Choice key={w} round on={w === how} onPress={() => setHow(w)}>
                {w}
              </Choice>
            ))}
          </View>
          <Drop
            label="Ready"
            value={whenWords(when)}
            line="top"
            open={open}
            onOpened={reveal}
            onToggle={() => {
              Keyboard.dismiss();
              setOpen(!open);
            }}
          >
            <PickWhen on={when} onPick={setWhen} onDone={() => setOpen(false)} />
          </Drop>
        </View>

        <View style={s.card}>
          <T medium>What comes with it</T>
          <View style={{ gap: 2 }}>
            {kind.with.map((w) => (
              <Choice key={w} on={!off.includes(w)} onPress={() => setOff(off.includes(w) ? off.filter((x) => x !== w) : [...off, w])}>
                {w}
              </Choice>
            ))}
          </View>
          <TextInput value={note} onChangeText={setNote} multiline maxLength={300} placeholder={`Anything ${a.customer} should know`} placeholderTextColor="#8c95ad" accessibilityLabel="A note" style={{ minHeight: 70, padding: 14, paddingTop: 12, borderRadius: 13, backgroundColor: C.ground, fontFamily: FONT.normal, fontSize: 16, lineHeight: 23, textAlignVertical: "top", color: C.ink }} />
        </View>
      </ScrollView>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 14, paddingBottom: Math.max(bottom, 14), backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line }}>
        <View accessible accessibilityLiveRegion="polite" style={{ flex: 1 }}>
          <T size={25} numberOfLines={1}>
            {naira(total)}
          </T>
          {!!diff && (
            <T size={13} muted numberOfLines={1}>
              {total === a.estimate ? "What they hoped for" : `${diff} than they hoped`}
            </T>
          )}
        </View>
        <Button onPress={send} style={{ paddingHorizontal: 28 }}>
          Send price
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}

function Choice({ on, round, onPress, children }: { on: boolean; round?: boolean; onPress: () => void; children: string }) {
  return (
    <Press
      sink={0.99}
      accessibilityRole={round ? "radio" : "checkbox"}
      accessibilityState={{ checked: on }}
      accessibilityLabel={children}
      onPress={() => {
        tick();
        onPress();
      }}
      style={{ minHeight: 44, flexDirection: "row", alignItems: "center", gap: 11 }}
    >
      <View style={{ width: 22, height: 22, borderRadius: round ? 11 : 7, borderWidth: 1.5, borderColor: on ? C.brand : "#aab2c5", backgroundColor: on ? C.brand : C.white, alignItems: "center", justifyContent: "center" }}>{on && <Check color={C.white} size={14} strokeWidth={3} />}</View>
      <T style={{ flex: 1 }}>{children}</T>
    </Press>
  );
}

const s = StyleSheet.create({
  card: { padding: 16, gap: 11, borderRadius: 20, backgroundColor: C.white },
  line: { minHeight: 60, flexDirection: "row", alignItems: "center", gap: 9, paddingVertical: 8 },
  sum: { width: 108, flexDirection: "row", paddingHorizontal: 11, borderRadius: 12, borderWidth: 1.5, borderColor: "transparent", backgroundColor: C.ground },
  add: { minHeight: 38, flexDirection: "row", alignItems: "center", gap: 5, paddingLeft: 10, paddingRight: 13, borderRadius: 99, backgroundColor: C.tint },
});
