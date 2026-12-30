import { Pressable, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { COLORS } from '@/constants/theme';
import { timeAgo, type Article } from '@/lib/api';
import SlabRow from '@/components/slab/SlabRow';

// Nerdcave77 article on the Feed. The Saved tab keeps the flat ArticleCard.
export default function ArticleSlab({
  article,
  index,
  listWidth,
}: {
  article: Article;
  index: number;
  listWidth: number;
}) {
  const open = () => router.push(`/article/${encodeURIComponent(article.id)}`);
  const [age, ago] = timeAgo(article.publish_date).split(' ');

  return (
    <SlabRow
      listWidth={listWidth}
      index={index}
      band="ARTICLE"
      line1="Original"
      big={age}
      unit={ago?.toUpperCase()}
      art="market"
      imageUrl={article.thumbnail_url}
      title="Nerdcave77"
      meta="Read article"
      onPress={open}
      accessibilityLabel={`Article: ${article.title}`}
    >
      <Pressable onPress={open} accessibilityRole="button">
        <Text style={styles.title}>{article.title}</Text>
        {!!article.subtitle && (
          <Text style={styles.subtitle} numberOfLines={5}>
            {article.subtitle}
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
  subtitle: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 14,
    lineHeight: 20,
  },
});
