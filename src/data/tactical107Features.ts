import { Feature107Item, TacticalSectionId } from '../types/tactical';

export interface TacticalSectionMeta {
  id: TacticalSectionId;
  titleKu: string;
  subtitleKu: string;
  rangeLabelKu: string;
}

export const TACTICAL_SECTIONS: TacticalSectionMeta[] = [
  {
    id: 'map_telemetry',
    titleKu: 'نەخشەی ٢D و تەلیمێتری',
    subtitleKu: 'هەوراز و لێژی، گەرمی هەوڵ، خاڵی شکاندن، بایۆمیکانیک و کەشوهەوا',
    rangeLabelKu: '١–٨ · ٩٧ · ١٠٦ · ١٠٧',
  },
  {
    id: 'resilience',
    titleKu: 'بەرگەگرتن و جەستە',
    subtitleKu: '4x4x48، یاسای ٤٠٪، کامێرای سکوات و بارفیکس، سزای وەستان، ئاوی سارد',
    rangeLabelKu: '٩–٢٧',
  },
  {
    id: 'mind_warfare',
    titleKu: 'شەڕی مێشک و دەروون',
    subtitleKu: 'کۆکی جار، لەناوبەری بیانوو، زنجیرەی نەپچڕاو، دۆخی گورگی تەنها',
    rangeLabelKu: '٢٨–٥٢',
  },
  {
    id: 'routine_planner',
    titleKu: 'پلان، کات و ڕۆتین',
    subtitleKu: 'بلۆکی ١٥ خولەکی، دزەکردنی کات، ڕۆژژمێری بێ-سفر، پێوانە و خەو',
    rangeLabelKu: '٥٣–٧٢',
  },
  {
    id: 'community_tech',
    titleKu: 'AI، کۆمەڵگا و تەکنەلۆژیا',
    subtitleKu: 'ڕاهێنەری سەربازیی Gemini، کاتژمێری زیرەک، ١٠٠ ڕۆژ و ئۆفلاین',
    rangeLabelKu: '٧٣–١٠٥',
  },
];

