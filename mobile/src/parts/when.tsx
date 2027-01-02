import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { C } from "@/theme";
import { Button, Press, T, tick } from "@/ui";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
/** Parts of a day, and the hour each is over. */
const PARTS = [
  { id: "Any time", over: 24 },
  { id: "Morning", over: 12 },
  { id: "Afternoon", over: 17 },
  { id: "Evening", over: 21 },
] as const;
type Part = (typeof PARTS)[number]["id"];
const LOOSE = ["This week", "No rush"] as const;
/** How far ahead you can ask for, in days. */
const AHEAD = 60;

/** A day and a part of it, or nothing so exact. */
export type When = { day: Date; part: Part } | { loose: (typeof LOOSE)[number] };
export const SOON: When = { loose: "This week" };

const plus = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const today = () => plus(new Date(), 0);
const column = (d: Date) => (d.getDay() + 6) % 7;

/** "Tomorrow, morning", "Sat 9 Jan" or "This week". */
export function whenWords(w: When) {
  if ("loose" in w) return w.loose;
  const day = same(w.day, today()) ? "Today" : same(w.day, plus(today(), 1)) ? "Tomorrow" : `${WEEK[column(w.day)]} ${w.day.getDate()} ${MONTHS[w.day.getMonth()]!.slice(0, 3)}`;
  return w.part === "Any time" ? day : `${day}, ${w.part.toLowerCase()}`;
}

/** Pick a day to have it fixed, and roughly what time. Or say it can wait. */
export function PickWhen({ on, onPick, onDone }: { on: When; onPick: (w: When) => void; onDone: () => void }) {
  const now = today();
  const last = plus(now, AHEAD);
  const day = "day" in on ? on.day : null;
  const part = "day" in on ? on.part : "Any time";
  const [month, setMonth] = useState(() => new Date((day ?? now).getFullYear(), (day ?? now).getMonth(), 1));
  const year = month.getFullYear();
  const m = month.getMonth();
  const long = new Date(year, m + 1, 0).getDate();
  const days = [...Array<null>(column(month)).fill(null), ...Array.from({ length: long }, (_, i) => new Date(year, m, i + 1))];
  const weeks = Array.from({ length: Math.ceil(days.length / 7) }, (_, i) => Array.from({ length: 7 }, (_, k) => days[i * 7 + k] ?? null));
  const gone = (p: Part, d: Date) => same(d, now) && new Date().getHours() >= PARTS.find((x) => x.id === p)!.over;
  const pick = (d: Date) => {
    tick();
    setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    onPick({ day: d, part: gone(part, d) ? "Any time" : part });
  };
  const turn = (by: 1 | -1) => {
    const ok = by < 0 ? month > now : new Date(year, m + 1, 1) <= last;
    const Icon = by < 0 ? ChevronLeft : ChevronRight;
    return (
      <Press disabled={!ok} accessibilityLabel={by < 0 ? "Month before" : "Next month"} accessibilityState={{ disabled: !ok }} onPress={() => setMonth(new Date(year, m + by, 1))} style={[s.turn, !ok && { opacity: 0.3 }]}>
        <Icon color={C.ink} size={19} />
      </Press>
    );
  };
  const chip = (name: string, mine: boolean, onPress: () => void, off = false) => (
    <Press key={name} disabled={off} accessibilityRole="radio" accessibilityState={{ checked: mine, disabled: off }} accessibilityLabel={name} onPress={onPress} style={[s.chip, mine && { backgroundColor: C.btn }, off && { opacity: 0.4 }]}>
      <T size={13} medium={mine} color={mine ? C.white : C.ink} maxFontSizeMultiplier={1.15}>
        {name}
      </T>
    </Press>
  );
  return (
    <View style={{ gap: 12 }}>
      <View accessibilityRole="radiogroup" style={s.chips}>
        {chip("Today", !!day && same(day, now), () => pick(now))}
        {chip("Tomorrow", !!day && same(day, plus(now, 1)), () => pick(plus(now, 1)))}
        {LOOSE.map((l) =>
          chip(l, "loose" in on && on.loose === l, () => {
            tick();
            onPick({ loose: l });
          }),
        )}
      </View>
      <View style={s.tray}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <T medium accessibilityLiveRegion="polite" style={{ flex: 1, paddingLeft: 9 }}>
            {MONTHS[m]} {year}
          </T>
          {turn(-1)}
          {turn(1)}
        </View>
        <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: "row" }}>
          {WEEK.map((w) => (
            <T key={w} size={12} muted maxFontSizeMultiplier={1.1} style={{ flex: 1, textAlign: "center", paddingVertical: 4 }}>
              {w}
            </T>
          ))}
        </View>
        {weeks.map((week, i) => (
          <View key={i} style={{ flexDirection: "row" }}>
            {week.map((d, k) => {
              if (!d) return <View key={k} style={s.cell} />;
              const off = d < now || d > last;
              const mine = !!day && same(d, day);
              return (
                <Press key={k} sink={0.88} disabled={off} accessibilityLabel={`${WEEK[k]} ${d.getDate()} ${MONTHS[m]}`} accessibilityState={{ selected: mine, disabled: off }} onPress={() => pick(d)} style={s.cell}>
                  <View style={[s.day, mine && { backgroundColor: C.brand }]}>
                    <T size={15} medium={mine} color={mine ? C.white : off ? "#a9b1c6" : C.ink} maxFontSizeMultiplier={1.15}>
                      {d.getDate()}
                    </T>
                    {same(d, now) && <View style={[s.dot, mine && { backgroundColor: C.white }]} />}
                  </View>
                </Press>
              );
            })}
          </View>
        ))}
      </View>
      {day && (
        <View accessibilityRole="radiogroup" accessibilityLabel="What time" style={s.chips}>
          {PARTS.map((p) =>
            chip(
              p.id,
              p.id === part,
              () => {
                tick();
                onPick({ day, part: p.id });
              },
              gone(p.id, day),
            ),
          )}
        </View>
      )}
      <Button kind="second" onPress={onDone} accessibilityLabel={`Done, ${whenWords(on)}`}>
        Done
      </Button>
    </View>
  );
}

const s = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { flexGrow: 1, minHeight: 40, paddingHorizontal: 6, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: C.ground },
  tray: { padding: 5, borderRadius: 15, backgroundColor: C.ground },
  turn: { width: 42, height: 42, alignItems: "center", justifyContent: "center" },
  cell: { flex: 1, height: 42, alignItems: "center", justifyContent: "center" },
  day: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  dot: { position: "absolute", bottom: 4, width: 4, height: 4, borderRadius: 2, backgroundColor: C.brand },
});
