import { router } from "expo-router";

import { Notice } from "@/components/states";

/** Shown in place of a signed-in tab's content while nobody is signed in. */
export function SignInPrompt({ message }: { message: string }) {
  return <Notice title="Sign in to DeGame" message={message} action="Sign in" onAction={() => router.push("/sign-in")} />;
}
