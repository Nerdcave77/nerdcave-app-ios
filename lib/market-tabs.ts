// Market category tabs: client-safe module.
// Types + pure helpers only. NO node imports here: this file is imported by
// client components, so `fs`/`path` would break the client bundle.
//
// The Market section has four category tabs (spec:
// MARKET_TABS_SPEC_2026-11-13.md, approved by Ceelow 2026-11-13): TCG,
// Sports Cards, Comics, and NFTs, plus the All view that predates the tabs
// so no item ever disappears.
//
// Stored items carry one of the MarketCategory values in lib/api.ts:
// "comics" | "sports-cards" | "trading-cards" | "digital" | "overall".
// Three of those map straight onto a tab. "trading-cards" is the old
// combined bucket: it holds Pokemon / TCG cards and other cards together,
// so it is split per item by the Pokemon / TCG signals in its headline,
// summary, and source URL (see isTcgItem). A trading-cards item with no
// TCG signal falls back to Sports Cards, the documented default, and it
// stays visible in All either way. "overall" items are cross-market, so
// they belong to no single tab and show in All only (the pre-tabs feed
// showed them in both its Digital and Physical filters; All is their home
// now).

import type { MarketNews } from "./api";

export type MarketTabKey = "all" | "tcg" | "sports" | "comics" | "nfts";

/** The tab an item belongs to, or "overall" for cross-market items. */
export type ItemTab = Exclude<MarketTabKey, "all"> | "overall";

export interface MarketTabInfo {
  key: MarketTabKey;
  label: string;
  /** One line under the tab name. Verbatim from the spec for the four tabs. */
  subtitle: string;
  /** Longer explainer shown in the tab header. Verbatim from the spec. */
  description: string;
}

export const MARKET_TABS: MarketTabInfo[] = [
  {
    key: "all",
    label: "All",
    subtitle: "Every market update in one feed.",
    description:
      "Every market update in one feed. Pick a tab to focus on one category: TCG, Sports Cards, Comics, or NFTs.",
  },
  {
    key: "tcg",
    label: "TCG",
    subtitle: "Verified Pokémon auction sales and index numbers, updated daily.",
    description:
      "Pokémon, priced on proof. Every morning: the top verified auction sales from the night before, plus the market's headline numbers, the Pokémon 200 and Grail 25 indexes and PSA population counts on the big cards. No asking prices, no hype listings. Track it to see what graded grails actually sell for and where the Pokémon market is heading.",
  },
  {
    key: "sports",
    label: "Sports Cards",
    subtitle: "Last night's top auction sales, verified prices only.",
    description:
      "Completed auction sales only. Every morning, the top verified card sales from the night before across Goldin, Fanatics Collect, Heritage, ALT, and more: what sold, the grade, and the final price it actually went for. No live bids, no asking prices, no estimates. Track it to follow where real money is moving in sports cards.",
  },
  {
    key: "comics",
    label: "Comics",
    subtitle: "Daily auction results plus the weekly Top 10 new releases chart.",
    description:
      "Two things, both consistent. Every morning, the top verified auction sales from Heritage, ComicConnect, ComicLink, and Hake's. Every week, the Top 10 New Comics chart: the books released the week before, ranked by real first week store sales, with reprint flags on anything that already sold out. Track it to follow key book money and what is actually moving at the shop.",
  },
  {
    key: "nfts",
    label: "NFTs",
    subtitle: "24 hour sales, floors, and change for 47 projects, from on-chain data.",
    description:
      "The daily pulse of digital collectibles. Every morning, the last 24 hours for 47 tracked projects and platforms, including VeVe: sales, floor prices, and change, all from real on-chain data. No estimates, no 7 day padding. Track any project to watch its daily numbers in one place.",
  },
];

export function marketTabInfo(key: MarketTabKey): MarketTabInfo {
  return MARKET_TABS.find((t) => t.key === key) ?? MARKET_TABS[0];
}

// ---------------------------------------------------------------------------
// Pokemon / TCG detection for the legacy combined "trading-cards" bucket.
// Auction headlines often name only the Pokemon and its set ("Umbreon #H29,
// PSA 10, sells for $72,000 at Fanatics Collect" never says the word
// Pokemon), so the signal list covers the word itself, the Pokemon that
// headline graded sales, Pokemon TCG set names, and other TCG signals.
// Matching is on word boundaries against headline + summary + source URL.
// ---------------------------------------------------------------------------

