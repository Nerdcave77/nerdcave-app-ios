import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { COLORS } from '@/constants/theme';
import { useTheme } from '@/lib/theme';
import {
  fetchTrackerWallet,
  lookupTrackerItem,
  refreshTrackerItems,
  type TrackerChain,
  type TrackerLookupItem,
} from '@/lib/api';
import {
  CHAIN_DOT,
  TRACKER_CHAINS,
  addTrackedCollectibles,
  chainLabel,
  collectionGroupKey,
  formatUsd,
  getTrackedCollectibles,
  groupCollections,
  isEnsName,
  isEthAddress,
  isSolanaAddress,
  isWalletAddress,
  listTokenLabel,
  loadTrackedCollectibles,
  lookupToTracked,
  portfolioTotals,
  removeTrackedCollectible,
  replaceTrackedCollectibles,
  resolveImageUrl,
  subscribeTrackedCollectibles,
  traitLine,
  upsertTrackedCollectible,
  valueSourceLabel,
  type TrackedCollectible,
} from '@/lib/collectibles';

type AddMode = 'wallet' | 'lookup';
type PortfolioView = 'list' | 'grid';
type ChainChoice = TrackerChain | 'all';

function CollectibleImage({
  src,
  style,
  compact = false,
}: {
  src?: string;
  style: object;
  compact?: boolean;
}) {
  const resolved = resolveImageUrl(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  if (!resolved || failed) {
    return (
      <View style={[style, styles.imageFallback]}>
        {!compact && <Text style={styles.imageFallbackText}>No image</Text>}
      </View>
    );
  }

  return (
    <Image
      source={{ uri: resolved }}
      style={style}
      resizeMode="contain"
      onError={() => setFailed(true)}
    />
  );
}

function walletItemKey(item: TrackerLookupItem): string {
  return `${item.chain}:${item.contractAddress}:${item.tokenId}`;
}

function mergeWalletItems(
  current: TrackerLookupItem[],
  incoming: TrackerLookupItem[],
): TrackerLookupItem[] {
  const seen = new Set(current.map(walletItemKey));
  const next = [...current];
  for (const item of incoming) {
    const key = walletItemKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    next.push(item);
  }
  return next;
}

// On-chain Market Portfolio. Shared by the Market tab and the Duo two-pane
// layout. Compact mode skips the large heading; wallet paste, lookup, list /
// grid, and refresh stay available so the pane is usable.
export default function PortfolioList({ compact = false }: { compact?: boolean }) {
  const { colors } = useTheme();
  const [items, setItems] = useState<TrackedCollectible[]>(() =>
    getTrackedCollectibles(),
  );
  const [ready, setReady] = useState(getTrackedCollectibles().length > 0);
  const [refreshing, setRefreshing] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [view, setView] = useState<PortfolioView>('list');
  const [filter, setFilter] = useState('all');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addMode, setAddMode] = useState<AddMode>('wallet');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    loadTrackedCollectibles().then((list) => {
      setItems([...list]);
      setReady(true);
    });
    return subscribeTrackedCollectibles(() => {
      setItems([...getTrackedCollectibles()]);
    });
  }, []);

  const totals = useMemo(() => portfolioTotals(items), [items]);
  const selected = items.find((item) => item.id === selectedId) ?? null;
  const presentChains = TRACKER_CHAINS.filter((chain) =>
    items.some((item) => item.chain === chain.id),
  );
  const q = query.trim().toLowerCase();
  const shown = items.filter((item) => {
    if (filter.startsWith('chain:') && item.chain !== filter.slice(6)) return false;
    if (!q) return true;
    return [
      item.name,
      item.collection,
      item.chain,
      item.contractAddress,
      item.tokenId,
      item.grader,
      item.grade,
      item.cert,
    ]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });
  const collections = useMemo(() => groupCollections(shown), [shown]);
  const collectionCount = useMemo(
    () => new Set(items.map(collectionGroupKey)).size,
    [items],
  );

  const refreshPrices = useCallback(async () => {
    const current = getTrackedCollectibles();
    if (current.length === 0) return;
    setRefreshing(true);
    setBanner(null);
    try {
      const data = await refreshTrackerItems(
        current.map((item) => ({
          id: item.id,
          chain: item.chain,
          contractAddress: item.contractAddress,
          tokenId: item.tokenId,
        })),
      );
      const now = new Date().toISOString();
      const byId = new Map(data.updates.map((row) => [row.id, row.item]));
      const next = current.map((item) => {
        const fresh = byId.get(item.id);
        if (!fresh) return item;
        return {
          ...item,
          name: fresh.name || item.name,
          collection: fresh.collection || item.collection,
          image_url: resolveImageUrl(fresh.image_url) || item.image_url,
          setName: fresh.setName || item.setName,
          year: fresh.year || item.year,
          grader: fresh.grader || item.grader,
          grade: fresh.grade || item.grade,
          cert: fresh.cert || item.cert,
          currentValueUsd: fresh.currentValueUsd,
          floorPriceNative: fresh.floorPriceNative,
          floorCurrency: fresh.floorCurrency,
          valueSource: fresh.valueSource,
          courtyardProof: fresh.courtyardProof || item.courtyardProof,
          updatedAt: now,
          lastRefreshedAt: now,
        };
      });
      await replaceTrackedCollectibles(next);
      setBanner(
        data.setupNote ||
          (data.errors.length > 0
            ? `Prices refreshed. ${data.errors.length} item${data.errors.length === 1 ? '' : 's'} could not be updated.`
            : 'Prices refreshed.'),
      );
    } catch (e) {
      setBanner(
        e instanceof Error
          ? e.message
          : 'Could not refresh prices. Check your connection.',
      );
    } finally {
      setRefreshing(false);
    }
  }, []);

  if (!ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.yellow} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshPrices}
            tintColor={COLORS.yellow}
          />
        }
      >
        <View style={compact ? styles.compactHeader : styles.header}>
          {!compact && (
            <>
              <Text style={[styles.heading, { color: colors.ink }]}>Portfolio</Text>
              <Text style={[styles.subheading, { color: colors.ink }]}>
                On-chain collectibles from Ethereum, Polygon, Base, and Solana
              </Text>
            </>
          )}

          <View style={styles.summaryCard}>
            <View style={styles.summaryTop}>
              <View style={styles.summaryCopy}>
                <Text style={styles.summaryKicker}>Portfolio</Text>
                <Text style={styles.summaryValue}>
                  {totals.value > 0 ? formatUsd(totals.value) : '$0.00'}
                </Text>
                <Text style={styles.summaryMeta}>
                  {items.length} item{items.length === 1 ? '' : 's'}
                  {collectionCount
                    ? ` · ${collectionCount} collection${collectionCount === 1 ? '' : 's'}`
                    : ''}
                  {totals.pricedCount ? ` · ${totals.pricedCount} priced` : ''}
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  void refreshPrices();
                }}
                disabled={refreshing || items.length === 0}
                style={[
                  styles.refreshButton,
                  (refreshing || items.length === 0) && styles.buttonDisabled,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Refresh prices"
              >
                <Text style={styles.refreshButtonText}>
                  {refreshing ? 'Refreshing…' : 'Refresh prices'}
                </Text>
              </Pressable>
            </View>
            {totals.byChain.length > 0 && (
              <View style={styles.chainPills}>
                {totals.byChain.map((row) => (
                  <View key={row.key} style={styles.chainPill}>
                    <View
                      style={[styles.chainDot, { backgroundColor: CHAIN_DOT[row.key] }]}
                    />
                    <Text style={styles.chainPillText}>
                      {row.label} {row.count}
                    </Text>
                  </View>
                ))}
              </View>
            )}
            <View style={styles.addRow}>
              <Pressable
                onPress={() => {
                  setAddMode('wallet');
                  setAddOpen(true);
                }}
                style={styles.addPrimary}
                accessibilityRole="button"
              >
                <Text style={styles.addPrimaryText}>Add from wallet</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setAddMode('lookup');
                  setAddOpen(true);
                }}
                style={styles.addSecondary}
                accessibilityRole="button"
              >
                <Text style={styles.addSecondaryText}>Look up item</Text>
              </Pressable>
            </View>
          </View>

          {!!banner && (
            <Text style={[styles.banner, { color: colors.ink }]}>{banner}</Text>
          )}

          {items.length > 0 && (
            <>
              <View style={styles.filterRow}>
                <Pressable
                  onPress={() => setFilter('all')}
                  style={[
                    styles.pill,
                    filter === 'all' ? styles.pillActive : styles.pillInactive,
                  ]}
                >
                  <Text
                    style={
                      filter === 'all' ? styles.pillTextActive : styles.pillTextInactive
                    }
                  >
                    All
                  </Text>
                </Pressable>
                {presentChains.map((chain) => (
                  <Pressable
                    key={chain.id}
                    onPress={() => setFilter(`chain:${chain.id}`)}
                    style={[
                      styles.pill,
                      filter === `chain:${chain.id}`
                        ? styles.pillActive
                        : styles.pillInactive,
                    ]}
                  >
                    <Text
                      style={
                        filter === `chain:${chain.id}`
                          ? styles.pillTextActive
                          : styles.pillTextInactive
                      }
                    >
                      {chain.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <TextInput
                style={styles.search}
                value={query}
                onChangeText={setQuery}
                placeholder="Search portfolio..."
                placeholderTextColor="rgba(255,255,255,0.4)"
                autoCapitalize="none"
                autoCorrect={false}
                clearButtonMode="while-editing"
              />
              <View style={styles.viewToggle}>
                <Pressable
                  onPress={() => setView('list')}
                  style={[
                    styles.viewButton,
                    view === 'list' ? styles.viewButtonActive : undefined,
                  ]}
                >
                  <Text
                    style={
                      view === 'list' ? styles.viewTextActive : styles.viewTextInactive
                    }
                  >
                    List
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setView('grid')}
                  style={[
                    styles.viewButton,
                    view === 'grid' ? styles.viewButtonActive : undefined,
                  ]}
                >
                  <Text
                    style={
                      view === 'grid' ? styles.viewTextActive : styles.viewTextInactive
                    }
                  >
                    Grid
                  </Text>
                </Pressable>
              </View>
            </>
          )}
        </View>

        {items.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              No on-chain collectibles in your portfolio yet
            </Text>
            <Text style={styles.emptyBody}>
              Paste a public Ethereum, Polygon, Base, or Solana wallet, or look up a
              contract and token ID, or a Solana mint.
            </Text>
          </View>
        ) : shown.length === 0 ? (
          <Text style={[styles.emptyFilter, { color: colors.ink }]}>
            No portfolio collectibles match those filters.
          </Text>
        ) : view === 'grid' ? (
          <View style={styles.grid}>
            {shown.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => setSelectedId(item.id)}
                style={styles.gridCard}
              >
                <CollectibleImage src={item.image_url} style={styles.gridImage} />
                <View style={styles.gridBody}>
                  <Text style={styles.gridChain}>
                    {chainLabel(item.chain)}
                    {item.collection ? ` · ${item.collection}` : ''}
                  </Text>
                  <Text style={styles.gridName} numberOfLines={2}>
                    {item.name}
                  </Text>
                  <Text style={styles.gridValue}>{formatUsd(item.currentValueUsd)}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.table}>
            {collections.map((group) => {
              const expanded = expandedKey === group.key;
              return (
                <View key={group.key} style={styles.group}>
                  <Pressable
                    onPress={() => {
                      if (group.items.length === 1) {
                        setSelectedId(group.items[0].id);
                        return;
                      }
                      setExpandedKey((current) =>
                        current === group.key ? null : group.key,
                      );
                    }}
                    style={styles.groupHeader}
                  >
                    <CollectibleImage
                      src={group.items[0]?.image_url}
                      style={styles.groupThumb}
                      compact
                    />
                    <View style={styles.groupCopy}>
                      <Text style={styles.groupName} numberOfLines={1}>
                        {group.name}
                      </Text>
                      <View style={styles.groupMetaRow}>
                        <View
                          style={[
                            styles.chainDot,
                            { backgroundColor: CHAIN_DOT[group.chain] },
                          ]}
                        />
                        <Text style={styles.groupMeta}>
                          {group.items.length} item
                          {group.items.length === 1 ? '' : 's'} · {chainLabel(group.chain)}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.groupValue}>
                      {group.priced ? formatUsd(group.value) : '—'}
                    </Text>
                  </Pressable>
                  {(expanded || group.items.length === 1) &&
                    group.items.map((item) => (
                      <View key={item.id} style={styles.itemRow}>
                        <Pressable
                          onPress={() => setSelectedId(item.id)}
                          style={styles.itemMain}
                        >
                          <CollectibleImage
                            src={item.image_url}
                            style={styles.itemThumb}
                            compact
                          />
                          <View style={styles.itemCopy}>
                            <Text style={styles.itemName} numberOfLines={2}>
                              {item.name}
                            </Text>
                            <Text style={styles.itemSub} numberOfLines={1}>
                              {listTokenLabel(item)}
                            </Text>
                          </View>
                          <View style={styles.itemRight}>
                            <Text style={styles.itemChain}>{chainLabel(item.chain)}</Text>
                            <Text style={styles.itemValue}>
                              {formatUsd(item.currentValueUsd)}
                            </Text>
                          </View>
                        </Pressable>
                        <Pressable
                          onPress={() => {
                            void removeTrackedCollectible(item.id);
                          }}
                          hitSlop={8}
                          accessibilityRole="button"
                          accessibilityLabel={`Remove ${item.name}`}
                        >
                          <Text style={styles.removeText}>Remove</Text>
                        </Pressable>
                      </View>
                    ))}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {selected ? (
        <CollectibleDetail
          item={selected}
          onClose={() => setSelectedId(null)}
          onRemove={() => {
            void removeTrackedCollectible(selected.id);
            setSelectedId(null);
          }}
        />
      ) : null}

      {addOpen ? (
        <AddCollectibleSheet
          mode={addMode}
          onClose={() => setAddOpen(false)}
          onAdded={() => setAddOpen(false)}
        />
      ) : null}
    </View>
  );
}

function CollectibleDetail({
  item,
  onClose,
  onRemove,
}: {
  item: TrackedCollectible;
  onClose: () => void;
  onRemove: () => void;
}) {
  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <Pressable style={styles.modalDismiss} onPress={onClose} />
        <View style={styles.modalCard}>
          <CollectibleImage src={item.image_url} style={styles.detailImage} />
          <ScrollView contentContainerStyle={styles.detailBody}>
            <Text style={styles.detailKicker}>
              {chainLabel(item.chain)}
              {item.collection ? ` · ${item.collection}` : ''}
            </Text>
            <Text style={styles.detailName}>{item.name}</Text>
            <Text style={styles.detailValue}>{formatUsd(item.currentValueUsd)}</Text>
            <Text style={styles.detailSource}>
              {valueSourceLabel(item.valueSource, item.currentValueUsd)}
            </Text>
            {!!traitLine(item) && (
              <Text style={styles.detailTrait}>{traitLine(item)}</Text>
            )}
            {item.chain === 'solana' ? (
              <Text style={styles.detailMono}>Mint {item.tokenId}</Text>
            ) : (
              <>
                <Text style={styles.detailMono}>Contract {item.contractAddress}</Text>
                <Text style={styles.detailMono}>Token ID {item.tokenId}</Text>
              </>
            )}
            <View style={styles.detailActions}>
              <Pressable onPress={onClose} style={styles.addSecondary}>
                <Text style={styles.addSecondaryText}>Close</Text>
              </Pressable>
              <Pressable onPress={onRemove} style={styles.removeButton}>
                <Text style={styles.removeButtonText}>Remove</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function AddCollectibleSheet({
  mode,
  onClose,
  onAdded,
}: {
  mode: AddMode;
  onClose: () => void;
  onAdded: () => void;
}) {
  const [chain, setChain] = useState<ChainChoice>(
    mode === 'wallet' ? 'all' : 'ethereum',
  );
  const [address, setAddress] = useState('');
  const [contractAddress, setContractAddress] = useState('');
  const [tokenId, setTokenId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [walletItems, setWalletItems] = useState<TrackerLookupItem[]>([]);
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [lookupItem, setLookupItem] = useState<TrackerLookupItem | null>(null);
  const [pageKeys, setPageKeys] = useState<Partial<Record<TrackerChain, string>>>({});
  const [chainNotes, setChainNotes] = useState<string[]>([]);
  const [walletFilter, setWalletFilter] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  const [chainCounts, setChainCounts] = useState<Partial<Record<TrackerChain, number>>>(
    {},
  );

  const fetchWallet = async (loadMore = false) => {
    const trimmed = address.trim();
    const ens = isEnsName(trimmed);
    const solana = isSolanaAddress(trimmed);
    const selectedChains: TrackerChain[] =
      chain === 'all'
        ? solana
          ? ['solana']
          : ens
            ? ['ethereum']
            : ['ethereum', 'polygon', 'base']
        : [chain];
    const targets = loadMore
      ? selectedChains.filter((id) => Boolean(pageKeys[id]))
      : selectedChains;

    if (!loadMore) {
      if (chain === 'solana' && !solana) {
        setError('Paste a public Solana wallet address.');
        return;
      }
      if (
        chain !== 'all' &&
        chain !== 'solana' &&
        !isEthAddress(trimmed) &&
        !(chain === 'ethereum' && ens)
      ) {
        setError('Paste a public 0x wallet address. ENS names work on Ethereum.');
        return;
      }
      if (chain === 'all' && !solana && !isEthAddress(trimmed) && !ens) {
        setError('Paste a public wallet address (0x… or Solana).');
        return;
      }
    }

    if (loadMore) setLoadingMore(true);
    else {
      setBusy(true);
      setWalletItems([]);
      setPicked({});
      setPageKeys({});
      setChainNotes([]);
      setWalletFilter('');
      setChainCounts({});
    }
    setError(null);

    try {
      const settled = await Promise.allSettled(
        targets.map(async (target) => {
          const data = await fetchTrackerWallet({
            address: trimmed,
            chain: target,
            pageKey: loadMore ? pageKeys[target] : undefined,
          });
          return { target, data };
        }),
      );

      const incoming: TrackerLookupItem[] = [];
      const nextKeys: Partial<Record<TrackerChain, string>> = loadMore
        ? { ...pageKeys }
        : {};
      const notes: string[] = [];
      const counts: Partial<Record<TrackerChain, number>> = loadMore
        ? { ...chainCounts }
        : {};
      let successCount = 0;

      settled.forEach((result, index) => {
        const target = targets[index];
        if (result.status === 'rejected') {
          notes.push(`${chainLabel(target)} could not be loaded.`);
          if (loadMore) delete nextKeys[target];
          return;
        }
        successCount += 1;
        incoming.push(...result.value.data.items);
        counts[target] = (counts[target] ?? 0) + result.value.data.items.length;
        if (result.value.data.pageKey) nextKeys[target] = result.value.data.pageKey;
        else delete nextKeys[target];
      });

      if (chain === 'all' && ens) {
        notes.push(
          'ENS names resolve on Ethereum. Paste a 0x address to load Polygon and Base.',
        );
      }
      if (chain === 'all' && solana) {
        notes.push(
          'Solana addresses load Solana collectibles. Paste a 0x address to load Ethereum, Polygon, and Base.',
        );
      }

      setWalletItems((current) =>
        loadMore ? mergeWalletItems(current, incoming) : incoming,
      );
      setPageKeys(nextKeys);
      setChainCounts(counts);

      if (successCount === 0) {
        setChainNotes([]);
        setError(
          chain === 'all'
            ? solana
              ? 'Could not load that Solana wallet.'
              : 'Could not load that wallet on Ethereum, Polygon, or Base.'
            : 'Could not load that wallet.',
        );
      } else {
        setChainNotes(notes);
      }

      if (
        successCount > 0 &&
        !loadMore &&
        incoming.length === 0 &&
        Object.keys(nextKeys).length === 0
      ) {
        setError(
          chain === 'all'
            ? solana
              ? 'No collectibles found in that Solana wallet.'
              : 'No collectibles found in that wallet on Ethereum, Polygon, or Base.'
            : 'No collectibles found in that wallet on this chain.',
        );
      }
    } catch {
      setError('Could not load that wallet. Check your connection.');
    } finally {
      setBusy(false);
      setLoadingMore(false);
    }
  };

  const lookup = async () => {
    setBusy(true);
    setError(null);
    setLookupItem(null);
    try {
      const selected = chain === 'all' ? 'ethereum' : chain;
      const mint = tokenId.trim() || contractAddress.trim();
      const pasted = tokenId.trim() || contractAddress.trim();
      const item = await lookupTrackerItem(
        selected === 'solana'
          ? { chain: 'solana', tokenId: mint }
          : /^https?:\/\//i.test(pasted)
            ? { query: pasted, chain: selected }
            : {
                chain: selected,
                contractAddress: contractAddress.trim(),
                tokenId: tokenId.trim(),
              },
      );
      setLookupItem(item);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Could not look up that collectible. Check your connection.',
      );
    } finally {
      setBusy(false);
    }
  };

  const walletQuery = walletFilter.trim().toLowerCase();
  const visibleWalletItems = walletItems.filter((item) => {
    if (!walletQuery) return true;
    return [item.name, item.collection, item.tokenId, item.contractAddress, chainLabel(item.chain)]
      .join(' ')
      .toLowerCase()
      .includes(walletQuery);
  });
  const allVisiblePicked =
    visibleWalletItems.length > 0 &&
    visibleWalletItems.every((item) => picked[walletItemKey(item)]);
  const loadedBreakdown = TRACKER_CHAINS.filter((c) => (chainCounts[c.id] ?? 0) > 0)
    .map((c) => `${c.label} ${chainCounts[c.id]}`)
    .join(' · ');

  const addItems = async (rows: TrackerLookupItem[], wallet?: string) => {
    await addTrackedCollectibles(
      rows.map((item) =>
        lookupToTracked(item, {
          walletAddress: wallet && isWalletAddress(wallet) ? wallet.trim() : undefined,
        }),
      ),
    );
    onAdded();
  };

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalBackdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.modalDismiss} onPress={onClose} />
        <View style={styles.modalCard}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>
              {mode === 'wallet' ? 'Add from wallet' : 'Look up item'}
            </Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Text style={styles.sheetClose}>Close</Text>
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.sheetBody}
          >
            <View style={styles.filterRow}>
              {mode === 'wallet' && (
                <Pressable
                  onPress={() => setChain('all')}
                  style={[
                    styles.pill,
                    chain === 'all' ? styles.pillActive : styles.pillInactive,
                  ]}
                >
                  <Text
                    style={
                      chain === 'all' ? styles.pillTextActive : styles.pillTextInactive
                    }
                  >
                    All chains
                  </Text>
                </Pressable>
              )}
              {TRACKER_CHAINS.map((c) => (
                <Pressable
                  key={c.id}
                  onPress={() => setChain(c.id)}
                  style={[
                    styles.pill,
                    chain === c.id ? styles.pillActive : styles.pillInactive,
                  ]}
                >
                  <Text
                    style={
                      chain === c.id ? styles.pillTextActive : styles.pillTextInactive
                    }
                  >
                    {c.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {mode === 'wallet' ? (
              <>
                <TextInput
                  style={styles.search}
                  value={address}
                  onChangeText={setAddress}
                  placeholder="Public wallet address (0x… or Solana)"
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <Pressable
                  onPress={() => {
                    void fetchWallet();
                  }}
                  disabled={busy || loadingMore || !address.trim()}
                  style={[
                    styles.sheetPrimary,
                    (busy || loadingMore || !address.trim()) && styles.buttonDisabled,
                  ]}
                >
                  <Text style={styles.sheetPrimaryText}>
                    {busy ? 'Loading wallet…' : 'Fetch collectibles'}
                  </Text>
                </Pressable>
                {chainNotes.length > 0 && (
                  <Text style={styles.sheetNote}>{chainNotes.join(' ')}</Text>
                )}
                {walletItems.length > 0 && (
                  <>
                    <View style={styles.walletToolbar}>
                      <Text style={styles.sheetNote}>
                        {walletItems.length} loaded
                        {loadedBreakdown ? ` · ${loadedBreakdown}` : ''}
                      </Text>
                      <View style={styles.walletActions}>
                        <Pressable
                          onPress={() => {
                            setPicked((prev) => {
                              const next = { ...prev };
                              for (const item of visibleWalletItems) {
                                next[walletItemKey(item)] = !allVisiblePicked;
                              }
                              return next;
                            });
                          }}
                        >
                          <Text style={styles.linkText}>
                            {allVisiblePicked ? 'Clear' : 'Select all'}
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() => {
                            const next: Record<string, boolean> = {};
                            for (const item of walletItems) {
                              next[walletItemKey(item)] = true;
                            }
                            setPicked(next);
                          }}
                        >
                          <Text style={styles.linkText}>Add all</Text>
                        </Pressable>
                      </View>
                    </View>
                    <TextInput
                      style={styles.search}
                      value={walletFilter}
                      onChangeText={setWalletFilter}
                      placeholder="Filter loaded collectibles..."
                      placeholderTextColor="rgba(255,255,255,0.4)"
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                    {visibleWalletItems.map((item) => {
                      const key = walletItemKey(item);
                      const on = Boolean(picked[key]);
                      return (
                        <Pressable
                          key={key}
                          onPress={() =>
                            setPicked((prev) => ({ ...prev, [key]: !prev[key] }))
                          }
                          style={[styles.walletRow, on && styles.walletRowOn]}
                        >
                          <CollectibleImage
                            src={item.image_url}
                            style={styles.walletThumb}
                            compact
                          />
                          <View style={styles.itemCopy}>
                            <Text style={styles.itemChain}>{chainLabel(item.chain)}</Text>
                            <Text style={styles.itemName} numberOfLines={2}>
                              {item.name}
                            </Text>
                            {!!item.collection && (
                              <Text style={styles.itemSub} numberOfLines={1}>
                                {item.collection}
                              </Text>
                            )}
                          </View>
                          <View style={styles.itemRight}>
                            <Text style={styles.itemValue}>
                              {formatUsd(item.currentValueUsd)}
                            </Text>
                            <Pressable
                              onPress={() => {
                                void addItems([item], address);
                              }}
                              hitSlop={8}
                            >
                              <Text style={styles.linkText}>Add</Text>
                            </Pressable>
                          </View>
                        </Pressable>
                      );
                    })}
                  </>
                )}
                {Object.keys(pageKeys).length > 0 && (
                  <Pressable
                    onPress={() => {
                      void fetchWallet(true);
                    }}
                    disabled={busy || loadingMore}
                    style={styles.sheetSecondary}
                  >
                    <Text style={styles.sheetSecondaryText}>
                      {loadingMore ? 'Loading more…' : 'Load more'}
                    </Text>
                  </Pressable>
                )}
                {walletItems.length > 0 && (
                  <Pressable
                    onPress={() => {
                      const rows = walletItems.filter(
                        (item) => picked[walletItemKey(item)],
                      );
                      void addItems(rows, address);
                    }}
                    disabled={!Object.values(picked).some(Boolean)}
                    style={[
                      styles.sheetPrimary,
                      !Object.values(picked).some(Boolean) && styles.buttonDisabled,
                    ]}
                  >
                    <Text style={styles.sheetPrimaryText}>Add to portfolio</Text>
                  </Pressable>
                )}
              </>
            ) : (
              <>
                {chain === 'solana' ? (
                  <TextInput
                    style={styles.search}
                    value={tokenId}
                    onChangeText={setTokenId}
                    placeholder="Mint address"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                ) : (
                  <>
                    <TextInput
                      style={styles.search}
                      value={contractAddress}
                      onChangeText={setContractAddress}
                      placeholder="Contract address (0x…)"
                      placeholderTextColor="rgba(255,255,255,0.4)"
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                    <TextInput
                      style={[styles.search, styles.searchFollow]}
                      value={tokenId}
                      onChangeText={setTokenId}
                      placeholder="Token ID or item URL"
                      placeholderTextColor="rgba(255,255,255,0.4)"
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </>
                )}
                <Pressable
                  onPress={() => {
                    void lookup();
                  }}
                  disabled={
                    busy ||
                    (chain === 'solana'
                      ? !tokenId.trim()
                      : !(
                          (contractAddress.trim() && tokenId.trim()) ||
                          /^https?:\/\//i.test(tokenId.trim()) ||
                          /^https?:\/\//i.test(contractAddress.trim())
                        ))
                  }
                  style={[
                    styles.sheetPrimary,
                    (busy ||
                      (chain === 'solana'
                        ? !tokenId.trim()
                        : !(
                            (contractAddress.trim() && tokenId.trim()) ||
                            /^https?:\/\//i.test(tokenId.trim()) ||
                            /^https?:\/\//i.test(contractAddress.trim())
                          ))) &&
                      styles.buttonDisabled,
                  ]}
                >
                  <Text style={styles.sheetPrimaryText}>
                    {busy ? 'Looking up…' : 'Look up'}
                  </Text>
                </Pressable>
                {lookupItem ? (
                  <View style={styles.lookupCard}>
                    <CollectibleImage
                      src={lookupItem.image_url}
                      style={styles.lookupImage}
                    />
                    <Text style={styles.detailKicker}>
                      {chainLabel(lookupItem.chain)}
                      {lookupItem.collection ? ` · ${lookupItem.collection}` : ''}
                    </Text>
                    <Text style={styles.detailName}>{lookupItem.name}</Text>
                    {!!traitLine(lookupItem) && (
                      <Text style={styles.detailTrait}>{traitLine(lookupItem)}</Text>
                    )}
                    <Text style={styles.detailValue}>
                      {formatUsd(lookupItem.currentValueUsd)}
                    </Text>
                    <Text style={styles.detailSource}>
                      {valueSourceLabel(
                        lookupItem.valueSource,
                        lookupItem.currentValueUsd,
                      )}
                    </Text>
                    <Pressable
                      onPress={() => {
                        void upsertTrackedCollectible(lookupToTracked(lookupItem)).then(
                          onAdded,
                        );
                      }}
                      style={styles.sheetPrimary}
                    >
                      <Text style={styles.sheetPrimaryText}>Add to portfolio</Text>
                    </Pressable>
                  </View>
                ) : null}
              </>
            )}

            {!!error && <Text style={styles.sheetError}>{error}</Text>}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  header: {
    paddingTop: 4,
  },
  compactHeader: {
    paddingTop: 4,
  },
  heading: {
    fontSize: 30,
    fontWeight: '900',
    color: COLORS.ink,
    letterSpacing: -0.5,
  },
  subheading: {
    fontSize: 14,
    color: COLORS.ink,
    opacity: 0.75,
    marginTop: 2,
    marginBottom: 12,
  },
  summaryCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  summaryCopy: {
    flex: 1,
    minWidth: 0,
  },
  summaryKicker: {
    color: COLORS.yellow,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  summaryValue: {
    color: COLORS.yellow,
    fontSize: 28,
    fontWeight: '900',
    marginTop: 4,
  },
  summaryMeta: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 4,
  },
  refreshButton: {
    backgroundColor: COLORS.yellow,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  refreshButtonText: {
    color: COLORS.cardDeep,
    fontSize: 12,
    fontWeight: '800',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  chainPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  chainPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chainDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  chainPillText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '700',
  },
  addRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  addPrimary: {
    flex: 1,
    backgroundColor: COLORS.yellow,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  addPrimaryText: {
    color: COLORS.cardDeep,
    fontSize: 13,
    fontWeight: '800',
  },
  addSecondary: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  addSecondaryText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  banner: {
    fontSize: 13,
    marginTop: 10,
    opacity: 0.8,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  pill: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pillActive: {
    backgroundColor: COLORS.yellow,
  },
  pillInactive: {
    backgroundColor: COLORS.card,
  },
  pillTextActive: {
    color: COLORS.cardDeep,
    fontSize: 13,
    fontWeight: '700',
  },
  pillTextInactive: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
    fontWeight: '600',
  },
  search: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.white,
    marginTop: 12,
  },
  searchFollow: {
    marginTop: 8,
  },
  viewToggle: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.card,
    borderRadius: 10,
    padding: 3,
    marginTop: 12,
    marginBottom: 12,
  },
  viewButton: {
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  viewButtonActive: {
    backgroundColor: COLORS.yellow,
  },
  viewTextActive: {
    color: COLORS.cardDeep,
    fontSize: 12,
    fontWeight: '800',
  },
  viewTextInactive: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
  },
  emptyTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '800',
  },
  emptyBody: {
    color: COLORS.white,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    opacity: 0.9,
  },
  emptyFilter: {
    fontSize: 14,
    opacity: 0.65,
    marginTop: 8,
  },
  table: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    overflow: 'hidden',
  },
  group: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  groupThumb: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#071833',
  },
  groupCopy: {
    flex: 1,
    minWidth: 0,
  },
  groupName: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  groupMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  groupMeta: {
    color: COLORS.muted,
    fontSize: 11,
  },
  groupValue: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  itemRow: {
    paddingHorizontal: 12,
    paddingBottom: 10,
    gap: 6,
  },
  itemMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  itemThumb: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#071833',
  },
  itemCopy: {
    flex: 1,
    minWidth: 0,
  },
  itemName: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  itemSub: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 2,
  },
  itemRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  itemChain: {
    color: COLORS.yellow,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  itemValue: {
    color: COLORS.yellow,
    fontSize: 13,
    fontWeight: '800',
  },
  removeText: {
    color: '#f87171',
    fontSize: 12,
    fontWeight: '700',
    alignSelf: 'flex-end',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridCard: {
    width: '47.5%',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    overflow: 'hidden',
  },
  gridImage: {
    width: '100%',
    height: 150,
    backgroundColor: '#071833',
  },
  gridBody: {
    padding: 10,
  },
  gridChain: {
    color: COLORS.yellow,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  gridName: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 4,
  },
  gridValue: {
    color: COLORS.yellow,
    fontSize: 15,
    fontWeight: '900',
    marginTop: 6,
  },
  imageFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#071833',
  },
  imageFallbackText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalDismiss: {
    flex: 1,
  },
  modalCard: {
    maxHeight: '92%',
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  detailImage: {
    width: '100%',
    height: 240,
    backgroundColor: '#071833',
  },
  detailBody: {
    padding: 16,
    paddingBottom: 28,
  },
  detailKicker: {
    color: COLORS.yellow,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  detailName: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 6,
  },
  detailValue: {
    color: COLORS.yellow,
    fontSize: 26,
    fontWeight: '900',
    marginTop: 8,
  },
  detailSource: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 4,
  },
  detailTrait: {
    color: COLORS.white,
    fontSize: 13,
    marginTop: 10,
  },
  detailMono: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 8,
  },
  detailActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  removeButton: {
    flex: 1,
    backgroundColor: '#7a1f1f',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  removeButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  sheetTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '800',
  },
  sheetClose: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    fontWeight: '700',
  },
  sheetBody: {
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  sheetPrimary: {
    backgroundColor: COLORS.yellow,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  sheetPrimaryText: {
    color: COLORS.cardDeep,
    fontSize: 14,
    fontWeight: '800',
  },
  sheetSecondary: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  sheetSecondaryText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  sheetNote: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 8,
  },
  sheetError: {
    color: '#fca5a5',
    fontSize: 13,
    marginTop: 12,
  },
  walletToolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    gap: 8,
  },
  walletActions: {
    flexDirection: 'row',
    gap: 12,
  },
  linkText: {
    color: COLORS.yellow,
    fontSize: 12,
    fontWeight: '800',
  },
  walletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    padding: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  walletRowOn: {
    borderColor: COLORS.yellow,
  },
  walletThumb: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#071833',
  },
  lookupCard: {
    marginTop: 12,
  },
  lookupImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#071833',
    marginBottom: 10,
  },
});
