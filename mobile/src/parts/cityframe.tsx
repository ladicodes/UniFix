import { useImperativeHandle, useRef, type Ref } from "react";
import { Linking } from "react-native";
import { WebView } from "react-native-webview";
import { PAGE } from "@/parts/citypage";

/** The page needs an address of its own, or the phone won't keep what it downloaded. Nothing is ever fetched from it. */
const HOME = "https://map.unifix.invalid/";

export interface Frame {
  send: (message: string) => void;
}

/** Holds the map's page on a phone. The browser has its own, in cityframe.web.tsx. */
export function CityFrame({ ref, onHear, onFail }: { ref: Ref<Frame>; onHear: (message: string) => void; onFail: () => void }) {
  const web = useRef<React.ComponentRef<typeof WebView>>(null);
  useImperativeHandle(ref, () => ({ send: (m) => web.current?.postMessage(m) }), []);
  return (
    <WebView
      ref={web}
      source={{ html: PAGE, baseUrl: HOME }}
      originWhitelist={["*"]}
      onMessage={(e) => onHear(e.nativeEvent.data)}
      onError={onFail}
      // The map's page stays the map's page.
      onShouldStartLoadWithRequest={(r) => {
        if (r.url === "about:blank" || r.url.startsWith("data:") || r.url.startsWith(HOME)) return true;
        if (r.navigationType === "click") void Linking.openURL(r.url);
        return false;
      }}
      scrollEnabled={false}
      bounces={false}
      overScrollMode="never"
      setSupportMultipleWindows={false}
      style={{ flex: 1, backgroundColor: "#e9edf6" }}
    />
  );
}
