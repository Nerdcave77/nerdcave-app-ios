import {
  collectionGroupKey,
  formatUsd,
  groupCollections,
  portfolioTotals,
  type TrackedCollectible,
} from '@/lib/collectibles';

export const PORTFOLIO_APP_GROUP = 'group.io.nerdcave77.reader';
export const PORTFOLIO_WIDGET_KIND = 'NerdcavePortfolio';
export const PORTFOLIO_WIDGET_SNAPSHOT_KEY = 'portfolioSnapshot';
export const PORTFOLIO_DEEP_LINK = 'nerdcave77://portfolio';

export interface PortfolioWidgetCollection {
  name: string;
  itemCount: number;
  valueUsd: number;
  valueLabel: string;
  priced: boolean;
}

export interface PortfolioWidgetSnapshot {
  version: 1;
  updatedAt: string;
  itemCount: number;
  collectionCount: number;
  totalValueUsd: number;
  totalValueLabel: string;
  collections: PortfolioWidgetCollection[];
}

function latestTimestamp(items: TrackedCollectible[]): string {
  let latest = 0;
  for (const item of items) {
    for (const stamp of [item.lastRefreshedAt, item.updatedAt, item.addedAt]) {
      if (!stamp) continue;
      const time = Date.parse(stamp);
      if (Number.isFinite(time) && time > latest) latest = time;
    }
  }
  return latest > 0 ? new Date(latest).toISOString() : new Date().toISOString();
}

export function buildPortfolioWidgetSnapshot(
  items: TrackedCollectible[],
): PortfolioWidgetSnapshot {
  const totals = portfolioTotals(items);
  const collections = groupCollections(items)
    .sort((a, b) => b.value - a.value || b.items.length - a.items.length)
    .slice(0, 3)
    .map((group) => ({
      name: group.name,
      itemCount: group.items.length,
      valueUsd: group.value,
      valueLabel: group.priced ? formatUsd(group.value) : '—',
      priced: group.priced,
    }));

  return {
    version: 1,
    updatedAt: items.length > 0 ? latestTimestamp(items) : new Date().toISOString(),
    itemCount: items.length,
    collectionCount: new Set(items.map(collectionGroupKey)).size,
    totalValueUsd: totals.value,
    totalValueLabel: totals.value > 0 ? formatUsd(totals.value) : '$0.00',
    collections,
  };
}
