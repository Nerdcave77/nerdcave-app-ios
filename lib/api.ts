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

export type TrackerChain = 'ethereum' | 'polygon' | 'base' | 'solana';

export interface TrackerLookupItem {
  name: string;
  collection?: string;
  chain: TrackerChain;
  image_url?: string;
  contractAddress: string;
  tokenId: string;
  tokenType?: string;
  setName?: string;
  year?: string;
  grader?: string;
  grade?: string;
  cert?: string;
  currentValueUsd?: number;
  floorPriceNative?: number;
  floorCurrency?: string;
  valueSource?: 'courtyard-fmv' | 'floor' | 'last-sale';
  courtyardProof?: string;
}

export interface TrackerWalletResult {
  items: TrackerLookupItem[];
  pageKey?: string;
}

export interface TrackerRefreshUpdate {
  id: string;
  item: TrackerLookupItem;
}

function asLookupItems(json: {
  items?: TrackerLookupItem[];
  nfts?: TrackerLookupItem[];
}): TrackerLookupItem[] {
  if (Array.isArray(json.items)) return json.items;
  if (Array.isArray(json.nfts)) return json.nfts;
  return [];
}

async function readApiError(res: Response, fallback: string): Promise<string> {
  try {
    const json = (await res.json()) as { error?: string; setupNote?: string };
    return json.setupNote || json.error || fallback;
  } catch {
    return fallback;
  }
}

export async function fetchTrackerWallet(params: {
  address: string;
  chain: TrackerChain;
  pageKey?: string;
}): Promise<TrackerWalletResult> {
  const res = await fetch(`${API_BASE_URL}/tracker/wallet`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      address: params.address,
      chain: params.chain,
      pageKey: params.pageKey,
    }),
  });
  if (!res.ok) {
    throw new Error(await readApiError(res, `Could not load ${params.chain}.`));
  }
  const json = (await res.json()) as {
    items?: TrackerLookupItem[];
    nfts?: TrackerLookupItem[];
    pageKey?: string;
  };
  return { items: asLookupItems(json), pageKey: json.pageKey };
}

export async function lookupTrackerItem(body: {
  chain?: TrackerChain;
  contractAddress?: string;
  tokenId?: string;
  query?: string;
}): Promise<TrackerLookupItem> {
  const res = await fetch(`${API_BASE_URL}/tracker/lookup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as {
    item?: TrackerLookupItem;
    error?: string;
    setupNote?: string;
  };
  if (!res.ok || !json.item) {
    throw new Error(json.setupNote || json.error || 'Could not look up that collectible.');
  }
  return json.item;
}

export async function refreshTrackerItems(
  items: { id: string; chain: TrackerChain; contractAddress: string; tokenId: string }[],
): Promise<{
  updates: TrackerRefreshUpdate[];
  errors: { id: string; error: string }[];
  setupNote?: string;
}> {
  const updates: TrackerRefreshUpdate[] = [];
  const errors: { id: string; error: string }[] = [];
  let setupNote: string | undefined;

  // The live refresh route prices at most 40 items per request.
  for (let i = 0; i < items.length; i += 40) {
    const batch = items.slice(i, i + 40);
    const res = await fetch(`${API_BASE_URL}/tracker/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: batch }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      updates?: TrackerRefreshUpdate[];
      errors?: { id: string; error: string }[];
      error?: string;
      setupNote?: string;
    };
    if (!res.ok) {
      throw new Error(json.setupNote || json.error || 'Could not refresh prices.');
    }
    updates.push(...(json.updates ?? []));
    errors.push(...(json.errors ?? []));
    if (json.setupNote) setupNote = json.setupNote;
  }

  return { updates, errors, setupNote };
}
