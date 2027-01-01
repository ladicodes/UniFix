import { useState } from "react";
import { TextInput, View } from "react-native";
import { offer, type Ask } from "@/lib/shop";
import { naira } from "@/lib/words";
import { C, FONT } from "@/theme";
import { Button, T, TextLink, thud } from "@/ui";

/** Name your price for a job nobody has taken yet. */
export function Offer({ ask: a }: { ask: Ask }) {
  const [price, setPrice] = useState("");
  const [wrong, setWrong] = useState(false);
  const send = () => {
    const n = Number(price.replace(/\D/g, ""));
    if (!n) return setWrong(true);
    thud();
    offer(a.id, n);
  };
  return (
    <View style={{ gap: 8 }}>
      {a.offer ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <T>
            You said <T medium>{naira(a.offer)}</T>.
          </T>
          <TextLink onPress={() => offer(a.id, undefined)}>Change</TextLink>
        </View>
      ) : (
        <>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput
              value={price}
              onChangeText={(v) => {
                const n = Number(v.replace(/\D/g, "").slice(0, 8));
                setPrice(n ? `₦${n.toLocaleString("en-NG")}` : "");
                setWrong(false);
              }}
              onSubmitEditing={send}
              keyboardType="number-pad"
              returnKeyType="send"
              placeholder="₦ Your price"
              placeholderTextColor={C.muted}
              accessibilityLabel={`Your price for ${a.customer}, in naira`}
              style={{ flex: 1, minWidth: 0, height: 46, paddingHorizontal: 16, borderRadius: 14, backgroundColor: C.ground, fontFamily: FONT.normal, fontSize: 16, color: C.ink }}
            />
            <Button onPress={send}>Send</Button>
          </View>
          {wrong && <T size={14}>Write a price first.</T>}
        </>
      )}
    </View>
  );
}
