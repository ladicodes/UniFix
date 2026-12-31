import { router } from "expo-router";
import { ChevronLeft, X } from "lucide-react-native";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { C } from "@/theme";
import { Press, T } from "@/ui";

export const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));

/** The top of a page you came to from somewhere else. */
export function Top({ title, close, children }: { title: string; close?: boolean; children?: React.ReactNode }) {
  const { top } = useSafeAreaInsets();
  const Icon = close ? X : ChevronLeft;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 2, paddingTop: top + 6, paddingBottom: 8, paddingLeft: 6, paddingRight: 16 }}>
      <Press onPress={leave} accessibilityLabel={close ? "Close" : "Back"} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
        <Icon color={C.ink} size={24} />
      </Press>
      <T size={21} accessibilityRole="header" style={{ flex: 1 }}>
        {title}
      </T>
      {children}
    </View>
  );
}
