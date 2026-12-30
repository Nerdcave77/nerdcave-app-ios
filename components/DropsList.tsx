import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { router } from 'expo-router';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { COLORS } from '@/constants/theme';
import {
  formatDropDate,
  getDrops,
  type Drop,
} from '@/lib/api';
import { useShowsSideRail } from '@/hooks/useIsWide';
import { useGlassAccessibility } from '@/hooks/useGlassAccessibility';
import DropsGlassBackground from '@/components/DropsGlassBackground';
import GlassDropTile from '@/components/GlassDropTile';
import GlassDropPanel from '@/components/GlassDropPanel';

type Filter = 'all' | 'physical' | 'digital' | 'comics';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'physical', label: 'Physical' },
  { key: 'digital', label: 'Digital' },
  { key: 'comics', label: 'Comics' },
];

const SIDE_PAD = 16;
const GAP_X = 14;

type GridRow = {
  key: string;
  featured?: Drop;
  tiles: Drop[];
};

function buildRows(drops: Drop[], columns: number): GridRow[] {
  if (drops.length === 0) return [];
  const featured = drops[0];
  const rest = drops.slice(1);
  const rows: GridRow[] = [];

  if (columns >= 3) {
    const beside = rest[0];
    rows.push({
      key: `featured-${featured.id}`,
      featured,
      tiles: beside ? [beside] : [],
    });
    for (let i = beside ? 1 : 0; i < rest.length; i += 3) {
      const tiles = rest.slice(i, i + 3);
      rows.push({
        key: `row-${tiles.map((d) => d.id).join('-')}`,
        tiles,
      });
    }
    return rows;
  }

  rows.push({
    key: `featured-${featured.id}`,
    featured,
    tiles: [],
  });
  for (let i = 0; i < rest.length; i += 2) {
    const tiles = rest.slice(i, i + 2);
    rows.push({
      key: `row-${tiles.map((d) => d.id).join('-')}`,
      tiles,
    });
  }
  return rows;
}

