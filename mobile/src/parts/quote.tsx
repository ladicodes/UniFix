import { Image } from "expo-image";
import { CalendarCheck, Check, House, Package, Search, Sparkles, Star, Truck, Wrench } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { useEffect, useState } from "react";
import type { TradeSlug } from "@/lib/campus";
import { kindOf, linesOf, type Line, type Price } from "@/lib/kinds";
import { naira } from "@/lib/words";
import { C, SMALL_SHADOW } from "@/theme";
import { T, Thing } from "@/ui";

/** Someone's price for a repair: the thing on the counter, the bill under it, and the total on the part you tear off. */
export function Quote({ title, trade, what, price, parts = 0, written, when, record, photo, behind = C.ground, children }: { title: string; trade: TradeSlug; what: string; price: number; parts?: number; /** What the repairer wrote themselves. Otherwise it’s worked out from the kind of thing. */ written?: Price; when?: string; record?: string; /** The customer’s own photo of it, when they sent one. */ photo?: string; /** The colour of the page, which shows through the notches. */ behind?: string; children?: React.ReactNode }) {
  const kind = kindOf(what, trade);
  const how = written?.how ?? kind.how;
  const ready = written?.when ?? when;
  const lines = written?.lines ?? linesOf(what, trade, parts, price - parts);
  const [going, ...rest] = how.split(". ");
  return (
    <View style={s.card}>
      <View style={{ minHeight: 148, backgroundColor: "#dfe5f3", overflow: "hidden" }}>
        {photo ? (
          <Image source={{ uri: photo }} accessibilityLabel="The photo that was sent" style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: 130 }} contentFit="cover" />
        ) : (
          <>
            <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 34, backgroundColor: C.wood }}>
              <View style={{ height: 4, backgroundColor: "rgba(255,255,255,0.28)" }} />
            </View>
            <View style={{ position: "absolute", right: 6, bottom: 2 }}>
              <Thing trade={trade} what={what} size={142} live />
            </View>
          </>
        )}
        <View style={{ padding: 16, paddingBottom: photo ? 16 : 44, paddingRight: 146 }}>
          <T size={13} color="#414c6c">
            {title}
          </T>
          <T size={20} accessibilityRole="header" numberOfLines={3} style={{ marginTop: 3 }}>
            {what}
          </T>
        </View>
      </View>

      <View style={{ paddingHorizontal: 16, paddingTop: 6 }}>
        {lines.map((l, i) => {
          const Icon = l.part ? Package : /coming|picking|collect|bringing/i.test(l.name) ? Truck : /test|find|check|opening/i.test(l.name) ? Search : trade === "laundry" || trade === "cleaner" ? Sparkles : Wrench;
          return (
            <View key={l.name + i} style={[s.line, i > 0 && { borderTopWidth: 1, borderTopColor: C.line }]}>
              <View style={[s.icon, { backgroundColor: l.part ? C.brand : C.tint }]}>
                <Icon color={l.part ? C.white : C.brand} size={17} strokeWidth={1.9} />
              </View>
              <T style={{ flex: 1 }}>{l.name}</T>
              <T medium>{naira(l.sum)}</T>
            </View>
          );
        })}
      </View>

      <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingTop: 8 }}>
        <Tile Icon={/^(Comes|Fixed|Done)/.test(how) ? House : Truck} small={rest.join(". ")}>
          {going!}
        </Tile>
        {!!ready && <Tile Icon={CalendarCheck}>{ready}</Tile>}
      </View>
      <View style={{ paddingHorizontal: 16, paddingTop: 13, gap: 7 }}>
        {(written?.with ?? kind.with).map((w) => (
          <Fact key={w} Icon={Check}>
            {w}
          </Fact>
        ))}
        {!!record && <Fact Icon={Star}>{record}</Fact>}
      </View>
      {!!written?.note && (
        <View style={{ marginHorizontal: 16, marginTop: 13, paddingLeft: 12, borderLeftWidth: 2, borderLeftColor: C.brand }}>
          <T size={14}>{written.note}</T>
        </View>
      )}

      <View style={{ height: 34, justifyContent: "center" }}>
        <View style={{ marginHorizontal: 18, borderTopWidth: 1.5, borderStyle: "dashed", borderColor: "#cfd6e8" }} />
        {(["left", "right"] as const).map((side) => (
          <View key={side} style={{ position: "absolute", [side]: -10, width: 20, height: 20, borderRadius: 10, backgroundColor: behind }} />
        ))}
      </View>

      <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <T size={14} muted style={{ flex: 1 }}>
            All of it. Held in the vault until {written ? "they say" : "you say"} it’s done.
          </T>
          <T size={32} accessibilityLabel={`${naira(price)} in all`}>
            {naira(price)}
          </T>
        </View>
        {children && <View style={{ marginTop: 14, gap: 8 }}>{children}</View>}
      </View>
    </View>
  );
}

