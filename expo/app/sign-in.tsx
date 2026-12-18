import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, type TextInputInstance, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { signIn } from "@/lib/supabase-auth";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const passwordRef = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const submit = useCallback(async () => {
    if (busy) return;
    if (!email.trim() || !password) {
      setProblem("Enter your email and password.");
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await signIn(email.trim(), password);
      close();
    } catch (error) {
      const status = (error as { status?: number } | null)?.status;
      setProblem(
        status === 400
          ? "That email and password don't match a DeGame account."
          : "We couldn't sign you in. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }, [busy, email, password]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32, flexGrow: 1 }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={close}
          className="ml-2 min-h-[44px] min-w-[44px] items-center justify-center self-start rounded-full active:bg-secondary"
        >
          <SymbolView {...symbolProps("xmark")} size={22} tintColor={colors.foreground} />
        </Pressable>
        <View className="flex-1 justify-center gap-item px-margin">
          <Text
            accessibilityRole="header"
            className="font-extrabold text-foreground"
            style={{ fontSize: 34, lineHeight: 40, letterSpacing: -0.6 }}
          >
            Sign in
          </Text>
          <Text className="pb-stack text-muted-foreground" style={{ fontSize: 17, lineHeight: 24 }}>
            Use the same email and password as on the DeGame website.
          </Text>
          <Input
            accessibilityLabel="Email"
            placeholder="Email"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="username"
            returnKeyType="next"
            value={email}
            onChangeText={setEmail}
            onSubmitEditing={() => passwordRef.current?.focus()}
            className="min-h-[52px]"
          />
          <Input
            ref={passwordRef}
            accessibilityLabel="Password"
            placeholder="Password"
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={submit}
            className="min-h-[52px]"
          />
          {problem ? (
            <Text accessibilityLiveRegion="polite" className="text-destructive" style={{ fontSize: 15, lineHeight: 20 }}>
              {problem}
            </Text>
          ) : undefined}
          <Button className="mt-stack min-h-[52px]" disabled={busy} onPress={submit}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>
          <Text className="pt-stack text-muted-foreground" style={{ fontSize: 15, lineHeight: 22 }}>
            New to DeGame, or forgot your password? Create your account or reset it on the DeGame website, then sign in
            here.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
