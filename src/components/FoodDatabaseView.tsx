import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Heart,
  Plus,
  Search,
  ShoppingBasket,
  Sparkles,
} from 'lucide-react';
import { getFoodCategoryLabels, KURDISH_FOODS } from '../data/kurdishFoods';
import { Dialect, FoodCategory, KurdishDish, MealEntry } from '../types/zindoofit';
import { t } from '../data/i18n';
import { useTr } from '../context/DialectContext';
import { AnimatedImage } from './AnimatedImage';
import { APP_MEDIA } from '../assets/media';
import { KurdFitLogoBadge } from './KurdFitLogoBadge';

interface FoodDatabaseViewProps {
  dialect: Dialect;
  ramadanMode: boolean;
  onToggleRamadan: () => void;
  onLogMeal: (meal: Omit<MealEntry, 'id' | 'userId' | 'createdAt'>) => Promise<void>;
  loggedMealsToday: MealEntry[];
}

const ANTI_KETO_KEYWORDS = [
  'شەکر',
  'sugar',
  'glucose',
  'fructose',
  'corn syrup',
  'maltodextrin',
  'نیشاستە',
  'ئاردی گەنم',
  'wheat flour',
  'هەنگوین',
  'دۆشاو',
  'برنج',
  'پەتاتە',
];

