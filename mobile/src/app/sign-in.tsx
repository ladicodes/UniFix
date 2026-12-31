import { Eye, EyeOff } from "lucide-react-native";
import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View, type TextInputProps } from "react-native";
import { api } from "@/lib/api";
import { CAMPUSES } from "@/lib/campus";
import { setSide, useDesk } from "@/lib/desk";
import { setSession } from "@/lib/session";
import { leave, Top } from "@/parts/top";
import { C, FONT } from "@/theme";
import { Button, Pills, Press, T, TextLink, Thing, thud } from "@/ui";

const LEAST = 10;

/** Sign in, or open an account. One short form for both. */
export default function SignIn() {
  const { me } = useDesk();
  const [up, setUp] = useState(false);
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
    if (wrong.name || wrong.email || wrong.password || busy) return;
    setBusy(true);
    try {
      const user = up ? await api.signUp({ name: v.name.trim(), email: v.email.trim(), password: v.password, role, city: CAMPUSES.find((c) => c.slug === me.campus)!.name, country: "NG" }) : await api.signIn(v.email.trim(), v.password);
      setSession(user);
      setSide(null);
      thud();
      leave();
    } catch (err) {
      setFailed(err instanceof Error ? err.message : "That didn’t work. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, backgroundColor: C.ground }}>
      <Top title={up ? "Create an account" : "Sign in"} close />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 14, gap: 14 }}>
        <View aria-hidden style={{ height: 150, borderRadius: 22, overflow: "hidden", backgroundColor: "#dde4f5", flexDirection: "row", alignItems: "flex-end", justifyContent: "center" }}>
          <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 30, backgroundColor: C.wood, borderTopWidth: 4, borderTopColor: "#8f5c3f" }} />
          <Thing trade="phone-repair" fixed size={118} />
          <Thing trade="electrician" fixed size={136} live />
          <Thing trade="laptop-repair" fixed size={122} />
        </View>
        <View style={{ padding: 18, borderRadius: 22, backgroundColor: C.white, gap: 15 }}>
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
        <TextLink
          style={{ alignSelf: "center" }}
          onPress={() => {
            setUp(!up);
            setTried(false);
            setFailed("");
          }}
        >
          {up ? "I already have an account" : "I’m new here. Create an account"}
        </TextLink>
        <T size={13} muted style={{ textAlign: "center" }}>
          Preview. Accounts stay on this phone, and passwords aren’t kept.
        </T>
      </ScrollView>
    </KeyboardAvoidingView>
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
