import { MessageCircle, Mic, MicOff, Phone, PhoneOff, Ear, Video, VideoOff, Volume2 } from "lucide-react-native";
import { useEffect, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { cancelAnimation, Easing, FadeIn, FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import { answerCall, changeCall, endCall, tell, type Call } from "@/lib/call";
import { C } from "@/theme";
import { Face, Press, T, Thing, thud, tick } from "@/ui";

/** How long each sound takes to go round (scripts/sounds.py), so what you see keeps time with what you hear. */
const BEAT = { ringing: 3000, incoming: 2800 };
const FACE = 128;

/** Before anyone has picked up: being put through, ringing at their end, or ringing at yours. */
export function RingingScreen({ call }: { call: Call }) {
  const { bottom, top } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [texting, setTexting] = useState(false);
  const at = call.incoming ? "incoming" : call.ringing ? "ringing" : "calling";
  const name = call.person.split(" ")[0]!;
  const short = height < 700;
  const decline = (text?: string) => {
    tick();
    endCall();
    if (text) tell(call, { from: "you", at: "Now", text });
  };
  return (
    <Animated.View entering={FadeIn.duration(180)} style={[StyleSheet.absoluteFill, { backgroundColor: C.brand, overflow: "hidden", paddingTop: top + (short ? 62 : 84), paddingBottom: bottom + 20 }]}>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <View style={{ width: FACE, height: FACE, alignItems: "center", justifyContent: "center" }}>
          {at === "calling" ? <Reaching /> : <Waves key={at} beat={BEAT[at]} />}
          <View style={{ padding: 5, borderRadius: 99, backgroundColor: C.white }}>
            <Face name={call.person} size={FACE - 10} />
          </View>
        </View>
        <T size={31} color={C.white} numberOfLines={1} accessibilityRole="header" style={{ marginTop: short ? 26 : 40, paddingHorizontal: 20 }}>
          {call.person}
        </T>
        <View accessible accessibilityLiveRegion="polite" accessibilityLabel={at === "incoming" ? `${name} is calling you` : at === "ringing" ? `Ringing ${name}’s phone` : `Calling ${name}`} style={{ flexDirection: "row", alignItems: "center", marginTop: 5 }}>
            <T size={16} color={C.white}>
              {at === "incoming" ? (call.video ? "is video calling you" : "is calling you") : at === "ringing" ? "Ringing" : "Calling"}
            </T>
          {at !== "incoming" && <Dots />}
        </View>
      </View>

      <View style={{ marginHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 12, padding: 10, paddingRight: 16, borderRadius: 20, backgroundColor: C.white }}>
        <View style={{ width: 62, height: 62, borderRadius: 13, overflow: "hidden", alignItems: "center", justifyContent: "flex-end", backgroundColor: "#dfe5f3" }}>
          <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 14, backgroundColor: C.wood }} />
          <Thing trade={call.trade} what={call.about} fixed={call.fixed} size={58} />
        </View>
        <View style={{ flex: 1 }}>
          <T size={13} muted>
            About
          </T>
          <T medium numberOfLines={2}>
            {call.about}
          </T>
        </View>
      </View>

      {call.incoming ? (
        <View style={{ marginTop: short ? 18 : 26 }}>
          {texting ? (
            <Animated.View entering={FadeInDown.duration(220)} style={{ marginHorizontal: 16, gap: 8, marginBottom: 20 }}>
              {["I’ll call you back soon.", "Send me a message instead.", "I’m in a lecture."].map((w) => (
                <Press key={w} onPress={() => decline(w)} accessibilityLabel={`Decline and say: ${w}`} style={{ minHeight: 46, justifyContent: "center", paddingHorizontal: 18, borderRadius: 23, backgroundColor: "rgba(255,255,255,0.18)" }}>
                  <T color={C.white}>{w}</T>
                </Press>
              ))}
            </Animated.View>
          ) : null}
          <View style={{ flexDirection: "row", justifyContent: "space-around", alignItems: "flex-start", paddingHorizontal: 14 }}>
            <Big label="Decline" Icon={PhoneOff} back={C.red} ink={C.white} onPress={() => decline()} />
            <Big label="Message" Icon={MessageCircle} back="rgba(255,255,255,0.18)" ink={C.white} small on={texting} onPress={() => (tick(), setTexting(!texting))} />
            <Big
              label="Answer"
              Icon={Phone}
              back={C.white}
              ink={C.brand}
              shakes
              onPress={() => {
                thud();
                answerCall();
              }}
            />
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginTop: short ? 18 : 28, paddingHorizontal: 20 }}>
          <Big label="Mute" Icon={call.muted ? MicOff : Mic} small on={call.muted} onPress={() => (tick(), changeCall({ muted: !call.muted }))} />
          <Big label={call.speaker ? "Speaker" : "Earpiece"} says="Speaker" Icon={call.speaker ? Volume2 : Ear} small on={call.speaker} onPress={() => (tick(), changeCall({ speaker: !call.speaker }))} />
          <Big label="Video" Icon={call.video ? Video : VideoOff} small on={call.video} onPress={() => (tick(), changeCall({ video: !call.video, speaker: !call.video || call.speaker }))} />
          <Big label="End" Icon={PhoneOff} small back={C.red} ink={C.white} onPress={() => decline()} />
        </View>
      )}
      <T size={12} color="rgba(255,255,255,0.85)" style={{ textAlign: "center", marginTop: 16 }}>
        Preview. Nobody is really called yet.
      </T>
    </Animated.View>
  );
}

