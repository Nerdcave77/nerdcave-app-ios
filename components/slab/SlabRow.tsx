import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Slab, { type SlabProps } from '@/components/slab/Slab';

/** Slab on the left, its full text on the right. Used by News Feed and Market. */
export default function SlabRow({
  listWidth,
  children,
  ...slab
}: Omit<SlabProps, 'width'> & { listWidth: number; children: ReactNode }) {
  const width = Math.round(Math.max(136, Math.min(190, listWidth * 0.41)));
  return (
    <View style={styles.row}>
      <Slab {...slab} width={width} />
      <View style={styles.body}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    marginBottom: 28,
  },
  body: { flex: 1, minWidth: 0 },
});
