import { Goggins100Feature, GogginsCategoryId, GogginsFitnessLevel, GogginsGoal } from '../types/zindoofit';

export interface GogginsCategoryMeta {
  id: GogginsCategoryId;
  titleKu: string;
  subtitleKu: string;
  accentClass: string;
  badgeTextKu: string;
}

export const GOGGINS_CATEGORIES: GogginsCategoryMeta[] = [
  {
    id: 'A',
    titleKu: 'بەشی A (١–٢٠): ڕاهێنانی کامێرا و شوێنپێی تەواوی جەستە',
    subtitleKu: 'ژماردنی ڕاستەوخۆی دووبارەبوونەوە، چاودێریی فۆرم و ئاگادارکردنەوەی کوردی',
    accentClass: 'from-cyan-500/20 to-sky-500/10 border-cyan-400/40 text-cyan-300',
    badgeTextKu: 'کامێرا + AI',
  },
  {
    id: 'B',
    titleKu: 'بەشی B (٢١–٤٠): هێزی دەروون، دیسیپلین و مێشکی گۆگینز',
    subtitleKu: 'کۆکی جار، یاسای ٤٠٪، ئاوێنەی لێپرسینەوە و دژی بیانوو',
    accentClass: 'from-orange-500/20 to-red-500/10 border-orange-400/40 text-orange-300',
    badgeTextKu: 'خۆڕاگریی دەروونی',
  },
  {
    id: 'C',
    titleKu: 'بەشی C (٤١–٦٠): کیتۆ، خۆراک، ئاو و چاکبوونەوە بۆ هێز',
    subtitleKu: 'ماکرۆی گونجاو بە تەمەن، ئەلیکترۆلایت، خەو و ڕۆژووی پچڕپچڕ',
    accentClass: 'from-lime-500/20 to-emerald-500/10 border-lime-400/40 text-lime-300',
    badgeTextKu: 'کیتۆ و خۆراک',
  },
  {
    id: 'D',
    titleKu: 'بەشی D (٦١–٨٠): بەرگەگرتن، کۆندیشنینگ و تەحەدا قورسەکان',
    subtitleKu: 'بەرنامەی ٣٠ ڕۆژە، تەحەدای ١٠٠ شناو/سکوات، 4x4x48، EMOM و Murph',
    accentClass: 'from-amber-500/20 to-yellow-500/10 border-amber-400/40 text-amber-300',
    badgeTextKu: 'بەرگەگرتن',
  },
  {
    id: 'E',
    titleKu: 'بەشی E (٨١–١٠٠): گۆڕانکاریی جەستە، شیکاری و بەشداریکردن',
    subtitleKu: 'وێنەی پێش و پاش، پێوانەی جەستە، تاقیکردنەوەی ٧ ڕۆژە و داشکاندن',
    accentClass: 'from-fuchsia-500/20 to-purple-500/10 border-fuchsia-400/40 text-fuchsia-300',
    badgeTextKu: 'گۆڕانکاری و شیکاری',
  },
];

export interface AgeCalibrationProfile {
  bracketLabelKu: string;
  intensityMultiplier: number;
  maxHeartRateHint: number;
  recommendedRestSec: number;
  deloadEveryWeeks: number;
  dailyPushupLadderTarget: number;
  safetyNoteKu: string;
  briefingKu: string;
}

