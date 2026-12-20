import * as Crypto from "expo-crypto";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { supabase } from "../../integrations/supabase/client";

const DEVICE_ID_KEY = "degame.push.device_id";

async function deviceId(): Promise<string> {
  const existing = await SecureStore.getItemAsync(DEVICE_ID_KEY);
  if (existing) return existing;
  const created = Crypto.randomUUID();
  await SecureStore.setItemAsync(DEVICE_ID_KEY, created, {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  });
  return created;
}

/** Register the native APNs/FCM token only after the OS permission has already been granted. */
export async function registerPushDevice(): Promise<boolean> {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return false;
  const permission = await Notifications.getPermissionsAsync();
  const allowed =
    permission.granted ||
    permission.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
  if (!allowed) return false;

  const pushToken = await Notifications.getDevicePushTokenAsync();
  const token =
    typeof pushToken.data === "string" ? pushToken.data : JSON.stringify(pushToken.data);
  if (!token) return false;

  const { error } = await supabase.functions.invoke("register-push-device", {
    body: {
      action: "register",
      deviceId: await deviceId(),
      platform: Platform.OS,
      token,
    },
  });
  if (error) throw error;
  return true;
}

/** Revoke this device before signing out so it cannot receive another account's notifications. */
export async function unregisterPushDevice(): Promise<void> {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return;
  const id = await SecureStore.getItemAsync(DEVICE_ID_KEY);
  if (!id) return;
  const { error } = await supabase.functions.invoke("register-push-device", {
    body: { action: "revoke", deviceId: id },
  });
  if (error) throw error;
}
