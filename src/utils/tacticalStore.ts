import { TacticalStoreState } from '../types/tactical';

const STORAGE_PREFIX = 'kurdfit_tactical_v3_';

export function createDefaultTacticalState(): TacticalStoreState {
  const legs4x4x48 = Array.from({ length: 12 }, (_, idx) => ({
    legIndex: idx + 1,
    scheduledHourOffset: idx * 4,
    completed: false,
    completedAtMs: undefined,
    distanceKm: 6.44, // 4 miles protocol step
  }));

  return {
    stayHardMode: false,
    loneWolfMode: false,
    rawMindMode: false,
    blindMapMode: false,
    ultraBatterySaver: false,
    offlineModeCachedAtMs: 0,
    unbrokenStreakDays: 0,
    willpowerScore: 0,
    lastCoreCompletedDateKey: '',
    lastRoutineSignature: '',
    sameRoutineDaysCount: 0,

    conqueredZones: [],
    activeRoute: null,
    runArchive: [],
    legs4x4x48,
    unknownDistanceTargetKm: 0,
    unknownDistanceRevealed: false,
    stopPenaltyAddedKm: 0,
    outboundKm: 0,
    returnFootKm: 0,
    weightedVestKg: 0,
    pullups1000Total: 0,
    failureSets: [],
    microRestSec: 45,
    budsCurrentDay: 1,
    budsCompletedDays: [],
    stairsTotalFloors: 0,
    coldExposureHistory: [],

    cookieJar: [],
    accountabilityMirrorLog: [],
    takingSoulsLog: [],
    dailyHardChoiceDoneDateKey: '',
    dailyHardChoiceOptionKu: '',
    excuseBlockCount: 0,
    selfTalkNotes: [],
    hateTaskTitleKu: '',
    hateTaskDoneDateKey: '',
    painGrowthSeries: [],
    monkModeBlocksDone: 0,
    nightlyAudits: [],
    fears: [],
    fastedSessionsCount: 0,
    targetLifeExpectancyAge: 80,
    emotionShifts: [],
    complaintsCount: 0,
    complaintPenaltyPushupsDue: 0,
    failureResume: [],
    futureLetters: [],

    scheduleBlocks: [],
    timeLeakMinutesToday: 0,
    impossibleGoalTitleKu: '',
    impossibleGoalTotalKm: 0,
    impossibleGoalDays: 30,
    noZeroDaysMap: {},
    periodizationWeek: 1,
    mobilityCompletedToday: false,
    weightFatHistory: [],
    nightBeforeChecklist: [false, false, false, false],
    zeroSugarDays: 0,
    lowCaffeineDays: 0,
    readingMinutesToday: 0,
    readingTotalPages: 0,
    emergencyMinimumActive: false,

    connectedWatch: 'none',
    partnerNameKu: '',
    partnerMissedAlertCount: 0,
    teamWeeklyKm: 0,
    shoes: [],
    day100ChallengeDay: 0,
    boredomLapsCount: 0,
    comebackTargetTitleKu: '',
    comebackStagePct: 0,
    lockScreenQuoteKu: '',
    emergencyContactKu: '',
    selectedRunLocation: null,
  };
}

export function loadTacticalStore(uid: string): TacticalStoreState {
  const defaults = createDefaultTacticalState();
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${uid || 'guest'}`);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<TacticalStoreState>;
    return {
      ...defaults,
      ...parsed,
      legs4x4x48:
        Array.isArray(parsed.legs4x4x48) && parsed.legs4x4x48.length === 12
          ? parsed.legs4x4x48
          : defaults.legs4x4x48,
      scheduleBlocks: Array.isArray(parsed.scheduleBlocks)
        ? parsed.scheduleBlocks
        : defaults.scheduleBlocks,
      shoes: Array.isArray(parsed.shoes) ? parsed.shoes : defaults.shoes,
      painGrowthSeries: Array.isArray(parsed.painGrowthSeries)
        ? parsed.painGrowthSeries
        : defaults.painGrowthSeries,
      weightFatHistory: Array.isArray(parsed.weightFatHistory)
        ? parsed.weightFatHistory
        : defaults.weightFatHistory,
      nightBeforeChecklist:
        Array.isArray(parsed.nightBeforeChecklist) && parsed.nightBeforeChecklist.length === 4
          ? parsed.nightBeforeChecklist
          : defaults.nightBeforeChecklist,
    };
  } catch {
    return defaults;
  }
}

export function saveTacticalStore(uid: string, state: TacticalStoreState): void {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${uid || 'guest'}`, JSON.stringify(state));
  } catch {
    // ignore storage quota exceeded
  }
}
