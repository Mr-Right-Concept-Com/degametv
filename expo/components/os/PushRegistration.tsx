import * as Notifications from "expo-notifications";
import { useEffect } from "react";

import { registerPushDevice } from "@/lib/os/push-registration";
import { useNotificationPermission } from "@/lib/os/notifications";
import { useSession } from "@/lib/supabase-auth";

/** Registers a native device only for a signed-in user who has already granted OS notification permission. */
export function PushRegistration() {
  const { session, loading } = useSession();
  const { allowed } = useNotificationPermission();

  useEffect(() => {
    if (loading || !session || !allowed) return;
    let active = true;
    const sync = () => {
      void registerPushDevice().catch((error: unknown) => {
        if (active) console.warn("push_device_registration_failed", error);
      });
    };
    sync();
    const subscription = Notifications.addPushTokenListener(() => {
      if (active) sync();
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, [loading, session?.user.id, allowed]);

  return null;
}