const Tile = ({ Icon, children, small }: { Icon: typeof Star; children: string; small?: string }) => (
  <View style={{ flex: 1, padding: 12, gap: 7, borderRadius: 14, backgroundColor: C.ground }}>
    <Icon color={C.brand} size={19} strokeWidth={1.9} />
    <View>
      <T size={14} medium>
        {children}
      </T>
      {!!small && (
        <T size={13} muted>
          {small}
        </T>
      )}
    </View>
  </View>
);

/** What the money is for, in the words of that kind of repair. */
export function Lines({ lines }: { lines: Line[] }) {
  const shades = ["#7f9af6", "#a9bcf8", "#cbd6fb"];
  const work = lines.filter((l) => !l.part);
  const shaded = lines.map((l) => ({ ...l, color: l.part ? C.brand : shades[work.indexOf(l) % 3]! }));
  return (
    <View style={{ gap: 11 }}>
      <Shares all={shaded} />
      <View style={{ gap: 7 }}>
        {shaded.map((l) => (
          <View key={l.name + l.sum} style={{ flexDirection: "row", gap: 9 }}>
            <View style={{ width: 9, height: 9, marginTop: 6, borderRadius: 5, backgroundColor: l.color }} />
            <T size={14} style={{ flex: 1 }}>
              {l.name}
            </T>
            <T size={14}>{naira(l.sum)}</T>
          </View>
        ))}
      </View>
    </View>
  );
}

const Fact = ({ Icon, children }: { Icon: typeof Star; children: string }) => (
  <View style={{ flexDirection: "row", gap: 9 }}>
    <Icon color={C.brand} size={17} strokeWidth={1.9} style={{ marginTop: 1 }} />
    <T size={14} style={{ flex: 1 }}>
      {children}
    </T>
  </View>
);

/** Each line's share of the price. They're uncovered once, from the left. */
function Shares({ all }: { all: { name: string; sum: number; color: string }[] }) {
  const still = useReducedMotion();
  const [wide, setWide] = useState(0);
  const at = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (!still) at.value = withDelay(220, withTiming(1, { duration: 620 }));
  }, [at, still]);
  const cover = useAnimatedStyle(() => ({ width: wide * at.value }));
  return (
    <View aria-hidden onLayout={(e) => setWide(e.nativeEvent.layout.width)} style={{ height: 8, borderRadius: 4, overflow: "hidden", backgroundColor: C.ground }}>
      <Animated.View style={[{ height: 8, overflow: "hidden" }, cover]}>
        <View style={{ width: wide, height: 8, flexDirection: "row", gap: 2 }}>
          {all.map((l) => (
            <View key={l.name + l.sum} style={{ flexGrow: l.sum, flexBasis: 0, backgroundColor: l.color }} />
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  line: { minHeight: 52, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 11 },
  icon: { width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  card: { borderRadius: 22, overflow: "hidden", backgroundColor: C.white, boxShadow: SMALL_SHADOW },
});
