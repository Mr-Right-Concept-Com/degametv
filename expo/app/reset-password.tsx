import { router } from "expo-router";
import * as Linking from "expo-linking";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { supabase } from "@/integrations/supabase/client";
import { useThemeColors } from "@/lib/theme";

function recoveryTokens(url: string | null) {
  if (!url) return null;
  const fragment = url.split("#")[1] ?? "";
  const query = url.split("?")[1]?.split("#")[0] ?? "";
  const params = new URLSearchParams(query);
  const hash = new URLSearchParams(fragment);
  const accessToken = hash.get("access_token") ?? params.get("access_token");
  const refreshToken = hash.get("refresh_token") ?? params.get("refresh_token");
  return accessToken && refreshToken ? { access_token: accessToken, refresh_token: refreshToken } : null;
}

export default function ResetPasswordScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    const accept = async (url: string | null) => {
      try {
        const tokens = recoveryTokens(url);
        if (tokens) {
          const { error } = await supabase.auth.setSession(tokens);
          if (error) throw error;
        }
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (active) setReady(Boolean(data.session));
      } catch {
        if (active) setProblem("This password reset link is invalid or has expired. Request a new one from sign in.");
      }
    };
    void Linking.getInitialURL().then(accept);
    const subscription = Linking.addEventListener("url", ({ url }) => void accept(url));
    const auth = supabase.auth.onAuthStateChange((_event, session) => {
      if (active && session) setReady(true);
    });
    return () => {
      active = false;
      subscription.remove();
      auth.data.subscription.unsubscribe();
    };
  }, []);

  const update = async () => {
    if (busy) return;
    if (password.length < 8) {
      setProblem("Choose a password with at least 8 characters.");
      return;
    }
    if (password !== confirmation) {
      setProblem("The passwords do not match.");
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setSuccess(true);
    } catch {
      setProblem("We couldn't update your password. Request a fresh reset link and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView className="flex-1 bg-background" keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 32, flexGrow: 1 }}>
        <View className="flex-1 justify-center gap-item px-margin">
          <Text accessibilityRole="header" className="font-extrabold text-foreground" style={{ fontSize: 32, lineHeight: 38 }}>
            Reset password
          </Text>
          {success ? (
            <>
              <Text className="text-muted-foreground" style={{ fontSize: 16, lineHeight: 23 }}>Your DeGame password has been updated.</Text>
              <Button onPress={() => router.replace("/sign-in")}>Return to sign in</Button>
            </>
          ) : !ready ? (
            <>
              <Text className="text-muted-foreground" style={{ fontSize: 16, lineHeight: 23 }}>
                {problem ?? "Waiting for a valid password recovery link…"}
              </Text>
              <Button variant="tinted" onPress={() => router.replace("/sign-in")}>Return to sign in</Button>
            </>
          ) : (
            <>
              <Text className="text-muted-foreground" style={{ fontSize: 16, lineHeight: 23 }}>Choose a new password for your existing DeGame account.</Text>
              <Input accessibilityLabel="New password" placeholder="New password" secureTextEntry autoComplete="new-password"
                textContentType="newPassword" value={password} onChangeText={setPassword} className="min-h-[52px]" />
              <Input accessibilityLabel="Confirm new password" placeholder="Confirm new password" secureTextEntry
                autoComplete="new-password" textContentType="newPassword" value={confirmation} onChangeText={setConfirmation}
                className="min-h-[52px]" />
              {problem ? <Text accessibilityLiveRegion="polite" className="text-destructive">{problem}</Text> : undefined}
              <Button disabled={busy} onPress={update}>{busy ? "Updating…" : "Update password"}</Button>
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
