// Who is signed in, shared by the bar and the account pages.
import { useEffect, useSyncExternalStore } from "react";
import { api } from "./api";
import type { User } from "./types";

let user: User | null = null;
let asked = false;
const listeners = new Set<() => void>();

export function setSession(next: User | null) {
  user = next;
  asked = true;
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
    api.me().then((u) => u && setSession(u), () => (asked = false));
  }, []);
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => user,
    () => null,
  );
}
