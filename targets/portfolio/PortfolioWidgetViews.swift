import SwiftUI
import WidgetKit

enum PortfolioPalette {
  static let navy = Color(red: 10 / 255, green: 36 / 255, blue: 80 / 255)
  static let deep = Color(red: 2 / 255, green: 13 / 255, blue: 36 / 255)
  static let yellow = Color(red: 1, green: 214 / 255, blue: 10 / 255)
  static let white = Color.white
  static let muted = Color.white.opacity(0.62)
}

struct PortfolioWidgetEntryView: View {
  var entry: PortfolioEntry
  @Environment(\.widgetFamily) private var family

  var body: some View {
    Group {
      switch family {
      case .systemSmall:
        SmallPortfolioView(snapshot: entry.snapshot, now: entry.date)
      case .systemMedium:
        MediumPortfolioView(snapshot: entry.snapshot, now: entry.date)
      case .accessoryCircular:
        AccessoryCircularPortfolioView(snapshot: entry.snapshot)
      case .accessoryRectangular:
        AccessoryRectangularPortfolioView(snapshot: entry.snapshot)
      case .accessoryInline:
        AccessoryInlinePortfolioView(snapshot: entry.snapshot)
      default:
        SmallPortfolioView(snapshot: entry.snapshot, now: entry.date)
      }
    }
    .widgetURL(PortfolioWidgetConfig.deepLink)
    .portfolioHomeScreenChrome(family: family)
  }
}

private extension View {
  @ViewBuilder
  func portfolioHomeScreenChrome(family: WidgetFamily) -> some View {
    switch family {
    case .systemSmall, .systemMedium, .systemLarge, .systemExtraLarge:
      if #available(iOSApplicationExtension 17.0, *) {
        self.containerBackground(for: .widget) {
          PortfolioPalette.deep
        }
      } else {
        self.padding(12)
          .background(PortfolioPalette.deep)
      }
    default:
      self
    }
  }
}

private struct SmallPortfolioView: View {
  let snapshot: PortfolioSnapshot
  let now: Date

