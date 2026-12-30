import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

async function readFlag(
  reader: (() => Promise<boolean>) | undefined
): Promise<boolean> {
  if (typeof reader !== 'function') return false;
  try {
    return await reader();
  } catch {
    return false;
  }
}

export function useGlassAccessibility(): {
  reduceMotion: boolean;
  reduceTransparency: boolean;
} {
  const [reduceMotion, setReduceMotion] = useState(false);
  const [reduceTransparency, setReduceTransparency] = useState(false);

  useEffect(() => {
    let active = true;

    readFlag(AccessibilityInfo.isReduceMotionEnabled?.bind(AccessibilityInfo)).then(
      (value) => {
        if (active) setReduceMotion(value);
      }
    );

    // Reduce Transparency is an iOS setting. The web AccessibilityInfo
    // shim does not implement isReduceTransparencyEnabled.
    if (Platform.OS !== 'web') {
      readFlag(
        AccessibilityInfo.isReduceTransparencyEnabled?.bind(AccessibilityInfo)
      ).then((value) => {
        if (active) setReduceTransparency(value);
      });
    }

    const motionSub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion
    );
    const transparencySub =
      Platform.OS === 'web'
        ? { remove() {} }
        : AccessibilityInfo.addEventListener(
            'reduceTransparencyChanged',
            setReduceTransparency
          );

    return () => {
      active = false;
      motionSub.remove();
      transparencySub.remove();
    };
  }, []);

  return { reduceMotion, reduceTransparency };
}
