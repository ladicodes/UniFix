import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { useEffect, useRef } from "react";
import { Platform, Vibration } from "react-native";
import type { Call } from "@/lib/call";
import { deskNow } from "@/lib/desk";

// Made by scripts/sounds.py.
const FILES = {
  offer: require("../../assets/sounds/offer.wav"),
  good: require("../../assets/sounds/good.wav"),
  said: require("../../assets/sounds/said.wav"),
  wrong: require("../../assets/sounds/wrong.wav"),
  ring: require("../../assets/sounds/ring.wav"),
  calling: require("../../assets/sounds/calling.wav"),
  ringing: require("../../assets/sounds/ringing.wav"),
  answered: require("../../assets/sounds/answered.wav"),
  ended: require("../../assets/sounds/ended.wav"),
};
type Sound = keyof typeof FILES;
const players: Partial<Record<Sound, AudioPlayer>> = {};

/** Where a call comes out: loud, or only at your ear. Nothing while there's no call. */
let out: "speaker" | "ear" | null = null;
const route = (always: boolean) =>
  // iPhones only use the earpiece while the microphone is allowed too.
  setAudioModeAsync({ playsInSilentMode: always || out !== null, interruptionMode: "mixWithOthers", allowsRecording: out !== null, shouldRouteThroughEarpiece: out === "ear" });
/** A browser has no earpiece, so there it's only quieter. */
const loudness = () => (Platform.OS === "web" && out === "ear" ? 0.2 : 1);

/** A sound must never stop the app, so anything that goes wrong is let go. */
async function play(name: Sound, { loop = false, always = false } = {}) {
  try {
    // Music keeps playing under it. A phone on silent stays silent, except for a call you made yourself.
    await route(always);
    const player = (players[name] ??= createAudioPlayer(FILES[name]));
    player.loop = loop;
    player.volume = loudness();
    await player.seekTo(0);
    player.play();
  } catch {
    // No sound then.
  }
}
const stop = (name: Sound) => {
  try {
    players[name]?.pause();
  } catch {
    // It wasn't playing.
  }
};

/** The app's own small sounds. Off when "Sounds" is off in your details. */
export const chime = (name: "offer" | "good" | "said" | "wrong") => void (deskNow().me.sounds && play(name));

/** What you hear on a call: being put through, theirs ringing, yours ringing, picked up, and hung up. */
export function useCallSounds(call: Call | null) {
  const at = !call ? "none" : call.since ? "on" : call.incoming ? "ring" : call.ringing ? "ringing" : "calling";
  const was = useRef(at);
  // Your phone rings out loud. Once you're on a call, it's the speaker button that decides.
  const way = !call ? null : call.speaker || at === "ring" ? "speaker" : "ear";
  const wayWas = useRef(way);
  useEffect(() => {
    const before = wayWas.current;
    wayWas.current = way;
    if (way === before) return;
    if (!way) {
      // After the sound of hanging up, which should come out where the call did.
      const t = setTimeout(() => {
        out = null;
        void route(false).catch(() => {});
      }, 900);
      return () => clearTimeout(t);
    }
    out = way;
    Object.values(players).forEach((p) => (p.volume = loudness()));
    void route(true).catch(() => {});
    // Something to hear, so you know where it's coming from now.
    if (before && at === "on") void play("answered", { always: true });
    // Only when it changes sides, not when the call moves on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [way]);
  useEffect(() => {
    const before = was.current;
    was.current = at;
    if (at === "on" && before !== "on") void play("answered", { always: true });
    if (at === "none" && before !== "none") void play("ended", { always: before !== "ring" });
    if (at !== "ring" && at !== "ringing" && at !== "calling") return;
    let over = false;
    void play(at, { loop: true, always: at !== "ring" }).then(() => over && stop(at));
    if (at === "ring" && Platform.OS !== "web") Vibration.vibrate([0, 500, 300, 500, 1500], true);
    return () => {
      over = true;
      stop(at);
      if (at === "ring" && Platform.OS !== "web") Vibration.cancel();
    };
  }, [at]);
}
