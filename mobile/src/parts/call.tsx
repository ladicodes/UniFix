import { CameraView, useCameraPermissions } from "expo-camera";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Camera, Ear, Maximize2, MessageCircle, Mic, MicOff, Minimize2, Phone, PhoneOff, SwitchCamera, Video, VideoOff, Volume2, type LucideIcon } from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, Keyboard, Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { Easing, SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { answerCall, changeCall, clock, endCall, tell, type Call, useCall } from "@/lib/call";
import { useDesk } from "@/lib/desk";
import { HOME } from "@/lib/pictures";
import { between, farWords, JOBS, PEOPLE, placeOf, PLACES, pointOf, type Point } from "@/lib/lagos";
import { CityMap, Credit, type City } from "@/parts/city";
import { RingingScreen } from "@/parts/ringing";
import { C, SHADOW } from "@/theme";
import { Face, Press, T, Thing, thud, tick } from "@/ui";

/** How long you've been talking. */
function Time({ call, color }: { call: Call; color: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  return (
    <T size={14} medium color={color}>
      {call.since ? clock(Math.max(0, Math.round((now - call.since) / 1000))) : call.incoming ? "Calling you" : call.ringing ? "Ringing" : "Calling"}
    </T>
  );
}

/** The call while you read the chat or look at the map. */
export function CallBar({ call }: { call: Call }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingTop: top + 6, paddingBottom: 8, paddingHorizontal: 14, backgroundColor: C.btn }}>
      <Press onPress={() => changeCall({ small: false })} accessibilityLabel={`Back to the call with ${call.person}`} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Face name={call.person} size={36} color={C.white} ink={C.ink} />
        <View style={{ flex: 1 }}>
          <T size={14} medium color={C.white} numberOfLines={1}>
            {call.person}
          </T>
          <Time call={call} color="rgba(255,255,255,0.75)" />
        </View>
        <Maximize2 color={C.white} size={18} />
      </Press>
      {call.incoming && !call.since && (
        <Press onPress={answerCall} accessibilityLabel="Answer" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" }}>
          <Phone color={C.white} size={19} />
        </Press>
      )}
      <Press onPress={endCall} accessibilityLabel="End the call" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.red, alignItems: "center", justifyContent: "center" }}>
        <PhoneOff color={C.white} size={19} />
      </Press>
    </View>
  );
}

/** Whether a call fills the screen. Sheets step aside for it, because they'd cover the button that answers. */
export function useOnCall() {
  const call = useCall();
  return !!call && !call.small;
}

export function CallScreen({ call }: { call: Call }) {
  const { top, bottom } = useSafeAreaInsets();
  const { me } = useDesk();
  const [sent, setSent] = useState(false);
  const [front, setFront] = useState(true);
  const name = call.person.split(" ")[0]!;
  const pro = call.side === "job" ? PEOPLE.find((p) => p.name === call.person) : undefined;
  const there = (pro && pointOf(pro)) ?? JOBS[call.id];
  const here = (placeOf(me.hall) ?? PLACES[0]!).at;
  const way = useMemo(() => (there ? between(here, there) : undefined), [here, there]);
  const shrink = () => changeCall({ small: true });
  // Android's back button shrinks the call. It never hangs up.
  useEffect(() => {
    // The keyboard would cover Answer and Decline.
    Keyboard.dismiss();
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      changeCall({ small: true });
      return true;
    });
    return () => back.remove();
  }, []);
  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => setSent(false), 2200);
    return () => clearTimeout(t);
  }, [sent]);
  return (
    <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, { zIndex: 10, backgroundColor: "#0a0e1c" }]}>
      {/* Loading under the ringing, so it's there when they pick up. In a browser that would hold up the ringing. */}
      <View style={StyleSheet.absoluteFill} aria-hidden={!call.since} importantForAccessibility={call.since ? "auto" : "no-hide-descendants"} accessibilityElementsHidden={!call.since}>
        {call.video ? <Bench call={call} /> : (!!call.since || Platform.OS !== "web") && <Way from={here} to={there} call={call} name={name} />}
      </View>
      {!call.since && <RingingScreen call={call} />}
      <View pointerEvents="box-none" style={{ position: "absolute", top: top + 10, left: 14, right: 14, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
        <Press onPress={shrink} accessibilityLabel="Make the call small" style={s.round}>
          <Minimize2 color={C.ink} size={19} />
        </Press>
        {call.video && <Self front={front} onFlip={() => setFront(!front)} />}
      </View>
      {!!call.since && (
      <Animated.View entering={SlideInDown.duration(420).easing(Easing.out(Easing.cubic))} style={[s.sheet, { paddingBottom: bottom + 14 }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 13 }}>
          <Face name={call.person} size={54} />
          <View style={{ flex: 1 }}>
            <T size={19} numberOfLines={1} accessibilityRole="header">
              {call.person}
            </T>
            <T size={14} muted numberOfLines={1}>
              {call.about}
            </T>
          </View>
          <Time call={call} color={C.ink} />
        </View>
        {way && !call.video && (
          <View style={{ flexDirection: "row", marginTop: 15, paddingVertical: 11, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line }}>
            {[
              [`${name} is`, `About ${way.minutes} min away`],
              ["Distance", farWords(way.km)],
            ].map(([k, v]) => (
              <View key={k} style={{ flex: 1 }}>
                <T size={12} muted>
                  {k}
                </T>
                <T size={14} medium numberOfLines={1}>
                  {v}
                </T>
              </View>
            ))}
          </View>
        )}
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 17 }}>
            <Key label="Mute" Icon={call.muted ? MicOff : Mic} on={call.muted} onPress={() => changeCall({ muted: !call.muted })} />
            {call.video ? (
              <Key
                label={sent ? "Sent" : "Photo"}
                Icon={Camera}
                onPress={() => {
                  tell(call, { from: "you", at: "Now", kind: call.fixed ? "photo-after" : "photo-before" });
                  thud();
                  setSent(true);
                }}
              />
            ) : (
              <Key label={call.speaker ? "Speaker" : "Earpiece"} hint="Speaker" Icon={call.speaker ? Volume2 : Ear} on={call.speaker} onPress={() => changeCall({ speaker: !call.speaker })} />
            )}
            <Key label="Video" Icon={call.video ? Video : VideoOff} on={call.video} onPress={() => changeCall({ video: !call.video, speaker: !call.video || call.speaker })} />
            <Key
              label="Chat"
              Icon={MessageCircle}
              onPress={() => {
                shrink();
                router.navigate(`/chat/${call.id}`);
              }}
            />
            <Key label="End" Icon={PhoneOff} end onPress={endCall} />
          </View>
        <T size={12} muted style={{ textAlign: "center", marginTop: 13 }}>
          Preview. Nobody is really called yet.
        </T>
      </Animated.View>
      )}
    </View>
  );
}

