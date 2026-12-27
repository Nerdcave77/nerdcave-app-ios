import SwiftUI
import WidgetKit

struct PortfolioEntry: TimelineEntry {
  let date: Date
  let snapshot: PortfolioSnapshot
}

struct PortfolioTimelineProvider: TimelineProvider {
  func placeholder(in context: Context) -> PortfolioEntry {
    PortfolioEntry(date: Date(), snapshot: .preview)
  }

  func getSnapshot(in context: Context, completion: @escaping (PortfolioEntry) -> Void) {
    let snapshot = context.isPreview ? PortfolioSnapshot.preview : PortfolioSnapshotStore.load()
    completion(PortfolioEntry(date: Date(), snapshot: snapshot))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<PortfolioEntry>) -> Void) {
    let snapshot = PortfolioSnapshotStore.load()
    let now = Date()
    let entry = PortfolioEntry(date: now, snapshot: snapshot)
    let nextRefresh = Calendar.current.date(byAdding: .minute, value: 30, to: now) ?? now.addingTimeInterval(30 * 60)
    completion(Timeline(entries: [entry], policy: .after(nextRefresh)))
  }
}

struct NerdcavePortfolioWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: PortfolioWidgetConfig.kind, provider: PortfolioTimelineProvider()) { entry in
      PortfolioWidgetEntryView(entry: entry)
    }
    .configurationDisplayName("Portfolio")
    .description("See your Nerdcave77 Portfolio value, item count, and top collections.")
    .supportedFamilies([
      .systemSmall,
      .systemMedium,
      .accessoryCircular,
      .accessoryRectangular,
      .accessoryInline,
    ])
  }
}

#Preview("Small", as: .systemSmall) {
  NerdcavePortfolioWidget()
} timeline: {
  PortfolioEntry(date: .now, snapshot: .preview)
  PortfolioEntry(date: .now, snapshot: .empty)
}

#Preview("Medium", as: .systemMedium) {
  NerdcavePortfolioWidget()
} timeline: {
  PortfolioEntry(date: .now, snapshot: .preview)
  PortfolioEntry(date: .now, snapshot: .empty)
}

#Preview("Lock Screen", as: .accessoryRectangular) {
  NerdcavePortfolioWidget()
} timeline: {
  PortfolioEntry(date: .now, snapshot: .preview)
}