// Drop calendar list. Shared by the Drops tab and the Duo two-pane layout.
// In compact mode (Duo pane) the big "Drop Calendar" heading is skipped but
// the filter pills stay, since they are functional.
export default function DropsList({ compact = false }: { compact?: boolean }) {
  const rail = useShowsSideRail();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const { reduceMotion, reduceTransparency } = useGlassAccessibility();
  const [drops, setDrops] = useState<Drop[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listWidth, setListWidth] = useState(0);
  const [listHeight, setListHeight] = useState(0);
  const [panelDrop, setPanelDrop] = useState<Drop | null>(null);
  const scrollY = useSharedValue(0);

  const load = useCallback(async () => {
    try {
      setError(null);
      setDrops(await getDrops());
    } catch {
      setError('Could not load the drop calendar. Check your connection.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    load();
  }, [load]);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const q = query.trim().toLowerCase();
  const matchesQuery = (d: Drop) => {
    if (!q) return true;
    const typeText =
      d.type === 'physical'
        ? 'Trading cards'
        : d.type === 'comics'
          ? 'Comics'
          : 'Digital collectible';
    const haystack = [
      d.name,
      d.brand,
      typeText,
      formatDropDate(d.date, d.timeLabel, d.status),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  };

  const visible = drops.filter(
    (d) => matchesQuery(d) && (filter === 'all' || d.type === filter)
  );

  const columns = rail ? 3 : 2;
  const rows = useMemo(() => buildRows(visible, columns), [visible, columns]);

  // The side rail is 88pt. If onLayout has not fired yet, keep tiles
  // inside the content area instead of the full window width.
  const measuredWidth = listWidth || Math.max(0, windowWidth - (rail ? 88 : 0));
  const innerWidth = Math.max(0, measuredWidth - SIDE_PAD * 2);
  const colWidth =
    columns > 0
      ? (innerWidth - GAP_X * (columns - 1)) / columns
      : innerWidth;
  const featuredWidth =
    columns >= 3 ? colWidth * 2 + GAP_X : innerWidth;

  const openDrop = useCallback((drop: Drop) => {
    router.push(`/drop/${encodeURIComponent(drop.id)}`);
  }, []);

  if (loading && !refreshing) {
    return (
      <View style={styles.screen}>
        <DropsGlassBackground />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.yellow} />
        </View>
      </View>
    );
  }

  return (
    <View
      style={styles.screen}
      onLayout={(event) => {
        setListWidth(event.nativeEvent.layout.width);
        setListHeight(event.nativeEvent.layout.height);
      }}
    >
      <DropsGlassBackground />
      <Animated.FlatList
        data={rows}
        keyExtractor={(item) => item.key}
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={styles.listView}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.yellow}
          />
        }
        ListHeaderComponent={
          <View>
            {!compact && (
              <>
                <Text style={styles.heading}>Drop Calendar</Text>
                <Text style={styles.subheading}>
                  Upcoming physical card sets, comics &amp; digital collectible drops. Never miss one.
                </Text>
              </>
            )}
            <TextInput
              style={styles.search}
              value={query}
              onChangeText={setQuery}
              placeholder="Search drops..."
              placeholderTextColor="rgba(255,255,255,0.4)"
              autoCapitalize="none"
              autoCorrect={false}
              clearButtonMode="while-editing"
            />
            <View style={styles.filters}>
              {FILTERS.map((f) => (
                <Pressable
                  key={f.key}
                  onPress={() => setFilter(f.key)}
                  style={[
                    styles.pill,
                    filter === f.key ? styles.pillActive : styles.pillInactive,
                  ]}
                >
                  <Text
                    style={
                      filter === f.key ? styles.pillTextActive : styles.pillTextInactive
                    }
                  >
                    {f.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            {!!error && (
              <View style={styles.error}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}
          </View>
        }
        renderItem={({ item }) => {
          if (measuredWidth <= 0) return null;
          return (
            <View style={styles.row}>
              {item.featured && (
                <GlassDropTile
                  drop={item.featured}
                  size="main"
                  width={featuredWidth}
                  scrollY={scrollY}
                  screenHeight={listHeight || windowHeight || 800}
                  reduceMotion={reduceMotion}
                  reduceTransparency={reduceTransparency}
                  onPress={() => openDrop(item.featured!)}
                />
              )}
              {item.tiles.map((drop) => (
                <GlassDropTile
                  key={drop.id}
                  drop={drop}
                  size="small"
                  width={colWidth}
                  scrollY={scrollY}
                  screenHeight={listHeight || windowHeight || 800}
                  reduceMotion={reduceMotion}
                  reduceTransparency={reduceTransparency}
                  onPress={() => setPanelDrop(drop)}
                />
              ))}
            </View>
          );
        }}
        ListEmptyComponent={
          !error ? (
            <View
              style={[
                styles.empty,
                reduceTransparency && styles.emptySolid,
              ]}
            >
              <Text style={styles.emptyBody}>
                {q
                  ? `No results for "${query.trim()}".`
                  : drops.length === 0
                    ? 'No drops on the calendar yet — new releases land here as they are announced. Check back soon.'
                    : 'Nothing in this category yet — try another filter.'}
              </Text>
              <Text style={styles.emptyNote}>
                Enable notifications in Settings and we’ll ping you when drops are added.
              </Text>
            </View>
          ) : undefined
        }
      />
      <GlassDropPanel
        drop={panelDrop}
        reduceMotion={reduceMotion}
        reduceTransparency={reduceTransparency}
        onClose={() => setPanelDrop(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0a2450',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  list: {
    paddingHorizontal: SIDE_PAD,
    paddingBottom: 24,
  },
  heading: {
    fontSize: 33,
    fontWeight: '700',
    color: '#ffffff',
    paddingTop: 12,
  },
  subheading: {
    fontSize: 14,
    color: '#d5e0f7',
    marginTop: 4,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    marginBottom: 16,
  },
  search: {
    backgroundColor: 'rgba(2,13,36,0.40)',
    borderRadius: 22,
    height: 44,
    paddingHorizontal: 16,
    fontSize: 15,
    color: '#ffffff',
    marginTop: 12,
  },
  pill: {
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillActive: {
    backgroundColor: '#ffd60a',
  },
  pillInactive: {
    backgroundColor: 'rgba(10,36,80,0.88)',
  },
  pillTextActive: {
    color: '#020d24',
    fontSize: 14,
    fontWeight: '700',
  },
  pillTextInactive: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 14,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: GAP_X,
  },
  error: {
    backgroundColor: 'rgba(239,68,68,0.12)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  errorText: {
    color: '#fca5a5',
    fontSize: 13,
  },
  empty: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  emptySolid: {
    backgroundColor: '#17396f',
  },
  emptyBody: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  emptyNote: {
    marginTop: 12,
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
    textAlign: 'center',
  },
});