const TCG_SIGNALS: string[] = [
  "pokemon",
  "pokémon",
  "tcgplayer",
  "tcg",
  "trading card game",
  "magic: the gathering",
  "magic the gathering",
  "yu-gi-oh",
  "yugioh",
  "lorcana",
  "flesh and blood",
  // Pokemon that headline graded auction sales and TCG movers.
  "bulbasaur",
  "ivysaur",
  "venusaur",
  "charmander",
  "charmeleon",
  "charizard",
  "squirtle",
  "wartortle",
  "blastoise",
  "pikachu",
  "raichu",
  "sandshrew",
  "nidoran",
  "clefairy",
  "clefable",
  "vulpix",
  "ninetales",
  "jigglypuff",
  "wigglytuff",
  "zubat",
  "golbat",
  "oddish",
  "gloom",
  "vileplume",
  "diglett",
  "meowth",
  "persian",
  "psyduck",
  "golduck",
  "poliwag",
  "abra",
  "kadabra",
  "alakazam",
  "machop",
  "machoke",
  "machamp",
  "tentacool",
  "geodude",
  "ponyta",
  "rapidash",
  "magnemite",
  "magneton",
  "doduo",
  "seel",
  "dewgong",
  "grimer",
  "shellder",
  "cloyster",
  "gastly",
  "haunter",
  "gengar",
  "onix",
  "drowzee",
  "hypno",
  "krabby",
  "voltorb",
  "electrode",
  "exeggcute",
  "exeggutor",
  "cubone",
  "marowak",
  "lickitung",
  "koffing",
  "weezing",
  "rhyhorn",
  "rhydon",
  "chansey",
  "tangela",
  "kangaskhan",
  "horsea",
  "seadra",
  "goldeen",
  "seaking",
  "staryu",
  "starmie",
  "scyther",
  "jynx",
  "electabuzz",
  "magmar",
  "pinsir",
  "tauros",
  "magikarp",
  "gyarados",
  "lapras",
  "ditto",
  "eevee",
  "vaporeon",
  "jolteon",
  "flareon",
  "porygon",
  "omanyte",
  "kabuto",
  "kabutops",
  "aerodactyl",
  "snorlax",
  "articuno",
  "zapdos",
  "moltres",
  "dratini",
  "dragonair",
  "dragonite",
  "mewtwo",
  "chikorita",
  "totodile",
  "pichu",
  "togepi",
  "mareep",
  "azumarill",
  "sudowoodo",
  "espeon",
  "umbreon",
  "murkrow",
  "slowking",
  "unown",
  "wobbuffet",
  "steelix",
  "scizor",
  "heracross",
  "sneasel",
  "teddiursa",
  "houndour",
  "houndoom",
  "kingdra",
  "phanpy",
  "donphan",
  "tyrogue",
  "blissey",
  "raikou",
  "entei",
  "suicune",
  "larvitar",
  "tyranitar",
  "lugia",
  "ho-oh",
  "celebi",
  "treecko",
  "torchic",
  "mudkip",
  "blaziken",
  "swampert",
  "gardevoir",
  "aggron",
  "flygon",
  "altaria",
  "milotic",
  "absol",
  "salamence",
  "metagross",
  "regirock",
  "regice",
  "registeel",
  "latias",
  "latios",
  "kyogre",
  "groudon",
  "rayquaza",
  "jirachi",
  "deoxys",
  "garchomp",
  "lucario",
  "weavile",
  "magnezone",
  "leafeon",
  "glaceon",
  "gallade",
  "darkrai",
  "shaymin",
  "arceus",
  "zekrom",
  "reshiram",
  "kyurem",
  "genesect",
  "greninja",
  "sylveon",
  "mimikyu",
  "rowlet",
  "sobble",
  "grookey",
  "scorbunny",
  "corviknight",
  "alcremie",
  "morpeko",
  "dragapult",
  "kecleon",
  "aarune",
  "typhlosion",
  // Pokemon TCG set names that show up in headlines and summaries.
  "base set",
  "skyridge",
  "aquapolis",
  "neo destiny",
  "neo genesis",
  "neo discovery",
  "neo revelation",
  "legendary collection",
  "expedition base",
  "team rocket returns",
  "holon phantoms",
  "power keepers",
  "unseen forces",
  "delta species",
  "delta reign",
  "crystal guardians",
  "dragon frontiers",
  "call of legends",
  "plasma storm",
  "plasma blast",
  "plasma freeze",
  "black star promos",
  "gold star",
  "evolving skies",
  "crown zenith",
  "paldea evolved",
  "obsidian flames",
  "temporal forces",
  "twilight masquerade",
  "shrouded fable",
  "prismatic evolutions",
  "surging sparks",
  "stellar crown",
  "astral radiance",
  "brilliant stars",
  "lost origin",
  "silver tempest",
  "chilling reign",
  "battle styles",
  "vivid voltage",
  "darkness ablaze",
  "rebel clash",
  "hidden fates",
  "shining fates",
  "celebrations",
];

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const TCG_SIGNAL_RE = new RegExp(
  "\\b(" + TCG_SIGNALS.map(escapeRegExp).join("|") + ")\\b"
);

/** True when a stored item reads as Pokemon / TCG rather than sports. */
export function isTcgItem(item: Pick<MarketNews, "headline" | "summary" | "url">): boolean {
  const text = `${item.headline} ${item.summary} ${item.url ?? ""}`.toLowerCase();
  return TCG_SIGNAL_RE.test(text);
}

/**
 * Which tab a stored market item belongs to.
 * digital -> NFTs, comics -> Comics, sports-cards -> Sports Cards,
 * trading-cards -> TCG when it carries a Pokemon / TCG signal and
 * Sports Cards otherwise (the documented default for the legacy combined
 * bucket), overall -> All only.
 */
export function marketTabForItem(item: MarketNews): ItemTab {
  switch (item.category) {
    case "digital":
      return "nfts";
    case "comics":
      return "comics";
    case "sports-cards":
      return "sports";
    case "trading-cards":
      return isTcgItem(item) ? "tcg" : "sports";
    case "overall":
    default:
      return "overall";
  }
}

/** Short badge label for the tab an item belongs to. */
export function marketTabLabel(item: MarketNews): string {
  const tab = marketTabForItem(item);
  if (tab === "overall") return "Overall Market";
  return marketTabInfo(tab).label;
}