export const FoodDatabaseView: React.FC<FoodDatabaseViewProps> = ({
  dialect: propDialect,
  ramadanMode,
  onToggleRamadan,
  onLogMeal,
  loggedMealsToday,
}) => {
  const { dialect: ctxDialect, tr } = useTr();
  const dialect = ctxDialect || propDialect;
  const catLabels = getFoodCategoryLabels(dialect);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<FoodCategory | 'all'>('all');
  const [ketoOnly, setKetoOnly] = useState(false);
  const [mealType, setMealType] = useState<MealEntry['mealType']>(ramadanMode ? 'iftar' : 'lunch');
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('zindoofit_fav_foods') || '[]');
    } catch {
      return [];
    }
  });
  const [subTool, setSubTool] = useState<'db' | 'barcode' | 'grocery' | 'portions'>('db');
  const [ingredientInput, setIngredientInput] = useState('ئاو، شەکر، ئاردی گەنم، ڕۆنی خورما، مالتۆدێکسترین');
  const [sugarGramsInput, setSugarGramsInput] = useState(24);
  const [groceryItems, setGroceryItems] = useState<string[]>([
    'گۆشتی بەرخ یان سنگی مریشک',
    'هێلکەی خۆماڵی (٣٠ دانە)',
    'ئاڤۆکادۆ و سپێناغ و کەلەم',
    'پەنیری کوردی تەواوچەور و مۆزەرێلا',
    'ڕۆنی زەیتوونی ساردگوشراو و کەرە',
    'گوێزی هەورامان و بادەم و تۆوی چیا',
  ]);
  const [newGrocery, setNewGrocery] = useState('');
  const [loggedBanner, setLoggedBanner] = useState<string | null>(null);

  const filteredDishes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return KURDISH_FOODS.filter((d) => {
      if (category !== 'all' && d.category !== category) return false;
      if (ketoOnly && !d.isKeto) return false;
      if (!q) return true;
      return (
        d.nameKu.toLowerCase().includes(q) ||
        (d.nameBadini && d.nameBadini.toLowerCase().includes(q)) ||
        d.ketoTipKu.toLowerCase().includes(q)
      );
    });
  }, [search, category, ketoOnly]);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem('zindoofit_fav_foods', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const handleQuickLog = async (dish: KurdishDish) => {
    const today = new Date().toISOString().slice(0, 10);
    const dishTitle = dialect === 'badini' && dish.nameBadini ? dish.nameBadini : tr(dish.nameKu);
    try {
      await onLogMeal({
        nameKu: dishTitle,
        calories: dish.calories,
        protein: dish.protein,
        fat: dish.fat,
        netCarbs: dish.netCarbs,
        mealType,
        dateKey: today,
        isKeto: dish.isKeto,
      });
      const mealLabel =
        mealType === 'iftar'
          ? tr('بەربانگ', 'بەربانگ')
          : mealType === 'suhoor'
          ? tr('پارشێو', 'پاشێڤ')
          : tr('ژەمی ئەمڕۆ', 'دانێ ئەڤرۆ');
      setLoggedBanner(`«${dishTitle}» ${tr('تۆمارکرا بۆ', 'هاتە تۆمارکرن بۆ')} ${mealLabel}`);
      window.setTimeout(() => setLoggedBanner(null), 3000);
    } catch (err) {
      console.warn('Quick meal log failed:', err);
      setLoggedBanner(tr('تۆمارکردن سەرکەوتوو نەبوو، دووبارە هەوڵبدە', 'تۆمارکرن سەرنەکەفت، دیسان هەولبدە'));
      window.setTimeout(() => setLoggedBanner(null), 3500);
    }
  };

  const detectedAntiKeto = useMemo(() => {
    const lower = ingredientInput.toLowerCase();
    return ANTI_KETO_KEYWORDS.filter((kw) => lower.includes(kw.toLowerCase()));
  }, [ingredientInput]);

  const teaspoons = (sugarGramsInput / 4).toFixed(1);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="grid lg:grid-cols-3 gap-6 items-stretch">
        <div className="lg:col-span-2 glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <KurdFitLogoBadge size="xs" />
                <h2 className="text-2xl font-bold text-white">
                  {t(
                    dialect,
                    `بنکەدراوەی ${KURDISH_FOODS.length} خواردنی کوردی و کیتۆ`,
                    `بنکەدراڤا ${KURDISH_FOODS.length} خوارنێن کوردی و کیتۆ`
                  )}
                </h2>
              </div>
              <button
                type="button"
                onClick={onToggleRamadan}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                  ramadanMode
                    ? 'bg-cyan-400 text-slate-950'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {ramadanMode
                  ? tr('دۆخی ڕەمەزان چالاکە', 'شێوازێ ڕەمەزانێ یێ چالاکە')
                  : tr('چالاککردنی دۆخی ڕەمەزان', 'چالاککرنا شێوازێ ڕەمەزانێ')}
              </button>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {tr(
                'لە یاپراخ و بریانی و سەروپێوە تاکو کەباب و کلانە و شلەکان — هەموویان بە کالۆری، پڕۆتین، چەوری، کاربی سافی و ڕێنمایی گۆڕین بۆ کیتۆ.',
                'ژ یاپراخ و بریانی و سەروپێ هەتا کەباب و کلانە و شۆربان — هەمی ب کالۆری، پڕۆتین، چەوری، کاربێ سافی و ڕێنماییا گوهۆڕینێ بۆ کیتۆ.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'db', label: tr('خواردنە کوردییەکان', 'خوارنێن کوردی') },
              { id: 'barcode', label: tr('پشکنینی پێکهاتە و شەکری شاراوە', 'پشکنینا پێکهاتە و شەکرێ ڤەشارتی') },
              { id: 'grocery', label: tr('لیستی سوپەرمارکێت', 'لیستا سوپەرمارکێتێ') },
              { id: 'portions', label: tr('پێوانە بێ تەرازوو (دەست)', 'پیڤان بێ تەرازوو (دەست)') },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubTool(item.id as typeof subTool)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  subTool === item.id
                    ? 'bg-lime-400 text-slate-950'
                    : 'bg-slate-900 border border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <AnimatedImage
          src={APP_MEDIA.kurdishKetoFeast}
          alt={tr('سفرەی خواردنە کوردییەکان و کیتۆ', 'سفرا خوارنێن کوردی و کیتۆ')}
          aspectClassName="h-full min-h-[190px] rounded-2xl border border-white/10"
          fallbackTitle={tr('سفرەی خواردنە کوردییەکان', 'سفرا خوارنێن کوردی')}
        />
      </div>

      {loggedBanner && (
        <div className="rounded-xl bg-lime-400/15 border border-lime-400/40 px-4 py-3 text-sm text-lime-200 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-lime-400 shrink-0" aria-hidden="true" />
          {loggedBanner}
        </div>
      )}

      {subTool === 'barcode' && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">{tr('سکانەری پێکهاتە و هۆشداریی دژە-کیتۆ', 'سکانەرا پێکهاتان و هۆشدارییا دژە-کیتۆ')}</h3>
            <p className="text-xs text-slate-400">
              {tr('پێکهاتەکانی سەر پاکەت بنووسە یان پێستی بکە بۆ ئاشکراکردنی شەکری شاراوە و ماددە قەدەغەکان:', 'پێکهاتێن سەر پاکێتی بنڤیسە یان کۆپی بکە بۆ ئاشکراکرنا شەکرێ ڤەشارتی و ماددێن قەدەغەکری:')}
            </p>
            <textarea
              rows={4}
              value={ingredientInput}
              onChange={(e) => setIngredientInput(e.target.value)}
              className="w-full rounded-xl bg-slate-900 border border-white/10 p-3 text-sm text-white focus:outline-none focus:border-lime-400"
            />
            {detectedAntiKeto.length > 0 ? (
              <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 p-4 space-y-2">
                <div className="flex items-center gap-2 text-rose-300 font-bold text-sm">
                  <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                  {tr('ئاگاداریی سوور: دژە-کیتۆ دۆزرایەوە!', 'ئاگەهدارییا سۆر: دژە-کیتۆ هاتە دیتن!')}
                </div>
                <p className="text-xs text-rose-200">
                  {tr('ئەم ماددانە دەتکەنە دەرەوەی کیتۆسز:', 'ئەڤ ماددە تە دئێخنە دەرڤەی کیتۆسیسێ:')} {detectedAntiKeto.join(' ، ')}
                </p>
              </div>
            ) : (
              <div className="rounded-xl bg-lime-400/15 border border-lime-400/40 p-4 text-sm text-lime-200 font-semibold">
                {tr('هیچ شەکر یان نیشاستەیەکی شاراوەی دژە-کیتۆ نەدۆزرایەوە.', 'چ شەکر یان نیشاستەیەکا ڤەشارتی یا دژە-کیتۆ نەهاتە دیتن.')}
              </div>
            )}
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">{tr('ئاشکراکەری شەکری شاراوە (بە کەوچکی چا)', 'ئاشکراکەرا شەکرێ ڤەشارتی (ب کەوچکێ چایێ)')}</h3>
            <p className="text-xs text-slate-400">
              {tr('بڕی شەکر بە گرام لەسەر پاکەتەکە بنووسە تا بزانیت چەند کەوچکی چا شەکرە:', 'بڕا شەکری ب گرام ل سەر پاکێتی بنڤیسە دا بزانی چەند کەوچکێن چایێ شەکرە:')}
            </p>
            <div className="flex items-center gap-4">
              <input
                type="number"
                min={0}
                max={300}
                value={sugarGramsInput}
                onChange={(e) => setSugarGramsInput(Number(e.target.value) || 0)}
                className="w-28 rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-lg font-mono-num font-bold text-white"
              />
              <span className="text-sm text-slate-300">{tr('گرام شەکر =', 'گرام شەکر =')}</span>
              <span className="text-2xl font-mono-num font-extrabold text-orange-400">
                {teaspoons} {tr('کەوچکی چا', 'کەوچکێن چایێ')}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-2">
              {Array.from({ length: Math.min(20, Math.round(Number(teaspoons))) }).map((_, i) => (
                <span
                  key={i}
                  className="w-6 h-6 rounded-lg bg-orange-400/20 border border-orange-400/40 flex items-center justify-center text-xs"
                  title={tr('کەوچکی چای شەکر', 'کەوچکێ چایێ یێ شەکری')}
                >
                  🥄
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTool === 'grocery' && (
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <ShoppingBasket className="w-5 h-5 text-lime-400" aria-hidden="true" />
              {tr('لیستی بازاڕکردنی کیتۆ بە ڕیزبەندی سوپەرمارکێت', 'لیستا بازارکرنا کیتۆ ب ڕێزبەندا سوپەرمارکێتێ')}
            </h3>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newGrocery}
              onChange={(e) => setNewGrocery(e.target.value)}
              placeholder={tr('پێداویستییەکی نوێ زیاد بکە...', 'پێدڤییەکا نوو زێدە بکە...')}
              className="flex-1 rounded-xl bg-slate-900 border border-white/10 px-4 py-2.5 text-sm text-white"
            />
            <button
              type="button"
              onClick={() => {
                if (!newGrocery.trim()) return;
                setGroceryItems((p) => [newGrocery.trim(), ...p]);
                setNewGrocery('');
              }}
              className="px-4 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-bold text-sm whitespace-nowrap"
            >
              {tr('زیادکردن', 'زێدەکرن')}
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {groceryItems.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-2 rounded-xl bg-slate-900/80 border border-white/10 px-4 py-3 text-sm text-slate-200"
              >
                <span>{tr(item)}</span>
                <button
                  type="button"
                  onClick={() => setGroceryItems((p) => p.filter((_, i) => i !== idx))}
                  className="text-xs text-slate-400 hover:text-rose-400"
                >
                  {tr('لابردن', 'لادان')}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTool === 'portions' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { title: tr('گۆشت و ماسی (پڕۆتین)', 'گۆشت و ماسی (پڕۆتین)'), guide: tr('قەبارەی لەپی دەستت', 'قەبارەیێ لەپا دەستێ تە'), est: tr('١٢٠–١٥٠ گرام · ٣٠ گ پڕۆتین', '١٢٠–١٥٠ گرام · ٣٠ گ پڕۆتین') },
            { title: tr('سەوزەی تازە و سەلاتە', 'سەوزەیێ تازە و زەلاتە'), guide: tr('دوو مستی تەواوی دەست', 'دوو مستێن تەمام یێن دەستی'), est: tr('١٥٠ گرام · ٣–٥ گ کاربی سافی', '١٥٠ گرام · ٣–٥ گ کاربێ سافی') },
            { title: tr('چەوری و کەرە و ڕۆن', 'چەوری و نیڤشک و ڕوین'), guide: tr('قەبارەی سەری پەنجە گەورە', 'قەبارەیێ سەرێ تبلێ مەزن'), est: tr('١٥ گرام · ١٣٥ کالۆری', '١٥ گرام · ١٣٥ کالۆری') },
            { title: tr('مەغز و گوێز و بادەم', 'مەغز و گویز و بادەم'), guide: tr('یەک لەپی بچووکی ناوچەنگ', 'ئێک لەپا بچووک یا ناڤدەستی'), est: tr('٣٠ گرام · ٣ گ کاربی سافی', '٣٠ گرام · ٣ گ کاربێ سافی') },
          ].map((g) => (
            <div key={g.title} className="glass-panel rounded-2xl p-5 space-y-2">
              <h4 className="font-bold text-lime-300 text-base">{g.title}</h4>
              <p className="text-sm text-white font-semibold">{g.guide}</p>
              <p className="text-xs text-slate-400 font-mono-num">{g.est}</p>
            </div>
          ))}
        </div>
      )}

      {subTool === 'db' && (
        <>
          <div className="glass-panel rounded-2xl p-4 space-y-4">
            <div className="grid md:grid-cols-3 gap-3">
              <div className="relative md:col-span-1">
                <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" aria-hidden="true" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={tr('گەڕان: یاپراخ، کەباب، سەروپێ، بریانی...', 'گەڕیان: یاپراخ، کەباب، سەروپێ، بریانی...')}
                  className="w-full rounded-xl bg-slate-900 border border-white/10 pr-10 pl-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-lime-400"
                />
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-400 whitespace-nowrap">{tr('جۆری ژەم:', 'جۆرێ دانی:')}</label>
                <select
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value as MealEntry['mealType'])}
                  className="flex-1 rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm text-white"
                >
                  <option value="breakfast">{tr('نانی بەیانی', 'نانێ سپێدێ')}</option>
                  <option value="lunch">{tr('نانی نیوەڕۆ', 'نانێ نیڤرۆ')}</option>
                  <option value="dinner">{tr('نانی ئێوارە', 'نانێ ئێڤاری')}</option>
                  <option value="snack">{tr('سناک', 'سناک')}</option>
                  <option value="suhoor">{tr('پارشێو (ڕەمەزان)', 'پاشێڤ (ڕەمەزان)')}</option>
                  <option value="iftar">{tr('بەربانگ (ڕەمەزان)', 'بەربانگ (ڕەمەزان)')}</option>
                </select>
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setKetoOnly((v) => !v)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                    ketoOnly
                      ? 'bg-lime-400 text-slate-950'
                      : 'bg-slate-900 border border-white/10 text-slate-300'
                  }`}
                >
                  {tr('تەنها خواردنە کیتۆکان', 'بتنێ خوارنێن کیتۆ')} ({KURDISH_FOODS.filter((d) => d.isKeto).length})
                </button>
                <span className="text-xs text-slate-400 font-mono-num">
                  {tr('پیشاندراو:', 'نیشاندایی:')} {filteredDishes.length}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(catLabels) as Array<FoodCategory | 'all'>).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    category === cat
                      ? 'bg-cyan-400 text-slate-950 font-bold'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {catLabels[cat]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDishes.slice(0, 60).map((dish) => {
              const isFav = favorites.includes(dish.id);
              return (
                <div
                  key={dish.id}
                  className="glass-panel rounded-2xl p-4 flex flex-col justify-between gap-3 border border-white/10 hover:border-lime-400/30 transition-colors"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-white text-base leading-snug">
                        {dialect === 'badini' && dish.nameBadini ? dish.nameBadini : tr(dish.nameKu)}
                      </h4>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(dish.id)}
                        aria-label={tr('دڵخواز', 'دلخواز')}
                        className={`p-1.5 rounded-lg transition-colors ${
                          isFav ? 'text-rose-400 bg-rose-500/10' : 'text-slate-500 hover:text-slate-200'
                        }`}
                      >
                        <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span>{catLabels[dish.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tr(dish.servingKu)}</span>
                      <span aria-hidden="true">·</span>
                      <span className={dish.isKeto ? 'text-lime-400 font-semibold' : 'text-orange-300'}>
                        {dish.isKeto ? tr('کیتۆ گونجاوە', 'بۆ کیتۆ گونجایییە') : tr('کاربی بەرز', 'کاربێ بلند')}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-2 pt-2 text-center font-mono-num">
                      <div className="rounded-lg bg-slate-900/90 p-2">
                        <div className="text-[11px] text-slate-400">{tr('کالۆری', 'کالۆری')}</div>
                        <div className="text-sm font-bold text-white">{dish.calories}</div>
                      </div>
                      <div className="rounded-lg bg-slate-900/90 p-2">
                        <div className="text-[11px] text-slate-400">{tr('پڕۆتین', 'پڕۆتین')}</div>
                        <div className="text-sm font-bold text-cyan-300">{dish.protein}{tr('گ')}</div>
                      </div>
                      <div className="rounded-lg bg-slate-900/90 p-2">
                        <div className="text-[11px] text-slate-400">{tr('چەوری', 'چەوری')}</div>
                        <div className="text-sm font-bold text-amber-300">{dish.fat}{tr('گ')}</div>
                      </div>
                      <div className="rounded-lg bg-slate-900/90 p-2">
                        <div className="text-[11px] text-slate-400">{tr('کارب', 'کارب')}</div>
                        <div className="text-sm font-bold text-lime-300">{dish.netCarbs}{tr('گ')}</div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 pt-1 leading-relaxed flex items-start gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-lime-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{tr(dish.ketoTipKu)}</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleQuickLog(dish)}
                    className="w-full py-2.5 rounded-xl bg-lime-400/15 hover:bg-lime-400 text-lime-300 hover:text-slate-950 font-bold text-xs transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    {tr('تۆمارکردن لە ژەمی ئەمڕۆدا', 'تۆمارکرن د دانێ ئەڤرۆ دا')}
                  </button>
                </div>
              );
            })}
          </div>

          {filteredDishes.length > 60 && (
            <p className="text-center text-xs text-slate-400">
              {filteredDishes.length - 60} {tr('خواردنی تریش لە بنکەدراوەکەدا هەن — ناوی خواردنەکە لە گەڕاندا بنووسە بۆ دۆزینەوەی خێرا.', 'خوارنێن دی ژی د بنکەدراڤێ دا هەنە — ناڤێ خوارنێ د گەڕیانێ دا بنڤیسە بۆ دیتنا بلەز.')}
            </p>
          )}
        </>
      )}

      {loggedMealsToday.length > 0 && (
        <div className="glass-panel rounded-2xl p-5 space-y-3">
          <h3 className="text-base font-bold text-white">{tr('ژەمە تۆمارکراوەکانی ئەمڕۆ', 'دانێن تۆمارکری یێن ئەڤرۆ')} ({loggedMealsToday.length})</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {loggedMealsToday.map((m, idx) => (
              <div key={m.id || idx} className="rounded-xl bg-slate-900/80 border border-white/10 px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-white truncate">{tr(m.nameKu)}</span>
                <span className="font-mono-num text-lime-300 shrink-0">{m.calories} {tr('ک.ک', 'ک.ک')} · {m.netCarbs}{tr('گ کارب', 'گ کارب')}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
