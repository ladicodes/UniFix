import { ArrowLeft, Check, Clock, Landmark, Share2, WalletMinimal, X } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RATES, toUsdc, usdc } from "@/lib/format";
import { naira } from "@/lib/words";
import { C, FONT } from "@/theme";
import { useOnCall } from "@/parts/call";
import { toast } from "@/parts/toast";
import { VaultShuts } from "@/parts/vault";
import { Button, Press, T, thud, tick } from "@/ui";

export type Way = "squad" | "klyro";
const WAYS = [
  { id: "squad", name: "Bank transfer", by: "Squad", Icon: Landmark },
  { id: "klyro", name: "Crypto", by: "Klyro", Icon: WalletMinimal },
] as const;
const QUICK = [2000, 5000, 10000, 20000];
const LEAST = 100;
const MOST = 1_000_000;
/** How long each stays open, in minutes. */
const OPEN: Record<Way, number> = { squad: 30, klyro: 15 };
// Only the screens are real so far. Squad will give a one-time number here. All noughts, so nobody can send money to it.
const ACCOUNT = { bank: "Squad", number: "0000000000", name: "UniFix" };

/** Putting money in the vault, by bank transfer with Squad or in USDC with Klyro. */
export function TopUp({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: (sum: number, way: Way) => void }) {
  const onCall = useOnCall();
  const shown = useRef(open);
  useEffect(() => void (shown.current = open), [open]);
  // Stands in for the server hearing from Squad or Klyro. It's kept out here, so closing the sheet doesn't lose the money.
  const wait = (sum: number, way: Way, then: () => void) =>
    void setTimeout(() => {
      onAdded(sum, way);
      thud();
      if (shown.current) then();
      else toast(`${naira(sum)} is in your vault.`);
    }, 2600);
  return (
    <Modal visible={open && !onCall} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1, minHeight: 40 }} />
        <Sheet onClose={onClose} onSent={wait} />
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Sheet({ onClose, onSent }: { onClose: () => void; onSent: (sum: number, way: Way, then: () => void) => void }) {
  const { bottom } = useSafeAreaInsets();
  const [step, setStep] = useState<"pick" | "pay" | "waiting" | "done">("pick");
  const [typed, setTyped] = useState("5000");
  const [way, setWay] = useState<Way>("squad");
  const [tried, setTried] = useState(false);
  const sum = Number(typed);
  const wrong = sum < LEAST ? `Add at least ${naira(LEAST)}.` : sum > MOST ? `Add up to ${naira(MOST)} at a time.` : "";
  const title = step === "pick" ? "Add money" : step === "done" ? "It’s in" : way === "squad" ? "Send it from your bank" : "Pay with Klyro";
  return (
    <View accessibilityViewIsModal style={s.sheet}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 8, minHeight: 56 }}>
        {step === "pay" ? (
          <Press onPress={() => setStep("pick")} accessibilityLabel="Back" style={s.icon}>
            <ArrowLeft color={C.ink} size={21} />
          </Press>
        ) : (
          <View style={{ width: 12 }} />
        )}
        <T size={19} accessibilityRole="header" style={{ flex: 1 }}>
          {title}
        </T>
        <Press onPress={onClose} accessibilityLabel="Close" style={s.icon}>
          <X color={C.ink} size={21} />
        </Press>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: Math.max(bottom, 12) + 10, gap: 16 }}>
        {step === "pick" && (
          <>
            <View>
              <View style={[s.amount, tried && !!wrong && { borderColor: C.red }]}>
                <T size={28} muted={!typed}>
                  ₦
                </T>
                <TextInput value={typed ? sum.toLocaleString("en-NG") : ""} onChangeText={(t) => setTyped(t.replace(/\D/g, "").replace(/^0+/, "").slice(0, 7))} keyboardType="number-pad" returnKeyType="done" placeholder="0" placeholderTextColor={C.muted} accessibilityLabel="Amount in naira" maxFontSizeMultiplier={1.3} style={s.input} />
              </View>
              {tried && !!wrong && (
                <T size={14} color={C.red} accessibilityLiveRegion="polite" style={{ marginTop: 6 }}>
                  {wrong}
                </T>
              )}
              <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
                {QUICK.map((n) => (
                  <Press
                    key={n}
                    accessibilityState={{ selected: n === sum }}
                    onPress={() => {
                      tick();
                      setTyped(String(n));
                    }}
                    style={[s.quick, n === sum && { backgroundColor: C.tint }]}
                  >
                    <T size={14} color={n === sum ? C.brand : C.ink} maxFontSizeMultiplier={1.1}>
                      {naira(n)}
                    </T>
                  </Press>
                ))}
              </View>
            </View>
            <View accessibilityRole="radiogroup" accessibilityLabel="How to pay" style={s.ways}>
              {WAYS.map(({ id, name, by, Icon }, i) => {
                const on = id === way;
                return (
                  <Press
                    key={id}
                    sink={0.99}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${name}, with ${by}`}
                    onPress={() => {
                      tick();
                      setWay(id);
                    }}
                    style={[s.way, i > 0 && { borderTopWidth: 1, borderTopColor: C.line }]}
                  >
                    <Icon color={on ? C.brand : C.ink} size={22} strokeWidth={1.8} />
                    <View style={{ flex: 1 }}>
                      <T>{name}</T>
                      <T size={13} muted>
                        {id === "squad" ? "With Squad, from any bank app" : `With Klyro${sum ? `, about ${usdc(toUsdc(sum, "NGN"))}` : ", in USDC"}`}
                      </T>
                    </View>
                    <View style={[s.radio, on && { borderColor: C.brand, backgroundColor: C.brand }]}>{on && <Check color={C.white} size={14} strokeWidth={3} />}</View>
                  </Press>
                );
              })}
            </View>
            <Button
              onPress={() => {
                setTried(true);
                if (!wrong) setStep("pay");
              }}
            >
              {way === "squad" ? "Get the account number" : "Continue to Klyro"}
            </Button>
          </>
        )}
        {step === "pay" && <Pay way={way} sum={sum} onSent={() => {
              setStep("waiting");
              onSent(sum, way, () => setStep("done"));
            }} />}
        {step === "waiting" && (
          <View accessibilityLiveRegion="polite" style={{ alignItems: "center", paddingVertical: 34, gap: 14 }}>
            <ActivityIndicator size="large" color={C.brand} />
            <T>{way === "squad" ? `Waiting for your ${naira(sum)}` : "Waiting for Klyro"}</T>
            <T size={14} muted style={{ textAlign: "center" }}>
              {way === "squad" ? "You can close this. We’ll tell you when it lands." : "Approve it in the Klyro window."}
            </T>
          </View>
        )}
        {step === "done" && (
          <>
            <View accessibilityLiveRegion="polite" style={{ alignItems: "center" }}>
              <VaultShuts held={sum} size={210} />
              <T size={28}>{naira(sum)}</T>
              <T muted style={{ marginTop: 2 }}>
                Ready to spend on your next repair.
              </T>
            </View>
            <Button onPress={onClose}>Done</Button>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Pay({ way, sum, onSent }: { way: Way; sum: number; onSent: () => void }) {
  const [ends, setEnds] = useState(() => Date.now() + OPEN[way] * 60_000);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, Math.ceil((ends - now) / 1000));
  const rows: [string, string][] =
    way === "squad"
      ? [
          ["Bank", ACCOUNT.bank],
          ["Account number", ACCOUNT.number],
          ["Account name", ACCOUNT.name],
          ["Amount", naira(sum)],
        ]
      : [
          ["Into your vault", naira(sum)],
          ["You pay", usdc(toUsdc(sum, "NGN"))],
          ["Rate", `${naira(RATES.NGN)} for 1 USDC`],
        ];
  if (!left)
    return (
      <>
        <T accessibilityLiveRegion="polite">{way === "squad" ? "This account number has expired. Don’t send money to it." : "This price has expired."}</T>
        <Button
          onPress={() => {
            setNow(Date.now());
            setEnds(Date.now() + OPEN[way] * 60_000);
          }}
        >
          {way === "squad" ? "Get a new number" : "Get a new price"}
        </Button>
      </>
    );
  return (
    <>
      <View style={s.slip}>
        {rows.map(([k, v], i) => {
          const main = k === "Account number" || k === "You pay";
          return (
            <View key={k} style={[s.row, i > 0 && { borderTopWidth: 1, borderTopColor: C.line }]}>
              <T size={14} muted>
                {k}
              </T>
              <T selectable medium={main} size={main ? 18 : 15} style={{ flexShrink: 1, textAlign: "right", letterSpacing: 0 }}>
                {v}
              </T>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flexShrink: 1 }}>
          <Clock color={C.muted} size={16} />
          <T size={14} muted style={{ flexShrink: 1, fontVariant: ["tabular-nums"] }}>
            {way === "squad" ? "Works for" : "Price held for"} {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
          </T>
        </View>
        {way === "squad" && (
          <Press onPress={() => void Share.share({ message: `${ACCOUNT.bank}, ${ACCOUNT.number}, ${ACCOUNT.name}, ${naira(sum)}` }).catch(() => {})} accessibilityLabel="Copy or share the account details" style={{ minHeight: 44, flexDirection: "row", alignItems: "center", gap: 7 }}>
            <Share2 color={C.brand} size={16} />
            <T size={14} medium color={C.brand}>
              Copy or share
            </T>
          </Press>
        )}
      </View>
      <Button onPress={onSent}>{way === "squad" ? "I’ve sent it" : "Open Klyro"}</Button>
    </>
  );
}

const s = StyleSheet.create({
  sheet: { maxHeight: "92%", flexShrink: 1, paddingTop: 6, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: C.white, boxShadow: "0px -12px 60px rgba(11,18,48,0.35)" },
  icon: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  amount: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, borderRadius: 13, borderWidth: 1.5, borderColor: C.line },
  input: { flex: 1, minWidth: 0, height: 58, fontFamily: FONT.normal, fontSize: 28, letterSpacing: -0.6, color: C.ink },
  quick: { flexGrow: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 10, backgroundColor: C.ground },
  ways: { borderRadius: 13, borderWidth: 1.5, borderColor: C.line },
  way: { flexDirection: "row", alignItems: "center", gap: 13, minHeight: 66, paddingHorizontal: 14, paddingVertical: 10 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: "#aab2c5", alignItems: "center", justifyContent: "center" },
  slip: { borderRadius: 13, backgroundColor: C.ground, paddingHorizontal: 14 },
  row: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 14, paddingVertical: 8 },
});
