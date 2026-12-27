import { Platform } from 'react-native';
import { ExtensionStorage } from '@bacons/apple-targets';
import type { TrackedCollectible } from '@/lib/collectibles';
import {
  PORTFOLIO_APP_GROUP,
  PORTFOLIO_WIDGET_SNAPSHOT_KEY,
  buildPortfolioWidgetSnapshot,
} from '@/lib/portfolio-widget-snapshot';

export {
  PORTFOLIO_APP_GROUP,
  PORTFOLIO_DEEP_LINK,
  PORTFOLIO_WIDGET_KIND,
  PORTFOLIO_WIDGET_SNAPSHOT_KEY,
  buildPortfolioWidgetSnapshot,
} from '@/lib/portfolio-widget-snapshot';

function getStorage(): ExtensionStorage | null {
  if (Platform.OS !== 'ios') return null;
  try {
    return new ExtensionStorage(PORTFOLIO_APP_GROUP);
  } catch {
    return null;
  }
}

// Persist a compact Portfolio snapshot for the WidgetKit extension.
// App Group writes fail closed: local and simulator builds without the
// group still run, and the widget simply keeps its empty state.
export function persistPortfolioWidgetSnapshot(items: TrackedCollectible[]): void {
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.set(
      PORTFOLIO_WIDGET_SNAPSHOT_KEY,
      JSON.stringify(buildPortfolioWidgetSnapshot(items)),
    );
    ExtensionStorage.reloadWidget();
  } catch {
    // Shared container unavailable until the App Group is provisioned.
  }
}
