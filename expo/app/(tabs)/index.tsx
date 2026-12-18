import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useMemo } from "react";
import { FlatList, Platform, Pressable, RefreshControl, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Notice, RowsSkeleton, ScreenTitle } from "@/components/states";
import { Text } from "@/components/ui/Text";
import { listWhatsOn, type ListWhatsOnOutput } from "@/lib/api.gen";
import { whenLabel } from "@/lib/format";
import { hairline, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

type Listing = ListWhatsOnOutput["items"][number];
type Entry = { key: string; kind: "heading"; title: string } | { key: string; kind: "listing"; item: Listing; last: boolean };

const openEvent = (id: string) => router.push({ pathname: "/event/[id]", params: { id } });

function Lead({ item, width }: { item: Listing; width: number }) {
  const colors = useThemeColors();
  const art = item.bannerUrl ?? item.posterUrl;
  const height = Math.round(Math.min(width, 520) * 1.15);
  const when = item.isLive ? "Live now" : whenLabel(item.startsAt);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${when}: ${item.title}`}
      onPress={() => openEvent(item.id)}
      style={{ width, height }}
      className="bg-muted active:opacity-90"
    >
      {art ? <Image source={{ uri: art }} contentFit="cover" transition={200} style={{ width, height }} /> : undefined}
      <LinearGradient
        colors={["transparent", colors.background]}
        locations={[0.35, 1]}
        style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
      />
      <View className="absolute bottom-0 left-0 right-0 px-margin pb-inset">
        <Text
          className={item.isLive ? "font-bold text-primary" : "font-semibold text-muted-foreground"}
          style={{ fontSize: 15, lineHeight: 20 }}
        >
          {when}
        </Text>
        <Text className="mt-inline font-extrabold text-foreground" style={{ fontSize: 34, lineHeight: 40, letterSpacing: -0.6 }}>
          {item.title}
        </Text>
      </View>
    </Pressable>
  );
}

function Row({ item, last }: { item: Listing; last: boolean }) {
  const when = item.isLive ? "Live now" : whenLabel(item.startsAt);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${when}`}
      onPress={() => openEvent(item.id)}
      className="flex-row items-center gap-item px-margin active:bg-secondary"
    >
      <View className="my-item overflow-hidden rounded-control bg-muted" style={{ width: 56, height: 84 }}>
        {item.posterUrl ? (
          <Image source={{ uri: item.posterUrl }} contentFit="cover" transition={200} style={{ width: 56, height: 84 }} />
        ) : undefined}
      </View>
      <View className="flex-1 justify-center self-stretch border-border" style={{ borderBottomWidth: last ? 0 : hairline }}>
        <Text className="font-semibold text-foreground" style={{ fontSize: 17, lineHeight: 22 }}>
          {item.title}
        </Text>
        <Text
          className={item.isLive ? "mt-inline font-semibold text-primary" : "mt-inline text-muted-foreground"}
          style={{ fontSize: 15, lineHeight: 20 }}
        >
          {when}
        </Text>
      </View>
    </Pressable>
  );
}

export default function WhatsOnScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const colors = useThemeColors();
  const { width } = useWindowDimensions();
  const { load, refreshing, retry, refresh } = useLoad(listWhatsOn, "what's on");

  const lead = load.state === "ready" ? load.data.items[0] : undefined;
  const entries = useMemo<Entry[]>(() => {
    if (load.state !== "ready") return [];
    const upcoming = load.data.items.slice(1);
    const past = load.data.past;
    const listings = (items: Listing[]): Entry[] =>
      items.map((item, index) => ({ key: item.id, kind: "listing", item, last: index === items.length - 1 }));
    return [
      ...(upcoming.length > 0 ? [{ key: "h-upcoming", kind: "heading" as const, title: "Coming up" }] : []),
      ...listings(upcoming),
      ...(past.length > 0 ? [{ key: "h-past", kind: "heading" as const, title: "Past premieres" }] : []),
      ...listings(past),
    ];
  }, [load]);

  // iOS insets tab content for the status bar itself; Android and Quick view do not.
  const top = Platform.OS === "ios" ? 0 : insets.top;

  return (
    <FlatList
      className="flex-1 bg-background"
      data={entries}
      keyExtractor={(entry) => entry.key}
      renderItem={({ item: entry }) =>
        entry.kind === "heading" ? (
          <Text
            accessibilityRole="header"
            className="mt-group px-margin pb-stack font-bold text-foreground"
            style={{ fontSize: 22, lineHeight: 28 }}
          >
            {entry.title}
          </Text>
        ) : (
          <Row item={entry.item} last={entry.last} />
        )
      }
      contentContainerStyle={{ paddingTop: lead ? 0 : top + 16, paddingBottom: clearance + 24, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.foreground} />}
      ListHeaderComponent={
        lead ? (
          <Lead item={lead} width={width} />
        ) : (
          <View>
            <ScreenTitle>What's on</ScreenTitle>
            {load.state === "loading" ? (
              <RowsSkeleton label="Loading what's on" />
            ) : load.state === "failed" ? (
              <Notice title="Listings didn't load" message={load.message} action="Try again" onAction={retry} />
            ) : (
              <Notice
                title="Nothing scheduled yet"
                message="New premieres and live events appear here as soon as they are announced."
                action="Check again"
                onAction={retry}
                tone="tinted"
              />
            )}
          </View>
        )
      }
    />
  );
}
