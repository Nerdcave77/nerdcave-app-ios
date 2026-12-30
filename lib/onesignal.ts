import { Platform } from 'react-native';
import { ONESIGNAL_APP_ID } from '@/constants/theme';

type OneSignalModule = typeof import('react-native-onesignal').OneSignal;

let initialized = false;

function nativeOneSignal(): OneSignalModule | null {
  // The OneSignal package touches a native TurboModule at import time, which
  // crashes Expo web. Load it only on native so reminder APIs stay unchanged
  // on iOS while local web renders can still open the Drops screen.
  if (Platform.OS === 'web') return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('react-native-onesignal').OneSignal as OneSignalModule;
}

/** Initialize the OneSignal native SDK once. Safe to call multiple times. */
export function initOneSignal() {
  if (initialized) return;
  initialized = true;
  const OneSignal = nativeOneSignal();
  if (!OneSignal) return;
  OneSignal.initialize(ONESIGNAL_APP_ID);
  // Show notifications as banners even when the app is in the foreground.
  // (Default display applies unless preventDefault() is called.)
  OneSignal.Notifications.addEventListener(
    'foregroundWillDisplay',
    (event: { getNotification: () => unknown }) => {
      event.getNotification();
    }
  );
}

/** Prompt for push permission. Returns true if permission was granted. */
export async function requestPushPermission(): Promise<boolean> {
  const OneSignal = nativeOneSignal();
  if (!OneSignal) return false;
  return OneSignal.Notifications.requestPermission(true);
}

export async function isPushOptedIn(): Promise<boolean> {
  const OneSignal = nativeOneSignal();
  if (!OneSignal) return false;
  try {
    return await OneSignal.User.pushSubscription.getOptedInAsync();
  } catch {
    return false;
  }
}

export async function setPushOptedIn(optIn: boolean): Promise<void> {
  const OneSignal = nativeOneSignal();
  if (!OneSignal) return;
  if (optIn) {
    OneSignal.User.pushSubscription.optIn();
  } else {
    OneSignal.User.pushSubscription.optOut();
  }
}

export async function getPushSubscriptionId(): Promise<string | null> {
  const OneSignal = nativeOneSignal();
  if (!OneSignal) return null;
  try {
    return await OneSignal.User.pushSubscription.getIdAsync();
  } catch {
    return null;
  }
}

export function subscribeNotificationClicks(
  handler: (data: { postId?: string; dropId?: string } | undefined) => void
): () => void {
  const OneSignal = nativeOneSignal();
  if (!OneSignal) return () => {};
  const onClick = (event: {
    notification: { additionalData?: unknown };
  }) => {
    handler(
      event.notification.additionalData as
        | { postId?: string; dropId?: string }
        | undefined
    );
  };
  OneSignal.Notifications.addEventListener('click', onClick);
  return () => {
    OneSignal.Notifications.removeEventListener('click', onClick);
  };
}