export function getAgeCalibration(
  age: number,
  level: GogginsFitnessLevel,
  goal: GogginsGoal
): AgeCalibrationProfile {
  const safeAge = Math.max(13, Math.min(95, Math.round(age || 25)));
  const maxHr = Math.max(120, Math.round(208 - 0.7 * safeAge));
  const levelFactor = level === 'advanced' ? 1.15 : level === 'intermediate' ? 1.0 : 0.75;
  const goalKu =
    goal === 'endurance'
      ? 'بەرگەگرتنی درێژخایەن'
      : goal === 'fat_loss'
      ? 'توانەوەی چەوری بە خێرایی'
      : 'هێزی پۆڵایینی جەستە و دەروون';

  if (safeAge < 18) {
    return {
      bracketLabelKu: 'گەنجی سەرەتایی (١٣–١٧ ساڵ)',
      intensityMultiplier: Number((0.7 * levelFactor).toFixed(2)),
      maxHeartRateHint: maxHr,
      recommendedRestSec: 75,
      deloadEveryWeeks: 3,
      dailyPushupLadderTarget: Math.round(45 * levelFactor),
      safetyNoteKu:
        'بۆ تەمەنی ژێر ١٨ ساڵ، فۆرمی پاک و کێشی جەستە لە پێشەوەی کێشی قورسە بۆ پاراستنی گەشەی ئێسک و جومگەکان.',
      briefingKu: `تەمەنت ${safeAge} ساڵە — کاتی بنیاتنانی بنەمایەکی پۆڵایینە بۆ ${goalKu} بە فۆرمی دروست و بێ هەڵە.`,
    };
  }
  if (safeAge <= 35) {
    return {
      bracketLabelKu: 'لووتکەی وزە (١٨–٣٥ ساڵ)',
      intensityMultiplier: Number((1.0 * levelFactor).toFixed(2)),
      maxHeartRateHint: maxHr,
      recommendedRestSec: 45,
      deloadEveryWeeks: 4,
      dailyPushupLadderTarget: Math.round(100 * levelFactor),
      safetyNoteKu:
        'لەم تەمەنەدا دەتوانیت فشاری توند بخەیتە سەر جەستە بە مەرجی گەرمکردنی ٥ خولەک و پاراستنی هاوسەنگی ئەلیکترۆلایت.',
      briefingKu: `تەمەنت ${safeAge} ساڵە — کاتی شکاندنی سنوورەکانە بۆ ${goalKu}. کاتێک مێشک دەڵێت بوەستە، تۆ تەنها ٤٠٪ی توانات بەکارهێناوە.`,
    };
  }
  if (safeAge <= 49) {
    return {
      bracketLabelKu: 'پێگەیشتووی بەهێز (٣٦–٤٩ ساڵ)',
      intensityMultiplier: Number((0.9 * levelFactor).toFixed(2)),
      maxHeartRateHint: maxHr,
      recommendedRestSec: 60,
      deloadEveryWeeks: 3,
      dailyPushupLadderTarget: Math.round(80 * levelFactor),
      safetyNoteKu:
        'گەرمکردنی جومگەکان، خەو و مەگنیسیۆم کلیلی بەردەوامبوونن؛ ڕیتمی جێگیر لە جووڵەی توند و ناتەواو گرنگترە.',
      briefingKu: `تەمەنت ${safeAge} ساڵە — ئەزموون و خۆڕاگریت تێکەڵ بکە بۆ ${goalKu}. هەموو جووڵەیەک بە کوالێتیی بێگەرد ئەنجام بدە.`,
    };
  }
  return {
    bracketLabelKu: 'ژیری و خۆڕاگریی باڵا (٥٠+ ساڵ)',
    intensityMultiplier: Number((0.75 * levelFactor).toFixed(2)),
    maxHeartRateHint: maxHr,
    recommendedRestSec: 75,
    deloadEveryWeeks: 2,
    dailyPushupLadderTarget: Math.round(60 * levelFactor),
    safetyNoteKu:
      'پاراستنی ئەژنۆ و پشت، جووڵەی کۆنترۆڵکراو، و هەفتەی Deload بە هەر دوو هەفتە جارێک چالاک کراوە بۆ سەلامەتیی تەواو.',
    briefingKu: `تەمەنت ${safeAge} ساڵە — هێز تەمەن ناناسێت. بە تەکنیکی پاک، پشووی زیرەک و کیتۆ، جەستە و دەروونت بەرەو ${goalKu} ببە.`,
  };
}

export function getDisciplineRankInfo(totalReps: number, streakDays: number): {
  rankKu: string;
  nextRankKu: string;
  progressPct: number;
} {
  const score = totalReps + streakDays * 50;
  const ranks = [
    { min: 0, name: 'سەربازی نوێ (Recruit)' },
    { min: 250, name: 'پابەندی ڕۆژانە (Disciplined)' },
    { min: 800, name: 'تێپەڕێنەری سنوور (40% Breaker)' },
    { min: 2000, name: 'هەڵگری بەلەم (Boat Crew)' },
    { min: 4500, name: 'سەختی پۆڵایین (Calloused Mind)' },
    { min: 9000, name: 'جەنگاوەری نائاسایی (Uncommon Warrior)' },
  ];
  let idx = 0;
  for (let i = 0; i < ranks.length; i++) {
    if (score >= ranks[i].min) idx = i;
  }
  const current = ranks[idx];
  const next = ranks[Math.min(ranks.length - 1, idx + 1)];
  const progressPct =
    idx === ranks.length - 1
      ? 100
      : Math.min(100, Math.round(((score - current.min) / Math.max(1, next.min - current.min)) * 100));
  return {
    rankKu: current.name,
    nextRankKu: idx === ranks.length - 1 ? 'بەرزترین پلە' : next.name,
    progressPct,
  };
}

export const CAMERA_EXERCISE_IDS = [
  'pushups',
  'squats',
  'plank',
  'burpees',
  'lunges',
  'situps',
  'mountain_climbers',
  'jumping_jacks',
  'wall_sit',
  'pullups',
  'pike_pushups',
  'high_knees',
  'glute_bridge',
] as const;

