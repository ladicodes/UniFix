import { ArrowRight, Eye, EyeOff } from "lucide-react-native";
import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View, type TextInputProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { CAMPUSES } from "@/lib/campus";
import { setSide, useDesk } from "@/lib/desk";
import { setSession } from "@/lib/session";
import { Card } from "@/parts/card";
import { Logo } from "@/parts/logo";
import { Ledge, onLedge } from "@/parts/room";
import { toast } from "@/parts/toast";
import { C, FONT } from "@/theme";
import { Button, Pills, Press, T, Thing, thud, tick } from "@/ui";

const LEAST = 10;
/** Set once someone has had an account on this phone, so they're asked to sign in and not to sign up. */
const BEEN = "unifix.been";

/** The door: sign in, or open an account. One short form for both, and the app is behind it. */
export default function SignIn() {
  const { me } = useDesk();
  const { top } = useSafeAreaInsets();
  const [up, setUp] = useState(() => !localStorage.getItem(BEEN));
  const [role, setRole] = useState<"customer" | "professional">("customer");
  const [v, setV] = useState({ name: "", email: "", password: "" });
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const email = useRef<React.ComponentRef<typeof TextInput>>(null);
  const password = useRef<React.ComponentRef<typeof TextInput>>(null);
  const wrong = {
    name: up && v.name.trim().length < 2 ? "Write your name." : "",
    email: /^\S+@\S+\.\S+$/.test(v.email.trim()) ? "" : "Write your full email, like ada@mail.com.",
    password: !v.password ? "Write your password." : up && v.password.length < LEAST ? `Use at least ${LEAST} characters.` : "",
  };
  const set = (k: keyof typeof v) => (text: string) => {
    setV({ ...v, [k]: text });
    setFailed("");
  };
  const go = async () => {
    setTried(true);
    const first = wrong.name || wrong.email || wrong.password;
    if (first) return toast(first, true);
    if (busy) return;
    setBusy(true);
    try {
      const user = up ? await api.signUp({ name: v.name.trim(), email: v.email.trim(), password: v.password, role, city: CAMPUSES.find((c) => c.slug === me.campus)!.name, country: "NG" }) : await api.signIn(v.email.trim(), v.password);
      localStorage.setItem(BEEN, "1");
      setSide(null);
      thud();
      // This opens the app: see the guards in _layout.
      setSession(user);
      toast(up ? `Welcome, ${user.name.split(" ")[0]}.` : `Welcome back, ${user.name.split(" ")[0]}.`);
    } catch (err) {
      setFailed(err instanceof Error ? err.message : "That didn’t work. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, backgroundColor: C.white }}>
      {/* The strap of the card below hangs from this bar. */}
      <View style={{ zIndex: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16, paddingTop: top + 12, paddingBottom: 12, paddingHorizontal: 20, backgroundColor: C.deep, boxShadow: "0px 6px 14px -6px rgba(11,18,48,0.45)" }}>
        <Logo height={24} color={C.white} piece="#b3c3ff" />
        <T medium color={C.white} accessibilityRole="header" style={{ flexShrink: 1, textAlign: "right" }}>
          {up ? "Create an account" : "Sign in"}
        </T>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingBottom: 30 }}>
        {up ? (
          <View style={{ height: 268, alignItems: "center", overflow: "hidden", backgroundColor: C.brand }}>
            <Card small blank={!v.name.trim()} name={v.name.trim() || "Your name"} line={v.email.trim() || "you@mail.com"} rows={[["Campus", CAMPUSES.find((c) => c.slug === me.campus)!.shortName], ["Near", me.hall]]} side={role === "customer" ? "customer" : "repairer"} strap={30} />
          </View>
        ) : (
          <Ledge height={268} from={0.49}>
            {(
              [
                ["phone-repair", 164, "-5%"],
                ["electrician", 206, "23%"],
                ["laptop-repair", 186, "59%"],
              ] as const
            ).map(([trade, size, left]) => (
              <View key={trade} style={{ position: "absolute", left, top: onLedge(268, size) }}>
                <Thing trade={trade} fixed size={size} live />
              </View>
            ))}
          </Ledge>
        )}
        <View style={{ padding: 20, paddingTop: 24, backgroundColor: C.white, gap: 15 }}>
          {up && (
            <>
              <Pills all={["customer", "professional"] as const} on={role} onPick={setRole} words={(k) => (k === "customer" ? "I need repairs" : "I fix things")} />
              <Field label="Your name" value={v.name} onChangeText={set("name")} wrong={tried ? wrong.name : ""} autoComplete="name" textContentType="name" returnKeyType="next" onSubmitEditing={() => email.current?.focus()} />
            </>
          )}
          <Field ref={email} label="Email" value={v.email} onChangeText={set("email")} wrong={tried ? wrong.email : ""} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" returnKeyType="next" onSubmitEditing={() => password.current?.focus()} />
          <Field ref={password} secret label="Password" value={v.password} onChangeText={set("password")} wrong={tried ? wrong.password : ""} autoCapitalize="none" autoComplete={up ? "new-password" : "current-password"} textContentType={up ? "newPassword" : "password"} returnKeyType="go" onSubmitEditing={() => void go()} />
          {!!failed && (
            <T size={14} color={C.red} accessibilityLiveRegion="assertive">
              {failed.replace("Pick a demo account below, or create one.", "Create one first.")}
            </T>
          )}
          <Button onPress={() => void go()} disabled={busy}>
            {busy ? "One moment" : up ? "Create my account" : "Sign in"}
          </Button>
        </View>
        <Swap
          ask={up ? "Already have an account?" : "New to UniFix?"}
          act={up ? "Sign in" : "Create account"}
          onPress={() => {
            setUp(!up);
            setTried(false);
            setFailed("");
            tick();
          }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** The way over to the other form. The whole strip is the button. */
function Swap({ ask, act, onPress }: { ask: string; act: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} accessibilityLabel={`${ask} ${act}`} style={{ marginHorizontal: 20, marginBottom: 18, minHeight: 54, paddingLeft: 16, paddingRight: 7, paddingVertical: 7, borderRadius: 15, backgroundColor: C.ground, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
      <T size={14} muted style={{ flexShrink: 1 }}>
        {ask}
      </T>
      <View style={{ minHeight: 40, paddingHorizontal: 14, borderRadius: 10, backgroundColor: C.white, flexDirection: "row", alignItems: "center", gap: 7 }}>
        <T size={14} medium color={C.brand}>
          {act}
        </T>
        <ArrowRight color={C.brand} size={16} />
      </View>
    </Press>
  );
}

function Field({ label, wrong, secret, ref, ...rest }: TextInputProps & { label: string; wrong?: string; secret?: boolean; ref?: React.Ref<React.ComponentRef<typeof TextInput>> }) {
  const [on, setOn] = useState(false);
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <View style={{ gap: 5 }}>
      <T size={14} muted>
        {label}
      </T>
      <View style={{ flexDirection: "row", alignItems: "center", borderRadius: 13, borderWidth: 1.5, borderColor: wrong ? C.red : on ? C.brand : C.line }}>
        <TextInput {...rest} ref={ref} secureTextEntry={secret && !shown} accessibilityLabel={label} onFocus={() => setOn(true)} onBlur={() => setOn(false)} style={{ flex: 1, height: 47, paddingHorizontal: 14, fontFamily: FONT.normal, fontSize: 16, color: C.ink }} />
        {secret && (
          <Press onPress={() => setShown(!shown)} accessibilityLabel={shown ? "Hide password" : "Show password"} style={{ width: 46, height: 47, alignItems: "center", justifyContent: "center" }}>
            <Icon color={C.muted} size={19} />
          </Press>
        )}
      </View>
      {!!wrong && (
        <T size={14} color={C.red} accessibilityLiveRegion="polite">
          {wrong}
        </T>
      )}
    </View>
  );
}
