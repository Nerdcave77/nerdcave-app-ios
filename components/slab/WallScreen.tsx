import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from 'expo-router';

// Navy studio wall behind the slab screens (News Feed, Market, Drops). It is
// dark in both themes, so the status bar is light while one is on screen.
export default function WallScreen({ children }: { children: ReactNode }) {
  const focused = useIsFocused();
  return (
    <View style={styles.wall}>
      <Image
        source={require('@/assets/images/slab/wall.jpg')}
        style={styles.image}
        resizeMode="stretch"
      />
      {focused && <StatusBar style="light" />}
      <SafeAreaView style={styles.safe} edges={['top']}>
        {children}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  wall: { flex: 1, backgroundColor: '#04224a', overflow: 'hidden' },
  image: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  safe: { flex: 1 },
});
