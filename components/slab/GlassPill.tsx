import type { ReactNode } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
} from 'react-native';

const PARTS = {
  yellow: [
    require('@/assets/images/slab/pill-yellow-l.png'),
    require('@/assets/images/slab/pill-yellow-m.png'),
    require('@/assets/images/slab/pill-yellow-r.png'),
  ],
  blue: [
    require('@/assets/images/slab/pill-blue-l.png'),
    require('@/assets/images/slab/pill-blue-m.png'),
    require('@/assets/images/slab/pill-blue-r.png'),
  ],
};

/** Molded-glass button. The caps keep their shape and the middle stretches. */
export default function GlassPill({
  color,
  children,
  ...press
}: { color: 'yellow' | 'blue'; children: ReactNode } & Omit<
  PressableProps,
  'style' | 'children'
>) {
  const [left, middle, right] = PARTS[color];
  return (
    <Pressable
      accessibilityRole="button"
      {...press}
      style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
    >
      <View style={styles.glass} pointerEvents="none">
        <Image source={left} style={styles.cap} resizeMode="stretch" />
        <Image source={middle} style={styles.middle} resizeMode="stretch" />
        <Image source={right} style={styles.cap} resizeMode="stretch" />
      </View>
      {typeof children === 'string' ? (
        <Text
          maxFontSizeMultiplier={1.3}
          style={[styles.text, color === 'yellow' && styles.textOnYellow]}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: 44,
    minWidth: 58,
    paddingHorizontal: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ translateY: 2 }, { scale: 0.95 }], opacity: 0.88 },
  // The renders carry a 14pt margin for their soft shadow.
  glass: {
    position: 'absolute',
    left: -14,
    right: -14,
    top: -14,
    height: 72,
    flexDirection: 'row',
  },
  cap: { width: 40, height: 72 },
  middle: { flex: 1, height: 72 },
  text: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  textOnYellow: { color: '#020d24' },
});
