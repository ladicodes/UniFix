import { useSyncExternalStore } from "react";
import { useLocation } from "react-router";

const never = () => () => {};
/** A value from the address, like ?with=. Null while the page is still the plain HTML it was sent as. */
export function useParam(name: string) {
  const { search } = useLocation();
  const ready = useSyncExternalStore(never, () => true, () => false);
  return ready ? new URLSearchParams(search).get(name) : null;
}
