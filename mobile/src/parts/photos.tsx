import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { Camera, X } from "lucide-react-native";
import { View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import { toast } from "@/parts/toast";
import { C, SHADOW } from "@/theme";
import { Button, Press, T } from "@/ui";

const MOST = 3;

/** Photos of what's broken, and the buttons to add them. */
export function Photos({ all, onChange }: { all: string[]; onChange: (all: string[]) => void }) {
  const add = async (camera: boolean) => {
    if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return toast("Allow the camera for UniFix in your phone’s settings first.", true);
    const how = { mediaTypes: ["images" as const], quality: 0.7 };
    const got = camera ? await ImagePicker.launchCameraAsync(how) : await ImagePicker.launchImageLibraryAsync({ ...how, allowsMultipleSelection: true, selectionLimit: MOST - all.length });
    if (!got.canceled) onChange([...all, ...got.assets.map((a) => a.uri)].slice(0, MOST));
  };
  return (
    <View style={{ gap: 10 }}>
      {all.length > 0 && (
        <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap", marginTop: 4 }}>
          {all.map((p, i) => (
            <Animated.View key={p} entering={ZoomIn.duration(220)}>
              <View style={{ padding: 5, paddingBottom: 14, backgroundColor: C.white, boxShadow: SHADOW, transform: [{ rotate: `${[-3, 2, -1.5][i]}deg` }] }}>
                <Image source={{ uri: p }} accessibilityLabel={`Your photo ${i + 1}`} style={{ width: 74, height: 74 }} contentFit="cover" />
                <Press onPress={() => onChange(all.filter((x) => x !== p))} accessibilityLabel={`Remove photo ${i + 1}`} hitSlop={10} style={{ position: "absolute", top: -7, right: -7, width: 24, height: 24, borderRadius: 12, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}>
                  <X color={C.white} size={14} />
                </Press>
              </View>
            </Animated.View>
          ))}
        </View>
      )}
      {all.length < MOST && (
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Button kind="second" icon={<Camera color={C.brand} size={18} />} onPress={() => void add(true)}>
            Take a photo
          </Button>
          <Button kind="second" onPress={() => void add(false)}>
            Pick one
          </Button>
        </View>
      )}
      {!all.length && (
        <T size={13} muted>
          A photo gets you a fairer price.
        </T>
      )}
    </View>
  );
}
