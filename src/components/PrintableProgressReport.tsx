import React, { useRef, useState } from 'react';
import { Download, Loader2, Printer, X } from 'lucide-react';
import { APP_MEDIA } from '../assets/media';
import { DailyLog, MealEntry, UserProfile } from '../types/zindoofit';
import { useTr } from '../context/DialectContext';
import { downloadHtmlSheetAsPdf } from '../utils/tacticalPdfReport';

interface StoredSetLog {
  id: string;
  exercise: string;
  weightKg: number;
  reps: number;
  timeKu: string;
}

interface StoredKetoneLog {
  method: string;
  ketone: number;
  glucose: number;
  date: string;
}

interface PrintableProgressReportProps {
  profile: UserProfile | null;
  todayLog: DailyLog;
  recentLogs: DailyLog[];
  loggedMealsToday: MealEntry[];
  isVipEffective: boolean;
  previewOpen: boolean;
  onClosePreview: () => void;
  onTriggerPrint: () => void;
}

const GOAL_LABEL_KU: Record<string, string> = {
  keto_cut: 'سووتاندنی چەوری و کیتۆ',
  fasting: 'ڕۆژووی پچڕپچڕ و کیتۆ',
  muscle_gain: 'زیادکردنی ماسولکە',
  maintain: 'پاراستنی کێش',
};

const MEAL_TYPE_KU: Record<string, string> = {
  breakfast: 'بەیانی',
  lunch: 'نیوەڕۆ',
  dinner: 'ئێوارە',
  snack: 'سووکەژەم',
};

const ZindooFitReportLogo: React.FC = () => (
  <div className="w-16 h-16 rounded-xl bg-white border border-slate-300 p-1 flex items-center justify-center shrink-0 overflow-hidden">
    <img
      src={APP_MEDIA.kurdfitLogo}
      alt="لۆگۆی فەرمی کوردفیت"
      className="w-full h-full object-contain"
      referrerPolicy="no-referrer"
    />
  </div>
);

