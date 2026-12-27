import AsyncStorage from '@react-native-async-storage/async-storage';
import type { TrackerChain, TrackerLookupItem } from '@/lib/api';

// On-chain collectibles portfolio. Native port of the web app's lib/tracker.ts.
// Persistence is on-device AsyncStorage under the same key the web app uses in
// localStorage (`nc77-collectibles-tracker`), so saved items stay conceptually
// identical. No wallet connection, private keys, or API keys live in the app.

export const TRACKER_STORAGE_KEY = 'nc77-collectibles-tracker';

export type EvmTrackerChain = Exclude<TrackerChain, 'solana'>;

export interface TrackedCollectible {
  id: string;
  name: string;
  collection?: string;
  chain: TrackerChain;
  image_url?: string;
  contractAddress: string;
  tokenId: string;
  tokenType?: string;
  walletAddress?: string;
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
  addedAt: string;
  updatedAt: string;
  lastRefreshedAt?: string;
}

export const TRACKER_CHAINS: { id: TrackerChain; label: string }[] = [
  { id: 'ethereum', label: 'Ethereum' },
  { id: 'polygon', label: 'Polygon' },
  { id: 'base', label: 'Base' },
  { id: 'solana', label: 'Solana' },
];

export const EVM_TRACKER_CHAINS: EvmTrackerChain[] = ['ethereum', 'polygon', 'base'];

export const CHAIN_DOT: Record<TrackerChain, string> = {
  ethereum: '#627eea',
  polygon: '#8247e5',
  base: '#0052ff',
  solana: '#9945FF',
};

export function isErc1155(tokenType?: string | null): boolean {
  return (tokenType ?? '').trim().toUpperCase() === 'ERC1155';
}

export function positiveUsd(value: number | undefined | null): number | undefined {
  if (value == null || !Number.isFinite(value) || value <= 0) return undefined;
  return value;
}

export function valueSourceLabel(
  source: TrackedCollectible['valueSource'] | undefined,
  valueUsd?: number | null,
): string {
  if (positiveUsd(valueUsd) == null) return 'Unpriced';
  if (source === 'courtyard-fmv') return 'Fair market value';
  if (source === 'last-sale') return 'Last sale';
  if (source === 'floor') return 'Collection floor';
  return 'Unpriced';
}

export function chainLabel(id: TrackerChain): string {
  return TRACKER_CHAINS.find((c) => c.id === id)?.label ?? id;
}

export function isEvmChain(chain: string): chain is EvmTrackerChain {
  return chain === 'ethereum' || chain === 'polygon' || chain === 'base';
}

export function isTrackerChain(chain: string): chain is TrackerChain {
  return isEvmChain(chain) || chain === 'solana';
}

export function isEthAddress(value: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(value.trim());
}

/** Solana public keys and mints are Base58 and case-sensitive. */
export function isSolanaAddress(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('0x') || trimmed.startsWith('0X')) return false;
  return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(trimmed);
}

export function isWalletAddress(value: string): boolean {
  return isEthAddress(value) || isSolanaAddress(value);
}

export function isEnsName(value: string): boolean {
  return /^[a-z0-9-]+\.eth$/i.test(value.trim());
}

export function makeTrackerId(): string {
  return `trk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function normalizeChainAddress(chain: TrackerChain, value: string): string {
  const raw = value.trim();
  return chain === 'solana' ? raw : raw.toLowerCase();
}

/** Decimal or hex token IDs compare as decimal strings. Solana mints stay case-sensitive. */
export function normalizeTokenId(tokenId: string, chain?: TrackerChain): string {
  const raw = tokenId.trim();
  if (!raw) return raw;
  if (chain === 'solana' || isSolanaAddress(raw)) return raw;
  try {
    if (/^0x[0-9a-fA-F]+$/.test(raw)) return BigInt(raw).toString(10);
    if (/^[0-9]+$/.test(raw)) return raw;
  } catch {
    // Fall through to the raw string.
  }
  return raw.toLowerCase();
}

export function itemIdentity(
  item: Pick<TrackedCollectible, 'chain' | 'contractAddress' | 'tokenId'>,
): string {
  return `${item.chain}:${normalizeChainAddress(item.chain, item.contractAddress)}:${normalizeTokenId(item.tokenId, item.chain)}`;
}

const IPFS_GATEWAY = 'https://ipfs.io/ipfs/';

/** Turn ipfs:// and bare CIDs into an https gateway URL. */
export function resolveImageUrl(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const value = raw.trim();
  if (!value) return undefined;
  if (value.startsWith('ipfs://')) {
    const path = value.slice('ipfs://'.length).replace(/^ipfs\//, '');
    return `${IPFS_GATEWAY}${path}`;
  }
  if (value.startsWith('ipfs/')) return `https://ipfs.io/${value}`;
  if (/^Qm[1-9A-HJ-NP-Za-km-z]{44}/.test(value) || value.startsWith('bafy')) {
    return `${IPFS_GATEWAY}${value}`;
  }
  return value;
}

