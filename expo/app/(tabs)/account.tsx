import { Image } from "expo-image";
import { useCallback, useEffect, useState } from "react";
import { Linking, Platform, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { Notice, ScreenTitle } from "@/components/states";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { supabase } from "@/integrations/supabase/client";
import { Text } from "@/components/ui/Text";
import { getMyAccount, listMyWalletBalances } from "@/lib/api.gen";
import { moneyLabel } from "@/lib/format";
import { signOut, useSession } from "@/lib/supabase-auth";
import { hairline, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const colors = useThemeColors();
  const { session, loading: sessionLoading } = useSession();
  const signedIn = Boolean(session);
  const account = useLoad(getMyAccount, "your account", signedIn);
  const wallet = useLoad(listMyWalletBalances, "your wallet", signedIn);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const creatorUrl = (() => {
    const configured = process.env.EXPO_PUBLIC_PUBLIC_SITE_URL?.trim();
    if (!configured) return null;
    try {
      const origin = new URL(configured);
      return origin.protocol === "https:" || origin.protocol === "http:" ? new URL("/creator/onboarding", origin).toString() : null;
    } catch { return null; }
  })();

  const refresh = useCallback(async () => {
    await Promise.all([account.refresh(), wallet.refresh()]);
  }, [account, wallet]);

  const leave = useCallback(async () => {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError(null);
    try {
      await signOut();
    } catch {
      setSignOutError("This device could not be securely detached from your account. Check your connection and retry sign out.");
    } finally {
      setSigningOut(false);
    }
  }, [signingOut]);

  const top = Platform.OS === "ios" ? 0 : insets.top;
  const profile = account.load.state === "ready" ? account.load.data : null;
  const name = profile?.displayName ?? profile?.email ?? session?.user.email ?? "Your account";

  useEffect(() => {
    if (profile) setDisplayName(profile.displayName ?? "");
  }, [profile?.displayName]);

  const saveProfile = useCallback(async () => {
    const nextName = displayName.trim();
    if (!session?.user.id || savingProfile || nextName.length < 2 || nextName.length > 120) return;
    setSavingProfile(true);
    setProfileMessage(null);
    try {
      const { data, error } = await supabase.from("profiles")
        .update({ display_name: nextName, full_name: nextName })
        .eq("user_id", session.user.id)
        .select("user_id")
        .single();
      if (error || data?.user_id !== session.user.id) throw error ?? new Error("Profile update could not be confirmed.");
      setProfileMessage("Your profile name has been saved.");
      await account.refresh();
    } catch {
      setProfileMessage("Your profile name could not be saved. Check your connection and retry.");
    } finally {
      setSavingProfile(false);
    }
  }, [account, displayName, savingProfile, session?.user.id]);

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ paddingTop: top + 16, paddingBottom: clearance + 24, flexGrow: 1 }}
      refreshControl={
        signedIn ? (
          <RefreshControl
            refreshing={account.refreshing || wallet.refreshing}
            onRefresh={refresh}
            tintColor={colors.foreground}
          />
        ) : undefined
      }
    >
      <ScreenTitle>Account</ScreenTitle>
      {sessionLoading ? (
        <View accessibilityLabel="Loading your account" className="gap-item px-margin">
          <View className="rounded-control bg-muted" style={{ height: 64 }} />
          <View className="rounded-control bg-muted" style={{ height: 96 }} />
        </View>
      ) : !signedIn ? (
        <SignInPrompt message="Sign in with your DeGame account to see your passes, wallet and profile." />
      ) : (
        <View>
          {account.load.state === "loading" ? (
            <View accessibilityLabel="Loading your profile" className="px-margin">
              <View className="rounded-control bg-muted" style={{ height: 64 }} />
            </View>
          ) : account.load.state === "failed" ? (
            <Notice title="Profile didn't load" message={account.load.message} action="Try again" onAction={account.retry} />
          ) : (
            <View className="flex-row items-center gap-item px-margin">
              <View className="overflow-hidden rounded-full bg-muted" style={{ width: 64, height: 64 }}>
                {profile?.avatarUrl ? (
                  <Image source={{ uri: profile.avatarUrl }} contentFit="cover" style={{ width: 64, height: 64 }} />
                ) : undefined}
              </View>
              <View className="flex-1">
                <Text className="font-bold text-foreground" style={{ fontSize: 22, lineHeight: 28 }}>
                  {name}
                </Text>
                {profile?.displayName && profile.email ? (
                  <Text className="text-muted-foreground" style={{ fontSize: 15, lineHeight: 20 }}>
                    {profile.email}
                  </Text>
                ) : undefined}
                <Text className="mt-inline text-muted-foreground" style={{ fontSize: 13, lineHeight: 18 }}>
                  {profile?.identityVerified ? "Identity verified" : "Identity not verified"}
                </Text>
              </View>
            </View>
          )}

          <View className="mt-group gap-item px-margin">
            <Text accessibilityRole="header" className="font-semibold text-foreground" style={{ fontSize: 18, lineHeight: 24 }}>Profile details</Text>
            <Input
              accessibilityLabel="Display name"
              placeholder="Your display name"
              autoCapitalize="words"
              maxLength={120}
              value={displayName}
              onChangeText={setDisplayName}
              className="min-h-[48px]"
            />
            <Button variant="tinted" disabled={savingProfile || displayName.trim().length < 2 || displayName.trim().length > 120} onPress={() => void saveProfile()}>
              {savingProfile ? "Saving profile…" : "Save profile"}
            </Button>
            {profileMessage ? <Text accessibilityLiveRegion="polite" className="text-muted-foreground" style={{ fontSize: 13, lineHeight: 18 }}>{profileMessage}</Text> : undefined}
          </View>

          <Text
            accessibilityRole="header"
            className="mt-group px-margin pb-stack font-bold text-foreground"
            style={{ fontSize: 22, lineHeight: 28 }}
          >
            Wallet
          </Text>
          {wallet.load.state === "loading" ? (
            <View accessibilityLabel="Loading your wallet" className="px-margin">
              <View className="rounded-control bg-muted" style={{ height: 56 }} />
            </View>
          ) : wallet.load.state === "failed" ? (
            <Notice title="Wallet didn't load" message={wallet.load.message} action="Try again" onAction={wallet.retry} />
          ) : wallet.load.data.balances.length === 0 ? (
            <Text className="px-margin text-muted-foreground" style={{ fontSize: 17, lineHeight: 24 }}>
              Your wallet has no balance yet. Money you add on the DeGame website shows here.
            </Text>
          ) : (
            wallet.load.data.balances.map((balance, index, all) => (
              <View
                key={balance.currency}
                className="mx-margin flex-row items-center justify-between border-border py-item"
                style={{ borderBottomWidth: index === all.length - 1 ? 0 : hairline }}
              >
                <Text className="flex-1 text-muted-foreground" style={{ fontSize: 17, lineHeight: 22 }}>
                  {balance.currency}
                </Text>
                <Text className="font-semibold text-foreground" style={{ fontSize: 17, lineHeight: 22 }}>
                  {moneyLabel(balance.amount, balance.currency)}
                </Text>
              </View>
            ))
          )}

          <View className="mt-group px-margin gap-item">
            {signOutError ? <Notice title="Sign out couldn't be completed" message={signOutError} action="Retry" onAction={() => void leave()} /> : undefined}
            <Button variant="tinted" className="min-h-[52px]" disabled={!creatorUrl} onPress={() => creatorUrl && void Linking.openURL(creatorUrl)}>
              Creator Studio
            </Button>
            <Button variant="tinted" className="min-h-[52px]" disabled={signingOut} onPress={leave}>
              {signingOut ? "Signing out…" : "Sign out"}
            </Button>
          </View>
        </View>
      )}
    </ScrollView>
  );
}
