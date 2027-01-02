import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import type { Frame } from "@/parts/cityframe";
import { PAGE } from "@/parts/citypage";

export function CityFrame({ ref, onHear }: { ref: Ref<Frame>; onHear: (message: string) => void; onFail: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const hear = useRef(onHear);
  useEffect(() => {
    hear.current = onHear;
  });
  useImperativeHandle(ref, () => ({ send: (m) => frame.current?.contentWindow?.postMessage(m, "*") }), []);
  useEffect(() => {
    const on = (e: MessageEvent) => e.source === frame.current?.contentWindow && typeof e.data === "string" && hear.current(e.data);
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);
  return <iframe ref={frame} srcDoc={PAGE} title="Map of Lagos" style={{ border: 0, width: "100%", height: "100%" }} />;
}