export function formatUsd(value: number | undefined | null): string {
  const amount = positiveUsd(value);
  if (amount == null) return '—';
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  });
}

export function shortAddress(value?: string): string {
  if (!value) return '';
  if (value.length <= 12) return value;
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

/** Compact list subtitle. Graded slabs show grader / grade / cert. */
export function listTokenLabel(
  item: Pick<TrackedCollectible, 'tokenId' | 'grader' | 'grade' | 'cert'>,
): string {
  const grade = [item.grader, item.grade].filter(Boolean).join(' ');
  if (grade) return item.cert ? `${grade} · Cert ${item.cert}` : grade;
  const tokenId = item.tokenId.trim();
  if (tokenId.length > 18) return `#${tokenId.slice(0, 6)}…${tokenId.slice(-4)}`;
  return tokenId ? `#${tokenId}` : '';
}

export function traitLine(
  item: Pick<TrackedCollectible, 'grader' | 'grade' | 'cert' | 'setName' | 'year'>,
): string {
  return [item.year, item.setName, item.grader, item.grade, item.cert ? `Cert ${item.cert}` : '']
    .filter(Boolean)
    .join(' · ');
}

function isTrackedCollectible(value: unknown): value is TrackedCollectible {
  if (!value || typeof value !== 'object') return false;
  const item = value as TrackedCollectible;
  return (
    typeof item.id === 'string' &&
    typeof item.name === 'string' &&
    typeof item.contractAddress === 'string' &&
    typeof item.tokenId === 'string' &&
    isTrackerChain(item.chain)
  );
}

function normalizeStoredItem(item: TrackedCollectible): TrackedCollectible {
  const erc1155Floor = isErc1155(item.tokenType) && item.valueSource === 'floor';
  const currentValueUsd = erc1155Floor ? undefined : positiveUsd(item.currentValueUsd);
  return {
    ...item,
    image_url: resolveImageUrl(item.image_url) ?? item.image_url,
    contractAddress: normalizeChainAddress(item.chain, item.contractAddress),
    tokenId: normalizeTokenId(item.tokenId, item.chain),
    currentValueUsd,
    valueSource: currentValueUsd == null ? undefined : item.valueSource,
    floorPriceNative: erc1155Floor ? undefined : item.floorPriceNative,
    floorCurrency: erc1155Floor ? undefined : item.floorCurrency,
  };
}

let cache: TrackedCollectible[] = [];
const listeners = new Set<() => void>();

function notify() {
  for (const fn of listeners) fn();
}

export function getTrackedCollectibles(): TrackedCollectible[] {
  return cache;
}

export function subscribeTrackedCollectibles(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export async function loadTrackedCollectibles(): Promise<TrackedCollectible[]> {
  try {
    const raw = await AsyncStorage.getItem(TRACKER_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cache = Array.isArray(parsed)
      ? parsed.filter(isTrackedCollectible).map(normalizeStoredItem)
      : [];
  } catch {
    cache = [];
  }
  notify();
  void import('@/lib/portfolio-widget')
    .then(({ persistPortfolioWidgetSnapshot }) => {
      persistPortfolioWidgetSnapshot(cache);
    })
    .catch(() => {
      // Widget sharing is best-effort when the native module is unavailable.
    });
  return cache;
}

async function storeTrackedCollectibles(list: TrackedCollectible[]): Promise<void> {
  cache = list;
  notify();
  try {
    await AsyncStorage.setItem(TRACKER_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Storage failed: the in-memory state still flips for this tap.
  }
  void import('@/lib/portfolio-widget')
    .then(({ persistPortfolioWidgetSnapshot }) => {
      persistPortfolioWidgetSnapshot(cache);
    })
    .catch(() => {
      // Widget sharing is best-effort when the native module is unavailable.
    });
}

export function lookupToTracked(
  lookup: TrackerLookupItem,
  extras: Partial<TrackedCollectible> = {},
): TrackedCollectible {
  const now = new Date().toISOString();
  return {
    id: makeTrackerId(),
    name: lookup.name,
    collection: lookup.collection,
    chain: lookup.chain,
    image_url: resolveImageUrl(lookup.image_url),
    contractAddress: normalizeChainAddress(lookup.chain, lookup.contractAddress),
    tokenId: normalizeTokenId(lookup.tokenId, lookup.chain),
    tokenType: lookup.tokenType,
    setName: lookup.setName,
    year: lookup.year,
    grader: lookup.grader,
    grade: lookup.grade,
    cert: lookup.cert,
    currentValueUsd: lookup.currentValueUsd,
    floorPriceNative: lookup.floorPriceNative,
    floorCurrency: lookup.floorCurrency,
    valueSource: lookup.valueSource,
    courtyardProof: lookup.courtyardProof,
    walletAddress: extras.walletAddress,
    addedAt: now,
    updatedAt: now,
    lastRefreshedAt: lookup.currentValueUsd != null || lookup.image_url ? now : undefined,
  };
}

export async function upsertTrackedCollectible(
  item: TrackedCollectible,
): Promise<TrackedCollectible[]> {
  const list = [...cache];
  const identity = itemIdentity(item);
  const idx = list.findIndex((row) => itemIdentity(row) === identity || row.id === item.id);
  if (idx >= 0) {
    list[idx] = {
      ...list[idx],
      ...item,
      id: list[idx].id,
      addedAt: list[idx].addedAt,
    };
  } else {
    list.unshift(item);
  }
  await storeTrackedCollectibles(list);
  return cache;
}

export async function addTrackedCollectibles(
  items: TrackedCollectible[],
): Promise<TrackedCollectible[]> {
  let list = [...cache];
  for (const item of items) {
    const identity = itemIdentity(item);
    const idx = list.findIndex((row) => itemIdentity(row) === identity || row.id === item.id);
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        ...item,
        id: list[idx].id,
        addedAt: list[idx].addedAt,
      };
    } else {
      list.unshift(item);
    }
  }
  await storeTrackedCollectibles(list);
  return cache;
}

export async function removeTrackedCollectible(id: string): Promise<TrackedCollectible[]> {
  await storeTrackedCollectibles(cache.filter((item) => item.id !== id));
  return cache;
}

export async function replaceTrackedCollectibles(
  list: TrackedCollectible[],
): Promise<TrackedCollectible[]> {
  await storeTrackedCollectibles(list);
  return cache;
}

export function portfolioTotals(items: TrackedCollectible[]): {
  value: number;
  pricedCount: number;
  byChain: { key: TrackerChain; label: string; value: number; count: number }[];
} {
  let value = 0;
  let pricedCount = 0;
  const chain = new Map<TrackerChain, { value: number; count: number }>();

  for (const item of items) {
    const current = item.currentValueUsd ?? 0;
    value += current;
    if (positiveUsd(item.currentValueUsd) != null) pricedCount += 1;
    const h = chain.get(item.chain) ?? { value: 0, count: 0 };
    h.value += current;
    h.count += 1;
    chain.set(item.chain, h);
  }

  return {
    value,
    pricedCount,
    byChain: [...chain.entries()]
      .map(([key, row]) => ({ key, label: chainLabel(key), ...row }))
      .sort((a, b) => b.value - a.value || b.count - a.count),
  };
}

export function collectionGroupKey(item: TrackedCollectible): string {
  if (item.chain === 'solana') {
    const collection = item.collection?.trim();
    if (collection) return `${item.chain}:collection:${collection}`;
    if (item.contractAddress) return `${item.chain}:${item.contractAddress}`;
    return `${item.chain}:${item.tokenId}`;
  }
  if (item.contractAddress) return `${item.chain}:${item.contractAddress.toLowerCase()}`;
  return `${item.chain}:${(item.collection || item.name).trim().toLowerCase()}`;
}

export interface CollectionGroup {
  key: string;
  name: string;
  chain: TrackerChain;
  items: TrackedCollectible[];
  value: number;
  priced: boolean;
}

export function groupCollections(items: TrackedCollectible[]): CollectionGroup[] {
  const groups = new Map<string, TrackedCollectible[]>();
  for (const item of items) {
    const key = collectionGroupKey(item);
    const list = groups.get(key) ?? [];
    list.push(item);
    groups.set(key, list);
  }
  return [...groups.entries()].map(([key, groupItems]) => {
    const pricedItems = groupItems.filter(
      (item) => item.currentValueUsd != null && item.currentValueUsd > 0,
    );
    const value = pricedItems.reduce((sum, item) => sum + (item.currentValueUsd ?? 0), 0);
    return {
      key,
      name: groupItems[0]?.collection || groupItems[0]?.name || 'Unknown collection',
      chain: groupItems[0].chain,
      items: groupItems,
      value,
      priced: pricedItems.length > 0,
    };
  });
}
