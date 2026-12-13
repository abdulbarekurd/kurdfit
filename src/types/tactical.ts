export type TacticalSectionId =
  | 'map_telemetry'
  | 'resilience'
  | 'mind_warfare'
  | 'routine_planner'
  | 'community_tech';

export type TacticalMapOverlayMode = 'elevation' | 'heatmap' | 'blind' | 'conquest';

export type TacticalActivityMode =
  | 'run'
  | 'ruck'
  | 'cycle'
  | 'swim'
  | 'treadmill'
  | 'monotony_400m';

export type HazardKind = 'dark' | 'traffic' | 'rough_terrain';

export interface TacticalRunLocation {
  id: string;
  nameKu: string;
  lat: number;
  lng: number;
  isPreset?: boolean;
}

export interface TacticalRoutePoint {
  idx: number;
  xPct: number; // 0-100 canvas normalized coordinate
  yPct: number; // 0-100 canvas normalized coordinate
  lat: number;
  lon: number;
  elevationM: number;
  gradientPct: number;
  heartRate: number;
  paceMinKm: number;
  cadenceSpm: number;
  strideCm: number;
  groundContactMs: number;
  lrBalancePct: number; // e.g. 50.2 means 50.2% left / 49.8% right
  timestampSec: number;
  isBreakingPoint?: boolean;
  isDontStopMarker?: boolean;
  hazard?: HazardKind;
  accuracyM?: number;
}

export interface RouteWeatherSnapshot {
  tempC: number;
  humidityPct: number;
  windKmh: number;
  windRelationKu: 'ڕووبەڕووی با (Headwind)' | 'پشتی با (Tailwind)' | 'بای لاوەکی (Crosswind)';
  conditionKu: 'ئاسایی' | 'باران' | 'بەفر' | 'گەرمای توند (+٤٥°)' | 'سەرمای ژێر سفر';
  isBadWeatherMultiplier: boolean;
}

export interface TacticalRunSession {
  id: string;
  titleKu: string;
  activityMode: TacticalActivityMode;
  distanceKm: number;
  durationSec: number;
  avgPaceMinKm: number;
  avgHr: number;
  maxHr: number;
  totalAscentM: number;
  elevationLossM?: number;
  vamMetersPerHour: number;
  pacingConsistencyScore: number;
  sweatLossMl: number;
  sodiumLossMg: number;
  breakingPointsCount: number;
  dontStopCount: number;
  vestWeightKg: number;
  weather: RouteWeatherSnapshot;
  points: TacticalRoutePoint[];
  startedAtMs?: number;
  completedAtMs: number;
  isMidnightRun: boolean;
  is4AmClub: boolean;
  isGpsLive?: boolean;
  locationNameKu?: string;
  selectedLocation?: TacticalRunLocation | null;
}

export interface Feature107Item {
  id: number;
  section: TacticalSectionId;
  titleKu: string;
  descKu: string;
  badgeKu: string;
  toolKey: string;
}

export interface Challenge4x4x48Leg {
  legIndex: number; // 1..12
  scheduledHourOffset: number;
  completed: boolean;
  completedAtMs?: number;
  distanceKm: number;
}

export interface FailureSetEntry {
  id: string;
  exerciseKu: string;
  repsCompleted: number;
  weightKg: number;
  dateKey: string;
  notesKu: string;
}

export interface FearEntry {
  id: string;
  fearKu: string;
  actionPlanKu: string;
  confronted: boolean;
  createdAtMs: number;
}

export interface FailureResumeEntry {
  id: string;
  failureKu: string;
  lessonKu: string;
  dateKey: string;
}

export interface FutureLetterEntry {
  id: string;
  titleKu: string;
  bodyKu: string;
  createdAtMs: number;
  unlockAtMs: number;
}

export interface TimeBlockSlot {
  id: string;
  timeRange: string;
  taskKu: string;
  done: boolean;
}

export interface ShoeGearItem {
  id: string;
  nameKu: string;
  loggedKm: number;
  maxKm: number;
}

