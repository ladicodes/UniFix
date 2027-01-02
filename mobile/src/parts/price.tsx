import { Minus, Plus } from "lucide-react-native";
import { StyleSheet, TextInput, View } from "react-native";
import { C, FONT } from "@/theme";
import { Press, tick } from "@/ui";

/** Small steps for small prices, bigger ones for big. */
const stepFor = (n: number) => (n < 20000 ? 500 : 1000);
const LEAST = 500;
const MOST = 9_999_999;

/** A price you type, or nudge up and down. */
export function Price({ value, onChange, start, wrong, ref }: { value: number; onChange: (n: number) => void; /** Where the buttons begin from when nothing's been typed. */ start: number; wrong?: boolean; ref?: React.Ref<React.ComponentRef<typeof TextInput>> }) {
  const nudge = (by: 1 | -1) => {
    tick();
    onChange(value ? Math.min(MOST, Math.max(LEAST, value + by * stepFor(value))) : start);
  };
  const key = (by: 1 | -1) => {
    const Icon = by < 0 ? Minus : Plus;
    return (
      <Press sink={0.9} accessibilityLabel={by < 0 ? "Lower" : "Raise"} onPress={() => nudge(by)} style={s.key}>
        <Icon color={C.ink} size={20} strokeWidth={2.2} />
      </Press>
    );
  };
  return (
    <View style={[s.row, wrong && { borderColor: C.red }]}>
      {key(-1)}
      <TextInput
        ref={ref}
        value={value ? `₦${value.toLocaleString("en-NG")}` : ""}
        onChangeText={(t) => onChange(Number(t.replace(/\D/g, "").slice(0, 7)))}
        keyboardType="number-pad"
        returnKeyType="done"
        placeholder={`₦${start.toLocaleString("en-NG")}`}
        placeholderTextColor="#8c95ad"
        accessibilityLabel="Your price in naira"
        maxFontSizeMultiplier={1.2}
        style={s.input}
      />
      {key(1)}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", padding: 5, borderRadius: 16, borderWidth: 1.5, borderColor: "transparent", backgroundColor: C.ground },
  key: { width: 46, height: 46, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: C.white },
  input: { flex: 1, minWidth: 0, height: 46, textAlign: "center", fontFamily: FONT.medium, fontSize: 24, letterSpacing: -0.5, color: C.ink },
});
