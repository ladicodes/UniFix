import { Tabs } from "expo-router";
import { useEffect, useState } from "react";
import { Bar } from "@/parts/bar";
import { C } from "@/theme";

export default function TabLayout() {
  // The map takes a few seconds to draw, so it starts by itself once the first page is up, and is there when you get to it.
  const [early, setEarly] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setEarly(true), 1500);
    return () => clearTimeout(t);
  }, []);
  return (
    // Pages you aren't on stay in place, covered. Taken away, a map stops drawing.
    <Tabs detachInactiveScreens={false} tabBar={(props) => <Bar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.ground } }}>
      <Tabs.Screen name="index" options={{ title: "Counter" }} />
      <Tabs.Screen name="map" options={{ title: "Map", lazy: !early }} />
      <Tabs.Screen name="messages" options={{ title: "Messages" }} />
      <Tabs.Screen name="money" options={{ title: "Money" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