export const TACTICAL_107_FEATURES: Feature107Item[] = [
  // Section 1: Tactical 2D Run Map & Deep Telemetry (1–8)
  { id: 1, section: 'map_telemetry', titleKu: 'پرۆفایلی بەرزی و لێژی (Elevation & VAM)', descKu: 'ڕێژەی لێژیی ڕێگا (%) بە سوور بۆ هەوراز و شین بۆ لێژی لەگەڵ VAM (م/کاتژمێر).', badgeKu: 'نەخشە', toolKey: 'map_elevation' },
  { id: 2, section: 'map_telemetry', titleKu: 'نەخشەی گەرمیی هەوڵ و خێرایی', descKu: 'ڕەنگکردنی ڕێڕەوی ڕاکردن بەپێی لێدانی دڵ و خێرایی بۆ بینینی خاڵە سەختەکان.', badgeKu: 'تەلیمێتری', toolKey: 'map_heatmap' },
  { id: 3, section: 'map_telemetry', titleKu: 'خاڵی بردنەوەی دەروونی (Breaking Point)', descKu: 'نیشانەکردنی خاڵێک کە لێدانی دڵ لە لوتکەیە و خێرایی دادەبەزێت بەڵام بەردەوام دەبیت.', badgeKu: 'سەرکەوتن', toolKey: 'map_breaking_point' },
  { id: 4, section: 'map_telemetry', titleKu: 'بایۆمیکانیکی هەنگاو (Stride & Cadence)', descKu: 'درێژیی هەنگاو، هەنگاو لە خولەکدا، کاتی بەرکەوتن بە زەوی و هاوسەنگی چەپ/ڕاست.', badgeKu: 'بایۆمیکانیک', toolKey: 'map_biomechanics' },
  { id: 5, section: 'map_telemetry', titleKu: 'دۆخی نەخشەی کوێر (Blind Map)', descKu: 'شاردنەوەی دووری و کات و خێرایی؛ تەنها ئاراستەی ڕێگاکە نیشان دەدرێت.', badgeKu: 'بێ بیانوو', toolKey: 'map_blind' },
  { id: 6, section: 'map_telemetry', titleKu: 'پێشبڕکێکاری تارمایی (Ghost Pacer)', descKu: 'خاڵێکی جووڵاو لەسەر نەخشە کە باشترین کاتی پێشووت یان ئاستێکی بەرز نیشان دەدات.', badgeKu: 'ڕکابەر', toolKey: 'map_ghost' },
  { id: 7, section: 'map_telemetry', titleKu: 'کەشوهەوا و لەدەستدانی خوێ و ئاو', descKu: 'پلەی گەرمی، شێ، خێرایی و ئاراستەی با لەگەڵ خەمڵاندنی ئاو و سۆدیۆم.', badgeKu: 'کەشوهەوا', toolKey: 'map_weather' },
  { id: 8, section: 'map_telemetry', titleKu: 'نیشانەکردنی مەترسی و بەربەستەکان', descKu: 'دیاریکردنی شوێنی تاریک، قەرەباڵغیی هاتوچۆ و ڕێگای سەخت لەسەر نەخشە.', badgeKu: 'سەلامەتی', toolKey: 'map_hazards' },

  // Section 2: Running & Physical Resilience (9–27)
  { id: 9, section: 'resilience', titleKu: 'تەحەدای 4x4x48', descKu: 'تۆمارکەر و تایمەری ٤ میل هەر ٤ کاتژمێر جارێک بۆ ٤٨ کاتژمێر لەگەڵ ئاگادارکردنەوە.', badgeKu: '١٢ قۆناغ', toolKey: 'res_4x4x48' },
  { id: 10, section: 'resilience', titleKu: 'پێوانەی یاسای ٤٠٪', descKu: 'نیشاندەری زیندوو کە بیرت دەخاتەوە لە کاتی ماندووبووندا تەنها ٤٠٪ی توانات بەکارهاتووە.', badgeKu: 'وزەی شاراوە', toolKey: 'res_rule40' },
  { id: 11, section: 'resilience', titleKu: 'ڕاکردنی دووریی نەزانراو', descKu: 'دەستپێکردن بەبێ زانینی کۆتایی؛ سیستەم لە ناوەڕاستدا دوورییەکە (٥–٢٠ کم) دیاری دەکات.', badgeKu: 'نادیار', toolKey: 'res_unknown_dist' },
  { id: 12, section: 'resilience', titleKu: 'تایمەری سزای وەستان (+٢ کم)', descKu: 'زیادکردنی خۆکاری +٢ کم بۆ ئامانجەکە ئەگەر لە دەرەوەی کاتی پشوو بوەستیت.', badgeKu: 'سزا', toolKey: 'res_stop_penalty' },
  { id: 13, section: 'resilience', titleKu: 'دۆخی گەڕانەوە بە پێ (No-Ride Back)', descKu: 'تۆمارکردنی دووری چوون و پابەندکردن بە گەڕانەوە بە ڕاکردن یان پیادە نەک ئۆتۆمبێل.', badgeKu: 'بێ سەرکەوتن', toolKey: 'res_no_ride_back' },
  { id: 14, section: 'resilience', titleKu: 'پاداشتیی ٢ هێندە بۆ کەشوهەوای سەخت', descKu: 'خاڵی ٢x بۆ مەشقکردن لە باران، بەفر، گەرمای ٤٥°+ یان سەرمای ژێر سفر.', badgeKu: '2x پاداشت', toolKey: 'res_bad_weather' },
  { id: 15, section: 'resilience', titleKu: 'یانەی کاتژمێر ٤:٠٠ی بەیانی', descKu: 'مەدالیای تایبەت تەنها بۆ ئەو مەشقانەی پێش کاتژمێر ٥:٠٠ی بەیانی تەواو دەکرێن.', badgeKu: 'بەرەبەیان', toolKey: 'res_4am_club' },
  { id: 16, section: 'resilience', titleKu: 'ئیلەکی قورسایی و کۆڵەپشت (Ruck)', descKu: 'ژماردنی ماندووبوون و کالۆری بە هەژمارکردنی کێشی کۆڵەپشت یان ئیلەکی قورسایی.', badgeKu: 'قورسایی', toolKey: 'res_ruck' },
  { id: 17, section: 'resilience', titleKu: 'دۆخی مێشکی خاو (Raw Mind)', descKu: 'بێدەنگکردنی مۆسیقا و پۆدکاست لە ئەپدا بۆ سەرنجدان تەنها لە هەناسە و دەنگی ناوەوە.', badgeKu: 'بێ مۆسیقا', toolKey: 'res_raw_mind' },
  { id: 18, section: 'resilience', titleKu: 'ژمێرەری بارفیکس و شناو (کامێرا و دەستی)', descKu: 'ژماردنی تەنها جووڵە تەواوەکان بە کامێرای جومگەکان یان تۆمارکردنی تاقیکاری.', badgeKu: 'جووڵەی پاک', toolKey: 'res_camera_reps' },
  { id: 19, section: 'resilience', titleKu: 'تەحەدای ١,٠٠٠ بارفیکس', descKu: 'تۆمارکردنی سێتەکان و پشووەکان تا گەیشتن بە ١,٠٠٠ بارفیکس.', badgeKu: '١٠٠٠ بارفیکس', toolKey: 'res_1000_pullups' },
  { id: 20, section: 'resilience', titleKu: 'هەستەوەری قووڵایی سکوات', descKu: 'ڕەتکردنەوەی نیوە-سکوات بە ئاگادارکردنەوەی دەنگی و تۆنی هۆشداری.', badgeKu: 'قووڵایی', toolKey: 'res_squat_sensor' },
  { id: 21, section: 'resilience', titleKu: 'تۆمارکەری سێتی شکست (Failure Sets)', descKu: 'تۆمارکردنی ئەو سێتانەی ماسولکە تێیدا دەگاتە دوا خاڵ و هیچ جووڵەیەکی تر ناتوانرێت.', badgeKu: 'دوا سنوور', toolKey: 'res_failure_set' },
  { id: 22, section: 'resilience', titleKu: 'تایمەری پشووی کورت (Micro-Rest)', descKu: 'کەمکردنەوەی پشووی نێوان سێتەکان هەفتە دوای هەفتە بۆ ئاستی سەربازی.', badgeKu: 'کەمپشوو', toolKey: 'res_micro_rest' },
  { id: 23, section: 'resilience', titleKu: 'جەنگی دوای کار و خوێندن', descKu: 'ڕاهێنانێکی توند کە بە تایبەت بۆ کاتی ماندوویەتی دوای دەوام و خوێندن دانراوە.', badgeKu: 'دوای ماندوویی', toolKey: 'res_after_work' },
  { id: 24, section: 'resilience', titleKu: 'هاوشێوەکردنی هەفتەی دۆزەخی ٥ ڕۆژە', descKu: 'خشتەیەکی ٥ ڕۆژەی توند بە سنووری خەو و ڕێنمایی پاراستنی تەندروستی.', badgeKu: '٥ ڕۆژ', toolKey: 'res_buds_week' },
  { id: 25, section: 'resilience', titleKu: 'VO2 Max و ڕاگرتنی هەناسە', descKu: 'ڕاهێنانی ڕاگرتنی هەناسە و کۆنترۆڵکردنی لێدانی دڵ لە ژێر فشاردا.', badgeKu: 'هەناسە', toolKey: 'res_vo2_breath' },
  { id: 26, section: 'resilience', titleKu: 'پلیکانە بۆ دۆزەخ (Stairway)', descKu: 'تۆمارکردنی ژمارەی قات و پلیکانە سەرکەوتووەکان لە هەر دانیشتنێکدا.', badgeKu: 'سەرکەوتن', toolKey: 'res_stairs' },
  { id: 27, section: 'resilience', titleKu: 'تایمەری ئاوی سارد و حەوزی سەهۆڵ', descKu: 'پێوانی کاتی مانەوە لە ئاوی سارد بەستراو بە تێبینیی لێدانی دڵ و چاکبوونەوە.', badgeKu: 'ساردی', toolKey: 'res_cold_ice' },

  // Section 3: Mental Fortitude & Mind Warfare (28–52)
  { id: 28, section: 'mind_warfare', titleKu: 'کۆکی جار (Cookie Jar)', descKu: 'گەنجینەی سەرکەوتنە سەختەکانت بۆ کاتێک ورەت دادەبەزێت.', badgeKu: 'یادەوەری', toolKey: 'mind_cookie_jar' },
  { id: 29, section: 'mind_warfare', titleKu: 'ئاوێنەی لێپرسینەوە', descKu: 'تۆماری ڕاستگۆیانە بۆ ڕووبەڕووبوونەوەی تەمبەڵی، ترس و دواخستن.', badgeKu: 'ڕاستگۆیی', toolKey: 'mind_mirror' },
  { id: 30, section: 'mind_warfare', titleKu: 'ئاگادارکردنەوەی ڕاستیی تاڵ', descKu: 'پەیامی ڕاستەوخۆی بێ فێڵ: هیچ کەس نایەت ڕزگارت بکات.', badgeKu: 'ئاگاداری', toolKey: 'mind_brutal_truth' },
  { id: 31, section: 'mind_warfare', titleKu: 'تۆمارکەری بردنەوەی ڕۆحەکان', descKu: 'تۆمارکردنی ئەو ساتانەی بە هەوڵی زیادە گومانەکان و ڕکابەرەکانت دەبەزێنیت.', badgeKu: 'سەرکەوتن', toolKey: 'mind_taking_souls' },
  { id: 32, section: 'mind_warfare', titleKu: 'هەڵبژێرەری پۆڵایینکردنی مێشک', descKu: 'هەڵبژاردنی ڕۆژانە لە نێوان بژاردەی ئاسان و بژاردەی قورسدا.', badgeKu: 'هەڵبژاردن', toolKey: 'mind_callous' },
  { id: 33, section: 'mind_warfare', titleKu: 'لەناوبەری بیانوو (Excuse Eliminator)', descKu: 'پشکنینی ناچاری کاتێک بە هۆی کەشوهەوا یان ماندوویی دەتەوێت وازبهێنیت.', badgeKu: 'بەرگری', toolKey: 'mind_excuse_eliminator' },
  { id: 34, section: 'mind_warfare', titleKu: 'گەنجینەی دەنگی خۆقسەکردن', descKu: 'تۆمارکردن و لێدانەوەی دەنگی خۆت لە کاتی بەرزیی ورەدا بۆ ساتە لاوازەکان.', badgeKu: 'دەنگ', toolKey: 'mind_audio_vault' },
  { id: 35, section: 'mind_warfare', titleKu: 'زنجیرەی نەپچڕاو (بێ مۆڵەت)', descKu: 'هەر لەدەستدانێکی ئەرکی سەرەکی ژمارەکە دەگەڕێنێتەوە بۆ سفر.', badgeKu: 'توند', toolKey: 'mind_unbroken_streak' },
  { id: 36, section: 'mind_warfare', titleKu: 'کارێکی ناخۆشی ڕۆژانە', descKu: 'دیاریکردن و تەواوکردنی کارێک کە ڕقت لێیەتی بەڵام سوودی بۆت هەیە.', badgeKu: 'ڕۆژانە', toolKey: 'mind_hate_task' },
  { id: 37, section: 'mind_warfare', titleKu: 'گرافی ئازار بۆ گەشە', descKu: 'بەراوردکردنی ڕۆژە پڕ ئازارە دەروونییەکان لەگەڵ گەشە و بەرهەمداری مانگانە.', badgeKu: 'گراف', toolKey: 'mind_pain_growth' },
  { id: 38, section: 'mind_warfare', titleKu: 'دۆخی ڕەهبەنی (Monk Mode Lock)', descKu: 'خشتەی قوفڵکردنی سەرقاڵی و سۆشیاڵ میدیا بۆ بلوۆکە قووڵەکان.', badgeKu: 'قوفڵ', toolKey: 'mind_monk_mode' },
  { id: 39, section: 'mind_warfare', titleKu: 'پشکنینی ٥ پرسیاری شەوانە', descKu: 'پێنج پرسیاری وردی کۆتایی ڕۆژ لەسەر هەوڵی تەواو و کەموکوڕییەکان.', badgeKu: 'شەوانە', toolKey: 'mind_nightly_audit' },
  { id: 40, section: 'mind_warfare', titleKu: 'دۆخی بەردەوامی توند (Stay Hard)', descKu: 'ڕووکارێکی تاریکی سادە و پوخت کە تەنها گرنگی بە پابەندبوونە سەختەکان دەدات.', badgeKu: 'ڕووکار', toolKey: 'mind_stay_hard' },
  { id: 41, section: 'mind_warfare', titleKu: 'تۆماری ڕووبەڕووبوونەوەی ترس', descKu: 'نووسینی ترسەکان لەگەڵ پلانی هەنگاو بە هەنگاو بۆ شکاندنیان.', badgeKu: 'بوێری', toolKey: 'mind_fear_log' },
  { id: 42, section: 'mind_warfare', titleKu: 'ڕاهێنان لە کاتی ڕۆژوودا', descKu: 'تۆمارکردنی ئەو مەشقانەی بە گەدەی بەتاڵ یان لە کاتی ڕۆژووی پچڕپچڕ دەکرێن.', badgeKu: 'ڕۆژوو', toolKey: 'mind_fasted' },
  { id: 43, section: 'mind_warfare', titleKu: 'بیرخەرەوەی تەمەن (Memento Mori)', descKu: 'تێڕوانینی کات و تەمەنی ماوە بۆ بوون بەو کەسەی ئامانجتە.', badgeKu: 'کات', toolKey: 'mind_memento_mori' },
  { id: 44, section: 'mind_warfare', titleKu: 'گۆڕانی هەست پێش و پاش وەرزش', descKu: 'بەراوردی بێزاریی پێش ڕاهێنان لەگەڵ شانازی و ڕوونیی مێشک لە دوای مەشق.', badgeKu: 'دەروون', toolKey: 'mind_emotion_shift' },
  { id: 45, section: 'mind_warfare', titleKu: 'تەحەدای بێ گلەیی (سزای ٥٠ شناو)', descKu: 'هەر گلەییەک تۆمار بکرێت ڕاستەوخۆ ئەرکی سزای جەستەیی زیاد دەکات.', badgeKu: 'سزا', toolKey: 'mind_zero_complaint' },
  { id: 46, section: 'mind_warfare', titleKu: 'دۆخی گورگی تەنها (Lone Wolf)', descKu: 'شاردنەوەی هەموو بەراورد و خشتە کۆمەڵایەتییەکان بۆ تەرکیزی تەواو لەسەر خۆت.', badgeKu: 'تەنها', toolKey: 'mind_lone_wolf' },
  { id: 47, section: 'mind_warfare', titleKu: 'تایمەری تەرکیزی قووڵی ٩٠ خولەک', descKu: '٩٠ خولەک کاری بێ پچڕان بەبێ سەرقاڵبوون.', badgeKu: '٩٠ خولەک', toolKey: 'mind_deep_focus' },
  { id: 48, section: 'mind_warfare', titleKu: 'تۆماری شکست و وانەکان (Failure Resume)', descKu: 'تۆمارکردنی شکستەکان لەگەڵ وانەی کرداریی وەرگیراو لە هەریەکەیان.', badgeKu: 'فێربوون', toolKey: 'mind_failure_resume' },
  { id: 49, section: 'mind_warfare', titleKu: 'ئاگادارکردنەوەی دژی ئاسوودەیی', descKu: 'ئاگادارکردنەوە ئەگەر ٣ ڕۆژ لەسەریەک هەمان ڕۆتینی ئاسوودە دووبارە بکەیتەوە.', badgeKu: 'هۆشداری', toolKey: 'mind_anti_comfort' },
  { id: 50, section: 'mind_warfare', titleKu: 'نمرەی ئیرادە (Willpower 0-100)', descKu: 'نمرەی ڕۆژانەی ٠–١٠٠ بەپێی تەواوکردنی ئەرکە سەختەکان و خۆڕاگرتن.', badgeKu: 'نمرە', toolKey: 'mind_willpower' },
  { id: 51, section: 'mind_warfare', titleKu: 'نامە بۆ خودی داهاتوو', descKu: 'نووسینی نامەیەکی قوفڵکراو کە دوای ٦ مانگ یان ١ ساڵ دەکرێتەوە.', badgeKu: 'قوفڵکراو', toolKey: 'mind_future_letter' },
  { id: 52, section: 'mind_warfare', titleKu: 'ڕاهێنانی ژووری هۆتێل و گەشت', descKu: 'ڕاهێنانی تەحەدای بێ ئامێر کە بۆ شوێنی بچووک لە کاتی گەشتدا دیزاین کراون.', badgeKu: 'گەشت', toolKey: 'mind_hotel_workout' },

  // Section 4: Planning, Time & Disciplined Routine (53–72)
  { id: 53, section: 'routine_planner', titleKu: 'خشتەی بلۆکی ١٥ و ٣٠ خولەکی', descKu: 'دابەشکردنی تەواوی ڕۆژ بۆ بلۆکە کاتییە وردەکان بە چاودێریی جێبەجێکردن.', badgeKu: 'کات', toolKey: 'plan_blocks' },
  { id: 54, section: 'routine_planner', titleKu: 'دۆزەرەوەی بەفیڕۆچوونی کات', descKu: 'گۆڕینی کاتە بەفیڕۆچووەکان بۆ هاوتای کیلۆمەتر ڕاکردن و هەوڵی لەدەستچوو.', badgeKu: 'پێوەر', toolKey: 'plan_time_leak' },
  { id: 55, section: 'routine_planner', titleKu: 'دەستپێکی ٥ چرکەیی (5-Second Launch)', descKu: 'ژمێرەری پێچەوانەی ٥ بۆ ١ بە دەنگی هۆشداردەر ئەگەر نەجووڵێیت.', badgeKu: '٥ چرکە', toolKey: 'plan_5sec' },
  { id: 56, section: 'routine_planner', titleKu: 'تەحەدای ئەلارمی بەیانی', descKu: 'ناچارکردن بە پشکنینی بەیانی یان وێنەی ئامادەبوون پێش کوژاندنەوەی ئەلارم.', badgeKu: 'بەیانی', toolKey: 'plan_morning_alarm' },
  { id: 57, section: 'routine_planner', titleKu: 'دابەشکردنی ئامانجی مەحاڵ', descKu: 'دابەشکردنی ئامانجە گەورەکان (وەک ١٠٠ میل) بۆ قۆناغە خۆکارەکانی ڕۆژانە.', badgeKu: 'ئامانج', toolKey: 'plan_impossible_goal' },
  { id: 58, section: 'routine_planner', titleKu: 'ڕێکوپێکیی خەو و چاکبوونەوە', descKu: 'چاودێریی جێگیریی کاتی خەوتن و هەستان لەگەڵ ماوەی خەو.', badgeKu: 'خەو', toolKey: 'plan_sleep' },
  { id: 59, section: 'routine_planner', titleKu: 'خواردن وەک سووتەمەنی نەک چێژ', descKu: 'تۆمارکردنی ژەم و نیشانەکردنی خۆکاری شەکری زیادە و خواردنی ناپاک.', badgeKu: 'سووتەمەنی', toolKey: 'plan_fuel' },
  { id: 60, section: 'routine_planner', titleKu: 'ئاو و ئەلیکترۆلایتی بەپێی ئارەقە', descKu: 'حیسابکردنی پێداویستیی شلەمەنی و خوێ بەپێی قورسایی مەشقەکە.', badgeKu: 'شلەمەنی', toolKey: 'plan_hydration' },
  { id: 61, section: 'routine_planner', titleKu: 'تۆمارکەری خوێندنەوە و فێربوون', descKu: 'چاودێریی خوێندنەوەی ڕۆژانە لە پاڵ مەشقی جەستەییدا.', badgeKu: 'مێشک', toolKey: 'plan_reading' },
  { id: 62, section: 'routine_planner', titleKu: 'ڕۆژژمێری بێ-سفر (No-Zero Days)', descKu: 'ڕۆژژمێر کە ڕۆژە سەرکەوتووەکان لە ڕۆژە تەمبەڵەکان جیا دەکاتەوە.', badgeKu: 'ڕۆژژمێر', toolKey: 'plan_no_zero' },
  { id: 63, section: 'routine_planner', titleKu: 'بزوێنەری خولی ٣ مانگە (Periodization)', descKu: 'ڕێکخستنی بلۆکی ١٢ هەفتەیی پێشکەوتن بۆ هاوسەنگیی فشار و پاراستن لە پێکان.', badgeKu: '١٢ هەفتە', toolKey: 'plan_periodization' },
  { id: 64, section: 'routine_planner', titleKu: 'مۆبیلیتی و کشانی ناچاری', descKu: 'تەواوکردنی ناچاری کشانی دوای مەشقی قورس.', badgeKu: 'پاراستن', toolKey: 'plan_mobility' },
  { id: 65, section: 'routine_planner', titleKu: 'پشکنینی ئازار دژی پێکان', descKu: 'پشکنینی ڕێنماییکراو بۆ جیاکردنەوەی ماندووبوونی ئاسایی ماسولکە لە نیشانەی پێکان.', badgeKu: 'تەندروستی', toolKey: 'plan_pain_injury' },
  { id: 66, section: 'routine_planner', titleKu: 'گرافی کێش و ڕێژەی چەوری', descKu: 'شوێنپێهەڵگرتنی کێش، چەوریی جەستە و تێبینیی هەفتانە.', badgeKu: 'گراف', toolKey: 'plan_weight_fat' },
  { id: 67, section: 'routine_planner', titleKu: 'پشکنینی ئامادەباشی شەوی پێشوو', descKu: 'پشکنینی پێش خەوتن بۆ جل، پێڵاو، ئاو و پلانی بەیانی.', badgeKu: 'ئامادەیی', toolKey: 'plan_readiness' },
  { id: 68, section: 'routine_planner', titleKu: 'سیستەمی پاداشتی تاکتیکی', descKu: 'کردنەوەی قۆناغ و پلەی سەختتر لەبری پاداشتی شیرینی و خواردنی زیادە.', badgeKu: 'پاداشت', toolKey: 'plan_tactical_reward' },
  { id: 69, section: 'routine_planner', titleKu: 'بەراوردکردنی ٦ مانگە', descKu: 'بەراوردی دووری، پابەندبوون و پێوەرەکانی ئێستا بەرامبەر ٦ مانگ لەمەوبەر.', badgeKu: 'بەراورد', toolKey: 'plan_6months' },
  { id: 70, section: 'routine_planner', titleKu: 'تۆماری بێ-شەکر و کەم-کافایین', descKu: 'ژماردنی ڕۆژانی دوور لە شەکری زیادکراو و کافایینی زۆر.', badgeKu: 'پاکژیی لەش', toolKey: 'plan_zero_sugar' },
  { id: 71, section: 'routine_planner', titleKu: 'پرۆتۆکۆڵی کەمترین ئاستی فریاگوزاری', descKu: 'کەمترین ئەرکی ناچاری لە کاتی نەخۆشی یان بارودۆخی نائاسایی بۆ پاراستنی بەردەوامی.', badgeKu: 'فریاگوزاری', toolKey: 'plan_emergency_min' },
  { id: 72, section: 'routine_planner', titleKu: 'پوختەی ساڵانەی جەنگاوەر', descKu: 'کورتەی کۆتایی ساڵ لە کۆی کیلۆمەتر، کاتژمێرەکانی خۆڕاگری و دەستکەوتەکان.', badgeKu: 'ساڵانە', toolKey: 'plan_annual_wrapped' },

  // Section 5: Community, Competition & Smart Tech (73–107)
  { id: 73, section: 'community_tech', titleKu: 'هاوبەشی لێپرسینەوە (Partner)', descKu: 'بەستنەوە لەگەڵ هاوبەشێک کە لەدەستدانی مەشق ئاگادارکردنەوە و کەمکردنەوەی خاڵ دەنێرێت.', badgeKu: 'هاوبەش', toolKey: 'tech_partner' },
  { id: 74, section: 'community_tech', titleKu: 'خولی دەرکردنی ١٠٪ی خوارەوە', descKu: 'خولی هەفتانە/مانگانە کە کەمترین ١٠٪ی هەوڵەکان دەردەکات.', badgeKu: 'پێشبڕکێ', toolKey: 'tech_elimination' },
  { id: 75, section: 'community_tech', titleKu: 'تەحەدای دووریی تیپی ٥ کەسی', descKu: 'ئامانجی هاوبەشی ٥ کەس (بۆ نموونە ٥٠٠ کم لە هەفتەیەکدا).', badgeKu: 'تیپ', toolKey: 'tech_team_5' },
  { id: 76, section: 'community_tech', titleKu: 'ڕکابەری نەخشەی ڕاستەوخۆ (Live Duel)', descKu: 'پیشاندانی هەردوو ڕکابەر لەسەر هەمان نەخشە لە کاتی ڕاکردندا.', badgeKu: 'ڕووبەڕوو', toolKey: 'tech_live_duel' },
  { id: 77, section: 'community_tech', titleKu: 'خشتەی ڕیزبەندی بەپێی هەوڵ', descKu: 'ڕیزبەندکردن بەپێی ڕێژەی هەوڵ و دڵنیاکردنەوە نەک تەنها خێرایی.', badgeKu: 'ڕیزبەندی', toolKey: 'tech_effort_board' },
  { id: 78, section: 'community_tech', titleKu: 'کارتی هاوبەشکردنی جەنگاوەر', descKu: 'دروستکردنی کارتی پوختە بە نەخشەی ڕێگا، لێدانی دڵ و کەشوهەوا.', badgeKu: 'داونلۆد', toolKey: 'tech_share_card' },
  { id: 79, section: 'community_tech', titleKu: 'پەیوەندیی کاتژمێری زیرەک', descKu: 'هاوتاکردن و هاوردەکردنی داتا بۆ Garmin، Apple Watch، Coros، Suunto و Whoop.', badgeKu: 'سەعات', toolKey: 'tech_smartwatch' },
  { id: 80, section: 'community_tech', titleKu: 'ڕاهێنەری سەربازیی Gemini AI', descKu: 'ڕاهێنەری توند و ڕاستەوخۆ بە کوردی کە داتای ڕاستەقینەت دەخوێنێتەوە.', badgeKu: 'Gemini AI', toolKey: 'tech_drill_sergeant' },
  { id: 81, section: 'community_tech', titleKu: 'شیکردنەوەی دەنگی هەناسە و ماندووبوون', descKu: 'پشکنینی دەنگی هەناسە بە مایکرۆفۆن یان تاقیکاریی ناوخۆیی.', badgeKu: 'مایکرۆفۆن', toolKey: 'tech_breath_audio' },
  { id: 82, section: 'community_tech', titleKu: 'دروستکەری ڕێگای سەختی تایبەت', descKu: 'دروستکردنی ڕێگای گونجاو بەپێی مەرج (وەک ١٠ کم بە زۆرترین هەوراز).', badgeKu: 'ڕێگا', toolKey: 'tech_custom_route' },
  { id: 83, section: 'community_tech', titleKu: 'ڕاداری هاوڕێ جەنگاوەرە نزیکەکان', descKu: 'دۆزینەوەی ڕاکەرانی نزیک بۆ مەشقی توند و هاوبەش.', badgeKu: 'ڕادار', toolKey: 'tech_radar' },
  { id: 84, section: 'community_tech', titleKu: 'پلە و مەدالیای سەربازی', descKu: 'بەرزبوونەوەی پلە لە سەربازی نوێوە تا جەنگاوەری ئاسنین.', badgeKu: 'پلەکان', toolKey: 'tech_ranks' },
  { id: 85, section: 'community_tech', titleKu: 'تەحەدای ڕاکردنی نیوەشەو (١٢–٣)', descKu: 'تۆمارکردنی ڕاکردن لە نێوان نیوەشەو بۆ ٣ی بەیانی لە بارودۆخی سەلامەتدا.', badgeKu: 'نیوەشەو', toolKey: 'tech_midnight' },
  { id: 86, section: 'community_tech', titleKu: 'نمرەی جێگیریی ڕیتم (Pacing Score)', descKu: 'هەڵسەنگاندنی توانای پاراستنی خێرایی جێگیر لە کاتی ماندووبووندا.', badgeKu: 'جێگیری', toolKey: 'tech_pacing_score' },
  { id: 87, section: 'community_tech', titleKu: 'ئەرشیفی مێژوویی چرکە بە چرکە', descKu: 'پاشەکەوتکردنی هەموو تەلیمێتری و ڕاکردنەکان بە وردەکاریی تەواو.', badgeKu: 'ئەرشیف', toolKey: 'tech_archive' },
  { id: 88, section: 'community_tech', titleKu: 'دۆخی ترادمیلی توند', descKu: 'تۆمارکردنی خێرایی و گۆشەی هەورازی ترادمیل.', badgeKu: 'ترادمیل', toolKey: 'tech_treadmill' },
  { id: 89, section: 'community_tech', titleKu: 'مەلەوانی حەوز و ئاوی سارد', descKu: 'تۆمارکردنی دووری و کاتی مەلەوانی لە حەوز و ئاوی کراوەدا.', badgeKu: 'مەلەوانی', toolKey: 'tech_swim' },
  { id: 90, section: 'community_tech', titleKu: 'تەلیمێتری پایسکلسواریی خۆڕاگری', descKu: 'نەخشەی تاکتیکی، لێژی و ڕووبەڕووبوونەوەی با بۆ پایسکیل.', badgeKu: 'پایسکیل', toolKey: 'tech_cycling' },
  { id: 91, section: 'community_tech', titleKu: 'فریاگوزاریی SOS و شوێنی ڕاستەوخۆ', descKu: 'ناردنی خێرای پەیامی فریاگوزاری و پۆتانەکان بۆ کەسی متمانەپێکراو لە ڕێگای دوور.', badgeKu: 'SOS', toolKey: 'tech_sos' },
  { id: 92, section: 'community_tech', titleKu: 'چیرۆکە ڕاستەقینەکانی کۆڵنەدان', descKu: 'کۆمەڵێک چیرۆکی کوردیی ئیلهامبەخش لەسەر دیسیپلین و تێکشکاندنی شکست.', badgeKu: 'چیرۆک', toolKey: 'tech_grit_stories' },
  { id: 93, section: 'community_tech', titleKu: 'تاقیکردنەوەی مانگانەی توانست', descKu: 'تاقیکردنەوەی جێگیری مانگانە: ٥ کم ڕاکردن + زۆرترین شناو + زۆرترین بارفیکس.', badgeKu: 'تاقیکردنەوە', toolKey: 'tech_monthly_test' },
  { id: 94, section: 'community_tech', titleKu: 'خێرایی گەڕانەوەی لێدانی دڵ (HRR)', descKu: 'پێوانی دابەزینی لێدانی دڵ لە خولەکی یەکەمی دوای وەستان.', badgeKu: 'دڵ', toolKey: 'tech_hrr' },
  { id: 95, section: 'community_tech', titleKu: 'دۆخی پاشەکەوتی باتری ٢٤+ کاتژمێر', descKu: 'کەمکردنەوەی بەکارهێنانی ووزە و گرافیک بۆ ڕاکردنی درێژخایەن.', badgeKu: 'باتری', toolKey: 'tech_battery_saver' },
  { id: 96, section: 'community_tech', titleKu: 'تایمەری Tabata و HIIT بە فەرمانی دەنگی', descKu: 'تایمەری توند بە فەرمانی دەنگیی ڕاهێنەری سەربازی.', badgeKu: 'HIIT', toolKey: 'tech_tabata_hiit' },
  { id: 97, section: 'map_telemetry', titleKu: 'داگیرکردنی گەڕەک و شەقامەکانی شار', descKu: 'ڕەنگکردنی شەقام و کەرتەکانی سەر نەخشە وەک ناوچەی داگیرکراو.', badgeKu: 'داگیرکردن', toolKey: 'tech_territory' },
  { id: 98, section: 'community_tech', titleKu: 'تۆماری پێڵاو و کیلۆمەتری کەرەستە', descKu: 'هەژمارکردنی کیلۆمەتری هەر پێڵاوێک و ئاگادارکردنەوە لە کاتی گۆڕینیدا.', badgeKu: 'پێڵاو', toolKey: 'tech_shoes' },
  { id: 99, section: 'community_tech', titleKu: 'تەحەدای ١٠٠ ڕۆژ بێ وەستان', descKu: 'بەرنامەی ١٠٠ ڕۆژە: مەشق، خوێندنەوە، ئاوی سارد و خۆراکی پاک.', badgeKu: '١٠٠ ڕۆژ', toolKey: 'tech_100days' },
  { id: 100, section: 'community_tech', titleKu: 'بەرگەگرتنی دووبارەبوونەوە (خولگەی ٤٠٠م)', descKu: 'تۆمارکردنی خولەکانی ٤٠٠ مەتری بۆ بەهێزکردنی بەرگەگرتن بەرامبەر بێزاری.', badgeKu: '٤٠٠م', toolKey: 'tech_boredom' },
  { id: 101, section: 'community_tech', titleKu: 'هەناسەدانی سندوق و ویم هۆف', descKu: 'پرۆتۆکۆڵی ڕێنماییکراوی هەناسەدان پێش تەحەدا گەورەکان.', badgeKu: 'هەناسە', toolKey: 'tech_wim_hof' },
  { id: 102, section: 'community_tech', titleKu: 'تۆمارکەری گەڕانەوە دوای پێکان', descKu: 'چاودێریی گەڕانەوەی هەنگاو بە هەنگاو بۆ مەشق دوای نەخۆشی یان پێکان.', badgeKu: 'چاکبوونەوە', toolKey: 'tech_comeback' },
  { id: 103, section: 'community_tech', titleKu: 'کۆدی کردنەوەی گەنجینەی VIP (٥٠ کم)', descKu: 'کردنەوەی بەشی نهێنیی VIP تەنها دوای بڕینی ٥٠ کم ڕاکردن.', badgeKu: '٥٠ کم قوفڵ', toolKey: 'tech_vip_50km' },
  { id: 104, section: 'community_tech', titleKu: 'دۆخی تەواو ئۆفلاین', descKu: 'پاشەکەوتی ناوخۆیی بۆ کارکردنی نەخشە و هەموو ئامرازەکان بێ ئینتەرنێت.', badgeKu: 'ئۆفلاین', toolKey: 'tech_offline' },
  { id: 105, section: 'community_tech', titleKu: 'وێجێتی شاشەی قوفڵ', descKu: 'پێشبینین و ڕێکخستنی وێجێتی ئامار و وتەی توندی ڕۆژانە.', badgeKu: 'وێجێت', toolKey: 'tech_lock_widget' },
  { id: 106, section: 'map_telemetry', titleKu: 'هەناردەکردنی GPX و FIT', descKu: 'داگرتنی داتای ڕێڕەو و تەلیمێتری بە فۆرماتی GPX و FIT.', badgeKu: 'هەناردە', toolKey: 'tech_gpx_fit' },
  { id: 107, section: 'map_telemetry', titleKu: 'دوگمەی سووری «ناوەستم!»', descKu: 'نیشانەی سوور لەسەر نەخشە لە کاتی ڕاکردن، دەنگی جەنگاوەر و بەهێزکردنی ئیرادە.', badgeKu: 'ناوەستم', toolKey: 'tech_dont_stop' },
];

