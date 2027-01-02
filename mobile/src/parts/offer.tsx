import { router } from "expo-router";
import { useState } from "react";
import { TextInput, View } from "react-native";
import { kindOf } from "@/lib/kinds";
import { sendTo } from "@/lib/price";
import { type Ask } from "@/lib/shop";
import { naira } from "@/lib/words";
import { C, FONT } from "@/theme";
import { Button, SmallButton, T, thud } from "@/ui";

/** Name your price for a job nobody has taken yet. */
export function Offer({ ask: a }: { ask: Ask }) {
  const [price, setPrice] = useState("");
  const [wrong, setWrong] = useState(false);
  /** One sum for all of it, for when there's no need to go line by line. */
  const say = (sum: number) => {
    thud();
    sendTo(a, { lines: [{ name: "The whole job", sum, part: false }], when: a.when, how: kindOf(`${a.thing}: ${a.what}`, a.trade).how, with: [] });
  };
  const send = () => {
    const n = Number(price.replace(/\D/g, ""));
    if (!n) return setWrong(true);
    say(n);
  };
  return (
    <View style={{ gap: 8 }}>
      {a.offer ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <T style={{ flex: 1 }}>
            You said <T medium>{naira(a.offer)}</T>. Waiting for {a.customer}.
          </T>
          <SmallButton onPress={() => router.push(`/quote/${a.id}`)}>Change</SmallButton>
        </View>
      ) : (
        <>
          {a.estimate && (
            <Button
              kind="blue"
              onPress={() => say(a.estimate!)}
            >
              {`Fix it for ${naira(a.estimate)}`}
            </Button>
          )}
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
            <Button kind={a.estimate ? "second" : "main"} onPress={send}>Send</Button>
          </View>
          {wrong && <T size={14}>Write a price first.</T>}
        </>
      )}
      <View style={{ flexDirection: "row", gap: 8 }}>
        {!a.offer && (
          <SmallButton style={{ flex: 1 }} onPress={() => router.push(`/quote/${a.id}`)}>
            Price it line by line
          </SmallButton>
        )}
        {a.messages.length > 0 && <SmallButton style={a.offer ? undefined : { flex: 1 }} onPress={() => router.push(`/chat/${a.id}`)}>{`Message ${a.customer}`}</SmallButton>}
      </View>
    </View>
  );
}