export interface NightlyAuditAnswers {
  dateKey: string;
  fullEffort: boolean;
  noShortcuts: boolean;
  noExcuses: boolean;
  controlledFuel: boolean;
  hardestTaskDone: boolean;
  reflectionKu: string;
}

export interface SelfTalkVoiceNote {
  id: string;
  titleKu: string;
  transcriptKu: string;
  audioDataUrl?: string;
  durationSec: number;
  createdAtMs: number;
}

export interface TacticalStoreState {
  // Core Discipline & Modes
  stayHardMode: boolean;
  loneWolfMode: boolean;
  rawMindMode: boolean;
  blindMapMode: boolean;
  ultraBatterySaver: boolean;
  offlineModeCachedAtMs: number;
  unbrokenStreakDays: number;
  willpowerScore: number; // 0..100
  lastCoreCompletedDateKey: string;
  lastRoutineSignature: string;
  sameRoutineDaysCount: number;

  // Map & Running Challenges
  conqueredZones: string[];
  activeRoute: TacticalRunSession | null;
  runArchive: TacticalRunSession[];
  legs4x4x48: Challenge4x4x48Leg[];
  unknownDistanceTargetKm: number;
  unknownDistanceRevealed: boolean;
  stopPenaltyAddedKm: number;
  outboundKm: number;
  returnFootKm: number;
  weightedVestKg: number;
  pullups1000Total: number;
  failureSets: FailureSetEntry[];
  microRestSec: number;
  budsCurrentDay: number;
  budsCompletedDays: number[];
  stairsTotalFloors: number;
  coldExposureHistory: Array<{ dateKey: string; sec: number; hrAfter: number; noteKu: string }>;

  // Mental Warfare
  cookieJar: string[];
  accountabilityMirrorLog: string[];
  takingSoulsLog: string[];
  dailyHardChoiceDoneDateKey: string;
  dailyHardChoiceOptionKu: string;
  excuseBlockCount: number;
  selfTalkNotes: SelfTalkVoiceNote[];
  hateTaskTitleKu: string;
  hateTaskDoneDateKey: string;
  painGrowthSeries: Array<{ day: number; pain: number; growth: number }>;
  monkModeBlocksDone: number;
  nightlyAudits: NightlyAuditAnswers[];
  fears: FearEntry[];
  fastedSessionsCount: number;
  targetLifeExpectancyAge: number;
  emotionShifts: Array<{ dateKey: string; preDread: number; postPride: number; noteKu: string }>;
  complaintsCount: number;
  complaintPenaltyPushupsDue: number;
  failureResume: FailureResumeEntry[];
  futureLetters: FutureLetterEntry[];

  // Planning & Routine
  scheduleBlocks: TimeBlockSlot[];
  timeLeakMinutesToday: number;
  impossibleGoalTitleKu: string;
  impossibleGoalTotalKm: number;
  impossibleGoalDays: number;
  noZeroDaysMap: Record<string, 'done' | 'missed'>;
  periodizationWeek: number; // 1..12
  mobilityCompletedToday: boolean;
  weightFatHistory: Array<{ dateKey: string; weightKg: number; bodyFatPct: number; noteKu: string }>;
  nightBeforeChecklist: boolean[];
  zeroSugarDays: number;
  lowCaffeineDays: number;
  readingMinutesToday: number;
  readingTotalPages: number;
  emergencyMinimumActive: boolean;

  // Community, Gear & Tech
  connectedWatch: 'none' | 'garmin' | 'apple_watch' | 'coros' | 'suunto' | 'whoop';
  partnerNameKu: string;
  partnerMissedAlertCount: number;
  teamWeeklyKm: number;
  shoes: ShoeGearItem[];
  day100ChallengeDay: number; // 1..100
  boredomLapsCount: number; // 400m laps
  comebackTargetTitleKu: string;
  comebackStagePct: number;
  lockScreenQuoteKu: string;
  emergencyContactKu: string;
  selectedRunLocation?: TacticalRunLocation | null;
}
