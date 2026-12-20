import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { FlatList, Platform, Pressable, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { Notice, RowsSkeleton, ScreenTitle } from "@/components/states";
import { Text } from "@/components/ui/Text";
import { listMyPasses, type ListMyPassesOutput } from "@/lib/api.gen";
import { whenLabel } from "@/lib/format";
import { useSession } from "@/lib/supabase-auth";
import { hairline, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

type Pass = ListMyPassesOutput["passes"][number];

const kindLabel: Record<string, string> = {
  live: "Live pass",
  replay: "Replay pass",
  combo: "Live and replay pass",
  screening: "Premiere pass",
};

const statusLabel: Record<Pass["status"] | "__unknown__", string> = {
  active: "Active",
  upcoming: "Upcoming",
  expired: "Expired",
  refunded: "Refunded",
  revoked: "Revoked",
  __unknown__: "Other",
};

function PassRow({ pass, last }: { pass: Pass; last: boolean }) {
  const title = pass.eventTitle ?? "Event no longer listed";
  const status = statusLabel[pass.status] ?? statusLabel.__unknown__;
  const kind = kindLabel[pass.kind] ?? "Pass";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${kind}, ${status}`}
      disabled={!pass.eventId || !pass.eventTitle}
      onPress={() => pass.eventId && router.push({ pathname: "/event/[id]", params: { id: pass.eventId } })}
      className="flex-row items-center gap-item px-margin active:bg-secondary"
    >
      <View className="my-item overflow-hidden rounded-control bg-muted" style={{ width: 56, height: 84 }}>
        {pass.posterUrl ? (
          <Image source={{ uri: pass.posterUrl }} contentFit="cover" transition={200} style={{ width: 56, height: 84 }} />
        ) : undefined}
      </View>
      <View className="flex-1 justify-center self-stretch border-border" style={{ borderBottomWidth: last ? 0 : hairline }}>
        <Text className="font-semibold text-foreground" style={{ fontSize: 17, lineHeight: 22 }}>
          {title}
        </Text>
        <Text className="mt-inline text-muted-foreground" style={{ fontSize: 15, lineHeight: 20 }}>
          {kind} · {whenLabel(pass.startsAt)}
        </Text>
        <Text
          className={pass.status === "active" ? "mt-inline font-semibold text-foreground" : "mt-inline text-muted-foreground"}
          style={{ fontSize: 13, lineHeight: 18 }}
        >
          {status}
        </Text>
      </View>
    </Pressable>
  );
}

export default function PassesScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const colors = useThemeColors();
  const { session, loading: sessionLoading } = useSession();
  const signedIn = Boolean(session);
  const { load, refreshing, retry, refresh } = useLoad(listMyPasses, "your passes", signedIn);

  // A pass bought on the website shows up when the viewer comes back to this tab.
  useFocusEffect(
    useCallback(() => {
      if (signedIn) void refresh();
    }, [signedIn, refresh]),
  );

  const passes = signedIn && load.state === "ready" ? load.data.passes : [];
  const top = Platform.OS === "ios" ? 0 : insets.top;

  return (
    <FlatList
      className="flex-1 bg-background"
      data={passes}
      keyExtractor={(pass) => pass.id}
      renderItem={({ item, index }) => <PassRow pass={item} last={index === passes.length - 1} />}
      contentContainerStyle={{ paddingTop: top + 16, paddingBottom: clearance + 24, flexGrow: 1 }}
      refreshControl={
        signedIn ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.foreground} /> : undefined
      }
      ListHeaderComponent={<ScreenTitle>Passes</ScreenTitle>}
      ListEmptyComponent={
        sessionLoading || (signedIn && load.state === "loading") ? (
          <RowsSkeleton label="Loading your passes" />
        ) : !signedIn ? (
          <SignInPrompt message="Your tickets for premieres and live events are kept with your DeGame account." />
        ) : load.state === "failed" ? (
          <Notice title="Passes didn't load" message={load.message} action="Try again" onAction={retry} />
        ) : (
          <Notice
            title="No passes yet"
            message="Tickets you buy for a premiere or live event appear here."
            action="See what's on"
            onAction={() => router.navigate("/")}
            tone="tinted"
          />
        )
      }
    />
  );
}
