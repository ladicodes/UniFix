// Who is signed in, shared by the bar and the account pages.
import { useEffect, useSyncExternalStore } from "react";
import { api } from "./api";
import type { User } from "./types";

let user: User | null = null;
let asked = false;
/** True once we've heard whether anyone is signed in. */
let known = false;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function setSession(next: User | null) {
  user = next;
  asked = true;
  known = true;
  listeners.forEach((l) => l());
}

export async function signOut() {
  await api.signOut();
  setSession(null);
}

export function useSession() {
  useEffect(() => {
    if (asked) return;
    asked = true;
    // If the server can't be reached, the bar just keeps offering "Sign in".
    const nobody = () => {
      known = true;
      listeners.forEach((l) => l());
    };
    api.me().then(
      (u) => (u ? setSession(u) : nobody()),
      () => {
        asked = false;
        nobody();
      },
    );
  }, []);
  return useSyncExternalStore(subscribe, () => user, () => null);
}

/** False for the moment before we know whether anyone is signed in. Use it along with useSession, which does the asking. */
export const useSessionKnown = () => useSyncExternalStore(subscribe, () => known, () => false);
