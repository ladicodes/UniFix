import { useEffect, useState } from "react";
import { BackHandler, Keyboard, Platform } from "react-native";

/** Whether the keyboard is up. */
export function useKeys() {
  const [up, setUp] = useState(false);
  useEffect(() => {
    const [show, hide] = Platform.OS === "ios" ? (["keyboardWillShow", "keyboardWillHide"] as const) : (["keyboardDidShow", "keyboardDidHide"] as const);
    const all = [Keyboard.addListener(show, () => setUp(true)), Keyboard.addListener(hide, () => setUp(false))];
    return () => all.forEach((l) => l.remove());
  }, []);
  return up;
}

/** What Android's back button does instead of leaving the page, while `on`. */
export function useBack(on: boolean, act: () => void) {
  useEffect(() => {
    if (!on) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      act();
      return true;
    });
    return () => back.remove();
  }, [act, on]);
}
