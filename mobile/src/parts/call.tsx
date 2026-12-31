import { CameraView, useCameraPermissions } from "expo-camera";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Camera, Maximize2, MessageCircle, Mic, MicOff, Minimize2, PhoneOff, SwitchCamera, Video, VideoOff, Volume2, VolumeX, type LucideIcon } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { BackHandler, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { Easing, SlideInDown, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { changeCall, clock, endCall, tell, type Call } from "@/lib/call";
import { PROS } from "@/lib/campus";
import { useDesk } from "@/lib/desk";
import { CAMPUS, HOME } from "@/lib/pictures";
import { HALLS, JOB_SPOTS, route, spotOf, type Spot } from "@/lib/places";
import { C, SHADOW } from "@/theme";
import { Face, Press, T, Thing, thud, tick } from "@/ui";

const Line = Animated.createAnimatedComponent(Path);

/** How long you've been talking. */
function Time({ call, color }: { call: Call; color: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  return (
    <T size={14} medium color={color}>
      {call.since ? clock(Math.max(0, Math.round((now - call.since) / 1000))) : "Ringing"}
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
      <Press onPress={endCall} accessibilityLabel="End the call" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.red, alignItems: "center", justifyContent: "center" }}>
        <PhoneOff color={C.white} size={19} />
      </Press>
    </View>
  );
}

export function CallScreen({ call }: { call: Call }) {
  const { top, bottom } = useSafeAreaInsets();
  const { me } = useDesk();
  const [sent, setSent] = useState(false);
  const [front, setFront] = useState(true);
  const name = call.person.split(" ")[0]!;
  const pro = call.side === "job" ? PROS.find((p) => p.name === call.person) : undefined;
  const there = (pro && spotOf(pro)) ?? JOB_SPOTS[call.id];
  const here = (HALLS.find((h) => h.name === me.hall) ?? HALLS[0]!).at;
  const way = useMemo(() => (there ? route(here, there) : undefined), [here, there]);
  const shrink = () => changeCall({ small: true });
  // Android's back button shrinks the call. It never hangs up.
  useEffect(() => {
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
      {call.video ? <Bench call={call} /> : <Way line={way?.line} from={here} to={there} name={name} />}
      <View pointerEvents="box-none" style={{ position: "absolute", top: top + 10, left: 14, right: 14, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
        <Press onPress={shrink} accessibilityLabel="Make the call small" style={s.round}>
          <Minimize2 color={C.ink} size={19} />
        </Press>
        {call.video && <Self front={front} onFlip={() => setFront(!front)} />}
      </View>
      <Animated.View entering={SlideInDown.duration(420).easing(Easing.out(Easing.cubic))} style={[s.sheet, { paddingBottom: bottom + 14 }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 13 }}>
          <Ringing on={!call.since}>
            <Face name={call.person} size={54} />
          </Ringing>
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
              [`${name} is`, `${way.minutes} min walk away`],
              way.by[0] ? ["Along", way.by[0]] : ["Distance", `${way.metres} m`],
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
              off={!call.since}
              onPress={() => {
                tell(call, { from: "you", at: "Now", kind: call.fixed ? "photo-after" : "photo-before" });
                thud();
                setSent(true);
              }}
            />
          ) : (
            <Key label="Speaker" Icon={call.speaker ? Volume2 : VolumeX} on={call.speaker} onPress={() => changeCall({ speaker: !call.speaker })} />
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
    </View>
  );
}

const Key = ({ label, Icon, on, off, end, onPress }: { label: string; Icon: LucideIcon; on?: boolean; off?: boolean; end?: boolean; onPress: () => void }) => (
  <Press
    accessibilityLabel={label}
    accessibilityState={{ selected: on, disabled: off }}
    disabled={off}
    onPress={() => {
      tick();
      onPress();
    }}
    style={{ alignItems: "center", gap: 6, opacity: off ? 0.4 : 1 }}
  >
    <View style={{ width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", backgroundColor: end ? C.red : on ? C.btn : "#eceff6" }}>
      <Icon color={end || on ? C.white : C.ink} size={22} />
    </View>
    <T size={12} maxFontSizeMultiplier={1.2}>
      {label}
    </T>
  </Press>
);

function Ringing({ on, children }: { on: boolean; children: React.ReactNode }) {
  const still = useReducedMotion();
  const go = useSharedValue(0);
  useEffect(() => {
    go.value = 0;
    if (on && !still) go.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }), -1);
  }, [go, on, still]);
  const ring = useAnimatedStyle(() => ({ opacity: on ? 0.5 * (1 - go.value) : 0, transform: [{ scale: 1 + go.value * 0.45 }] }));
  return (
    <View>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 40, borderWidth: 2, borderColor: C.btn }, ring]} />
      {children}
    </View>
  );
}

/** On a voice call: the walk between the two of you. */
function Way({ line, from, to = from, name }: { line?: Spot[]; from: Spot; to?: Spot; name: string }) {
  const { width, height } = useWindowDimensions();
  const still = useReducedMotion();
  const tall = height * 0.68;
  const [W, H] = [3200, 1900];
  const px = ([a, b]: Spot) => [(a / 100) * W, (b / 100) * H] as const;
  const [a, b] = [px(from), px(to)];
  const far = Math.max(Math.abs(a[0] - b[0]) / (width * 0.62), Math.abs(a[1] - b[1]) / (tall * 0.46), 0.7);
  const z = Math.min(1.3, Math.max(width / W, tall / H, 1 / far));
  const left = Math.min(0, Math.max(width - W * z, width / 2 - ((a[0] + b[0]) / 2) * z));
  const up = Math.min(0, Math.max(tall - H * z, tall * 0.5 - ((a[1] + b[1]) / 2) * z));
  const d = line && `M${line.map((p) => px(p).map((v, i) => Math.round(v * z + (i ? up : left))).join(" ")).join("L")}`;
  const go = useSharedValue(0);
  useEffect(() => {
    if (!still) go.value = withRepeat(withTiming(1, { duration: 2400, easing: Easing.linear }), -1);
  }, [go, still]);
  const run = useAnimatedProps(() => ({ strokeDashoffset: -go.value * 340 }));
  const end = (p: readonly [number, number], word: string, square?: boolean) => (
    <View key={word} style={{ position: "absolute", left: p[0] * z + left - 60, top: p[1] * z + up - 42, width: 120, alignItems: "center" }}>
      <View style={{ paddingHorizontal: 11, paddingVertical: 4, borderRadius: 7, backgroundColor: C.white }}>
        <T size={13} medium>
          {word}
        </T>
      </View>
      <View style={{ width: 18, height: 18, marginTop: 6, borderRadius: square ? 3 : 9, borderWidth: 5, borderColor: C.white, backgroundColor: C.btn }} />
    </View>
  );
  return (
    <View aria-hidden style={{ height: tall, overflow: "hidden" }}>
      <Image source={CAMPUS} style={{ position: "absolute", left, top: up, width: W * z, height: H * z }} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(8,12,28,0.6)" }]} />
      {d && (
        <Svg width={width} height={tall} style={StyleSheet.absoluteFill}>
          <Path d={d} stroke={C.white} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Line d={d} stroke={C.brand} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray="50 290" animatedProps={run} />
        </Svg>
      )}
      {end(a, "You")}
      {line && end(b, name, true)}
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
      {!call.since && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(8,12,28,0.55)", alignItems: "center", paddingTop: height * 0.32 }]}>
          <T color={C.white}>Waiting for {call.person.split(" ")[0]}’s camera</T>
        </View>
      )}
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
