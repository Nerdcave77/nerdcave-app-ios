import { Pressable, StyleSheet, Text } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { COLORS } from '@/constants/theme';
import { timeAgo, WIRE_CATEGORY_LABELS, type WireStory } from '@/lib/api';
import SlabRow from '@/components/slab/SlabRow';
import { wireArt } from '@/components/slab/art';

// News Feed story: its picture sealed in a slab, headline and summary
// beside it. Tapping either one opens the original source story.
export default function WireCard({
  story,
  index,
  listWidth,
}: {
  story: WireStory;
  index: number;
  listWidth: number;
}) {
  const openSource = story.sourceUrl
    ? () => {
        void WebBrowser.openBrowserAsync(story.sourceUrl!);
      }
    : undefined;
  const [age, ago] = timeAgo(story.publishedAt).split(' ');

  return (
    <SlabRow
      listWidth={listWidth}
      index={index}
      band="NEWS"
      line1={WIRE_CATEGORY_LABELS[story.category] ?? 'Collectibles'}
      big={age}
      unit={ago?.toUpperCase()}
      art={wireArt(story.category)}
      imageUrl={story.imageUrl}
      title={story.sourceName || story.kicker}
      meta={story.sourceName ? story.kicker : undefined}
      onPress={openSource}
      accessibilityRole="link"
      accessibilityLabel={`News: ${story.title}`}
    >
      <Pressable
        onPress={openSource}
        disabled={!openSource}
        accessibilityRole="link"
      >
        <Text style={styles.title}>{story.title}</Text>
        {!!story.summary && (
          <Text style={styles.summary} numberOfLines={5}>
            {story.summary}
          </Text>
        )}
      </Pressable>
    </SlabRow>
  );
}

const styles = StyleSheet.create({
  title: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 22,
    marginBottom: 6,
  },
  summary: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 14,
    lineHeight: 20,
  },
});
