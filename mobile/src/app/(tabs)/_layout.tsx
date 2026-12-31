import { Tabs } from "expo-router";
import { Map, MessageCircle, User, Wallet, Wrench } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useThreads } from "@/lib/news";
import { C, FONT } from "@/theme";
import { tick } from "@/ui";

const TABS = [
  { name: "index", title: "Counter", Icon: Wrench },
  { name: "map", title: "Map", Icon: Map },
  { name: "messages", title: "Messages", Icon: MessageCircle },
  { name: "money", title: "Money", Icon: Wallet },
  { name: "you", title: "You", Icon: User },
];

export default function TabLayout() {
  const fresh = useThreads().reduce((n, t) => n + t.fresh, 0);
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenListeners={{ tabPress: tick }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.brand,
        tabBarInactiveTintColor: C.muted,
        tabBarStyle: { backgroundColor: C.white, borderTopColor: C.line, height: 60 + bottom },
        tabBarLabelStyle: { fontFamily: FONT.normal, fontSize: 11, lineHeight: 15 },
        tabBarBadgeStyle: { backgroundColor: C.brand, color: C.white, fontFamily: FONT.medium, fontSize: 11 },
        sceneStyle: { backgroundColor: C.ground },
      }}
    >
      {TABS.map(({ name, title, Icon }) => (
        <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color }) => <Icon color={color as string} size={22} strokeWidth={1.8} />, tabBarBadge: name === "messages" && fresh ? fresh : undefined }} />
      ))}
    </Tabs>
  );
}
