import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { COLORS } from '@/constants/theme';
import {
  formatDropDate,
  getDrops,
  isTbaDrop,
  slabCountdown,
  timeUntil,
  type Drop,
} from '@/lib/api';
import { dropDestination } from '@/lib/brands';
import DropRemindButton from '@/components/DropRemindButton';
import Slab from '@/components/slab/Slab';
import GlassPill from '@/components/slab/GlassPill';
import { dropArt } from '@/components/slab/art';
import { SlabMotionProvider, useSlabMotion } from '@/components/slab/motion';

type Filter = 'all' | 'physical' | 'digital' | 'comics';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'physical', label: 'Physical' },
  { key: 'digital', label: 'Digital' },
  { key: 'comics', label: 'Comics' },
];

const GAP = 14;

const STATUS: Record<Drop['status'], { label: string; color: string }> = {
  confirmed: { label: 'Confirmed', color: '#5df0a0' },
  rumor: { label: 'Rumor', color: '#fdba74' },
  watch: { label: 'Watch', color: '#c3cee6' },
};

function typeLabel(type: Drop['type']): string {
  if (type === 'physical') return 'Trading cards';
  if (type === 'comics') return 'Comics';
  return 'Digital collectible';
}

function DropSlab({
  drop,
  index,
  width,
}: {
  drop: Drop;
  index: number;
  width: number;
}) {
  const openDrop = useCallback(() => {
    router.push(`/drop/${encodeURIComponent(drop.id)}`);
  }, [drop.id]);
  const [day, time] = formatDropDate(
    drop.date,
    drop.timeLabel,
    drop.status
  ).split(' · ');
  const { big, unit } = slabCountdown(drop);
  const status = STATUS[drop.status];
  // Confirmed is the norm; rumors and watch items must say so on the slab.
  const confirmed = drop.status === 'confirmed';
  const tba = isTbaDrop(drop);

  return (
    <Slab
      width={width}
      index={index}
      band={unit ? 'DROPS IN' : 'DROP'}
      line1={day}
      line2={time}
      big={tba ? undefined : big}
      unit={unit}
      art={dropArt(drop.type)}
      imageUrl={drop.imageUrl}
      title={drop.name}
      meta={
        confirmed ? drop.brand : `${status.label.toUpperCase()} · ${drop.brand}`
      }
      metaColor={confirmed ? undefined : status.color}
      onPress={openDrop}
      accessibilityLabel={[
        drop.name,
        drop.brand,
        typeLabel(drop.type),
        status.label,
        day,
        time,
        timeUntil(drop.date, drop.status),
      ]
        .filter(Boolean)
        .join(', ')}
    />
  );
}

// First drop in the list: a bigger slab with its actions beside it.
function LeadDrop({
  drop,
  listWidth,
  isNext,
}: {
  drop: Drop;
  listWidth: number;
  isNext: boolean;
}) {
  const destination = dropDestination(drop);
  const status = STATUS[drop.status];
  return (
    <View style={styles.lead}>
      <DropSlab
        drop={drop}
        index={0}
        width={Math.round(Math.min(230, listWidth * 0.55))}
      />
      <View style={styles.leadBody}>
        <Text style={styles.leadTitle}>
          {isNext ? 'Next drop' : 'Top result'}
        </Text>
        <Text style={styles.leadText}>
          {timeUntil(drop.date, drop.status) || 'Date TBA'}
        </Text>
        <Text style={styles.leadText}>{typeLabel(drop.type)}</Text>
        <Text style={[styles.leadStatus, { color: status.color }]}>
          {status.label}
        </Text>
        <View style={styles.leadActions}>
          <DropRemindButton dropId={drop.id} glass />
          {!!destination && (
            <GlassPill
              color="blue"
              onPress={() => {
                void WebBrowser.openBrowserAsync(destination);
              }}
            >
              Go to drop
            </GlassPill>
          )}
        </View>
      </View>
    </View>
  );
}

