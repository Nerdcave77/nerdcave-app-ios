import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { COLORS } from '@/constants/theme';
import { useTheme } from '@/lib/theme';
import {
  getArticles,
  getWireStories,
  type Article,
  type WireStory,
} from '@/lib/api';
import ArticleCard from '@/components/ArticleCard';
import WireCard from '@/components/WireCard';

// Article feed list. Shared by the Feed tab and the Duo two-pane layout.
// In compact mode (Duo pane) the big brand header is skipped. News Feed
// stories (when the wire has any) render in their own section above the
// articles; getWireStories never throws, so a wire outage just hides
// the section and the article feed is unaffected.
export default function FeedList({ compact = false }: { compact?: boolean }) {
  const { colors } = useTheme();
  const [articles, setArticles] = useState<Article[]>([]);
  const [wireStories, setWireStories] = useState<WireStory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [list, wire] = await Promise.all([getArticles(), getWireStories()]);
      setArticles(list);
      setWireStories(wire);
    } catch {
      setError('Could not load articles. Check your connection.');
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

  const retry = useCallback(() => {
    setLoading(true);
    load();
  }, [load]);

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.yellow} />
      </View>
    );
  }

  return (
    <FlatList
      data={articles}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ArticleCard article={item} />}
      contentContainerStyle={styles.list}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={COLORS.yellow}
        />
      }
      ListHeaderComponent={
        <>
          {!compact && (
            <View style={styles.header}>
              <Image
                source={require('@/assets/images/logo.png')}
                style={styles.logo}
              />
              <View>
                <Text style={[styles.brand, { color: colors.ink }]}>
                  Nerdcave<Text style={styles.brandAccent}>77</Text>
                </Text>
                <Text style={[styles.tagline, { color: colors.ink }]}>
                  Digital &amp; physical collectibles news
                </Text>
              </View>
            </View>
          )}
          {wireStories.length > 0 && (
            <View>
              <Text style={[styles.wireHeading, { color: colors.ink }]}>
                News Feed
              </Text>
              {wireStories.map((story) => (
                <WireCard key={story.id} story={story} />
              ))}
            </View>
          )}
        </>
      }
      ListEmptyComponent={
        error ? (
          <View style={styles.center}>
            <Text style={[styles.errorText, { color: colors.ink }]}>
              {error}
            </Text>
            <Pressable style={styles.retryButton} onPress={retry}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.center}>
            <Text style={[styles.emptyText, { color: colors.ink }]}>
              No articles yet.
            </Text>
          </View>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  list: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 16,
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 12,
    marginRight: 12,
  },
  brand: {
    fontSize: 30,
    fontWeight: '900',
    color: COLORS.ink,
    letterSpacing: -0.5,
  },
  brandAccent: {
    color: COLORS.yellow,
  },
  tagline: {
    fontSize: 14,
    color: COLORS.ink,
    opacity: 0.75,
    marginTop: 2,
  },
  wireHeading: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.ink,
    letterSpacing: -0.3,
    marginBottom: 12,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  errorText: {
    color: COLORS.ink,
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 16,
  },
  emptyText: {
    color: COLORS.ink,
    opacity: 0.7,
    fontSize: 15,
  },
  retryButton: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  retryText: {
    color: COLORS.yellow,
    fontSize: 15,
    fontWeight: '700',
  },
});
