// Shapes of the JSON written by `python -m next82.export` into public/data/.

export interface Accuracy {
  modelMae: number
  /** Half of forecasts miss by less than this many games. */
  modelMedianError: number
  shareWithin16: number
  bestBaseline: string
  bestBaselineMae: number
  comebackHealthyMae: number
  testSeasons: [string, string]
  /** Rest-of-season model: average miss in rest-of-season games on test seasons. */
  updatedMae?: number
  updatedBestBaseline?: string
  updatedBestBaselineMae?: number
  /** Test seasons: share of Safe rotation players who fell short of the Safe cutoff. */
  safeShortShare?: number
  /** Test-season accuracy of the model behind this season's frozen preseason forecasts. */
  frozenModelMae?: number
  frozenModelMedianError?: number
  /** A newer model now makes the updated forecast (and future preseason forecasts). */
  modelChanged?: boolean
  linearMae?: number
  /** What each feature group is worth, on validation seasons (next82.improve). */
  ablation?: Ablation | null
}

export interface Ablation {
  validationSeasons: string[]
  /** Average miss with every feature, in games. */
  allFeatures: number
  /** alone: average miss using only the group; without: extra miss when it's left out. */
  groups: { name: string; alone: number; without: number }[]
}

export interface Meta {
  forecastSeason: string
  dataThrough: string
  previousSeason: string
  latestFinishedSeason: string
  rostersAsOf: string | null
  /** The forecast season is underway (games so far are available). */
  seasonStarted: boolean
  /** Date of the latest game counted in "so far" numbers. */
  soFarThrough: string | null
  /** Date of the latest games used by the updated forecast. */
  updatedAsOf: string | null
  /** Last day of this regular season (from the schedule). */
  regularSeasonEnd: string | null
  generatedAt: string
  games: number
  setbackGames: number
  /** Tier cutoffs on the low end of the likely range: Safe at this many games or more. */
  tierSafeLow: number
  /** League-wide rate of sitting the second night of a back-to-back. */
  b2bLeagueRate: number | null
  /** Game-by-game availability (beta) is on and games.json is there. */
  gameBeta?: boolean
  accuracy: Accuracy
}

export type Tier = 'Safe' | 'Moderate' | 'Risky'
export type NoTierReason = 'comeback' | 'missed' | 'bench' | 'rookie'

/** A manual injury adjustment to the updated forecast (data/overrides.csv). */
export interface Override {
  /** manual: data/overrides.csv; automatic: the NBA injury report + recovery table; news: a team timeline. */
  kind: 'manual' | 'automatic' | 'news'
  status: string
  note: string
  sourceUrl: string
  sourceUrl2: string | null
  /** The earliest return is our own estimate (e.g. typical recovery time), not a team timeline. */
  estimated: boolean
  dateAdded: string | null
  reviewBy: string | null
  earliestReturn: string | null
  latestReturn: string | null
  /** No return window known: shown as "Out indefinitely". */
  indefinite: boolean
  /** A team timeline that's a re-evaluation date, not an expected return. */
  reevaluation: boolean
  /** Past its review-by date. */
  needsReview: boolean
}

/** Currently out, and why: listed Out with an injury on the team's latest report, a long
 * absence with no report, or the kind of injury adjustment. */
export interface OutInfo {
  reason: 'injury report' | 'long absence, no report' | 'manual' | 'automatic' | 'news'
  status: string | null
  injury: string | null
  reportUrl: string | null
  gamesAfterReturn: number | null
}

export interface Team {
  abbr: string
  name: string
  /** Rostered players without a forecast (mostly rookies). */
  noForecast: string[]
}

export interface PlayerSummary {
  id: number
  name: string
  /** Lowercase, accent-free name for search. */
  search: string
  /** Current team, or null if not on a roster. */
  team: string | null
  lastTeam: string
  /** Listed position ('G', 'F', 'C' or two like 'G-F'); missing in files exported before positions. */
  position?: string | null
  age: number
  games: number
  seasonGames: number
  /** Returning from a missed season: show ifHealthy + setbackChance instead of forecast. */
  comeback: boolean
  forecast: number
  ifHealthy: number | null
  setbackChance: number | null
  /** The number to display and sort by: ifHealthy for comebacks, forecast otherwise. */
  shown: number
  /** Minutes in the last season played; used to rank search suggestions. */
  recentMinutes: number
  /** Games played so far this season, and the player's current team's games so far. */
  playedSoFar: number | null
  teamGamesSoFar: number | null
  /** Updated forecast: games so far + predicted games still to come. */
  updated: number | null
  updatedRest: number | null
  gamesLeft: number | null
  /** Team games since the player's last game (null if they haven't played this season). */
  absenceStreak: number | null
  /** Likely ranges (10th-90th percentile) of the preseason and updated forecasts. */
  preLow: number | null
  preHigh: number | null
  updatedLow: number | null
  updatedHigh: number | null
  /** Availability tier from the low end of the updated forecast's range. Only for
   * players in a rotation role; null otherwise. */
  tier: Tier | null
  rotationRole: boolean
  /** Why there's no tier: back from a missed season, too few games last season, or a bench role. */
  noTierReason: NoTierReason | null
  /** Not on any current roster. */
  notOnRoster: boolean
  override: Override | null
  out: OutInfo | null
  /** Back-to-back second nights the team has left, and the player's (shrunk) rest rate on them. */
  b2bLeft: number | null
  b2bRate: number | null
}

