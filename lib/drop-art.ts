import type { Drop } from '@/lib/api';

const IMAGE_KEYS = [
  'imageUrl',
  'image_url',
  'image',
  'thumbnailUrl',
  'thumbnail_url',
  'coverUrl',
  'cover_url',
  'artUrl',
  'art_url',
] as const;

function asHttpUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  return trimmed;
}

/** Real drop art only. Never invent a cover URL. */
export function dropImageUrl(drop: Drop): string | null {
  const record = drop as Drop & Record<string, unknown>;
  for (const key of IMAGE_KEYS) {
    const url = asHttpUrl(record[key]);
    if (url) return url;
  }
  return null;
}

export function dropTypeLabel(type: Drop['type']): string {
  if (type === 'physical') return 'Trading cards';
  if (type === 'comics') return 'Comics';
  return 'Digital collectible';
}

export function dropCategoryIcon(
  type: Drop['type']
): 'rectangle.stack.fill' | 'sparkles' | 'book.fill' {
  if (type === 'physical') return 'rectangle.stack.fill';
  if (type === 'comics') return 'book.fill';
  return 'sparkles';
}

export function dropCategoryGradient(
  type: Drop['type']
): readonly [string, string] {
  if (type === 'physical') return ['#1d4f9a', '#0a2450'];
  if (type === 'comics') return ['#a8472f', '#3a1a28'];
  return ['#3b4fd6', '#143f94'];
}
