import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";

/** A screen-level message with one action: a failed load with Retry, or an empty list with its first step. */
export function Notice({
  title,
  message,
  action,
  onAction,
  tone = "default",
}: {
  title: string;
  message: string;
  action?: string;
  onAction?: () => void;
  tone?: "default" | "tinted";
}) {
  return (
    <View className="gap-item px-margin py-group">
      <Text accessibilityRole="header" className="font-bold text-foreground" style={{ fontSize: 22, lineHeight: 28 }}>
        {title}
      </Text>
      <Text className="text-muted-foreground" style={{ fontSize: 17, lineHeight: 24 }}>
        {message}
      </Text>
      {action && onAction ? (
        <Button className="mt-stack min-h-[52px]" variant={tone} onPress={onAction}>
          {action}
        </Button>
      ) : undefined}
    </View>
  );
}

/** Placeholder rows in the shape of a poster list while it loads. */
export function RowsSkeleton({ label, rows = 4 }: { label: string; rows?: number }) {
  return (
    <View accessibilityLabel={label}>
      {Array.from({ length: rows }, (_, key) => (
        <View key={key} className="flex-row items-center gap-item px-margin">
          <View className="my-item rounded-control bg-muted" style={{ width: 56, height: 84 }} />
          <View className="flex-1 gap-stack">
            <View className="rounded-control bg-muted" style={{ height: 16, width: "70%" }} />
            <View className="rounded-control bg-muted" style={{ height: 12, width: "40%" }} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** The large title at the top of a tab. */
export function ScreenTitle({ children }: { children: string }) {
  return (
    <Text
      accessibilityRole="header"
      className="px-margin pb-item font-extrabold text-foreground"
      style={{ fontSize: 34, lineHeight: 40, letterSpacing: -0.6 }}
    >
      {children}
    </Text>
  );
}
