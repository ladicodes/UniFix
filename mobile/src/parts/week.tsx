import { View } from "react-native";
import { C } from "@/theme";
import { T } from "@/ui";

/** What was paid out each day. */
export function Week({ week, light }: { week: { day: string; paid: number }[]; light?: boolean }) {
  const most = Math.max(1, ...week.map((d) => d.paid));
  const ink = light ? C.white : C.ink;
  return (
    <View accessible accessibilityLabel={`Paid out: ${week.filter((d) => d.paid).map((d) => `${d.day} ${d.paid} naira`).join(", ")}`} style={{ flexDirection: "row", gap: 8 }}>
      {week.map((d) => (
        <View key={d.day} style={{ flex: 1, alignItems: "center", justifyContent: "flex-end", height: 104 }}>
          {d.paid > 0 && (
            <T size={11} color={ink} maxFontSizeMultiplier={1.1}>
              {d.paid / 1000}k
            </T>
          )}
          <View style={{ width: "100%", height: 3 + (d.paid / most) * 58, marginVertical: 4, borderRadius: 6, backgroundColor: d.paid ? C.brand : light ? "rgba(255,255,255,0.18)" : C.line }} />
          <T size={12} color={ink} maxFontSizeMultiplier={1.1} style={{ opacity: 0.75 }}>
            {d.day}
          </T>
        </View>
      ))}
    </View>
  );
}