export const MILITARY_RANKS_KU = [
  { minScore: 0, titleKu: 'سەربازی نوێ', badgeKu: 'قۆناغی ١' },
  { minScore: 300, titleKu: 'ڕاکەری بەرەبەیان', badgeKu: 'قۆناغی ٢' },
  { minScore: 900, titleKu: 'تێپەڕێنەری ٤٠٪', badgeKu: 'قۆناغی ٣' },
  { minScore: 2000, titleKu: 'سەرۆکی بەلەم', badgeKu: 'قۆناغی ٤' },
  { minScore: 4500, titleKu: 'مێشکی پۆڵایین', badgeKu: 'قۆناغی ٥' },
  { minScore: 8500, titleKu: 'جەنگاوەری ئاسنین', badgeKu: 'باڵا' },
];

export const BRUTAL_TRUTHS_KU = [
  'هیچ کەس نایەت ڕزگارت بکات — یان ئێستا دەست پێدەکەیت یان دۆڕاویت.',
  'هەوا ساردە یان گەرمە؟ ڕێگا گرنگی پێنادات، پێڵاوەکانت لەپێ بکە.',
  'کاتێک دەڵێیت «سبەی»، ئەوە درۆیەکی جوانە بۆ شاردنەوەی ترس.',
  'ماندووی؟ کەواتە تەنها گەیشتوویتەتە سەرەتای ٤٠٪، کارەکە تازە دەست پێدەکات.',
  'پشووی زۆر بۆ ئەو کەسانەیە کە ئامانجیان نییە. تۆ بەلەمەکە هەڵدەگریت.',
];

