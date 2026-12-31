import { API_BASE_URL } from '@/constants/theme';

export interface Article {
  id: string;
  title: string;
  subtitle: string;
  slug: string;
  thumbnail_url: string;
  web_url: string;
  publish_date: string;
  content_html: string;
}

export async function getArticles(): Promise<Article[]> {
  const res = await fetch(`${API_BASE_URL}/articles`);
  if (!res.ok) throw new Error(`articles-${res.status}`);
  const json = await res.json();
  return json.articles ?? [];
}

export async function getArticle(id: string): Promise<Article | null> {
  const res = await fetch(`${API_BASE_URL}/articles/${encodeURIComponent(id)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`article-${res.status}`);
  const json = await res.json();
  return json.article ?? null;
}

export function timeAgo(iso: string): string {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export interface Drop {
  id: string;
  name: string;
  type: 'physical' | 'digital' | 'comics';
  brand: string;
  date: string; // ISO
  timeLabel?: string;
  url?: string;
  status: 'confirmed' | 'rumor' | 'watch';
  /** Official product picture. The feed does not send it yet. */
  imageUrl?: string;
}

export function isTbaDrop(drop: Pick<Drop, 'date' | 'status'>): boolean {
  return drop.status === 'watch' || drop.date === 'TBA' || drop.date >= '9999';
}

export async function getDrops(): Promise<Drop[]> {
  const res = await fetch(`${API_BASE_URL}/drops`);
  if (!res.ok) throw new Error(`drops-${res.status}`);
  const json = await res.json();
  const drops: Drop[] = json.drops ?? [];
  const now = Date.now();
  return drops.sort((a, b) => {
    const aTime = isTbaDrop(a) ? Number.POSITIVE_INFINITY : new Date(a.date).getTime();
    const bTime = isTbaDrop(b) ? Number.POSITIVE_INFINITY : new Date(b.date).getTime();
    const aPast = aTime !== Number.POSITIVE_INFINITY && aTime <= now;
    const bPast = bTime !== Number.POSITIVE_INFINITY && bTime <= now;
    if (aPast !== bPast) return aPast ? 1 : -1;
    if (aPast && bPast) return bTime - aTime; // most recent first
    return aTime - bTime;
  });
}

export type WireCategory =
  | 'comics'
  | 'trading-cards'
  | 'sports-cards'
  | 'digital'
  | 'action-figures'
  | 'overall';

export interface WireStory {
  id: string;
  kicker: string;
  title: string;
  category: WireCategory;
  summary: string;
  imageUrl?: string;
  sourceUrl?: string;
  sourceName?: string;
  publishedAt: string;
}

// Live News Feed stories. Never throws: a wire outage returns [] so the
// article feed stays up.
export async function getWireStories(): Promise<WireStory[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/news-wire`);
    if (!res.ok) return [];
    const json = await res.json();
    return json.items ?? [];
  } catch {
    return [];
  }
}

export const WIRE_CATEGORY_LABELS: Record<WireCategory, string> = {
  comics: 'Comics',
  'trading-cards': 'Trading Cards',
  'sports-cards': 'Sports Cards',
  digital: 'Digital',
  'action-figures': 'Action Figures',
  overall: 'Collectibles',
};

export type MarketCategory = 'comics' | 'sports-cards' | 'trading-cards' | 'digital' | 'overall';
export type MarketItemType = 'sale' | 'auction-result' | 'price-move' | 'market-news';

export interface MarketNews {
  id: string;
  headline: string;
  category: MarketCategory;
  type: MarketItemType;
  price: string; // display string exactly as reported, or "Unconfirmed"
  eventDate: string; // yyyy-mm-dd
  summary: string;
  url?: string;
  sales?: string; // total sold/transactions as reported (performance items)
  change?: string; // e.g. "+18% (30 days)"
  signal?: string; // e.g. "2nd Printing", "Heating Up"
  /** Picture of the item. Category art shows when the feed sends none. */
  imageUrl?: string;
  publishedAt: string; // ISO
}

export async function getMarketNews(): Promise<MarketNews[]> {
  const res = await fetch(`${API_BASE_URL}/market-news`);
  if (!res.ok) throw new Error(`market-news-${res.status}`);
  const json = await res.json();
  return json.items ?? [];
}

export const MARKET_CATEGORY_LABELS: Record<MarketCategory, string> = {
  comics: 'Comics',
  'sports-cards': 'Sports Cards',
  'trading-cards': 'Trading Cards',
  digital: 'Digital',
  overall: 'Overall Market',
};

export const MARKET_TYPE_LABELS: Record<MarketItemType, string> = {
  sale: 'Sale',
  'auction-result': 'Auction Result',
  'price-move': 'Price Move',
  'market-news': 'Market News',
};

export function formatEventDate(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(+d)) return isoDate;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'America/New_York',
  });
}

/** Human countdown label, e.g. "in 3d 4h", "Tomorrow", "in 45m". Mirrors the web app. */
export function timeUntil(iso: string, status?: Drop['status']): string {
  if (status === 'watch' || iso === 'TBA' || iso >= '9999') return '';
  const ms = new Date(iso).getTime() - Date.now();
  if (Number.isNaN(ms)) return '';
  if (ms <= 0) return 'Happening now';
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  if (d >= 2) return `in ${d} days`;
  if (d === 1) return `Tomorrow${h > 0 ? `, in ${24 + h}h` : ''}`;
  if (h > 0) return `in ${h}h ${m}m`;
  return `in ${m}m`;
}

export function formatDropDate(iso: string, timeLabel?: string, status?: Drop['status']): string {
  if (status === 'watch' || iso === 'TBA' || iso >= '9999') return 'Date TBA';
  const d = new Date(iso);
  if (Number.isNaN(+d)) return timeLabel ?? '';
  const date = d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'America/New_York',
  });
  return timeLabel ? `${date} · ${timeLabel}` : date;
}

/** Large countdown for the slab label, e.g. { big: "13", unit: "HRS" }. */
export function slabCountdown(drop: Pick<Drop, 'date' | 'status'>): {
  big: string;
  unit?: string;
} {
  if (isTbaDrop(drop)) return { big: 'TBA' };
  const hours = (new Date(drop.date).getTime() - Date.now()) / 3600000;
  if (Number.isNaN(hours)) return { big: 'TBA' };
  if (hours <= -24) return { big: 'OUT' };
  if (hours <= 0) return { big: 'LIVE' };
  if (hours < 1) return { big: String(Math.ceil(hours * 60)), unit: 'MIN' };
  if (hours < 48) return { big: String(Math.floor(hours)), unit: 'HRS' };
  return { big: String(Math.floor(hours / 24)), unit: 'DAYS' };
}