const Key = ({ label, hint, Icon, on, end, onPress }: { label: string; /** What it’s called out loud, when the word under it changes. */ hint?: string; Icon: LucideIcon; on?: boolean; end?: boolean; onPress: () => void }) => (
  <Press
    accessibilityLabel={hint ?? label}
    accessibilityState={{ selected: on }}
    onPress={() => {
      tick();
      onPress();
    }}
    style={{ alignItems: "center", gap: 6 }}
  >
    <View style={{ width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", backgroundColor: end ? C.red : on ? C.btn : "#eceff6" }}>
      <Icon color={end || on ? C.white : C.ink} size={22} />
    </View>
    <T size={12} maxFontSizeMultiplier={1.2}>
      {label}
    </T>
  </Press>
);

/** On a voice call: where the two of you are. */
function Way({ from, to, call, name }: { from: Point; to?: Point; call: Call; name: string }) {
  const { height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const map = useRef<City>(null);
  const pad = { top: top + 90, bottom: 70, left: 70, right: 70 };
  return (
    <View style={{ height: height * 0.68, overflow: "hidden" }}>
      <CityMap
        ref={map}
        style={{ flex: 1 }}
        you={from}
        to={to}
        pins={to ? [{ id: call.id, trade: call.trade, at: to, name, label: name, on: true }] : []}
        onReady={() => (to ? map.current?.both(from, to, pad) : map.current?.go(from, 14, pad))}
      />
      <View style={{ position: "absolute", left: 12, bottom: 34, right: 60, alignItems: "flex-start" }}>
        <Credit />
      </View>
    </View>
  );
}

/** On a video call: their camera, pointed at the thing on the counter. */
function Bench({ call }: { call: Call }) {
  const { width, height } = useWindowDimensions();
  const h = height * 0.98;
  const size = Math.min(width * 0.94, height * 0.5);
  return (
    <View style={StyleSheet.absoluteFill}>
      <Image source={HOME} blurRadius={call.since ? 0 : 18} style={{ position: "absolute", top: -h * 0.06, height: h, width: h * 4, left: width / 2 - h * 1.95 }} />
      <View style={{ position: "absolute", top: h * 0.745 - size * 0.86, left: (width - size) / 2, opacity: call.since ? 1 : 0.25 }}>
        <Thing trade={call.trade} fixed={call.fixed} size={size} live />
      </View>
    </View>
  );
}

/** You, from this phone's own camera. The picture goes nowhere. */
function Self({ front, onFlip }: { front: boolean; onFlip: () => void }) {
  const [may, ask] = useCameraPermissions();
  useEffect(() => {
    if (may && !may.granted && may.canAskAgain) void ask();
  }, [may, ask]);
  return (
    <View style={{ width: 112, height: 156, borderRadius: 18, overflow: "hidden", borderWidth: 2, borderColor: C.white, backgroundColor: "#1a2142", boxShadow: SHADOW }}>
      {may?.granted ? (
        <CameraView facing={front ? "front" : "back"} mute style={{ flex: 1 }} />
      ) : (
        <View style={{ flex: 1, justifyContent: "center", padding: 9 }}>
          <T size={12} color={C.white} style={{ textAlign: "center" }}>
            {may && !may.canAskAgain ? "Your camera is off for UniFix. Turn it on in Settings." : "Your camera is off"}
          </T>
        </View>
      )}
      <Press onPress={onFlip} accessibilityLabel="Switch camera" hitSlop={8} style={{ position: "absolute", right: 6, bottom: 6, width: 32, height: 32, borderRadius: 16, backgroundColor: "rgba(10,14,28,0.65)", alignItems: "center", justifyContent: "center" }}>
        <SwitchCamera color={C.white} size={16} />
      </Press>
    </View>
  );
}

const s = StyleSheet.create({
  round: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.white, alignItems: "center", justifyContent: "center", boxShadow: SHADOW },
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, paddingTop: 18, paddingHorizontal: 20, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: C.white },
});
