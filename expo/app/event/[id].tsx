import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback } from "react";
import { Linking, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Notice } from "@/components/states";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { getEvent, type GetEventOutput } from "@/lib/api.gen";
import { whenLabel } from "@/lib/format";
import { useSession } from "@/lib/supabase-auth";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

function loadEventUrl(base: string | undefined, slug: string | null): string | null {
  if (!base || !slug) return null;
  try {
    const origin = new URL(base);
    // Event checkout is a financial hand-off; never open an insecure HTTP origin.
    if (origin.protocol !== "https:") return null;
    return new URL(`/buy/${encodeURIComponent(slug)}`, origin).toString();
  } catch {
    return null;
  }
}

const phaseLabel: Record<GetEventOutput["phase"] | "__unknown__", string> = {
  upcoming: "Coming up",
  live: "Live now",
  ended: "Premiere has ended",
  cancelled: "Cancelled",
  __unknown__: "Event",
};

function BackButton({ top }: { top: number }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      className="absolute left-4 min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-background/70 active:bg-background"
      style={{ top: top + 8 }}
    >
      <SymbolView {...symbolProps("chevron.left")} size={22} tintColor={colors.foreground} />
    </Pressable>
  );
}

export default function EventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { width } = useWindowDimensions();
  const { session } = useSession();
  const fetcher = useCallback(() => getEvent({ id }), [id]);
  const { load, retry } = useLoad(fetcher, "this event");
  const height = Math.round(Math.min(width, 520) * 1.1);
  const publicSiteUrl = process.env.EXPO_PUBLIC_PUBLIC_SITE_URL?.trim();
  const checkoutUrl = loadEventUrl(publicSiteUrl, load.state === "ready" ? load.data.slug : null);

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        {load.state === "loading" ? (
          <View accessibilityLabel="Loading event">
            <View className="bg-muted" style={{ width, height }} />
            <View className="gap-item px-margin pt-inset">
              <View className="rounded-control bg-muted" style={{ height: 28, width: "75%" }} />
              <View className="rounded-control bg-muted" style={{ height: 16, width: "45%" }} />
              <View className="rounded-control bg-muted" style={{ height: 96 }} />
            </View>
          </View>
        ) : load.state === "failed" ? (
          <View style={{ paddingTop: insets.top + 64 }}>
            <Notice title="Event didn't load" message={load.message} action="Try again" onAction={retry} />
          </View>
        ) : (
          <View>
            <View className="bg-muted" style={{ width, height }}>
              {(load.data.bannerUrl ?? load.data.posterUrl) ? (
                <Image
                  source={{ uri: load.data.bannerUrl ?? load.data.posterUrl ?? undefined }}
                  contentFit="cover"
                  transition={200}
                  style={{ width, height }}
                />
              ) : undefined}
              <LinearGradient
                colors={["transparent", colors.background]}
                locations={[0.4, 1]}
                style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
              />
            </View>
            <View className="px-margin">
              <Text
                className={load.data.phase === "live" ? "font-bold text-primary" : "font-semibold text-muted-foreground"}
                style={{ fontSize: 15, lineHeight: 20 }}
              >
                {phaseLabel[load.data.phase] ?? phaseLabel.__unknown__}
              </Text>
              <Text
                accessibilityRole="header"
                className="mt-inline font-extrabold text-foreground"
                style={{ fontSize: 34, lineHeight: 40, letterSpacing: -0.6 }}
              >
                {load.data.title}
              </Text>
              <Text className="mt-stack text-foreground" style={{ fontSize: 17, lineHeight: 22 }}>
                {whenLabel(load.data.startsAt)}
              </Text>
              <Text className="mt-inline text-muted-foreground" style={{ fontSize: 15, lineHeight: 20 }}>
                {[
                  load.data.durationMinutes ? `${load.data.durationMinutes} min` : null,
                  load.data.ageRating ? `Rated ${load.data.ageRating}` : null,
                  load.data.replayAvailable ? "Replay available" : null,
                ]
                  .filter(Boolean)
                  .join("  ·  ")}
              </Text>
              {load.data.description ? (
                <Text className="mt-group text-foreground" style={{ fontSize: 17, lineHeight: 26 }}>
                  {load.data.description}
                </Text>
              ) : undefined}
              <View className="mt-group rounded-card bg-card p-inset">
                <Text className="font-semibold text-foreground" style={{ fontSize: 17, lineHeight: 22 }}>
                  Your access
                </Text>
                <Text className="mt-inline text-muted-foreground" style={{ fontSize: 15, lineHeight: 22 }}>
                  {session
                    ? "Check the passes attached to your DeGame account. Your existing ticket and access records remain on the same account."
                    : "Sign in with your DeGame account to check your tickets and event access."}
                </Text>
                {(load.data.phase === "upcoming" || load.data.phase === "live") && load.data.slug ? (
                  <Button
                    className="mt-stack min-h-[48px]"
                    disabled={!checkoutUrl}
                    onPress={() => checkoutUrl && void Linking.openURL(checkoutUrl)}
                  >
                    Get tickets
                  </Button>
                ) : undefined}
                {!checkoutUrl && load.data.slug ? (
                  <Text className="mt-inline text-muted-foreground" style={{ fontSize: 13, lineHeight: 18 }}>
                    Ticket checkout is unavailable in this build. Your existing tickets and account remain accessible.
                  </Text>
                ) : undefined}
                <Button
                  className="mt-stack min-h-[48px]"
                  onPress={() =>
                    router.push(session ? "/(tabs)/passes" : "/sign-in")
                  }
                >
                  {session ? "View my passes" : "Sign in to DeGame"}
                </Button>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
      <BackButton top={insets.top} />
    </View>
  );
}