// Drop calendar list. Shared by the Drops tab and the Duo two-pane layout.
// In compact mode (Duo pane) the big "Drop Calendar" heading is skipped but
// the filter pills stay, since they are functional.
export default function DropsList({ compact = false }: { compact?: boolean }) {
  const { motion, onScroll } = useSlabMotion();
  const [width, setWidth] = useState(0);
  const [drops, setDrops] = useState<Drop[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const columns = Math.max(2, Math.floor((width + GAP) / (178 + GAP)));
  const slabWidth = Math.floor((width - GAP * (columns - 1)) / columns);
  const rows: Drop[][] = [];
  if (width > 0) {
    if (visible.length > 0) rows.push([visible[0]]);
    for (let i = 1; i < visible.length; i += columns) {
      rows.push(visible.slice(i, i + columns));
    }
  }

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.yellow} />
      </View>
    );
  }

  return (
    <SlabMotionProvider motion={motion}>
      <Animated.FlatList
        data={rows}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width - 32)}
        onScroll={onScroll}
        scrollEventThrottle={16}
        initialNumToRender={3}
        windowSize={5}
        keyExtractor={(row) => row[0].id}
        renderItem={({ item: row, index }) =>
          index === 0 ? (
            <LeadDrop
              drop={row[0]}
              listWidth={width}
              isNext={
                !q &&
                !isTbaDrop(row[0]) &&
                new Date(row[0].date).getTime() > Date.now()
              }
            />
          ) : (
            <View style={styles.row}>
              {row.map((drop, i) => (
                <DropSlab
                  key={drop.id}
                  drop={drop}
                  index={1 + (index - 1) * columns + i}
                  width={slabWidth}
                />
              ))}
            </View>
          )
        }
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
                <Text style={[styles.heading, styles.wall]}>Drop Calendar</Text>
                <Text style={[styles.subheading, styles.wall]}>
                  Upcoming physical card sets, comics &amp; digital collectible
                  drops. Never miss one.
                </Text>
              </>
            )}
            <TextInput
              style={styles.search}
              value={query}
              onChangeText={setQuery}
              placeholder="Search drops..."
              placeholderTextColor="rgba(255,255,255,0.6)"
              autoCapitalize="none"
              autoCorrect={false}
              clearButtonMode="while-editing"
            />
            <View style={styles.filters}>
              {FILTERS.map((f) => (
                <GlassPill
                  key={f.key}
                  onPress={() => setFilter(f.key)}
                  color={filter === f.key ? 'yellow' : 'blue'}
                  accessibilityState={{ selected: filter === f.key }}
                >
                  {f.label}
                </GlassPill>
              ))}
            </View>
            {!!error && (
              <View style={styles.error}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          !error && width > 0 && visible.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyBody}>
                {q
                  ? `No results for "${query.trim()}".`
                  : drops.length === 0
                    ? 'No drops on the calendar yet — new releases land here as they are announced. Check back soon.'
                    : 'Nothing in this category yet — try another filter.'}
              </Text>
              <Text style={styles.emptyNote}>
                Enable notifications in Settings and we’ll ping you when drops
                are added.
              </Text>
            </View>
          ) : undefined
        }
      />
    </SlabMotionProvider>
  );
}

const styles = StyleSheet.create({
  wall: {
    color: COLORS.white,
  },
  lead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    marginTop: 8,
    marginBottom: 30,
  },
  leadBody: { flex: 1, minWidth: 0 },
  leadTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 8,
  },
  leadText: { color: '#d5e0f7', fontSize: 14, lineHeight: 20 },
  leadStatus: { fontSize: 14, fontWeight: '700', marginTop: 4 },
  leadActions: { marginTop: 16, gap: 12, alignItems: 'flex-start' },
  row: { flexDirection: 'row', gap: GAP, marginBottom: 30 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  heading: {
    fontSize: 30,
    fontWeight: '900',
    color: COLORS.ink,
    letterSpacing: -0.5,
    paddingTop: 12,
  },
  subheading: {
    fontSize: 14,
    color: COLORS.ink,
    opacity: 0.75,
    marginTop: 4,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    marginBottom: 12,
  },
  search: {
    backgroundColor: 'rgba(2,13,36,0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.white,
    marginTop: 12,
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
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  emptyBody: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  emptyNote: {
    marginTop: 12,
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
    textAlign: 'center',
  },
});
