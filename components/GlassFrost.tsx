import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

// Shared frosted-glass fill for Drops tiles and the small-tile panel.
// iOS uses a real BlurView. Web gets a translucent fallback plus CSS blur
// when the browser supports it. Reduce Transparency uses a solid navy.
export default function GlassFrost({
  reduceTransparency,
  radius = 28,
  intensity = 52,
  style,
}: {
  reduceTransparency: boolean;
  radius?: number;
  intensity?: number;
  style?: StyleProp<ViewStyle>;
}) {
  if (reduceTransparency) {
    return (
      <View
        pointerEvents="none"
        style={[styles.fill, { borderRadius: radius, backgroundColor: '#17396f' }, style]}
      />
    );
  }

  return (
    <View pointerEvents="none" style={[styles.fill, { borderRadius: radius }, style]}>
      <BlurView
        intensity={intensity}
        tint="systemThinMaterialDark"
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          styles.tint,
          Platform.OS === 'web' ? styles.webFallback : null,
        ]}
      />
      <LinearGradient
        colors={[
          'rgba(255,255,255,0.34)',
          'rgba(255,255,255,0.10)',
          'rgba(10,36,80,0.10)',
        ]}
        locations={[0, 0.38, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={['rgba(255,255,255,0.42)', 'rgba(255,255,255,0)']}
        start={{ x: 0.08, y: 0 }}
        end={{ x: 0.72, y: 0.55 }}
        style={styles.sheen}
      />
      <View style={styles.edgeTop} />
      <View style={styles.edgeLeft} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  tint: {
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  webFallback: {
    backgroundColor: 'rgba(10,36,80,0.28)',
    // React Native Web maps this through to CSS backdrop-filter.
    backdropFilter: 'blur(22px)',
  } as ViewStyle,
  sheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '46%',
  },
  edgeTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  edgeLeft: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.32)',
  },
});