  var body: some View {
    VStack(alignment: .leading, spacing: 6) {
      Text("NERDCAVE77")
        .font(.system(size: 10, weight: .heavy))
        .tracking(0.7)
        .foregroundStyle(PortfolioPalette.yellow)
      Text("Portfolio")
        .font(.system(size: 13, weight: .bold))
        .foregroundStyle(PortfolioPalette.white)

      Spacer(minLength: 0)

      if snapshot.isEmpty {
        EmptyPortfolioCopy(compact: true)
      } else {
        Text(snapshot.totalValueLabel)
          .font(.system(size: 26, weight: .black))
          .foregroundStyle(PortfolioPalette.yellow)
          .minimumScaleFactor(0.6)
          .lineLimit(1)
        Text(PortfolioFormatters.itemCountLabel(snapshot.itemCount))
          .font(.system(size: 12, weight: .semibold))
          .foregroundStyle(PortfolioPalette.muted)
        Text(PortfolioFormatters.lastUpdatedLabel(from: snapshot, now: now))
          .font(.system(size: 10, weight: .medium))
          .foregroundStyle(PortfolioPalette.muted)
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
  }
}

private struct MediumPortfolioView: View {
  let snapshot: PortfolioSnapshot
  let now: Date

  var body: some View {
    if snapshot.isEmpty {
      VStack(alignment: .leading, spacing: 8) {
        HeaderRow()
        Spacer(minLength: 0)
        EmptyPortfolioCopy(compact: false)
        Spacer(minLength: 0)
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    } else {
      HStack(alignment: .top, spacing: 14) {
        VStack(alignment: .leading, spacing: 6) {
          HeaderRow()
          Spacer(minLength: 0)
          Text(snapshot.totalValueLabel)
            .font(.system(size: 28, weight: .black))
            .foregroundStyle(PortfolioPalette.yellow)
            .minimumScaleFactor(0.6)
            .lineLimit(1)
          Text(PortfolioFormatters.itemCountLabel(snapshot.itemCount))
            .font(.system(size: 12, weight: .semibold))
            .foregroundStyle(PortfolioPalette.muted)
          Text(PortfolioFormatters.lastUpdatedLabel(from: snapshot, now: now))
            .font(.system(size: 10, weight: .medium))
            .foregroundStyle(PortfolioPalette.muted)
        }
        .frame(maxWidth: 132, alignment: .leading)

        VStack(alignment: .leading, spacing: 8) {
          ForEach(Array(snapshot.collections.prefix(3))) { collection in
            HStack(alignment: .firstTextBaseline, spacing: 8) {
              VStack(alignment: .leading, spacing: 1) {
                Text(collection.name)
                  .font(.system(size: 12, weight: .bold))
                  .foregroundStyle(PortfolioPalette.white)
                  .lineLimit(1)
                Text(PortfolioFormatters.itemCountLabel(collection.itemCount))
                  .font(.system(size: 10, weight: .medium))
                  .foregroundStyle(PortfolioPalette.muted)
              }
              Spacer(minLength: 4)
              Text(collection.priced ? collection.valueLabel : "—")
                .font(.system(size: 12, weight: .heavy))
                .foregroundStyle(PortfolioPalette.yellow)
            }
          }
          Spacer(minLength: 0)
        }
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
  }
}

private struct HeaderRow: View {
  var body: some View {
    VStack(alignment: .leading, spacing: 2) {
      Text("NERDCAVE77")
        .font(.system(size: 10, weight: .heavy))
        .tracking(0.7)
        .foregroundStyle(PortfolioPalette.yellow)
      Text("Portfolio")
        .font(.system(size: 13, weight: .bold))
        .foregroundStyle(PortfolioPalette.white)
    }
  }
}

private struct EmptyPortfolioCopy: View {
  let compact: Bool

  var body: some View {
    VStack(alignment: .leading, spacing: 4) {
      Text(compact ? "Track your collection" : "No collectibles yet")
        .font(.system(size: compact ? 14 : 16, weight: .heavy))
        .foregroundStyle(PortfolioPalette.white)
      Text("Open Portfolio to track your collection.")
        .font(.system(size: compact ? 11 : 12, weight: .medium))
        .foregroundStyle(PortfolioPalette.muted)
        .fixedSize(horizontal: false, vertical: true)
    }
  }
}

private struct AccessoryCircularPortfolioView: View {
  let snapshot: PortfolioSnapshot

  var body: some View {
    VStack(spacing: 1) {
      Text(snapshot.isEmpty ? "—" : snapshot.totalValueLabel)
        .font(.system(size: 12, weight: .heavy))
        .minimumScaleFactor(0.5)
        .lineLimit(1)
      Text(snapshot.isEmpty ? "Portfolio" : "\(snapshot.itemCount)")
        .font(.system(size: 10, weight: .semibold))
    }
  }
}

private struct AccessoryRectangularPortfolioView: View {
  let snapshot: PortfolioSnapshot

  var body: some View {
    VStack(alignment: .leading, spacing: 2) {
      Text("Nerdcave77 Portfolio")
        .font(.system(size: 12, weight: .bold))
      if snapshot.isEmpty {
        Text("Open Portfolio to track")
          .font(.system(size: 12, weight: .medium))
      } else {
        Text("\(snapshot.totalValueLabel) · \(PortfolioFormatters.itemCountLabel(snapshot.itemCount))")
          .font(.system(size: 12, weight: .semibold))
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}

private struct AccessoryInlinePortfolioView: View {
  let snapshot: PortfolioSnapshot

  var body: some View {
    if snapshot.isEmpty {
      Text("Portfolio · Open to track")
    } else {
      Text("Portfolio \(snapshot.totalValueLabel)")
    }
  }
}

extension PortfolioCollectionSnapshot: Identifiable {
  var id: String { "\(name)-\(itemCount)-\(valueLabel)" }
}
