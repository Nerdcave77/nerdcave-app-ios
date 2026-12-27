import Foundation

enum PortfolioWidgetConfig {
  static let kind = "NerdcavePortfolio"
  static let appGroup = "group.io.nerdcave77.reader"
  static let snapshotKey = "portfolioSnapshot"
  static let deepLink = URL(string: "nerdcave77://portfolio")
}

struct PortfolioCollectionSnapshot: Codable, Hashable {
  var name: String
  var itemCount: Int
  var valueUsd: Double
  var valueLabel: String
  var priced: Bool
}

struct PortfolioSnapshot: Codable, Hashable {
  var version: Int
  var updatedAt: String
  var itemCount: Int
  var collectionCount: Int
  var totalValueUsd: Double
  var totalValueLabel: String
  var collections: [PortfolioCollectionSnapshot]

  var isEmpty: Bool { itemCount <= 0 }

  var updatedDate: Date? {
    ISO8601DateFormatter.portfolio.date(from: updatedAt)
      ?? ISO8601DateFormatter.portfolioFractional.date(from: updatedAt)
  }

  static let empty = PortfolioSnapshot(
    version: 1,
    updatedAt: "",
    itemCount: 0,
    collectionCount: 0,
    totalValueUsd: 0,
    totalValueLabel: "$0.00",
    collections: []
  )

  static let preview = PortfolioSnapshot(
    version: 1,
    updatedAt: ISO8601DateFormatter.portfolio.string(from: Date().addingTimeInterval(-12 * 60)),
    itemCount: 8,
    collectionCount: 3,
    totalValueUsd: 4280,
    totalValueLabel: "$4,280",
    collections: [
      PortfolioCollectionSnapshot(
        name: "1999 Base Set",
        itemCount: 4,
        valueUsd: 2460,
        valueLabel: "$2,460",
        priced: true
      ),
      PortfolioCollectionSnapshot(
        name: "Amazing Spider-Man",
        itemCount: 2,
        valueUsd: 1180,
        valueLabel: "$1,180",
        priced: true
      ),
      PortfolioCollectionSnapshot(
        name: "Genesis Collection",
        itemCount: 2,
        valueUsd: 640,
        valueLabel: "$640",
        priced: true
      ),
    ]
  )
}

enum PortfolioSnapshotStore {
  static func load() -> PortfolioSnapshot {
    let defaults = UserDefaults(suiteName: PortfolioWidgetConfig.appGroup)
    guard let raw = defaults?.string(forKey: PortfolioWidgetConfig.snapshotKey),
          let data = raw.data(using: .utf8)
    else {
      return .empty
    }

    do {
      return try JSONDecoder().decode(PortfolioSnapshot.self, from: data)
    } catch {
      return .empty
    }
  }
}

extension ISO8601DateFormatter {
  static let portfolio: ISO8601DateFormatter = {
    let formatter = ISO8601DateFormatter()
    formatter.formatOptions = [.withInternetDateTime]
    return formatter
  }()

  static let portfolioFractional: ISO8601DateFormatter = {
    let formatter = ISO8601DateFormatter()
    formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    return formatter
  }()
}

enum PortfolioFormatters {
  static func lastUpdatedLabel(from snapshot: PortfolioSnapshot, now: Date = Date()) -> String {
    guard let date = snapshot.updatedDate else { return "Open Portfolio to refresh" }
    let seconds = max(0, now.timeIntervalSince(date))
    if seconds < 60 { return "Updated just now" }
    if seconds < 3600 {
      let minutes = Int(seconds / 60)
      return "Updated \(minutes)m ago"
    }
    if seconds < 86400 {
      let hours = Int(seconds / 3600)
      return "Updated \(hours)h ago"
    }
    let days = Int(seconds / 86400)
    return "Updated \(days)d ago"
  }

  static func itemCountLabel(_ count: Int) -> String {
    count == 1 ? "1 item" : "\(count) items"
  }
}
