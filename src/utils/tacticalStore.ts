import { TacticalStoreState } from '../types/tactical';
import { getTodayKey } from './tacticalTelemetry';

const STORAGE_PREFIX = 'kurdfit_tactical_v2_';

export function createDefaultTacticalState(): TacticalStoreState {
  const today = getTodayKey();

  const legs4x4x48 = Array.from({ length: 12 }, (_, idx) => ({
    legIndex: idx + 1,
    scheduledHourOffset: idx * 4,
    completed: false,
    completedAtMs: undefined,
    distanceKm: 6.44, // 4 miles
  }));

  const painGrowthSeries = Array.from({ length: 14 }, (_, idx) => ({
    day: idx + 1,
    pain: Math.min(95, 42 + ((idx * 7) % 38) + idx * 1.5),
    growth: Math.min(98, 35 + idx * 4.2 + ((idx * 5) % 14)),
  }));

  return {
    stayHardMode: false,
    loneWolfMode: false,
    rawMindMode: false,
    blindMapMode: false,
    ultraBatterySaver: false,
    offlineModeCachedAtMs: Date.now(),
    unbrokenStreakDays: 0,
    willpowerScore: 60,
    lastCoreCompletedDateKey: today,
    lastRoutineSignature: 'ئامادەباشیی ڕاستەقینەی GPS',
    sameRoutineDaysCount: 1,

    conqueredZones: [],
    activeRoute: null,
    runArchive: [],
    legs4x4x48,
    unknownDistanceTargetKm: 11.5,
    unknownDistanceRevealed: false,
    stopPenaltyAddedKm: 0,
    outboundKm: 5.0,
    returnFootKm: 5.0,
    weightedVestKg: 10,
    pullups1000Total: 145,
    failureSets: [
      {
        id: 'fail_1',
        exerciseKu: 'بارفیکس (Pull-ups)',
        repsCompleted: 14,
        weightKg: 0,
        dateKey: today,
        notesKu: 'تا دوا توانای دەست گەیشتم و سێ چرکە لە سەرەوە ڕامگرت.',
      },
    ],
    microRestSec: 45,
    budsCurrentDay: 1,
    budsCompletedDays: [],
    stairsTotalFloors: 64,
    coldExposureHistory: [
      {
        dateKey: today,
        sec: 120,
        hrAfter: 62,
        noteKu: 'هەناسەدانی قووڵ و کۆنترۆڵی تەواو لە ئاوی سارددا.',
      },
    ],

    cookieJar: [
      'تەواوکردنی ١٠ کم لە باران و سەرمای بەرەبەیاندا بەبێ وەستان.',
      'دابەزاندنی چەوری و پابەندبوون بە کیتۆی پاک لە کاتی سەختیدا.',
    ],
    accountabilityMirrorLog: [
      'ئەمڕۆ چیتر بیانووی کەمخەوی ناهێنمەوە؛ کارەکەم لە کاتژمێر ٥:٠٠ی بەیانی تەواو دەکەم.',
    ],
    takingSoulsLog: [
      'لە سەختترین هەورازی ڕێگاکەدا خێراییم زیاد کرد لە کاتێکدا هەمووان وەستان.',
    ],
    dailyHardChoiceDoneDateKey: '',
    dailyHardChoiceOptionKu: 'بەڕاکردن لە گەرما یان سەرمادا بێ مۆسیقا',
    excuseBlockCount: 3,
    selfTalkNotes: [
      {
        id: 'note_1',
        titleKu: 'یادەوەری بەرەبەیان',
        transcriptKu: 'کەس نایەت لە جێگات هەڵبستێت؛ تۆ بەرپرسی تەواوی ژیانتیت.',
        durationSec: 12,
        createdAtMs: Date.now() - 86400000,
      },
    ],
    hateTaskTitleKu: 'خۆشۆردن بە ئاوی سارد + ١٠٠ شناو پێش دەوام',
    hateTaskDoneDateKey: '',
    painGrowthSeries,
    monkModeBlocksDone: 3,
    nightlyAudits: [],
    fears: [
      {
        id: 'fear_1',
        fearKu: 'ڕاکردنی ٢١ کم بێ وەستان لە کاتژمێر ٤:٠٠ی بەیانی',
        actionPlanKu: 'هەموو یەکشەممەیەک +٢ کم زیادکردنی دووری و خواردنی خوێ پێش مەشق.',
        confronted: false,
        createdAtMs: Date.now() - 172800000,
      },
    ],
    fastedSessionsCount: 7,
    targetLifeExpectancyAge: 80,
    emotionShifts: [
      {
        dateKey: today,
        preDread: 8,
        postPride: 10,
        noteKu: 'سەرەتا بێزار بووم، دوای ١٠ کم هەستم بە ئازادیی تەواو کرد.',
      },
    ],
    complaintsCount: 0,
    complaintPenaltyPushupsDue: 0,
    failureResume: [
      {
        id: 'fr_1',
        failureKu: 'وەستانی ڕاکردن لە کیلۆمەتری ٧ بەهۆی نەخواردنی ئاو',
        lessonKu: 'پێش هەر ڕاکردنێکی درێژ ٥٠٠ مل ئاو و سۆدیۆم دەخۆمەوە.',
        dateKey: today,
      },
    ],
    futureLetters: [
      {
        id: 'fl_1',
        titleKu: 'پەیماننامەی ٦ مانگی داهاتوو',
        bodyKu: 'ئەگەر ئەم نامەیە دەخوێنیتەوە، دەبێت لانیکەم ١٠٠٠ کم ڕاکردن و ١٠٠٠ بارفیکست تەواو کردبێت.',
        createdAtMs: Date.now() - 86400000,
        unlockAtMs: Date.now() + 180 * 86400000,
      },
    ],

    scheduleBlocks: [
      { id: 'blk_1', timeRange: '٠٤:٣٠ – ٠٥:٠٠', taskKu: 'هەستان، ئاوی سارد و تەرکیز', done: true },
      { id: 'blk_2', timeRange: '٠٥:٠٠ – ٠٦:٠٠', taskKu: 'ڕاکردنی بەرەبەیان یان هێز', done: true },
      { id: 'blk_3', timeRange: '٠٦:٠٠ – ٠٦:٣٠', taskKu: 'خۆشۆردنی سارد + مۆبیلیتی', done: false },
      { id: 'blk_4', timeRange: '٠٩:٠٠ – ١٠:٣٠', taskKu: 'بلۆکی ٩٠ خولەکی کاری قووڵ', done: false },
      { id: 'blk_5', timeRange: '١٨:٠٠ – ١٨:٣٠', taskKu: 'خوێندنەوە و پشکنینی شەوانە', done: false },
    ],
    timeLeakMinutesToday: 25,
    impossibleGoalTitleKu: '١٠٠ میل ڕاکردن لە ٣٠ ڕۆژدا',
    impossibleGoalTotalKm: 161,
    impossibleGoalDays: 30,
    noZeroDaysMap: {
      [today]: 'done',
    },
    periodizationWeek: 4,
    mobilityCompletedToday: false,
    weightFatHistory: [
      { dateKey: '٢٠٢٦-١١-١٥', weightKg: 82.4, bodyFatPct: 19.8, noteKu: 'سەرەتای بلۆک' },
      { dateKey: '٢٠٢٦-١١-٢٩', weightKg: 80.7, bodyFatPct: 18.4, noteKu: 'کیتۆی پاک + 4x4x48' },
      { dateKey: today, weightKg: 79.1, bodyFatPct: 17.2, noteKu: 'ئامادەباشیی بەرز' },
    ],
    nightBeforeChecklist: [true, true, false, false],
    zeroSugarDays: 12,
    lowCaffeineDays: 9,
    readingMinutesToday: 25,
    readingTotalPages: 184,
    emergencyMinimumActive: false,

    connectedWatch: 'garmin',
    partnerNameKu: 'هێمن عەلی',
    partnerMissedAlertCount: 0,
    teamWeeklyKm: 284,
    shoes: [
      { id: 'shoe_1', nameKu: 'پێڵاوی ڕاکردنی سەرەکی (پێگاسوس)', loggedKm: 312, maxKm: 650 },
      { id: 'shoe_2', nameKu: 'پێڵاوی شاخی سەخت (تڕەیل)', loggedKm: 148, maxKm: 550 },
    ],
    day100ChallengeDay: 18,
    boredomLapsCount: 10,
    comebackTargetTitleKu: 'گەڕانەوە بۆ ١٥ کم بێ پچڕان',
    comebackStagePct: 68,
    lockScreenQuoteKu: 'هیچ کەس نایەت ڕزگارت بکات — پێڵاوەکانت لەپێ بکە!',
    emergencyContactKu: '٠٧٥٠ XXX XXXX',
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
      legs4x4x48: Array.isArray(parsed.legs4x4x48) && parsed.legs4x4x48.length === 12 ? parsed.legs4x4x48 : defaults.legs4x4x48,
      scheduleBlocks: Array.isArray(parsed.scheduleBlocks) && parsed.scheduleBlocks.length > 0 ? parsed.scheduleBlocks : defaults.scheduleBlocks,
      shoes: Array.isArray(parsed.shoes) && parsed.shoes.length > 0 ? parsed.shoes : defaults.shoes,
      painGrowthSeries: Array.isArray(parsed.painGrowthSeries) && parsed.painGrowthSeries.length > 0 ? parsed.painGrowthSeries : defaults.painGrowthSeries,
      weightFatHistory: Array.isArray(parsed.weightFatHistory) && parsed.weightFatHistory.length > 0 ? parsed.weightFatHistory : defaults.weightFatHistory,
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
