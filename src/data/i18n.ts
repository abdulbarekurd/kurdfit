import { Dialect } from '../types/zindoofit';

export function t(dialect: Dialect, sorani: string, badini: string): string {
  return dialect === 'badini' ? badini : sorani;
}

export const DIALECT_LABELS = {
  sorani: {
    appTitle: 'کوردفیت — ژیریی لەشجوانی و کیتۆ',
    skipToContent: 'بازدان بۆ ناوەڕۆکی سەرەکی',
    navDashboard: 'داشبۆرد',
    navTactical: 'ستۆدیۆی تاکتیکی',
    navGoggins: 'دۆخی دەیڤد گۆگینز',
    navAi: 'یارمەتیدەری تۆ',
    navFoods: 'خواردنە کوردییەکان',
    navFastingGym: 'ڕۆژوو و ڕاهێنان',
    navFeatures100: '١٠٠ تایبەتمەندی',
    navCommunity: 'کۆمەڵگا و خەڵات',
    navVip: 'ئەندامێتی VIP',
    navAdmin: 'پانێڵی ئەدمین',
    signInGoogle: 'چوونەژوورەوە لە ڕێگەی گۆگڵ',
    signOut: 'چوونەدەرەوە',
    welcomeHero: 'تەندروستی و لەشجوانی بە شێوازی کوردی و زانستی کیتۆ',
    heroSubtitle:
      'ژمێرەری خواردنە کوردییەکان، ڕاهێنەری زیرەکی جیم، تایمەری ڕۆژووی پچڕپچڕ و چاودێری تەواوی لەشت لە یەک پلاتفۆرمدا.',
    todayCalories: 'کالۆری ئەمڕۆ',
    netCarbs: 'کاربی سافی',
    waterIntake: 'ئاوی خواردنەوە',
    proteinGoal: 'پڕۆتینی ئەمڕۆ',
    ramadanMode: 'دۆخی ڕەمەزان (پارشێو و بەربانگ)',
    dialectLabel: 'شێوەزار',
  },
  badini: {
    appTitle: 'کوردفیت — ژیریا لەشجوانی و کیتۆ',
    skipToContent: 'دەربازبوون بۆ ناڤەرۆکا سەرەکی',
    navDashboard: 'داشبۆرد',
    navTactical: 'ستۆدیۆیا تاکتیکی',
    navGoggins: 'دۆخێ دەیڤد گۆگینز',
    navAi: 'هاریکارێ تە',
    navFoods: 'خوارنێن کوردی',
    navFastingGym: 'ڕۆژی و ڕاهێنان',
    navFeatures100: '١٠٠ تایبەتمەندی',
    navCommunity: 'جڤاک و خەلات',
    navVip: 'ئەندامبوونا VIP',
    navAdmin: 'پانێلا ئەدمین',
    signInGoogle: 'چوونا ژوور ب ڕێیا گۆگڵی',
    signOut: 'چوونا دەرڤە',
    welcomeHero: 'ساخلەمی و لەشجوانی ب شێوازێ کوردی و زانستێ کیتۆ',
    heroSubtitle:
      'ژمێرەرێ خوارنێن کوردی، ڕاهێنەرێ زیرەکێ جیمێ، دەمژمێرا ڕۆژیا پچڕپچڕ و چاڤدێریا تەماما لەشێ تە د ئێک پلاتفۆرمێ دا.',
    todayCalories: 'کالۆریا ئەڤرۆ',
    netCarbs: 'کاربا سافی',
    waterIntake: 'ئاڤا ڤەخوارنێ',
    proteinGoal: 'پرۆتینا ئەڤرۆ',
    ramadanMode: 'دۆخێ ڕەمەزانێ (پاشیڤ و فتار)',
    dialectLabel: 'زاراڤ',
  },
} as const;