export interface Factor {
  label: string
  value: string
  /** Effect on the forecast, in games. */
  games: number
}

export interface SeasonGames {
  season: string
  games: number
  seasonGames: number
  missed: boolean
}

export interface SimilarComeback {
  name: string
  seasonMissed: string
  age: number
  before: string
  comebackGames: number
}

export interface PlayerDetail extends PlayerSummary {
  teamName: string | null
  /** Long absent but listed Probable or Available: the updated forecast treats the player as back. */
  clearedStatus?: string | null
  /** Average forecast the factors start from, in games. */
  factorBase: number
  factors: Factor[]
  history: SeasonGames[]
  similar: SimilarComeback[]
}

export interface Index {
  meta: Meta
  teams: Team[]
  players: PlayerSummary[]
}

// fantasy.json, written by `python -m next82.export`.
export type FantasyFormat = 'espn' | 'yahoo' | 'cat9'

export interface FantasyPlayer {
  id: number
  name: string
  team: string | null
  position?: string | null
  tier: Tier | null
  noTierReason: NoTierReason | null
  /** In their first NBA season: ranked from this season's games plus a draft-range baseline. */
  rookie: boolean
  draftRange: string | null
  override: Override | null
  b2bLeft: number | null
  b2bRate: number | null
  playedSoFar: number | null
  /** Team games left, and the games the updated forecast expects the player to play. */
  gamesLeft: number
  restGames: number
  /** Likely range of rest-of-season games; null for rookies. */
  restLow: number | null
  restHigh: number | null
  /** Updated forecast for the whole season (played so far + rest). */
  seasonGames: number
  /** Currently out, and why (for the stash list). */
  out: OutInfo | null
  /** Per-game value: ESPN and Yahoo points, and total 9-category z-score. */
  perGame: Record<FantasyFormat, number>
  cats: Record<string, number>
  stats: Record<string, number | null>
}

export interface Fantasy {
  season: string
  /** This season's stats are blended with the prior as if the prior were this many games. */
  shrinkGames: number
  /** Rookies: shrunk toward a draft-range baseline, and ranked after this many games. */
  rookieShrinkGames: number | null
  rookieMinGames: number
  poolSize: number
  /** Per-game score of the 156th-best player per game, by format. Value is measured above it. */
  replacement: Record<FantasyFormat, number>
  players: FantasyPlayer[]
}

// accuracy.json, written by `python -m next82.export`.
export type AccuracyMethod = 'model' | 'last_season' | 'three_year'

export interface AccuracyGroup extends Record<AccuracyMethod, number> {
  n: number
}

export interface AccuracyPoint extends Record<AccuracyMethod, number> {
  date: string
  avgTeamGames: number
}

export interface SeasonAccuracy {
  asOf: string
  avgTeamGames: number
  methods: Record<AccuracyMethod, string>
  groups: Record<string, AccuracyGroup>
  bestBaseline: AccuracyMethod
  /** 95% range for (best baseline miss - model miss); spanning 0 means it could be luck. */
  gapRange: [number, number]
  excludedNotOnRoster: number
  trend: AccuracyPoint[]
  seasonGames: number
  testSeasons: { seasons: [string, string]; model: number; bestBaseline: number }
}

// games.json (beta), written by `python -m next82.export` only when every quality gate passed.
export interface UpcomingGame {
  date: string
  opponent: string | null
  /** Chance the player plays this game. */
  p: number
  /** Why the live injury status changed this game: Out on the report or before a return date
   * (near 0); a long-absent player listed Probable, Available or Questionable gets that status's
   * measured rate for the next game ("injury report: Probable") and later games are predicted as
   * if he's back ("after injury report: Probable"). */
  override: 'injury report' | 'return date' | `injury report: ${string}` | `after injury report: ${string}` | null
}

export interface GameBetaModel {
  testSeasons: string[]
  calibrationSeason: string
  trainSeasons: [string, string]
  testRows: number
  logLoss: number
  logLossRateSoFar: number
  logLossLastSeason: number
  /** Expected calibration error on the test seasons. */
  ece: number
  accuracy: number
  /** Average miss when each season's day-ahead chances are added up, in games. */
  seasonTotalMae: number
  calibration: { predicted: number; actual: number; n: number }[]
  outProbability: number
  /** Next-game rate for a long-absent player listed with each good-news status, from past reports. */
  statusRates?: Record<string, number>
  statusRatesN?: Record<string, number>
  /** Team games missed in a row that count as a long absence. */
  longAbsenceGames?: number
  /** Test-season log loss before and after: the changed next games, then the games after them. */
  statusTest?: { nextBefore: number; nextAfter: number; laterBefore: number; laterAfter: number }
}

export interface GameBeta {
  asOf: string
  /** Sunday ending this fantasy week (Monday to Sunday). */
  weekEnd: string
  model: GameBetaModel
  /** Upcoming games by player id: the next five and every game through weekEnd. */
  players: Record<string, UpcomingGame[]>
}
