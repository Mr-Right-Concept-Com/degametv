import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";

// The listings screen is written (docs/mobile/whats-on-screen.tsx.txt) and replaces this one
// as soon as the phone can read the shared DeGame listings; nothing here is invented data.
export default function LaunchScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-1 justify-end bg-background px-margin"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 32 }}
    >
      <Text className="font-extrabold text-foreground" style={{ fontSize: 44, lineHeight: 52, letterSpacing: -1 }}>
        De<Text className="font-extrabold text-primary" style={{ fontSize: 44, lineHeight: 52, letterSpacing: -1 }}>Game</Text>
      </Text>
      <Text className="mt-stack text-muted-foreground" style={{ fontSize: 17, lineHeight: 22 }}>
        Premieres and live events will be listed here.
      </Text>
    </View>
  );
}
