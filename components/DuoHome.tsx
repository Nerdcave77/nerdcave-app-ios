import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { COLORS } from '@/constants/theme';
import WallScreen from '@/components/slab/WallScreen';
import FeedList from '@/components/FeedList';
import MarketList from '@/components/MarketList';
import DropsList from '@/components/DropsList';

export type DuoRightPane = 'market' | 'drops';

const OPTIONS: { key: DuoRightPane; label: string }[] = [
  { key: 'market', label: 'Market' },
  { key: 'drops', label: 'Drops' },
];

// Two-pane "Duo home" for wide screens (unfolded iPhone Duo, iPad).
// Left pane is always the Feed; the right pane switches between Market
// and Drops with the toggle at its top. Each pane scrolls independently.
export default function DuoHome({
  initialRight = 'market',
}: {
  initialRight?: DuoRightPane;
}) {
  const [right, setRight] = useState<DuoRightPane>(initialRight);
  // Folded Duo held sideways: split evenly so the right pane has room for a
  // slab with its buttons beside it.
  const even = useWindowDimensions().width < 760;

  return (
    <WallScreen>
      <View style={styles.row}>
        <View style={[styles.leftPane, even && styles.evenPane]}>
          <FeedList compact />
        </View>
        <View style={styles.divider} />
        <View style={[styles.rightPane, even && styles.evenPane]}>
          <View style={styles.toggle}>
            {OPTIONS.map((o) => (
              <Pressable
                key={o.key}
                onPress={() => setRight(o.key)}
                style={[
                  styles.toggleButton,
                  right === o.key
                    ? styles.toggleButtonActive
                    : styles.toggleButtonInactive,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: right === o.key }}
              >
                <Text
                  style={
                    right === o.key
                      ? styles.toggleTextActive
                      : styles.toggleTextInactive
                  }
                >
                  {o.label}
                </Text>
              </Pressable>
            ))}
          </View>
          {right === 'market' ? <MarketList compact /> : <DropsList compact />}
        </View>
      </View>
    </WallScreen>
  );
}

const styles = StyleSheet.create({
  row: {
    flex: 1,
    flexDirection: 'row',
  },
  leftPane: {
    flex: 58,
    minWidth: 0,
  },
  divider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  rightPane: {
    flex: 42,
    minWidth: 0,
  },
  evenPane: { flex: 50 },
  toggle: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  toggleButton: {
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  toggleButtonActive: {
    backgroundColor: COLORS.yellow,
  },
  toggleButtonInactive: {
    backgroundColor: COLORS.card,
  },
  toggleTextActive: {
    color: COLORS.cardDeep,
    fontSize: 14,
    fontWeight: '700',
  },
  toggleTextInactive: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    fontWeight: '600',
  },
});
