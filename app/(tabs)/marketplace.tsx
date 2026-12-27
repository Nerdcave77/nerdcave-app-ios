import { StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '@/constants/theme';
import { useTheme } from '@/lib/theme';
import { useIsWideLandscape } from '@/hooks/useIsWide';
import DuoHome from '@/components/DuoHome';
import MarketList from '@/components/MarketList';

export default function MarketplaceScreen() {
  const { colors } = useTheme();
  const split = useIsWideLandscape();
  const { pane } = useLocalSearchParams<{ pane?: string }>();
  const initialPane = pane === 'portfolio' ? 'portfolio' : 'market';

  if (split) {
    return <DuoHome initialRight="market" initialMarketPane={initialPane} />;
  }

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <MarketList initialPane={initialPane} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
});
