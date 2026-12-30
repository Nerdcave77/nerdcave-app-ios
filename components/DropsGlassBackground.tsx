import { Image, StyleSheet, View } from 'react-native';

const BG = require('@/assets/images/drops-glass-bg.png');

// Fixed, non-scrolling Drops backdrop. Pre-rendered glows are cheaper
// than drawing three large radial gradients on every frame.
export default function DropsGlassBackground() {
  return (
    <View pointerEvents="none" style={styles.wrap}>
      <Image source={BG} style={styles.image} resizeMode="cover" />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#0a2450',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
