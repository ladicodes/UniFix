import { Search, X } from "lucide-react-native";
import { useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useOnCall } from "@/parts/call";
import { Options, type Option } from "@/parts/drop";
import { C, FONT } from "@/theme";
import { Press, T } from "@/ui";

/** A list to pick one from, up from the bottom of the screen. */
export function Choose<K extends string>({ open, title, all, on, onPick, onClose }: { open: boolean; title: string; all: Option<K>[]; on?: K | null; onPick: (id: K) => void; onClose: () => void }) {
  const { bottom } = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const found = all.filter((k) => k.name.toLowerCase().includes(q.trim().toLowerCase()));
  const close = () => {
    setQ("");
    onClose();
  };
  const onCall = useOnCall();
  return (
    <Modal visible={open && !onCall} transparent animationType="slide" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <Pressable accessibilityLabel="Close" onPress={close} style={{ flex: 1 }} />
        <View accessibilityViewIsModal style={{ maxHeight: "70%", paddingTop: 10, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: C.white, boxShadow: "0px -12px 60px rgba(11,18,48,0.35)" }}>
          <View style={{ alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: C.line }} />
          <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: 18, paddingRight: 8, paddingTop: 8, paddingBottom: 6 }}>
            <T size={21} accessibilityRole="header" style={{ flex: 1 }}>
              {title}
            </T>
            <Press onPress={close} accessibilityLabel="Close the list" style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
              <X color={C.ink} size={21} />
            </Press>
          </View>
          {all.length > 10 && (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 9, marginHorizontal: 18, marginBottom: 10, paddingHorizontal: 13, borderRadius: 13, backgroundColor: C.ground }}>
              <Search color={C.muted} size={18} />
              <TextInput value={q} onChangeText={setQ} placeholder="Search" placeholderTextColor={C.muted} accessibilityLabel="Search places" autoCorrect={false} style={{ flex: 1, minWidth: 0, height: 46, fontFamily: FONT.normal, fontSize: 16, color: C.ink }} />
            </View>
          )}
          {!found.length && (
            <T muted style={{ paddingHorizontal: 18, paddingVertical: 14 }}>
              Nothing matches that.
            </T>
          )}
          <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: bottom + 16 }}>
            <Options
              all={found}
              on={on}
              onPick={(id) => {
                onPick(id);
                close();
              }}
            />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
