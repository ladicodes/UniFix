import "expo-sqlite/localStorage/install";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaInsetsContext, SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { useCall } from "@/lib/call";
import { useFresh } from "@/lib/fresh";
import { Notify } from "@/lib/notify";
import { useCallSounds } from "@/lib/sound";
import { useSession, useSessionKnown } from "@/lib/session";
import { CallBar, CallScreen } from "@/parts/call";
import { Intro } from "@/parts/intro";
import { OfferNote } from "@/parts/bid";
import { Receipt } from "@/parts/receipt";
import { Toasts } from "@/parts/toast";
import { SaidNote } from "@/parts/typing";
import { C } from "@/theme";

void SplashScreen.preventAutoHideAsync();

export default function Root() {
  useFresh();
  const [ready, failed] = useFonts({ "UniFixSans-Regular": require("../../assets/fonts/UniFixSans-Regular.ttf"), "UniFixSans-Medium": require("../../assets/fonts/UniFixSans-Medium.ttf") });
  useEffect(() => {
    if (ready || failed) void SplashScreen.hideAsync();
  }, [ready, failed]);
  if (!ready && !failed) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Screens />
        <Intro />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Screens() {
  const call = useCall();
  const user = useSession();
  const known = useSessionKnown();
  useCallSounds(call);
  const edges = useSafeAreaInsets();
  // The intro covers this moment.
  if (!known) return <View style={{ flex: 1, backgroundColor: C.ground }} />;
  // A small call sits above everything, so the screen under it no longer has to keep clear of the status bar.
  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      {/* Calls and the sign-in page are dark at the top. */}
      <StatusBar style={call || !user ? "light" : "dark"} />
      {call?.small && <CallBar call={call} />}
      <SafeAreaInsetsContext.Provider value={call?.small ? { ...edges, top: 0 } : edges}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.ground } }}>
          {/* Nothing in the app shows until you're signed in. Signing in or out swaps one for the other. */}
          <Stack.Protected guard={!!user}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="chat/[id]" />
            <Stack.Screen name="alerts" />
            <Stack.Screen name="ask/[who]" />
            <Stack.Screen name="quote/[id]" options={{ animation: "slide_from_bottom" }} />
            <Stack.Screen name="offers/[id]" />
            {/* Not a native modal: those cover calls and toasts. */}
            <Stack.Screen name="post" options={{ animation: "slide_from_bottom" }} />
          </Stack.Protected>
          <Stack.Protected guard={!user}>
            <Stack.Screen name="sign-in" options={{ animation: "fade" }} />
          </Stack.Protected>
        </Stack>
      </SafeAreaInsetsContext.Provider>
      {!!user && !call && <SaidNote />}
      {!!user && !call && <OfferNote />}
      <Toasts />
      <Notify />
      <Receipt />
      {call && !call.small && <CallScreen call={call} />}
    </View>
  );
}
