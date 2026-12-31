import { Check } from "lucide-react-native";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { C } from "@/theme";
import { Press, T, tick } from "@/ui";

/** A list to pick one from, up from the bottom of the screen. */
export function Choose<K extends string>({ open, title, all, on, onPick, onClose }: { open: boolean; title: string; all: { id: K; name: string }[]; on?: K | null; onPick: (id: K) => void; onClose: () => void }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1 }} />
      <View accessibilityViewIsModal style={{ maxHeight: "70%", paddingTop: 10, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: C.white, boxShadow: "0px -12px 60px rgba(11,18,48,0.35)" }}>
        <View style={{ alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: C.line }} />
        <T size={21} accessibilityRole="header" style={{ padding: 18, paddingBottom: 8 }}>
          {title}
        </T>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: bottom + 16 }}>
          {all.map((k) => (
            <Press
              key={k.id}
              accessibilityState={{ selected: k.id === on }}
              onPress={() => {
                tick();
                onPick(k.id);
                onClose();
              }}
              style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 50, borderTopWidth: 1, borderTopColor: C.line }}
            >
              <T medium={k.id === on} style={{ fontSize: 16 }}>
                {k.name}
              </T>
              {k.id === on && <Check color={C.brand} size={19} />}
            </Press>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}