export const GOGGINS_100_FEATURES: Goggins100Feature[] = [
  // Category A: Features 1-20 (AI Camera & Full-Body Pose Tracking Workouts)
  { id: 1, category: 'A', titleKu: 'شوێنپێهەڵگرتنی تەواوی جەستە بە کامێرا', descKu: 'بینینی ڕاستەوخۆی کامێرا و کێشانی هێڵکاریی ئێسک و جومگەکان بە تەکنەلۆژیای ناو براوزەر.', toolKey: 'cam_body_pose' },
  { id: 2, category: 'A', titleKu: 'پشکنینی چوارچێوە و دووریی جەستە', descKu: 'ئاگادارکردنەوەی دەستبەجێ ئەگەر جەستەت بە تەواوی لە چوارچێوەی کامێرادا نەبێت یان ڕووناکی کەم بێت.', toolKey: 'cam_framing' },
  { id: 3, category: 'A', titleKu: 'ژماردنی شناو (Push-ups) بە کامێرا', descKu: 'ژماردنی خۆکاری شناو لە کاتی دابەزینی سنگ و بەرزیی ئەژنۆدا بەبێ فێڵ.', toolKey: 'cam_pushups' },
  { id: 4, category: 'A', titleKu: 'ژماردنی سکوات (Squats) و پشکنینی قووڵایی', descKu: 'هەژمارکردنی سکوات تەنها کاتێک حەوز دەگاتە گۆشەی تەواو و ئەژنۆ جێگیر دەبێت.', toolKey: 'cam_squats' },
  { id: 5, category: 'A', titleKu: 'تایمەری پلانک (Plank) و جێگیریی پشت', descKu: 'هەژمارکردنی چرکەکان بە کامێرا و ئاگادارکردنەوە لە کاتی شلبوونەوە یان دابەزینی کەمەر.', toolKey: 'cam_plank' },
  { id: 6, category: 'A', titleKu: 'ژماردنی بەرپیز (Burpees) و ڕیتمی خێرایی', descKu: 'تۆمارکردنی تەواوی سووڕی بەرپیز لە دابەزینەوە بۆ بازدان و ژماردنی خێرایی.', toolKey: 'cam_burpees' },
  { id: 7, category: 'A', titleKu: 'ژماردنی لانجز (Lunges) بۆ هەردوو قاچ', descKu: 'پشکنینی دابەزینی ئەژنۆ و هاوسەنگی لە هەردوو قاچدا بە کاتی ڕاستەقینە.', toolKey: 'cam_lunges' },
  { id: 8, category: 'A', titleKu: 'ژماردنی دانیشتنی سک (Sit-ups / Crunches)', descKu: 'هەژمارکردنی تەنها ئەو جووڵانەی شان بە تەواوی بەرز دەبێتەوە.', toolKey: 'cam_situps' },
  { id: 9, category: 'A', titleKu: 'شاخەوان (Mountain Climbers) و خێرایی', descKu: 'پێوانی جووڵەی بەردەوامی ئەژنۆ بەرەو سنگ و ڕیتمی هەناسەدان.', toolKey: 'cam_mountain_climbers' },
  { id: 10, category: 'A', titleKu: 'بازدانی ئەستێرە (Jumping Jacks)', descKu: 'ژماردنی خێرای دەست و قاچ لە کاتی کرانەوە و داخستنی تەواودا.', toolKey: 'cam_jumping_jacks' },
  { id: 11, category: 'A', titleKu: 'تایمەری دانیشتنی سەر دیوار (Wall-sit)', descKu: 'چاودێریی گۆشەی ٩٠ پلەی ئەژنۆ و پاراستنی پۆزیشن لەسەر دیوار.', toolKey: 'cam_wall_sit' },
  { id: 12, category: 'A', titleKu: 'ژماردنی بارفیکس (Pull-ups)', descKu: 'تۆمارکردنی هێنانەسەرەوەی چەناگە بەسەر شیشدا بە کامێرا.', toolKey: 'cam_pullups' },
  { id: 13, category: 'A', titleKu: 'ژماردنی شناوی سەرشان (Pike Push-ups)', descKu: 'تایبەت بە بەهێزکردنی شان و بەشی سەرەوەی سنگ بە فۆرمی گۆشەیی.', toolKey: 'cam_pike_pushups' },
  { id: 14, category: 'A', titleKu: 'بەرزکردنەوەی ئەژنۆ (High-Knees)', descKu: 'ژماردنی بەرزبوونەوەی هەردوو ئەژنۆ سەرووی ئاستی کەمەر بە خێرایی.', toolKey: 'cam_high_knees' },
  { id: 15, category: 'A', titleKu: 'ژماردنی پردی سمت (Glute Bridge)', descKu: 'چاودێریی بەرزکردنەوەی تەواوی حەوز بۆ بەهێزکردنی پشت و حەوز.', toolKey: 'cam_glute_bridge' },
  { id: 16, category: 'A', titleKu: 'ڕێنمایی ڕاستەوخۆی دەنگی و نووسراو بە کوردی', descKu: 'دەستبەجێ بە دەنگ و تێکستی کوردی پێت دەڵێت «نزمتر بڕۆ!» یان «جووڵە قبوڵکرا!»', toolKey: 'cam_cues' },
  { id: 17, category: 'A', titleKu: 'تایمەری پشووی خۆکار لە نێوان سێتەکاندا', descKu: 'دوای تەواوبوونی سێت، ڕاستەوخۆ کاتژمێری پشوو بەپێی تەمەنت دەست پێدەکات.', toolKey: 'cam_rest' },
  { id: 18, category: 'A', titleKu: 'دۆزینەوەی خاوبوونەوە و ماندووبوونی جەستە', descKu: 'شیکردنەوەی کاتی نێوان دووبارەبوونەوەکان بۆ هاندانی بەردەوامبوون لە کاتی ماندووبووندا.', toolKey: 'cam_fatigue' },
  { id: 19, category: 'A', titleKu: 'دۆخی توندی «بێ نیوە-جووڵە» (No-Half-Reps)', descKu: 'قوفڵکردنی هەر جووڵەیەکی ناتەواو: تەنها ڕاهێنانی ١٠٠٪ پاک هەژمار دەکرێت.', toolKey: 'cam_strict' },
  { id: 20, category: 'A', titleKu: 'کارتی پوختەی دوای ڕاهێنان', descKu: 'پیشاندانی کۆی جووڵەی تەواو، ڕێژەی وردیی فۆرم و کات لەگەڵ پاشەکەوتکردن لە داتابەیس.', toolKey: 'cam_summary' },

  // Category B: Features 21-40 (Mental Toughness, Discipline & Goggins Mindset)
  { id: 21, category: 'B', titleKu: 'پەیامی ڕۆژانەی گۆگینز بەپێی تەمەنت', descKu: 'پەیام و پلانی خۆڕاگریی بەیانیان کە ڕاستەوخۆ بە تەمەن، ئاست و ئامانجت دەگونجێنرێت.', toolKey: 'mind_briefing' },
  { id: 22, category: 'B', titleKu: 'ئاوێنەی لێپرسینەوە (Accountability Mirror)', descKu: 'ڕاستییە تاڵەکان و بڕیارە ڕاستەقینەکان بەبێ خۆخەڵەتاندن بەرامبەر خۆت تۆمار بکە.', toolKey: 'mind_mirror' },
  { id: 23, category: 'B', titleKu: 'کۆکی جار (Cookie Jar) — سەرکەوتنە سەختەکان', descKu: 'کاتێک هەموو شتێک سەخت دەبێت، یەکێک لە یادەوەرییە سەرکەوتووەکانت دەربهێنە و هێز وەربگرە.', toolKey: 'mind_cookie_jar' },
  { id: 24, category: 'B', titleKu: 'پۆڵایینکردنی مێشک (Callous Your Mind)', descKu: 'دروستکەری ئەرکی ناخۆش و بێ-حەزی ڕۆژانە بۆ شکاندنی تەمبەڵی.', toolKey: 'mind_callous' },
  { id: 25, category: 'B', titleKu: 'تایمەری یاسای ٤٠٪ (The 40% Rule)', descKu: 'کاتێک هەست دەکەیت بڕایتەوە، ئەم تایمەرە بیری دەخاتەوە کە هێشتا ٦٠٪ی توانات ماوە.', toolKey: 'mind_rule40' },
  { id: 26, category: 'B', titleKu: 'گەڕی زیادەی «بردنەوەی ڕۆحەکان» (Taking Souls)', descKu: 'کاتێک دەتەوێت بوەستیت، +٢٥٪ جووڵەی زیادە هەڵبژێرە بۆ سەرکەوتن بەسەر ترسدا.', toolKey: 'mind_taking_souls' },
  { id: 27, category: 'B', titleKu: 'دوگمەی فریاکەوتنی دژی بیانوو', descKu: 'کاتێک مێشکت بیانووت بۆ دەهێنێتەوە، کلیک بکە و دەستبەجێ ڕووبەڕووی ڕاستییەکە ببەرەوە.', toolKey: 'mind_anti_excuse' },
  { id: 28, category: 'B', titleKu: 'ڕۆتینی بەیانیانی پۆڵایین', descKu: 'لیستی پشکنینی بەیانیان (هەستانی زوو، ئاو، ڕێکخستنی جێگا، هەناسەدان و جووڵە).', toolKey: 'mind_morning' },
  { id: 29, category: 'B', titleKu: 'پشکنینی ڕاستگۆیانەی شەوانە (١ بۆ ١٠)', descKu: 'هەڵسەنگاندنی ڕۆژەکەت بەبێ درۆ: ئایا ئەمڕۆ قوربانیت داوە یان خۆت دزیوەتەوە؟', toolKey: 'mind_audit' },
  { id: 30, category: 'B', titleKu: 'زنجیرەی ڕۆژە پێکەوەگرێدراوەکان (Streak)', descKu: 'سیستەمی توند: ئەگەر ڕۆژێک بێ هۆکار بپچڕێنیت، ژمارەکە دەگەڕێتەوە بۆ یەکەم خاڵ.', toolKey: 'mind_streak' },
  { id: 31, category: 'B', titleKu: 'دۆخی سەرنجی «کێ بەلەمەکان هەڵدەگرێت؟»', descKu: 'تایمەری تەرکیزی تەواو بۆ کار و ڕاهێنان بەبێ تێکدانی سەرنج.', toolKey: 'mind_boats' },
  { id: 32, category: 'B', titleKu: 'تەحەدای هەفتانەی دەرەوەی ناوچەی ئارامی', descKu: 'هەر هەفتەیەک کارێکی نوێ بکە کە پێشتر لێی دەترسایت یان دوایت دەخست.', toolKey: 'mind_comfort_zone' },
  { id: 33, category: 'B', titleKu: 'دۆپامین دیتۆکس (کەمکردنەوەی سکرۆڵ)', descKu: 'تۆمارکردنی کاتژمێرە پاکەکان دوور لە سۆشیاڵ میدیا و شاشەی بێسوود.', toolKey: 'mind_detox' },
  { id: 34, category: 'B', titleKu: 'تایمەری خۆشۆردن بە ئاوی سارد', descKu: 'تایمەری ٣٠ تا ١٨٠ چرکە بۆ بەهێزکردنی سیستەمی دەمار و کۆنترۆڵکردنی هەناسە.', toolKey: 'mind_cold_shower' },
  { id: 35, category: 'B', titleKu: 'هەناسەدانی سەربازی (٦٠ چرکەی قوفڵکردن)', descKu: 'ڕیتمی ٤-٤-٤-٤ پێش دەستپێکردنی تەحەداکان بۆ هێورکردنەوەی مێشک.', toolKey: 'mind_breathing' },
  { id: 36, category: 'B', titleKu: 'پرۆتۆکۆڵی «ڕۆژی سەخت و ماندوو»', descKu: 'لە ڕۆژە زۆر قورسەکاندا ناوەستیت؛ تەنها ٣٠٪ی ئاسایی دەکەیت بۆ پاراستنی دیسیپلین.', toolKey: 'mind_tough_day' },
  { id: 37, category: 'B', titleKu: 'گۆڕینی لاوازی بۆ بەهێزترین چەک', descKu: 'ئەو شتانەی ڕقت لێیەتی یان تێیدا لاوازیت تۆماریان بکە و بیکە بە پرۆگرامی هەفتانەت.', toolKey: 'mind_weakness' },
  { id: 38, category: 'B', titleKu: 'دەفتەری ترس و ڕووبەڕووبوونەوە', descKu: 'نووسینی ترسەکانت و هەنگاوی یەکەم بۆ تێکشکاندنیان.', toolKey: 'mind_fear' },
  { id: 39, category: 'B', titleKu: 'گرێبەستی هەفتانەی خود', descKu: 'پەیماننامەی خۆت بنووسە و واژووی ئەلیکترۆنی لەسەر بکە بۆ ئەم ٧ ڕۆژە.', toolKey: 'mind_contract' },
  { id: 40, category: 'B', titleKu: 'پلەبەندیی جەنگاوەر (Discipline Ranks)', descKu: 'پێشکەوتنی پلەکانت لە سەربازی نوێوە تا جەنگاوەری نائاسایی بەپێی ڕاهێنان و زنجیرە.', toolKey: 'mind_ranks' },

  // Category C: Features 41-60 (Keto, Nutrition, Hydration & Recovery)
  { id: 41, category: 'C', titleKu: 'ژمێرەری ماکرۆی کیتۆ بەپێی تەمەن و ئامانج', descKu: 'کالۆری، چەوری، پڕۆتین و کاربی سافی گونجاو لەگەڵ تەمەن و دۆخی گۆگینزت.', toolKey: 'keto_macros' },
  { id: 42, category: 'C', titleKu: 'ئاگادارکەرەوەی توندی کاربی سافی', descKu: 'ڕێگری لە تێپەڕبوونی ٢٠–٢٥ گرام کارب بۆ پاراستنی سوتاندنی چەوری.', toolKey: 'keto_carb_alert' },
  { id: 43, category: 'C', titleKu: 'چاودێری پڕۆتینی بەرزی ماسولکە', descKu: 'دڵنیابوون لە وەرگرتنی ١.٦–٢.٢ گرام پڕۆتین بۆ هەر کیلۆیەک لە کاتی ڕاهێنانی قورسدا.', toolKey: 'keto_protein' },
  { id: 44, category: 'C', titleKu: 'بیرۆکەی ژەمە کیتۆ کوردییەکان', descKu: 'کەباب، گۆشتی بەرخ، تەڕەپیاز، ماست و خەیار و هێلکەی خۆماڵی بێ نان و شەکر.', toolKey: 'keto_kurdish_meals' },
  { id: 45, category: 'C', titleKu: 'ژمێرەری ڕۆژانی بێ شەکر', descKu: 'تۆمارکردنی هەموو ڕۆژە پاکەکانی دوور لە شەکر، شیرینی و خواردنەوەی گازی.', toolKey: 'keto_no_sugar' },
  { id: 46, category: 'C', titleKu: 'ژمێرەری ئاو و ئاگادارکەرەوەی سەعاتانە', descKu: 'ڕێژەی پێویستی ئاو بەپێی کێش و کاتەکانی ڕاهێنانی گۆگینز.', toolKey: 'keto_water' },
  { id: 47, category: 'C', titleKu: 'هاوسەنگی ئەلیکترۆلایت (خوێ، پۆتاسیۆم، مەگنیسیۆم)', descKu: 'پێوانی پێویستی ڕۆژانە بۆ ڕێگری لە بێهێزی و سەرئێشەی کیتۆ.', toolKey: 'keto_electrolytes' },
  { id: 48, category: 'C', titleKu: 'تایمەرەکانی ڕۆژوو (١٦:٨، ١٨:٦، ٢٠:٤، OMAD)', descKu: 'هەڵبژاردنی پەنجەرەی ڕۆژوو و چاودێری قۆناغەکانی ئۆتۆفاجی.', toolKey: 'keto_fasting' },
  { id: 49, category: 'C', titleKu: 'سووتەمەنی پێش ڕاهێنان بەپێی تەمەن', descKu: 'پێشنیاری قاوەی سادە، ئاو و خوێ یان MCT بەپێی تەمەن و ئاستی ڕاهێنان.', toolKey: 'keto_preworkout' },
  { id: 50, category: 'C', titleKu: 'ژەمی چاکبوونەوەی دوای وەرزش', descKu: 'تێکەڵەی پڕۆتینی پاک و چەوری تەندروست بۆ چاککردنەوەی ڕیشاڵە ماسولکەکان.', toolKey: 'keto_postworkout' },
  { id: 51, category: 'C', titleKu: 'پشکنینی کیتۆی پاک بەرامبەر کیتۆی ناپاک', descKu: 'جیاکردنەوەی زەیتی زەیتوون و گوشت لە ڕۆنی ڕووەکی و خواردنی پرۆسێسکراو.', toolKey: 'keto_clean_dirty' },
  { id: 52, category: 'C', titleKu: 'قەڵغانی پاراستن دژی «ژەمی فریودان»', descKu: 'پاراستنی پابەندبوون و نیشاندانی تێچووی گەڕانەوە بۆ کیتۆسیس پێش خواردنی کارب.', toolKey: 'keto_cheat_shield' },
  { id: 53, category: 'C', titleKu: 'لیستی فایبەر و سەوزە گەڵادارەکان', descKu: 'چاودێری سەوزە کەم-کاربەکان بۆ تەندروستیی گەدە و هەرسکردن.', toolKey: 'keto_fiber' },
  { id: 54, category: 'C', titleKu: 'ڕێنمایی کیتۆ لە ڕێستۆرانت و گەشتدا', descKu: 'چۆن لە چێشتخانەی کوردی و دەرەوە داوای خواردنی پاک بکەیت بێ برنج و نان.', toolKey: 'keto_restaurant' },
  { id: 55, category: 'C', titleKu: 'چاودێری جێگیریی خەو (٧–٨ کاتژمێر)', descKu: 'تۆمارکردنی کاتی خەوتن و هەستان بۆ بەرزکردنەوەی هۆرمۆنی گەشە.', toolKey: 'keto_sleep' },
  { id: 56, category: 'C', titleKu: 'ڕۆتینی کشان و مۆبیلیتی شەوانە', descKu: '١٠ خولەک کشانی کەمەر، ئەژنۆ و شان بۆ نەهێشتنی ڕەقبوون.', toolKey: 'keto_mobility' },
  { id: 57, category: 'C', titleKu: 'پشکنینی ماندووبوون (RPE) و لێدانی دڵ', descKu: 'هەڵسەنگاندنی بەیانیان بۆ زانینی ئەوەی جەستە ئامادەی ڕاهێنانی قورسە یان نا.', toolKey: 'keto_rpe' },
  { id: 58, category: 'C', titleKu: 'گەرمکردنی تایبەت بە تەمەن پێش دەستپێک', descKu: 'جووڵەی جوومگەکان و گەرمکردنی خوێن پێش کردنەوەی کامێرای ڕاهێنان.', toolKey: 'keto_warmup' },
  { id: 59, category: 'C', titleKu: 'چارەسەری خێرای کیتۆ-فلو و گرژبوون', descKu: 'پێشنیاری دەستبەجێی ئاو، مەگنیسیۆم و سۆدیۆم کاتێک قاچ گرژ دەبێت یان گێژ دەبیت.', toolKey: 'keto_flu_fixer' },
  { id: 60, category: 'C', titleKu: 'نمرەی هەفتانەی پابەندبوونی خۆراک (٪)', descKu: 'پێوانی پابەندبوونت بە کالۆری، کارب و پڕۆتین لە هەفتەکەدا.', toolKey: 'keto_adherence' },

  // Category D: Features 61-80 (Endurance, Conditioning & Progressive Challenges)
  { id: 61, category: 'D', titleKu: 'زیادبوونی قۆناغبەندیی قورسایی (Progressive Overload)', descKu: 'زیادکردنی هێواش و سەلامەتی دووبارەبوونەوەکان بەپێی تەمەن و ئاستی هەفتەی پێشوو.', toolKey: 'cond_overload' },
  { id: 62, category: 'D', titleKu: 'نەخشەی ٣٠ ڕۆژەی سەربازگەی گۆگینز', descKu: 'پلانی هەموو ٣٠ ڕۆژەکە بە وردەکاریی وەرزش، ڕاکردن و ئەرکی دەروونی.', toolKey: 'cond_30day' },
  { id: 63, category: 'D', titleKu: 'تەحەدای ١٠٠ شناو بە کامێرا (Push-up Ladder)', descKu: 'گەیشتن بە ١٠٠ شناو لە سێتی پچڕپچڕ یان بەردەوامدا بە پشتڕاستکردنەوەی کامێرا.', toolKey: 'cond_100_pushups' },
  { id: 64, category: 'D', titleKu: 'تەحەدای ١٠٠ سکوات بە کامێرا (Squat Ladder)', descKu: 'سوتاندنی چەوری و بەهێزکردنی قاچ بە ١٠٠ سکواتی گۆشە-تەواو.', toolKey: 'cond_100_squats' },
  { id: 65, category: 'D', titleKu: 'تۆمارکەری ڕاکردن و پیاسەکردن (دووری و خێرایی)', descKu: 'تۆمارکردنی کیلۆمەتر، خولەک و خێرایی هەر سەردانێکی ڕاکردن.', toolKey: 'cond_running' },
  { id: 66, category: 'D', titleKu: 'تەحەدای 4x4x48 بە قەبارەی تەمەن', descKu: 'بەرنامەی ناوداری گۆگینز کە بە سەلامەتی بەپێی تەمەنت ڕێکدەخرێت.', toolKey: 'cond_4x4x48' },
  { id: 67, category: 'D', titleKu: 'تایمەری EMOM (هەر خولەکێک سێتێک)', descKu: 'هەر لە سەرەتای خولەکدا جووڵە دیاریکراوەکە تەواو بکە و باقییەکەی پشوو بدە.', toolKey: 'cond_emom' },
  { id: 68, category: 'D', titleKu: 'تایمەری AMRAP (زۆرترین گەڕ)', descKu: 'زۆرترین گەڕ لە ناو ١٠ یان ١٥ خولەکدا بێ وەستان.', toolKey: 'cond_amrap' },
  { id: 69, category: 'D', titleKu: 'تایمەری Tabata (٢٠ چرکە کار / ١٠ چرکە پشوو)', descKu: '٨ گەڕی زۆر توند لە ماوەی ٤ خولەکدا بۆ هەناسەبڕێ و چەوری سووتاندن.', toolKey: 'cond_tabata' },
  { id: 70, category: 'D', titleKu: 'ڕاهێنانی پیرامید (١-٢-٣-٤-٥-٤-٣-٢-١)', descKu: 'سەرکەوتن و دابەزینی ژمارەی جووڵەکان بە بەردەوامی و بێ ساردبوونەوە.', toolKey: 'cond_pyramid' },
  { id: 71, category: 'D', titleKu: 'دروستکەری ڕاهێنانی قارەمانانەی Murph بەپێی تەمەن', descKu: 'دابەشکردنی ڕاکردن، شناو و سکوات بە شێوەی سەلامەت بۆ تەمەن و ئاستی تۆ.', toolKey: 'cond_murph' },
  { id: 72, category: 'D', titleKu: 'سووڕی پۆڵایین بۆ ناوەڕاستی جەستە (Core)', descKu: 'تێکەڵەی پلانک، سیت-ئەپ و شاخەوان بۆ بەهێزکردنی سک و پشت.', toolKey: 'cond_core' },
  { id: 73, category: 'D', titleKu: 'تایمەری هێزی دەست و گرتن (Dead-Hang / Hold)', descKu: 'پێوانی کاتی هەڵواسین و ڕاگرتنی جەستە لە کاتی فشاردا.', toolKey: 'cond_grip' },
  { id: 74, category: 'D', titleKu: 'تۆمارکردنی ڕاکردنی سەر پلیکانە و گرد', descKu: 'هەژمارکردنی گەڕەکانی هەڵگەڕان و سووتاندنی کالۆریی قاچ.', toolKey: 'cond_stairs' },
  { id: 75, category: 'D', titleKu: 'مەشقی هەناسەدانی تەنها لە لووتەوە', descKu: 'بەرزکردنەوەی توانای ئۆکسجینی جەستە لە کاتی ڕاکردن یان کاردیۆدا.', toolKey: 'cond_nasal' },
  { id: 76, category: 'D', titleKu: 'تاقیکردنەوەی ئاستی هەفتانە (Benchmark)', descKu: 'زۆرترین شناو و سکوات لە ٢ خولەکدا بۆ بینینی پێشکەوتنی ڕاستەقینە.', toolKey: 'cond_benchmark' },
  { id: 77, category: 'D', titleKu: 'دۆزینەوەی ژمارەی پێوانەیی نوێ (PR Detector)', descKu: 'هەر کاتێک ژمارەی پێشووت شکاند، دەستبەجێ تۆمار دەکرێت و ئاهەنگی بۆ دەگێڕدرێت.', toolKey: 'cond_pr' },
  { id: 78, category: 'D', titleKu: 'خشتەی هەفتەی پشوودان و پاراستنی جومگە (Deload)', descKu: 'ڕێکخستنی ئۆتۆماتیکیی هەفتەی کەم-فشار بەپێی تەمەنت بۆ ڕێگری لە پێکان.', toolKey: 'cond_deload' },
  { id: 79, category: 'D', titleKu: 'دروستکەری بەرنامەی ڕاهێنانی تایبەت', descKu: 'جووڵە کامێراییەکان تێکەڵ بکە و ڕۆتینێکی تایبەت بە خۆت پاشەکەوت بکە.', toolKey: 'cond_custom' },
  { id: 80, category: 'D', titleKu: 'کۆتاییهێنانی «تەنها یەک جووڵەی تر» (Finisher)', descKu: 'لە کۆتایی هەر ڕاهێنانێکدا سێتی کۆتایی ئەنجام بدە بۆ شکاندنی سنوور.', toolKey: 'cond_finisher' },

  // Category E: Features 81-100 (Body Transformation, Analytics & Accountability)
  { id: 81, category: 'E', titleKu: 'وێنەی ناچاریی تەواوی جەستەی ڕۆژی یەکەم', descKu: 'پێش دەستپێکی بەرنامە، وێنەی سەرەتا دەگیرێت و لە شوێنی تایبەتی هەژمارەکەت هەڵدەگیرێت.', toolKey: 'trans_baseline_photo' },
  { id: 82, category: 'E', titleKu: 'وێنەی پێشکەوتن بە ڕێنیشاندەری گۆشەی جەستە', descKu: 'وێنەی نوێ بگرە بە هێڵی یارمەتیدەری پێوانە بۆ بەراوردێکی دادپەروەرانە.', toolKey: 'trans_progress_photo' },
  { id: 83, category: 'E', titleKu: 'سلایدەری بەراوردکردنی پێش و پاش (Before & After)', descKu: 'ڕاکێشانی سلایدەر بەسەر وێنەی ڕۆژی یەکەم و ئەمڕۆدا بۆ بینینی گۆڕانکارییەکان.', toolKey: 'trans_slider' },
  { id: 84, category: 'E', titleKu: 'گەلەریی تایبەت و پارێزراوی گۆڕانکارییەکان', descKu: 'هەموو وێنەکانت بە تەنها بۆ خۆت بە ڕێزبەندیی ڕۆژ و کێش نمایش دەکرێن.', toolKey: 'trans_gallery' },
  { id: 85, category: 'E', titleKu: 'گرافی پێوانەی کێش، کەمەر، سنگ و قۆڵ', descKu: 'تۆمارکردن و بەراوردکردنی پێوانە سانتیمەترییەکانی جەستە بەدرێژایی کات.', toolKey: 'trans_measurements' },
  { id: 86, category: 'E', titleKu: 'ڕێنمایی بینراوی ڕێژەی چەوریی جەستە', descKu: 'هەڵسەنگاندنی نزیکراوەی ڕێژەی چەوری بەپێی پێوانەی کەمەر و کێش و تەمەن.', toolKey: 'trans_body_fat' },
  { id: 87, category: 'E', titleKu: 'داشبۆردی کۆی دووبارەبوونەوە پەسەندکراوەکان', descKu: 'ژمارەی تەواوی ئەو جووڵانەی لە ڕۆژی یەکەمەوە بە کامێرا و فۆرمی پاک ئەنجامتداون.', toolKey: 'trans_lifetime_reps' },
  { id: 88, category: 'E', titleKu: 'کۆی کاتژمێری ڕاهێنان و کیلۆمەتری بڕدراو', descKu: 'کۆکردنەوەی تەواوی کات و دووریی ڕاکردنەکانت لە داشبۆردێکی ڕووندا.', toolKey: 'trans_hours_distance' },
  { id: 89, category: 'E', titleKu: 'نەخشەی گەرمیی پابەندبوونی مانگانە (Heatmap)', descKu: 'نیشاندانی هەموو ڕۆژەکانی مانگ بە ڕەنگ: ڕۆژی پۆڵایین، ڕۆژی کەم، یان پچڕان.', toolKey: 'trans_heatmap' },
  { id: 90, category: 'E', titleKu: 'ڕاپۆڕتی کوردیی هەفتانە و مانگانە', descKu: 'کورتەی پێشکەوتنت بە زمانی کوردی ئامادەیە بۆ چاپکردن و خوێندنەوە.', toolKey: 'trans_report' },
  { id: 91, category: 'E', titleKu: 'بەراوردکردن لەگەڵ ئامانجی ٣٠/٦٠/٩٠ ڕۆژیی تەمەن', descKu: 'بینینی شوێنی خۆت لە قۆناغەکانی ٣٠، ٦٠ و ٩٠ ڕۆژەدا بەپێی تەمەنت.', toolKey: 'trans_benchmarks' },
  { id: 92, category: 'E', titleKu: 'یاسای پاراستن و تایبەتمەندیی تەواوی وێنەکان', descKu: 'هەموو وێنەکانی جەستەت تەنها خۆت دەتوانیت بیبینیت؛ تەنانەت ئەدمینیش نایبینێت.', toolKey: 'trans_privacy' },
  { id: 93, category: 'E', titleKu: 'دروستکردنی کارتی پێش و پاش (ئارەزوومەندانە)', descKu: 'تەنها بە بڕیاری خۆت کارتی دەسکەوتەکان دروست بکە یان داونلۆدی بکە.', toolKey: 'trans_export_card' },
  { id: 94, category: 'E', titleKu: 'ژمێرەری ٧ ڕۆژی تاقیکردنەوەی خۆڕایی', descKu: 'ئاگاداری ڕوون لە چەند ڕۆژت ماوە لە تاقیکردنەوە خۆڕاییەکەتدا.', toolKey: 'trans_trial_banner' },
  { id: 95, category: 'E', titleKu: 'پەڕەی بەشداریکردنی VIP بە کۆدی داشکاندن', descKu: 'پاکێج هەڵبژێرە و کۆدی داشکاندنەکەت داخڵ بکە پێش ناردنی پارە.', toolKey: 'trans_checkout' },
  { id: 96, category: 'E', titleKu: 'لێکدانەوەی ڕاستەوخۆی داشکاندن پێش پێدانی پارە', descKu: 'نرخی بنەڕەت، بڕی داشکاندن و نرخی کۆتایی بە ڕوونی دەبینیت.', toolKey: 'trans_price_breakdown' },
  { id: 97, category: 'E', titleKu: 'پشکنینی کات و سنووری بەکارهێنانی کۆدەکان', descKu: 'پشتڕاستکردنەوەی ئەوەی کۆدەکە بەسەرنەچووە و بەکارهێنانی تەواو نەبووە.', toolKey: 'trans_code_validation' },
  { id: 98, category: 'E', titleKu: 'شیکاریی ئەدمین بۆ کۆدەکانی داشکاندن', descKu: 'لە پانێڵی ئەدمینەوە کۆدی نوێ دروست بکە و ژمارەی بەکارهێنانەکان ببینە.', toolKey: 'trans_admin_discounts' },
  { id: 99, category: 'E', titleKu: 'ئاگادارکردنەوەی زیرەک بۆ ڕێگری لە ساردبوونەوە', descKu: 'ئاگادارکردنەوە لە کاتی نزیکبوونەوەی کۆتایی ڕۆژ بۆ پاراستنی زنجیرە.', toolKey: 'trans_nudge' },
  { id: 100, category: 'E', titleKu: 'پاشەکەوتی ئۆفلاین بۆ ڕاهێنانەکان و لیستەکان', descKu: 'هەموو پلان، ڕاهێنان و تۆمارەکانت لەسەر ئامێرەکەت دەپارێزرێن تەنانەت بێ ئینتەرنێت.', toolKey: 'trans_offline_cache' },
];
