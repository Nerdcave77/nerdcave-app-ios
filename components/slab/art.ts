import type { ImageSourcePropType } from 'react-native';
import type { Drop, MarketNews, WireCategory } from '@/lib/api';
import { marketTabForItem } from '@/lib/market-tabs';

export type SlabArt =
  'digital' | 'physical' | 'comics' | 'cards' | 'sports' | 'market';

// Category artwork, shown when an item has no picture of its own.
export const ART: Record<
  SlabArt,
  { image: ImageSourcePropType; plate: string }
> = {
  digital: {
    image: require('@/assets/images/slab/art-digital.jpg'),
    plate: '#100a3a',
  },
  physical: {
    image: require('@/assets/images/slab/art-physical.jpg'),
    plate: '#041a4a',
  },
  comics: {
    image: require('@/assets/images/slab/art-comics.jpg'),
    plate: '#460808',
  },
  cards: {
    image: require('@/assets/images/slab/art-cards.jpg'),
    plate: '#2a0a48',
  },
  sports: {
    image: require('@/assets/images/slab/art-sports.jpg'),
    plate: '#04301f',
  },
  market: {
    image: require('@/assets/images/slab/art-market.jpg'),
    plate: '#061640',
  },
};

export const dropArt = (type: Drop['type']): SlabArt => type;

export function wireArt(category: WireCategory): SlabArt {
  switch (category) {
    case 'comics':
      return 'comics';
    case 'trading-cards':
      return 'cards';
    case 'sports-cards':
      return 'sports';
    case 'digital':
      return 'digital';
    case 'action-figures':
      return 'physical';
    default:
      return 'market';
  }
}

export function marketArt(item: MarketNews): SlabArt {
  switch (marketTabForItem(item)) {
    case 'tcg':
      return 'cards';
    case 'sports':
      return 'sports';
    case 'comics':
      return 'comics';
    case 'nfts':
      return 'digital';
    default:
      return 'market';
  }
}