export const HOTEL_WORKOUTS_KU = [
  {
    titleKu: 'پاکێجی ٢ مەتر چوارگۆشەی هۆتێل (٢٠ خولەک)',
    stepsKu: ['١٠٠ شناو (بە سێتی ١٠–٢٠)', '١٥٠ سکوات بەبێ وەستان', '٥ خولەک پلانک کۆکراوە', '٥٠ بەرپیز بە بێ دەنگ'],
  },
  {
    titleKu: 'سووڕی گەشتی خێرا (١٥ خولەک)',
    stepsKu: ['٤٠ سیت-ئەپ', '٤٠ لانجزی قاچ', '٤٠ شناوی ئەڵماس یان سادە', '٣ خولەک هەڵکێشانی ئەژنۆ لە جێگادا'],
  },
];

export const GRIT_STORIES_KU = [
  {
    id: 'story_1',
    titleKu: 'ڕاکردنی ٣٠ کم لە سەرما و بارانی هەولێردا',
    summaryKu: 'لە کاتژمێر ٤:١٥ی بەیانی، کە هەمووان خەوتبوون، بێ مۆسیقا و تەنها بە دەنگی هەناسە ٣٠ کم تەواو کرا و ٦ خاڵی شکاندن تێپەڕێنرا.',
    metricKu: '٣٠ کم · بەرەبەیان · ١٦٨ لێدانی دڵ',
  },
  {
    id: 'story_2',
    titleKu: 'تەواوکردنی ١,٠٠٠ بارفیکس لە سێ ڕۆژدا',
    summaryKu: 'کاتێک دەستەکان تەقین و لەپی دەست بریندار بوو، سێتە بچووکەکانی ٣ و ٥ دانەیی لە نێوان کاردا تەواو کران تا ١٠٠٠ دانە.',
    metricKu: '١٠٠٠ بارفیکس · ٠ بیانوو',
  },
  {
    id: 'story_3',
    titleKu: 'گەڕانەوە دوای پچڕانی ڕۆژان و گرتنەوەی ٤x4x48',
    summaryKu: 'دوای دوو هەفتە پێکان، بە پلانی ١٢ قۆناغ و چاودێریی هێڵی دڵ گەڕایەوە سەر هێڵی خۆڕاگری بێ ساردبوونەوە.',
    metricKu: '٧٧ کم لە ٤٨ کاتژمێردا',
  },
];
