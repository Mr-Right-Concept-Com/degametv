import { router } from "expo-router";
import * as Linking from "expo-linking";
import { SymbolView } from "expo-symbols";
import { useCallback, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, type TextInputInstance, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { signIn, signUp } from "@/lib/supabase-auth";
import { supabase } from "@/integrations/supabase/client";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const passwordRef = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [creating, setCreating] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [sendingReset, setSendingReset] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const submit = useCallback(async () => {
    if (busy) return;
    if (!email.trim() || !password) {
      setProblem("Enter your email and password.");
      return;
    }
    if (creating && !fullName.trim()) {
      setProblem("Enter your full name.");
      return;
    }
    if (creating && password.length < 8) {
      setProblem("Choose a password with at least 8 characters.");
      return;
    }
    setBusy(true);
    setProblem(null);
    setSuccess(null);
    try {
      if (creating) {
        await signUp(email.trim(), password, fullName);
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (sessionData.session) {
          close();
        } else {
          setPassword("");
          setCreating(false);
          setSuccess("Your account request was accepted. Check your email to confirm your address, then sign in.");
        }
      } else {
        await signIn(email.trim(), password);
        close();
      }
    } catch (error) {
      const status = (error as { status?: number } | null)?.status;
      setProblem(
        status === 400
          ? "Those sign-in details don't match a DeGame account, or the password does not meet the requirements."
          : "We couldn't complete the request. Check your details and connection, then try again.",
      );
    } finally {
      setBusy(false);
    }
  }, [busy, creating, email, fullName, password]);

  const sendPasswordReset = useCallback(async () => {
    if (sendingReset) return;
    if (!email.trim()) {
      setProblem("Enter your email address first, then request a password reset.");
      return;
    }
    setSendingReset(true);
    setProblem(null);
    setResetMessage(null);
    try {
      const redirectTo = Linking.createURL("reset-password");
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
      if (error) throw error;
      setResetMessage("If an account exists for that email, DeGame will send a password reset link.");
    } catch {
      setProblem("We couldn't request a password reset. Check your connection and try again.");
    } finally {
      setSendingReset(false);
    }
  }, [email, sendingReset]);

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
            {creating ? "Create your account" : "Sign in"}
          </Text>
          <Text className="pb-stack text-muted-foreground" style={{ fontSize: 17, lineHeight: 24 }}>
            Use your DeGame account across the website and native app.
          </Text>
          {creating ? (
            <Input
              accessibilityLabel="Full name"
              placeholder="Full name"
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              value={fullName}
              onChangeText={setFullName}
              className="min-h-[52px]"
            />
          ) : undefined}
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
            autoComplete={creating ? "new-password" : "current-password"}
            textContentType={creating ? "newPassword" : "password"}
            returnKeyType="go"
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={submit}
            className="min-h-[52px]"
          />
          {success ? (
            <Text accessibilityLiveRegion="polite" className="text-muted-foreground" style={{ fontSize: 14, lineHeight: 20 }}>{success}</Text>
          ) : undefined}
          {problem ? (
            <Text accessibilityLiveRegion="polite" className="text-destructive" style={{ fontSize: 15, lineHeight: 20 }}>
              {problem}
            </Text>
          ) : undefined}
          <Button className="mt-stack min-h-[52px]" disabled={busy} onPress={submit}>
            {busy ? (creating ? "Creating account…" : "Signing in…") : (creating ? "Create account" : "Sign in")}
          </Button>
          <Button variant="tinted" className="min-h-[48px]" disabled={sendingReset} onPress={sendPasswordReset}>
            {sendingReset ? "Sending reset link…" : "Forgot password?"}
          </Button>
          {resetMessage ? (
            <Text accessibilityLiveRegion="polite" className="text-muted-foreground" style={{ fontSize: 14, lineHeight: 20 }}>
              {resetMessage}
            </Text>
          ) : undefined}
          <Button variant="ghost" className="min-h-[44px]" disabled={busy} onPress={() => { setCreating(value => !value); setProblem(null); setSuccess(null); }}>
            {creating ? "Already have an account? Sign in" : "New to DeGame? Create an account"}
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
