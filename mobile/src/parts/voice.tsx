import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder } from "expo-audio";
import { ArrowUp, Mic, Pause, Play, Trash2 } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useOnCall } from "@/parts/call";
import { toast } from "@/parts/toast";
import { C } from "@/theme";
import { Press, T, tick } from "@/ui";

const BARS = 24;
const MOST = 180;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, "0")}`;
/** What the phone calls loudness, from -160 to 0, as a bar from 0 to 1. Talking sits between -50 and -5. */
const loud = (db?: number) => Math.min(1, Math.max(0.08, ((db ?? -50) + 50) / 45));
/** Any number of readings as a fixed number of bars. */
const squeeze = (all: number[]) => Array.from({ length: BARS }, (_, i) => all[Math.floor((i / BARS) * all.length)] ?? 0.08);

export interface Note {
  sound: string;
  voice: string;
  levels: number[];
}

/** In place of the message box while you talk. It starts by itself. */
export function Recorder({ onSend, onStop }: { onSend: (n: Note) => void; onStop: () => void }) {
  const rec = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true });
  const levels = useRef<number[]>([]);
  const [shown, setShown] = useState<number[]>([]);
  const [from, setFrom] = useState(0);
  const [secs, setSecs] = useState(0);
  const onCall = useOnCall();
  const ended = useRef(false);

  const finish = async (keep: boolean) => {
    if (ended.current) return;
    ended.current = true;
    const long = from ? (Date.now() - from) / 1000 : 0;
    try {
      if (from) await rec.stop();
      await setAudioModeAsync({ allowsRecording: false });
    } catch {
      // It had already stopped.
    }
    if (keep && long < 1) toast("Too short. Tap the mic, talk, then send.", true);
    else if (keep && rec.uri) onSend({ sound: rec.uri, voice: clock(long), levels: squeeze(levels.current) });
    else if (keep) toast("That didn’t record. Try again.", true);
    onStop();
  };
  const latest = useRef(finish);
  useEffect(() => void (latest.current = finish));

  useEffect(() => {
    let gone = false;
    void (async () => {
      try {
        if (!(await requestRecordingPermissionsAsync()).granted) {
          toast("Allow the microphone for UniFix in your phone’s settings first.", true);
          return onStop();
        }
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await rec.prepareToRecordAsync();
        if (gone) return;
        rec.record();
        tick();
        setFrom(Date.now());
      } catch {
        toast("The microphone isn’t free right now.", true);
        if (!gone) onStop();
      }
    })();
    return () => {
      gone = true;
      if (!ended.current) void setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when it opens
  }, []);
  useEffect(() => {
    if (!from) return;
    const t = setInterval(() => {
      const s = (Date.now() - from) / 1000;
      setSecs(s);
      levels.current.push(loud(rec.getStatus().metering));
      setShown(levels.current.slice(-BARS));
      if (s >= MOST) void latest.current(true);
    }, 100);
    return () => clearInterval(t);
  }, [from, rec]);
  // A call needs the microphone.
  useEffect(() => {
    if (onCall) void latest.current(false);
  }, [onCall]);

  return (
    <Animated.View entering={FadeIn.duration(160)} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8 }}>
      <Press onPress={() => void finish(false)} accessibilityLabel="Throw it away" style={{ width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" }}>
        <Trash2 color={C.red} size={20} />
      </Press>
      <Dot />
      <T accessibilityLabel={`Recording, ${clock(secs)}`} style={{ width: 40, fontVariant: ["tabular-nums"] }}>
        {clock(secs)}
      </T>
      <View aria-hidden style={{ flex: 1, height: 30, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 3, overflow: "hidden" }}>
        {shown.map((l, i) => (
          <View key={i} style={{ width: 3, height: 4 + l * 24, borderRadius: 2, backgroundColor: C.brand }} />
        ))}
      </View>
      <Press onPress={() => void finish(true)} accessibilityLabel="Send the voice note" style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" }}>
        <ArrowUp color={C.white} size={20} />
      </Press>
    </Animated.View>
  );
}

/** Blinks while it's listening. */
function Dot() {
  const still = useReducedMotion();
  const on = useSharedValue(1);
  useEffect(() => {
    if (!still) on.value = withRepeat(withTiming(0.25, { duration: 620 }), -1, true);
  }, [on, still]);
  const style = useAnimatedStyle(() => ({ opacity: on.value }));
  return <Animated.View style={[{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.red }, style]} />;
}

const Bars = ({ levels, own, upTo }: { levels: number[]; own: boolean; upTo: number }) => (
  <View aria-hidden style={{ flexDirection: "row", alignItems: "center", gap: 2.5, height: 26 }}>
    {levels.map((l, i) => (
      <View key={i} style={{ width: 3, height: 4 + l * 20, borderRadius: 2, opacity: i / levels.length < upTo ? 1 : 0.42, backgroundColor: own ? C.white : C.brand }} />
    ))}
  </View>
);

/** A voice note you can play. */
export function Voice({ sound, voice, levels, own }: { sound: string; voice: string; levels?: number[]; own: boolean }) {
  const player = useAudioPlayer(sound);
  const now = useAudioPlayerStatus(player);
  const ink = own ? C.white : C.ink;
  const Icon = now.playing ? Pause : Play;
  const toggle = async () => {
    tick();
    if (now.playing) return player.pause();
    try {
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (now.didJustFinish || (now.duration > 0 && now.currentTime >= now.duration - 0.05)) await player.seekTo(0);
      player.play();
    } catch {
      toast("That voice note won’t play.", true);
    }
  };
  const done = now.duration > 0 && now.currentTime >= now.duration - 0.05;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Press onPress={() => void toggle()} accessibilityLabel={now.playing ? "Pause" : `Play the voice note, ${voice}`} hitSlop={5} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: own ? C.white : C.brand, alignItems: "center", justifyContent: "center" }}>
        <Icon color={own ? C.brand : C.white} fill={own ? C.brand : C.white} size={17} />
      </Press>
      <Bars levels={levels ?? squeeze([])} own={own} upTo={now.duration && !done ? now.currentTime / now.duration : 1} />
      <T size={13} color={ink} style={{ fontVariant: ["tabular-nums"] }}>
        {now.playing ? clock(now.currentTime) : voice}
      </T>
    </View>
  );
}

/** What the send button is while there's nothing to send. */
export const MicKey = ({ onPress }: { onPress: () => void }) => (
  <Press onPress={onPress} accessibilityLabel="Record a voice note" style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: C.btn, alignItems: "center", justifyContent: "center" }}>
    <Mic color={C.white} size={20} />
  </Press>
);
