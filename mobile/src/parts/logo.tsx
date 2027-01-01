import Svg, { Path } from "react-native-svg";
import { C } from "@/theme";

// The logo in its own units: the U, the piece that comes off it, and the rest of the name.
export const U = "M6 5h13v20a5 5 0 0 0 10 0v-2.500L33 19l3 5.500 6-5V25a18 18 0 0 1-36 0z";
export const PIECE = "M29 5h13v11l-5.500 4.500-3-5.500-4.500 4z";
export const NAME = "M50 43V24.6V12.9H56.2L56 22.1H57Q57.8 18.7 59.2 16.5Q60.5 14.3 62.6 13.2Q64.8 12.1 67.6 12.1Q72.7 12.1 75.4 15.8Q78.1 19.4 78.1 27V43H70.8V27.8Q70.8 22.9 69.3 20.6Q67.8 18.3 65 18.3Q62.5 18.3 60.8 19.8Q59.1 21.4 58.3 23.8Q57.4 26.3 57.3 29.3V43ZM84.6 43V12.9H91.9V43ZM88.2 8.2Q86 8.2 84.9 7.2Q83.7 6.3 83.7 4.5Q83.7 2.7 84.9 1.8Q86 0.8 88.2 0.8Q90.5 0.8 91.7 1.8Q92.9 2.7 92.9 4.5Q92.9 6.3 91.7 7.2Q90.5 8.2 88.2 8.2ZM99.3 43V5H106.6V43ZM102.6 28.1V22H124.7V28.1ZM102.6 11.3V5H127V11.3ZM131.6 43V12.9H138.8V43ZM135.2 8.2Q133 8.2 131.8 7.2Q130.7 6.3 130.7 4.5Q130.7 2.7 131.8 1.8Q133 0.8 135.2 0.8Q137.5 0.8 138.7 1.8Q139.8 2.7 139.8 4.5Q139.8 6.3 138.7 7.2Q137.5 8.2 135.2 8.2ZM142.9 43 152.9 28 142.8 12.9H151.2L157.3 24.5H158.1L164.1 12.9H172.5L162.4 28L172.6 43H164.3L158.1 31.4H157.3L151.3 43Z";

export const Logo = ({ height = 24, color = C.brand, piece = "#8ea7ec" }: { height?: number; color?: string; piece?: string }) => (
  <Svg accessibilityLabel="UniFix" width={(height * 174) / 48} height={height} viewBox="0 0 174 48">
    <Path d={U} fill={color} />
    <Path d={PIECE} fill={piece} />
    <Path d={NAME} fill={color} />
  </Svg>
);