function readLocalSets(uid: string): StoredSetLog[] {
  try {
    const raw = localStorage.getItem(`zindoofit_sets_${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readLocalKetones(uid: string): StoredKetoneLog[] {
  try {
    const raw = localStorage.getItem(`zindoofit_ketones_${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const ReportSheetContent: React.FC<{
  profile: UserProfile | null;
  todayLog: DailyLog;
  recentLogs: DailyLog[];
  loggedMealsToday: MealEntry[];
  isVipEffective: boolean;
}> = ({ profile, todayLog, recentLogs, loggedMealsToday, isVipEffective }) => {
  const { tr } = useTr();
  const uid = profile?.uid || todayLog.userId || 'user';
  const storedSets = readLocalSets(uid);
  const storedKetones = readLocalKetones(uid);

  const now = new Date();
  const formattedDate = now.toLocaleDateString('ckb-IQ', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const formattedTime = now.toLocaleTimeString('ckb-IQ', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const reportCode = `KF-${todayLog.dateKey.replace(/-/g, '')}-${uid.slice(0, 5).toUpperCase()}`;

  const calGoal = profile?.dailyCalorieGoal || 0;
  const carbLimit = profile?.dailyNetCarbLimit || 25;
  const waterGoal = profile?.dailyWaterGoalMl || 2500;

  const realLogs = [...recentLogs].sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  const hasTodayActivity =
    (todayLog.calories || 0) > 0 ||
    (todayLog.waterMl || 0) > 0 ||
    (todayLog.workoutsCount || 0) > 0 ||
    (todayLog.ketonesMmol || 0) > 0 ||
    (todayLog.sleepHours || 0) > 0 ||
    loggedMealsToday.length > 0;

  return (
    <div
      dir="rtl"
      className="bg-white text-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-300 space-y-6 text-xs leading-relaxed"
    >
      {/* TOP HEADER WITH LOGO AND کوردفیت */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-emerald-600 pb-4">
        <div className="flex items-center gap-3.5">
          <ZindooFitReportLogo />
          <div>
            <div className="text-2xl font-black tracking-tight text-emerald-700">
              کوردفیت
            </div>
            <div className="text-sm font-bold text-slate-800">
              {tr('ڕاپۆڕتی ورد و فەرمیی پێشکەوتنی تەندروستی، کیتۆ و لەشجوانی', 'ڕاپۆرتا هویرا فەرمی یا پێشکەفتنا ساخلەمیێ، کیتۆ و لەشجوانیێ')}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {tr('داتای ڕاستەقینەی تۆمارکراو لە هەژماری تایبەتی بەکارهێنەر', 'داتایێن ڕاستەقینە یێن تۆمارکری د هەژمارا تایبەتا بکارهێنەری دا')}
            </div>
          </div>
        </div>

        <div className="text-left sm:text-left font-mono-num text-[11px] bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 space-y-0.5">
          <div>
            <span className="text-slate-500">{tr('کۆدی ڕاپۆڕت:', 'کۆدێ ڕاپۆرتێ:')} </span>
            <strong className="text-slate-900">{reportCode}</strong>
          </div>
          <div>
            <span className="text-slate-500">{tr('ڕێکەوت:', 'مێژوو:')} </span>
            <strong className="text-slate-900">{formattedDate}</strong>
          </div>
          <div>
            <span className="text-slate-500">{tr('کاتژمێر:', 'دەمژمێر:')} </span>
            <strong className="text-slate-900">{formattedTime}</strong>
          </div>
        </div>
      </div>

      {/* SECTION 1: USER PROFILE & GOALS */}
      <section className="space-y-2">
        <h3 className="text-sm font-extrabold text-emerald-800 border-r-4 border-emerald-600 pr-2">
          {tr('١. زانیاریی ئەندام و ئامانجە تۆمارکراوەکان', '١. پێزانینێن ئەندامی و ئارمانجێن تۆمارکری')}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3">
          <div>
            <div className="text-slate-500 text-[10px]">{tr('ناوی ئەندام', 'ناڤێ ئەندامی')}</div>
            <div className="font-bold text-slate-900">{profile?.displayName || tr('تۆمار نەکراوە', 'نەهاتییە تۆمارکرن')}</div>
          </div>
          <div>
            <div className="text-slate-500 text-[10px]">{tr('ئیمەیڵ', 'ئیمەیل')}</div>
            <div className="font-mono-num font-semibold text-slate-800 truncate">{profile?.email || '—'}</div>
          </div>
          <div>
            <div className="text-slate-500 text-[10px]">{tr('جۆری ئەندامێتی', 'جۆرێ ئەندامبوونێ')}</div>
            <div className="font-bold text-amber-700">
              {isVipEffective ? tr('ئەندامی شاهانەی VIP', 'ئەندامێ شاهانە یێ VIP') : tr('ئەژماری ئاسایی', 'هەژمارا ئاسایی')}
            </div>
          </div>
          <div>
            <div className="text-slate-500 text-[10px]">{tr('ئامانجی سەرەکی', 'ئارمانجا سەرەکی')}</div>
            <div className="font-bold text-slate-900">{tr(GOAL_LABEL_KU[profile?.goal || 'keto_cut'] || 'کیتۆ و لەشجوانی')}</div>
          </div>
          <div>
            <div className="text-slate-500 text-[10px]">{tr('کێشی بنەڕەتی / ئامانج', 'کێشێ بنەڕەتی / ئارمانج')}</div>
            <div className="font-mono-num font-bold text-slate-900">
              {profile?.weightKg || 0} {tr('کگم', 'کگم')} ← {profile?.targetWeightKg || 0} {tr('کگم', 'کگم')}
            </div>
          </div>
          <div>
            <div className="text-slate-500 text-[10px]">{tr('باڵا و تەمەن', 'درێژاهی و ژیی')}</div>
            <div className="font-mono-num font-bold text-slate-900">
              {profile?.heightCm || 0} {tr('سم', 'سم')} · {profile?.age || 0} {tr('ساڵ', 'ساڵ')}
            </div>
          </div>
          <div>
            <div className="text-slate-500 text-[10px]">{tr('ئامانجی کالۆری / کارب / ئاو', 'ئارمانجا کالۆری / کارب / ئاڤ')}</div>
            <div className="font-mono-num font-bold text-slate-900">
              {calGoal} {tr('کال', 'کال')} · {carbLimit}{tr('گ')} · {waterGoal} {tr('مل', 'مل')}
            </div>
          </div>
          <div>
            <div className="text-slate-500 text-[10px]">{tr('خاڵی XP و زنجیرە', 'خالێن XP و زنجیرە')}</div>
            <div className="font-mono-num font-bold text-emerald-700">
              {profile?.xp || 0} XP · {profile?.streakDays || 0} {tr('ڕۆژ', 'ڕۆژ')}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: TODAY'S REAL LOGGED METRICS */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-emerald-800 border-r-4 border-emerald-600 pr-2">
            {tr('٢. تۆماری ڕاستەقینەی ئەمڕۆ', '٢. تۆمارا ڕاستەقینە یا ئەڤرۆ')} ({todayLog.dateKey})
          </h3>
          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-300 text-slate-700">
            {hasTodayActivity
              ? tr('داتای تۆمارکراوی ئەمڕۆ', 'داتایێن تۆمارکری یێن ئەڤرۆ')
              : tr('هێشتا هیچ چالاکییەک بۆ ئەمڕۆ تۆمار نەکراوە', 'هێشتا چ چالاکی بۆ ئەڤرۆ نەهاتینە تۆمارکرن')}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono-num">
          {[
            { label: tr('کالۆری خوراو', 'کالۆریا خوارنێ'), val: `${todayLog.calories || 0} ${tr('کالۆری', 'کالۆری')}` },
            { label: tr('پڕۆتین', 'پڕۆتین'), val: `${todayLog.protein || 0} ${tr('گرام', 'گرام')}` },
            { label: tr('چەوری پاک', 'چەوریێ پاقژ'), val: `${todayLog.fat || 0} ${tr('گرام', 'گرام')}` },
            { label: tr('کاربۆهیدراتی پوخت', 'کاربۆهیدراتێ سافی'), val: `${todayLog.netCarbs || 0} ${tr('گرام', 'گرام')}` },
            { label: tr('ئاوی خوراوە', 'ئاڤا ڤەخواری'), val: `${todayLog.waterMl || 0} ${tr('مل', 'مل')}` },
            { label: tr('کێشی تۆمارکراو', 'کێشێ تۆمارکری'), val: (todayLog.weightKg || 0) > 0 ? `${todayLog.weightKg} ${tr('کگم', 'کگم')}` : tr('تۆمار نەکراوە', 'نەهاتییە تۆمارکرن') },
            { label: tr('ئاستی کیتۆن', 'ئاستێ کیتۆنێ'), val: (todayLog.ketonesMmol || 0) > 0 ? `${todayLog.ketonesMmol} mmol/L` : tr('تۆمار نەکراوە', 'نەهاتییە تۆمارکرن') },
            { label: tr('شەکری خوێن', 'شەکرێ خوینێ'), val: (todayLog.glucoseMgDl || 0) > 0 ? `${todayLog.glucoseMgDl} mg/dL` : tr('تۆمار نەکراوە', 'نەهاتییە تۆمارکرن') },
            { label: tr('خەوی تۆمارکراو', 'خەوا تۆمارکری'), val: (todayLog.sleepHours || 0) > 0 ? `${todayLog.sleepHours} ${tr('کاتژمێر', 'دەمژمێر')}` : tr('تۆمار نەکراوە', 'نەهاتییە تۆمارکرن') },
            { label: tr('ڕاهێنانی جیم و ڕۆژوو', 'ڕاهێنانا جیمێ و ڕۆژوو'), val: `${todayLog.workoutsCount || 0} ${tr('ڕاهێنان', 'ڕاهێنان')} · ${todayLog.fastingHours || 0}${tr('س', 'د')}` },
          ].map((item) => (
            <div key={item.label} className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
              <div className="text-[10px] text-slate-500 font-sans">{item.label}</div>
              <div className="font-extrabold text-slate-900 mt-0.5">{item.val}</div>
            </div>
          ))}
        </div>

        {todayLog.notes && (
          <div className="rounded-lg border border-slate-200 bg-amber-50/60 p-2.5 text-xs text-slate-800">
            <strong>{tr('تێبینیی بەکارهێنەر بۆ ئەمڕۆ:', 'تێبینیا بکارهێنەری بۆ ئەڤرۆ:')}</strong> {todayLog.notes}
          </div>
        )}
      </section>

      {/* SECTION 3: LOGGED MEALS TODAY */}
      <section className="space-y-2">
        <h3 className="text-sm font-extrabold text-emerald-800 border-r-4 border-emerald-600 pr-2">
          {tr('٣. وردەکاریی ژەمە خۆراکییە تۆمارکراوەکانی ئەمڕۆ', '٣. هوردەکارییا دانێن خوارنێ یێن ئەڤرۆ')} ({loggedMealsToday.length})
        </h3>
        {loggedMealsToday.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-3 text-center text-slate-500">
            {tr('هیچ ژەمێکی خواردن بۆ ئەمڕۆ تۆمار نەکراوە.', 'چ دانێن خوارنێ بۆ ئەڤرۆ نەهاتینە تۆمارکرن.')}
          </div>
        ) : (
          <table className="w-full border-collapse border border-slate-300 text-right">
            <thead>
              <tr className="bg-slate-100 text-slate-800">
                <th className="border border-slate-300 px-2.5 py-1.5">{tr('خواردن', 'خوارن')}</th>
                <th className="border border-slate-300 px-2.5 py-1.5">{tr('جۆری ژەم', 'جۆرێ دانی')}</th>
                <th className="border border-slate-300 px-2.5 py-1.5">{tr('کالۆری', 'کالۆری')}</th>
                <th className="border border-slate-300 px-2.5 py-1.5">{tr('پڕۆتین', 'پڕۆتین')}</th>
                <th className="border border-slate-300 px-2.5 py-1.5">{tr('چەوری', 'چەوری')}</th>
                <th className="border border-slate-300 px-2.5 py-1.5">{tr('نێت-کارب', 'کاربێ سافی')}</th>
              </tr>
            </thead>
            <tbody className="font-mono-num">
              {loggedMealsToday.map((m, idx) => (
                <tr key={m.id || idx} className="even:bg-slate-50">
                  <td className="border border-slate-300 px-2.5 py-1.5 font-sans font-bold">{tr(m.nameKu)}</td>
                  <td className="border border-slate-300 px-2.5 py-1.5 font-sans">{tr(MEAL_TYPE_KU[m.mealType] || m.mealType)}</td>
                  <td className="border border-slate-300 px-2.5 py-1.5">{m.calories}</td>
                  <td className="border border-slate-300 px-2.5 py-1.5">{m.protein}{tr('گ')}</td>
                  <td className="border border-slate-300 px-2.5 py-1.5">{m.fat}{tr('گ')}</td>
                  <td className="border border-slate-300 px-2.5 py-1.5">{m.netCarbs}{tr('گ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* SECTION 4: WORKOUT SETS & KETONE READINGS (ONLY IF LOGGED) */}
      {(storedSets.length > 0 || storedKetones.length > 0) && (
        <section className="grid sm:grid-cols-2 gap-4">
          {storedSets.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="text-sm font-extrabold text-emerald-800 border-r-4 border-emerald-600 pr-2">
                {tr('٤. سێتە تۆمارکراوەکانی جیم', '٤. سێتێن تۆمارکری یێن جیمێ')} ({storedSets.length})
              </h3>
              <table className="w-full border-collapse border border-slate-300 text-right">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 px-2 py-1">{tr('ڕاهێنان', 'ڕاهێنان')}</th>
                    <th className="border border-slate-300 px-2 py-1">{tr('کێش × دووبارە', 'کێش × دوبارە')}</th>
                  </tr>
                </thead>
                <tbody className="font-mono-num">
                  {storedSets.slice(0, 10).map((s) => (
                    <tr key={s.id}>
                      <td className="border border-slate-300 px-2 py-1 font-sans font-bold">{tr(s.exercise)}</td>
                      <td className="border border-slate-300 px-2 py-1">{s.weightKg} {tr('کگم', 'کگم')} × {s.reps}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {storedKetones.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="text-sm font-extrabold text-emerald-800 border-r-4 border-emerald-600 pr-2">
                {tr('پشکنینەکانی کیتۆن و شەکر', 'پشکنینێن کیتۆن و شەکری')} ({storedKetones.length})
              </h3>
              <table className="w-full border-collapse border border-slate-300 text-right">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 px-2 py-1">{tr('جۆر و کات', 'جۆر و دەم')}</th>
                    <th className="border border-slate-300 px-2 py-1">{tr('ئەنجام', 'ئەنجام')}</th>
                  </tr>
                </thead>
                <tbody className="font-mono-num">
                  {storedKetones.slice(0, 10).map((k, idx) => (
                    <tr key={idx}>
                      <td className="border border-slate-300 px-2 py-1 font-sans">{tr(k.date)} ({tr(k.method)})</td>
                      <td className="border border-slate-300 px-2 py-1">{k.ketone} mmol · {k.glucose} mg/dL</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* SECTION 5: REAL DATABASE MULTI-DAY HISTORY */}
      <section className="space-y-2">
        <h3 className="text-sm font-extrabold text-emerald-800 border-r-4 border-emerald-600 pr-2">
          {tr('٥. مێژووی ڕاستەقینەی ڕۆژە تۆمارکراوەکان', '٥. دیرۆکا ڕاستەقینە یا ڕۆژێن تۆمارکری')} ({realLogs.length} {tr('ڕۆژ', 'ڕۆژ')})
        </h3>
        {realLogs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-3 text-center text-slate-500">
            {tr('هێشتا مێژووی ڕۆژانی پێشوو تۆمار نەکراوە. تۆمارکردنی داتا لە ڕۆژەکاندا بە ڕاستەوخۆ لێرە دەردەکەوێت.', 'هێشتا دیرۆکا ڕۆژێن بووری نەهاتییە تۆمارکرن. تۆمارکرنا داتایان د ڕۆژان دا دێ ڕاستەوخۆ ل ڤێرە دیار بیت.')}
          </div>
        ) : (
          <table className="w-full border-collapse border border-slate-300 text-right">
            <thead>
              <tr className="bg-slate-100 text-slate-800">
                <th className="border border-slate-300 px-2 py-1.5">{tr('ڕێکەوت', 'مێژوو')}</th>
                <th className="border border-slate-300 px-2 py-1.5">{tr('کالۆری', 'کالۆری')}</th>
                <th className="border border-slate-300 px-2 py-1.5">{tr('پڕۆتین / چەوری', 'پڕۆتین / چەوری')}</th>
                <th className="border border-slate-300 px-2 py-1.5">{tr('نێت-کارب', 'کاربێ سافی')}</th>
                <th className="border border-slate-300 px-2 py-1.5">{tr('ئاو', 'ئاڤ')}</th>
                <th className="border border-slate-300 px-2 py-1.5">{tr('کێش', 'کێش')}</th>
                <th className="border border-slate-300 px-2 py-1.5">{tr('کیتۆن', 'کیتۆن')}</th>
                <th className="border border-slate-300 px-2 py-1.5">{tr('ڕاهێنان', 'ڕاهێنان')}</th>
              </tr>
            </thead>
            <tbody className="font-mono-num">
              {realLogs.map((day) => (
                <tr key={day.dateKey} className="even:bg-slate-50">
                  <td className="border border-slate-300 px-2 py-1.5 font-bold">{day.dateKey}</td>
                  <td className="border border-slate-300 px-2 py-1.5">{day.calories || 0}</td>
                  <td className="border border-slate-300 px-2 py-1.5">{day.protein || 0}{tr('گ')} / {day.fat || 0}{tr('گ')}</td>
                  <td className="border border-slate-300 px-2 py-1.5">{day.netCarbs || 0}{tr('گ')}</td>
                  <td className="border border-slate-300 px-2 py-1.5">{day.waterMl || 0} {tr('مل', 'مل')}</td>
                  <td className="border border-slate-300 px-2 py-1.5">{(day.weightKg || 0) > 0 ? `${day.weightKg} ${tr('کگم', 'کگم')}` : '—'}</td>
                  <td className="border border-slate-300 px-2 py-1.5">{(day.ketonesMmol || 0) > 0 ? `${day.ketonesMmol}` : '—'}</td>
                  <td className="border border-slate-300 px-2 py-1.5">{day.workoutsCount || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* BOTTOM FOOTER WITH کوردفیت */}
      <div className="border-t-2 border-emerald-600 pt-4 mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-white border border-slate-300 p-0.5 flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src={APP_MEDIA.kurdfitLogo}
              alt="لۆگۆی کوردفیت"
              className="w-full h-full object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <div>
            <div className="text-base font-black text-emerald-800">کوردفیت</div>
            <div className="text-[10px] text-slate-500">
              {tr('کوردفیت — ژیریی لەشجوانی، کیتۆ و چاودێریی تەندروستیی ڕاستەقینە', 'کوردفیت — زیرەکییا لەشجوانی، کیتۆ و چاڤدێرییا ساخلەمییا ڕاستەقینە')}
            </div>
          </div>
        </div>

        <div className="text-[10px] text-slate-500 font-mono-num text-left">
          <div>{tr('پشتڕاستکراوە بە داتای هەژمار', 'پشتڕاستکری ب داتایێن هەژمارێ')} · {reportCode}</div>
          <div>{tr('چاپکراوە لە:', 'چاپکری ل:')} {formattedDate}</div>
        </div>
      </div>
    </div>
  );
};

export const PrintableProgressReport: React.FC<PrintableProgressReportProps> = ({
  profile,
  todayLog,
  recentLogs,
  loggedMealsToday,
  isVipEffective,
  previewOpen,
  onClosePreview,
  onTriggerPrint,
}) => {
  const { tr } = useTr();
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState('');

  const handleDownloadPdfDirect = async () => {
    if (!sheetRef.current) return;
    setDownloadingPdf(true);
    setPdfNotice('');
    try {
      const filename = `KurdFit-Report-${todayLog.dateKey}.pdf`;
      await downloadHtmlSheetAsPdf(sheetRef.current, filename);
      setPdfNotice(tr(`ڕاپۆڕت بە سەرکەوتوویی داگیرا (${filename})`, `ڕاپۆرت ب سەرکەفتن هاتە داگرتن (${filename})`));
    } catch {
      setPdfNotice(tr('کێشە لە دروستکردنی PDF ڕوویدا، تکایە دووبارە هەوڵ بدە.', 'ئاریشە د چێکرنا PDF دا چێبوو، هیڤیە دووبارە بزاڤێ بکە.'));
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <>
      {/* Always-mounted Print-Only Output */}
      <div id="zindoofit-printable-report" className="hidden print:block">
        <ReportSheetContent
          profile={profile}
          todayLog={todayLog}
          recentLogs={recentLogs}
          loggedMealsToday={loggedMealsToday}
          isVipEffective={isVipEffective}
        />
      </div>

      {/* Interactive On-Screen Report Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md p-3 sm:p-6 overflow-y-auto no-print"
          dir="rtl"
        >
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-emerald-400/35 rounded-2xl p-4 shadow-2xl">
              <div>
                <div className="text-sm font-extrabold text-white">
                  {tr('پێشبینینی فەرمیی ڕاپۆڕتی پێشکەوتن — کوردفیت (KurdFit)', 'پێشدیتنا فەرمی یا ڕاپۆرتا پێشکەفتنێ — کوردفیت (KurdFit)')}
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  {tr('ئەم پەڕەیە بە تەواوی لەسەر داتا ڕاستەقینەکانی هەژمارەکەت دروستکراوە و دەتوانیت ڕاستەوخۆ وەک PDF دایبگریت.', 'ئەڤ لاپەڕە ب تەمامی ل سەر داتایێن ڕاستەقینە یێن هەژمارا تە هاتییە چێکرن و دشێی ڕاستەوخۆ وەک PDF دابگری.')}
                </p>
                {pdfNotice && <div className="text-xs font-bold text-lime-400 mt-1">{pdfNotice}</div>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={handleDownloadPdfDirect}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-lime-400 to-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 hover:brightness-105 disabled:opacity-60"
                >
                  {downloadingPdf ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Download className="w-4 h-4" aria-hidden="true" />
                  )}
                  {downloadingPdf
                    ? tr('ئامادەکردنی PDF...', 'ئامادەکرنا PDF...')
                    : tr('داونڵۆدکردنی ڕاپۆرت (PDF)', 'داونڵۆدکرنا ڕاپۆرتێ (PDF)')}
                </button>
                <button
                  type="button"
                  onClick={onTriggerPrint}
                  className="px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-slate-200 font-bold text-xs flex items-center gap-1.5 hover:bg-slate-700"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  {tr('چاپکردن', 'چاپکرن')}
                </button>
                <button
                  type="button"
                  onClick={onClosePreview}
                  aria-label={tr('داخستنی پێشبینین', 'گرتنا پێشدیتنێ')}
                  className="p-2.5 rounded-xl bg-slate-800 text-slate-200 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div ref={sheetRef} className="shadow-2xl rounded-2xl overflow-hidden">
              <ReportSheetContent
                profile={profile}
                todayLog={todayLog}
                recentLogs={recentLogs}
                loggedMealsToday={loggedMealsToday}
                isVipEffective={isVipEffective}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
