import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { COLORS } from '@/constants/theme';
import { timeAgo, WIRE_CATEGORY_LABELS, type WireStory } from '@/lib/api';

// Live Wire card. Mirrors ArticleCard (same card surface, radius, 16:9
// thumbnail, kicker / title / summary text styles) plus the yellow NEWS
// pill Ceelow asked for: overlaid at the top left of the thumbnail, or
// at the top of the card when the story has no image. Tapping opens the
// original source story in the browser.
export default function WireCard({ story }: { story: WireStory }) {
  const openSource = () => {
    if (story.sourceUrl) WebBrowser.openBrowserAsync(story.sourceUrl);
  };

  return (
    <Pressable style={styles.card} onPress={openSource}>
      {!!story.imageUrl && (
        <View style={styles.thumbnailWrap}>
          <Image
            source={{ uri: story.imageUrl }}
            style={styles.thumbnail}
            resizeMode="cover"
          />
          <View style={[styles.pill, styles.pillOverlay]}>
            <Text style={styles.pillText}>NEWS</Text>
          </View>
        </View>
      )}
      <View style={styles.body}>
        {!story.imageUrl && (
          <View style={[styles.pill, styles.pillInline]}>
            <Text style={styles.pillText}>NEWS</Text>
          </View>
        )}
        <Text style={styles.kicker}>
          {story.kicker} · {WIRE_CATEGORY_LABELS[story.category]}
        </Text>
        <Text style={styles.title}>{story.title}</Text>
        {!!story.summary && (
          <Text style={styles.summary} numberOfLines={2}>
            {story.summary}
          </Text>
        )}
        <Text style={styles.meta}>
          {story.sourceName ? `${story.sourceName} · ` : ''}
          {timeAgo(story.publishedAt)}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
  },
  thumbnailWrap: {
    position: 'relative',
  },
  thumbnail: {
    width: '100%',
    aspectRatio: 16 / 9,
  },
  pill: {
    backgroundColor: COLORS.yellow,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
  },
  pillInline: {
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  pillText: {
    color: '#000000',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  body: {
    padding: 16,
  },
  kicker: {
    color: COLORS.yellow,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
  title: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 24,
    marginBottom: 6,
  },
  summary: {
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  meta: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 8,
  },
});