function Big({ label, says, Icon, on, small, back = "rgba(255,255,255,0.18)", ink = C.white, shakes, onPress }: { label: string; says?: string; Icon: typeof Phone; on?: boolean; small?: boolean; back?: string; ink?: string; shakes?: boolean; onPress: () => void }) {
  const size = small ? 62 : 78;
  const icon = <Icon color={on ? C.brand : ink} size={small ? 24 : 30} strokeWidth={1.9} />;
  return (
    <Press onPress={onPress} accessibilityLabel={says ?? label} accessibilityState={on === undefined ? {} : { selected: on }} style={{ minWidth: 70, alignItems: "center", gap: 8 }}>
      <View style={{ height: small ? 62 : 78, justifyContent: "center" }}>
        <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center", backgroundColor: on ? C.white : back }}>{shakes ? <Shake>{icon}</Shake> : icon}</View>
      </View>
      <T size={13} color={C.white} maxFontSizeMultiplier={1.2}>
        {label}
      </T>
    </Press>
  );
}

/** The phone on Answer jumps with each half of the ring. */
function Shake({ children }: { children: React.ReactNode }) {
  const still = useReducedMotion();
  const turn = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    const jump = () => [-16, 14, -12, 10, -6, 0].map((v) => withTiming(v, { duration: 75 }));
    const [a, ...b] = jump();
    const [c, ...d] = jump();
    turn.value = withRepeat(withSequence(a!, ...b, withDelay(350, c!), ...d, withDelay(BEAT.incoming - 1250, withTiming(0, { duration: 0 }))), -1);
    return () => cancelAnimation(turn);
  }, [turn, still]);
  const go = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  return <Animated.View style={go}>{children}</Animated.View>;
}

/** Being put through: a short line going round, looking for them. */
function Reaching() {
  const still = useReducedMotion();
  const go = useSharedValue(0);
  useEffect(() => {
    if (!still) go.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.linear }), -1);
    return () => cancelAnimation(go);
  }, [go, still]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${go.value * 360}deg` }] }));
  const size = FACE + 36;
  const r = size / 2 - 3;
  return (
    <Animated.View style={[{ position: "absolute", width: size, height: size }, spin]}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.28)" strokeWidth={2} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.white} strokeWidth={3.5} strokeLinecap="round" strokeDasharray={[r * 1.3, r * 10]} fill="none" />
      </Svg>
    </Animated.View>
  );
}

/** Ringing: waves leave the face as the tone sounds, then it rests until the next one. */
function Waves({ beat }: { beat: number }) {
  const still = useReducedMotion();
  const go = useSharedValue(still ? 0.3 : 0);
  useEffect(() => {
    if (!still) go.value = withRepeat(withTiming(1, { duration: beat, easing: Easing.linear }), -1);
    return () => cancelAnimation(go);
  }, [go, still, beat]);
  return (
    <>
      {[0, 0.13, 0.26].map((from) => (
        <Wave key={from} go={go} from={from} />
      ))}
    </>
  );
}
function Wave({ go, from }: { go: SharedValue<number>; from: number }) {
  const look = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (go.value - from) / 0.7));
    const out = 1 - (1 - t) * (1 - t);
    return { opacity: t === 0 ? 0 : 0.34 * (1 - t), transform: [{ scale: 1 + out * 1.1 }] };
  });
  return <Animated.View style={[{ position: "absolute", width: FACE, height: FACE, borderRadius: FACE / 2, backgroundColor: C.white }, look]} />;
}

function Dots() {
  const still = useReducedMotion();
  const go = useSharedValue(0);
  useEffect(() => {
    if (!still) go.value = withRepeat(withTiming(4, { duration: 1600, easing: Easing.linear }), -1);
    return () => cancelAnimation(go);
  }, [go, still]);
  return (
    <View aria-hidden style={{ flexDirection: "row", gap: 3, marginLeft: 4, marginTop: 7 }}>
      {[1, 2, 3].map((n) => (
        <Dot key={n} n={n} go={go} still={still} />
      ))}
    </View>
  );
}
function Dot({ n, go, still }: { n: number; go: SharedValue<number>; still: boolean }) {
  const look = useAnimatedStyle(() => ({ opacity: still || go.value >= n ? 1 : 0.25 }));
  return <Animated.View style={[{ width: 4, height: 4, borderRadius: 2, backgroundColor: C.white }, look]} />;
}
