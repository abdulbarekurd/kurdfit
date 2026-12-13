import React, { useMemo, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { Check, Clock, Copy, CreditCard, Crown, ExternalLink, ImagePlus, Lock, Send, Tag, Trash2, X } from 'lucide-react';
import { db } from '../firebase';
import { DiscountCode, PaymentMethodId, PaymentRequest, UserProfile, VipPlanId } from '../types/zindoofit';
import { useTr } from '../context/DialectContext';

interface VipPaymentsViewProps {
  profile: UserProfile | null;
  myRequests: PaymentRequest[];
  trialUsed?: boolean;
  trialDaysLeft?: number;
  onStartFreeTrial?: () => Promise<void>;
  onSubmitPayment: (payload: {
    planId: VipPlanId;
    originalAmountIqd: number;
    discountCode?: string;
    discountAmountIqd?: number;
    amountIqd: number;
    paymentMethod: PaymentMethodId;
    transactionRef: string;
    note: string;
    receiptImageData?: string;
  }) => Promise<void>;
  onSignIn: () => void;
}

async function compressReceiptImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('decode_failed'));
      img.onload = () => {
        const maxDim = 760;
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('canvas_failed'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        let quality = 0.72;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 180000 && quality > 0.25) {
          quality -= 0.12;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > 205000) {
          reject(new Error('too_large'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

const VIP_PLANS: Array<{
  id: VipPlanId;
  titleKu: string;
  durationKu: string;
  audienceKu: string;
  priceIqd: number;
  priceTextKu: string;
  featuresKu: string[];
}> = [
  {
    id: 'monthly_lite',
    titleKu: 'پاکێجی مانگانە',
    durationKu: 'ماوە: ٣٠ ڕۆژ',
    audienceKu: 'بۆ دەستپێکی کیتۆ و جیم',
    priceIqd: 5000,
    priceTextKu: '٥,٠٠٠ دینار / مانگ',
    featuresKu: [
      '٣٠ پرسیار لە ڕۆژێکدا لە زیرەکی دەستکرد (بێبەرامبەر: تەنها ٥ هەتاهەتایی)',
      'ڕووکاری زێڕین و ڕەش + جلی VIP بۆ پاندا',
      'نیشانەی PRO و VIP و شاردنەوەی داتا لە ئەندامان',
    ],
  },
  {
    id: 'quarterly_pro',
    titleKu: 'پاکێجی ٣ مانگە (باشترین نرخ)',
    durationKu: 'ماوە: ٩٠ ڕۆژ',
    audienceKu: 'بۆ گەیشتن بە ئامانجی سەرەکی',
    priceIqd: 12000,
    priceTextKu: '١٢,٠٠٠ دینار / ٣ مانگ',
    featuresKu: [
      'هەموو تایبەتمەندییەکانی VIP بێسنوور',
      'دروستکردنی خشتەی خواردن و جیمی تایبەت',
      'چاودێریی کیتۆن و شەکر و ڕاپۆڕتی PDF',
    ],
  },
  {
    id: 'yearly_vip',
    titleKu: 'پاکێجی ساڵانەی VIP',
    durationKu: 'ماوە: ٣٦٥ ڕۆژ',
    audienceKu: 'بۆ بەردەوامی و لەشجوانی ساڵانە',
    priceIqd: 35000,
    priceTextKu: '٣٥,٠٠٠ دینار / ساڵ',
    featuresKu: [
      'داشکاندنی ٤٢٪ بە بەراورد بە مانگانە',
      'ئامرازی تەواوی ١٤٠+ تایبەتمەندی بێ قفڵ',
      'پشتگیریی خێرای چالاککردن و نیشانەی VIP',
    ],
  },
];

const PAYMENT_METHODS: Array<{
  id: PaymentMethodId;
  nameKu: string;
  accountInfo: string;
  hintKu: string;
  enabled: boolean;
}> = [
  { id: 'fib', nameKu: 'FIB (بانکی یەکەمی عێراق)', accountInfo: '07517674074', hintKu: 'گواستنەوەی ڕاستەوخۆ لە ئەپی FIB بۆ 07517674074', enabled: true },
  { id: 'fastpay', nameKu: 'FastPay (فاستپەی)', accountInfo: 'بەمزوانە', hintKu: 'بەمزوانە بەردەست دەبێت', enabled: false },
  { id: 'zaincash', nameKu: 'ZainCash (زەین کاش)', accountInfo: 'بەمزوانە', hintKu: 'بەمزوانە بەردەست دەبێت', enabled: false },
  { id: 'asiahawala', nameKu: 'AsiaHawala (ئاسیا حەواڵە)', accountInfo: 'بەمزوانە', hintKu: 'بەمزوانە بەردەست دەبێت', enabled: false },
  { id: 'bank_transfer', nameKu: 'حەواڵەی بانکی', accountInfo: 'بەمزوانە', hintKu: 'بەمزوانە بەردەست دەبێت', enabled: false },
  { id: 'card', nameKu: 'کارت (Visa / Mastercard)', accountInfo: 'بەمزوانە', hintKu: 'بەمزوانە بەردەست دەبێت', enabled: false },
  { id: 'digital_link', nameKu: 'لینکی دیجیتاڵی', accountInfo: 'بەمزوانە', hintKu: 'بەمزوانە بەردەست دەبێت', enabled: false },
];

export const VipPaymentsView: React.FC<VipPaymentsViewProps> = ({
  profile,
  myRequests,
  trialUsed = false,
  trialDaysLeft = 0,
  onStartFreeTrial,
  onSubmitPayment,
  onSignIn,
}) => {
  const { tr } = useTr();
  const [selectedPlan, setSelectedPlan] = useState<VipPlanId>('quarterly_pro');
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodId>('fib');
  const [transactionRef, setTransactionRef] = useState('');
  const [note, setNote] = useState('');
  const [receiptImageData, setReceiptImageData] = useState<string>('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<DiscountCode | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  const activePlan = VIP_PLANS.find((p) => p.id === selectedPlan) || VIP_PLANS[1];
  const activeMethod = PAYMENT_METHODS.find((m) => m.id === selectedMethod && m.enabled) || PAYMENT_METHODS[0];

  const priceBreakdown = useMemo(() => {
    const orig = activePlan.priceIqd;
    if (!appliedCoupon) {
      return { originalIqd: orig, discountIqd: 0, finalIqd: orig };
    }
    const rawDiscount =
      appliedCoupon.discountType === 'percent'
        ? Math.round((orig * appliedCoupon.discountValue) / 100)
        : Math.min(orig, appliedCoupon.discountValue);
    const discountIqd = Math.max(0, Math.min(orig, rawDiscount));
    return {
      originalIqd: orig,
      discountIqd,
      finalIqd: Math.max(0, orig - discountIqd),
    };
  }, [activePlan.priceIqd, appliedCoupon]);

  const paidDaysRemaining =
    profile?.vipStatus === 'active' && profile.vipExpiresAtMs && profile.vipExpiresAtMs > Date.now()
      ? Math.max(1, Math.ceil((profile.vipExpiresAtMs - Date.now()) / (1000 * 60 * 60 * 24)))
      : 0;

  const handleValidateCoupon = async () => {
    setCouponError(null);
    const normalized = couponInput.trim().toUpperCase();
    if (!normalized) {
      setCouponError(tr('تکایە کۆدی داشکاندن بنووسە.', 'هیڤیە کۆدێ داشکاندنێ بنڤیسە.'));
      return;
    }
    if (!/^[A-Z0-9_-]{2,32}$/.test(normalized)) {
      setCouponError(tr('شێوازی کۆد نادروستە.', 'شێوازێ کۆدی یێ خەلەتە.'));
      return;
    }
    if (!profile) {
      onSignIn();
      return;
    }
    setCouponLoading(true);
    try {
      const snap = await getDoc(doc(db, 'discount_codes', normalized));
      if (!snap.exists()) {
        setAppliedCoupon(null);
        setCouponError(tr('ئەم کۆدەی داشکاندن بوونی نییە.', 'ئەڤ کۆدێ داشکاندنێ نینە.'));
        return;
      }
      const data = snap.data() as DiscountCode;
      const now = Date.now();
      if (!data.active) {
        setAppliedCoupon(null);
        setCouponError(tr('ئەم کۆدە لە ئێستادا ناچالاک کراوە.', 'ئەڤ کۆدە نوکە نەچالاکە.'));
        return;
      }
      if (now < data.startsAtMs) {
        setAppliedCoupon(null);
        setCouponError(tr('ماوەی کارکردنی ئەم کۆدە هێشتا دەستی پێ نەکردووە.', 'دەمێ کارکرنا ڤی کۆدی هێشتا دەست پێ نەکریە.'));
        return;
      }
      if (now > data.expiresAtMs) {
        setAppliedCoupon(null);
        setCouponError(tr('ماوەی ئەم کۆدە بەسەرچووە.', 'ماوێ ڤی کۆدی ب سەر چوویە.'));
        return;
      }
      if (data.usedCount >= data.maxUses) {
        setAppliedCoupon(null);
        setCouponError(tr('سنووری بەکارهێنانی ئەم کۆدە تەواو بووە.', 'سنۆرێ بکارئینانا ڤی کۆدی تەمام بوویە.'));
        return;
      }
      setAppliedCoupon(data);
    } catch {
      setAppliedCoupon(null);
      setCouponError(tr('نەتوانرا کۆدەکە بپشکنرێت؛ دووبارە هەوڵبدە.', 'نەشیا کۆد بهێتە پشکنین؛ دووبارە هەولبدە.'));
    } finally {
      setCouponLoading(false);
    }
  };

  const handleCopy = async (key: string, value: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        throw new Error('clipboard_unavailable');
      }
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      try {
        const area = document.createElement('textarea');
        area.value = value;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
        setCopiedKey(key);
        window.setTimeout(() => setCopiedKey(null), 2000);
      } catch {
        setCopiedKey(null);
      }
    }
  };

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setUploadError(null);
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError(tr('تکایە تەنها فایلی وێنە هەڵبژێرە.', 'هیڤیە بتنێ فایلێ وێنەی هەلبژێرە.'));
      return;
    }
    try {
      const compressed = await compressReceiptImage(file);
      setReceiptImageData(compressed);
    } catch {
      setUploadError(
        tr(
          'نەتوانرا وێنەکە پەسەند بکرێت، تکایە وێنەیەکی تر (سکرینشۆت) هەڵبژێرە.',
          'نەشیا وێنە بهێتە پەسەندکرن، هیڤیە وێنەیەکێ دی (سکرینشۆت) هەلبژێرە.'
        )
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      onSignIn();
      return;
    }
    const effectiveRef =
      priceBreakdown.finalIqd === 0 && !transactionRef.trim()
        ? `COUPON-${appliedCoupon?.code || 'FREE'}`
        : transactionRef.trim();
    if (!effectiveRef) return;
    setSubmitting(true);
    setSubmitMessage(null);
    try {
      await onSubmitPayment({
        planId: activePlan.id,
        originalAmountIqd: priceBreakdown.originalIqd,
        discountCode: appliedCoupon?.code,
        discountAmountIqd: priceBreakdown.discountIqd,
        amountIqd: priceBreakdown.finalIqd,
        paymentMethod: 'fib',
        transactionRef: effectiveRef,
        note: note.trim(),
        receiptImageData: receiptImageData || undefined,
      });
      setTransactionRef('');
      setNote('');
      setReceiptImageData('');
      setAppliedCoupon(null);
      setCouponInput('');
      setSubmitMessage(
        tr(
          'داواکاریی پشتڕاستکردنەوەی پارەدان و وێنەی پسوولە بە سەرکەوتوویی نێردران و دوای پشکنینی ئەدمین چالاک دەبێت.',
          'داخوازیناما پشتڕاستکرنا پارەدانێ و وێنێ وەسلێ ب سەرکەفتی هاتنە هنارتن و پشتی پشکنینا ئەدمینی دێ چالاک بیت.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappReceiptText = encodeURIComponent(
    tr(
      `سڵاو، پارەدانم بۆ کوردفیت VIP ئەنجامدا.\nئیمێڵ: ${profile?.email || '-'}\nپاکێج: ${activePlan.titleKu}\nڕێگەی پارەدان: ${activeMethod.nameKu}\nژمارەی پڕۆسە: ${transactionRef || 'هاوپێچ دەکرێت'}`,
      `سلاڤ، من پارەدانا خۆ بۆ کوردفیت VIP ئەنجام دا.\nئیمێل: ${profile?.email || '-'}\nپاکێج: ${tr(activePlan.titleKu)}\nڕێکا پارەدانێ: ${tr(activeMethod.nameKu)}\nژمارا پرۆسێ: ${transactionRef || 'دێ هێتە هاوپێچکرن'}`
    )
  );

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Crown className="w-6 h-6 text-amber-400" aria-hidden="true" />
            {tr('پاکێجەکانی ئەندامێتی VIP و پارەدان بە FIB', 'پاکێجێن ئەندامبوونا VIP و پارەدان ب FIB')}
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            {tr(
              'پارەدانی ئێستا تەنها لە ڕێگەی FIB بۆ ژمارەی 07517674074 چالاکە — دوای پەسەندکردن ڕاستەوخۆ تەواوی ئەپ دەبێتە زێڕین و ڕەش.',
              'پارەدانا نوکە بتنێ ب ڕێیا FIB بۆ ژمارە 07517674074 چالاکە — پشتی پەسەندکرنێ ڕاستەوخۆ هەمی ئەپ دبیتە زێڕین و ڕەش.'
            )}
          </p>
        </div>

        {profile && (
          <div className="flex items-center gap-2 rounded-xl bg-slate-900 border border-white/10 px-3.5 py-2 text-xs">
            <span className="text-slate-400">{tr('دۆخی ئێستا:', 'ڕەوشا نوکە:')}</span>
            <span className="font-bold text-lime-400 font-mono-num">
              {profile.vipStatus === 'active'
                ? paidDaysRemaining > 0
                  ? tr(`VIP چالاکە (${paidDaysRemaining} ڕۆژ ماوە)`, `VIP چالاکە (${paidDaysRemaining} ڕۆژ ماینە)`)
                  : tr('VIP چالاکە', 'VIP چالاکە')
                : trialDaysLeft > 0
                ? tr(`تاقیکردنەوەی خۆڕایی (${trialDaysLeft} ڕۆژ ماوە)`, `جەرباندنا بێ بەرامبەر (${trialDaysLeft} ڕۆژ ماینە)`)
                : profile.vipStatus === 'pending'
                ? tr('لە چاوەڕوانیی پەسەندکردندایە', 'ل چاڤەڕێیا پەسەندکرنێ دایە')
                : tr('بەکارهێنەری ئاسایی', 'بکارهێنەرێ ئاسایی')}
            </span>
          </div>
        )}
      </div>

      {/* One-Time 7-Day Free Trial Banner */}
      <div className="rounded-2xl border border-amber-400/45 bg-gradient-to-r from-amber-500/15 via-slate-900/90 to-lime-500/10 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-sm font-extrabold text-amber-300 flex items-center gap-2">
            <Clock className="w-4 h-4" aria-hidden="true" />
            {tr(
              'سیستەمی ٧ ڕۆژی خۆڕایی VIP (تەنها یەک جار بۆ هەر هەژمارێک)',
              'سیستەمێ ٧ ڕۆژێن بێ بەرامبەر یێ VIP (بتنێ ئێک جار بۆ هەر هەژمارەکێ)'
            )}
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {trialDaysLeft > 0
              ? tr(
                  `تاقیکردنەوەی خۆڕاییت ئێستا چالاکە و ${trialDaysLeft} ڕۆژت ماوە تا کۆتایی بێت.`,
                  `جەرباندنا تە یا بێ بەرامبەر نوکە چالاکە و ${trialDaysLeft} ڕۆژ ماینە هەتا بدوماهی بهێت.`
                )
              : trialUsed
              ? tr(
                  'تاقیکردنەوەی ٧ ڕۆژەی خۆڕاییت پێشتر بەکارهێنراوە؛ تەنها یەک جار بۆ هەر بەکارهێنەرێک ڕێگەپێدراوە.',
                  'جەرباندنا تە یا ٧ ڕۆژی یا بێ بەرامبەر بەری نوکە هاتیە بکارئینان؛ بتنێ ئێک جار بۆ هەر بکارهێنەرەکی ڕێگەپێدایە.'
                )
              : tr(
                  'هەموو بەکارهێنەرێکی نوێ دەتوانێت یەک جار بێ بەرامبەر بۆ ماوەی ٧ ڕۆژ هەموو تایبەتمەندییەکانی VIP تاقی بکاتەوە.',
                  'هەر بکارهێنەرەکێ نوو دشێت ئێک جار بێ بەرامبەر بۆ ماوێ ٧ ڕۆژان هەمی تایبەتمەندیێن VIP بجەربینیت.'
                )}
          </p>
        </div>

        {onStartFreeTrial && (
          trialUsed ? (
            <div className="px-4 py-2.5 rounded-xl bg-slate-900 border border-white/15 text-xs font-bold text-slate-400 flex items-center gap-1.5 whitespace-nowrap">
              <Lock className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              {trialDaysLeft > 0
                ? tr(`چالاکە (${trialDaysLeft} ڕۆژ ماوە)`, `چالاکە (${trialDaysLeft} ڕۆژ ماینە)`)
                : tr('پێشتر بەکارهێنراوە (١ جار)', 'بەری نوکە هاتیە بکارئینان (١ جار)')}
            </div>
          ) : (
            <button
              type="button"
              onClick={onStartFreeTrial}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-lime-300 text-slate-950 font-extrabold text-xs hover:brightness-105 whitespace-nowrap shadow-lg"
            >
              {tr('چالاککردنی ٧ ڕۆژی خۆڕایی (یەک جار)', 'چالاککرنا ٧ ڕۆژێن بێ بەرامبەر (ئێک جار)')}
            </button>
          )
        )}
      </div>

      {/* Pricing Plans */}
      <div className="grid md:grid-cols-3 gap-5">
        {VIP_PLANS.map((plan) => {
          const active = selectedPlan === plan.id;
          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => setSelectedPlan(plan.id)}
              className={`text-right rounded-2xl p-5 border transition-all flex flex-col justify-between gap-4 ${
                active
                  ? 'bg-amber-400/12 border-amber-400 shadow-lg shadow-amber-400/10'
                  : 'glass-panel border-white/10 hover:border-white/25'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">{tr(plan.audienceKu)}</span>
                  <span className="font-mono-num text-amber-300 font-bold">{tr(plan.durationKu)}</span>
                </div>
                <h3 className="text-lg font-bold text-white">{tr(plan.titleKu)}</h3>
                <div className="text-2xl font-extrabold font-mono-num text-lime-400">{tr(plan.priceTextKu)}</div>
                <ul className="space-y-1.5 pt-2 text-xs text-slate-300">
                  {plan.featuresKu.map((f) => (
                    <li key={f} className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-lime-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{tr(f)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="text-xs font-bold text-amber-300">
                {active ? tr('✓ هەڵبژێردراوە', '✓ هاتیە هەلبژارتن') : tr('هەڵبژاردنی ئەم پاکێجە', 'هەلبژارتنا ڤی پاکێجی')}
              </div>
            </button>
          );
        })}
      </div>

      {/* 7 Payment Methods & Confirmation Form */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-cyan-400" aria-hidden="true" />
            {tr('ڕێگەی پارەدان (ئێستا تەنها FIB چالاکە)', 'ڕێکا پارەدانێ (نوکە بتنێ FIB چالاکە)')}
          </h3>

          <div className="rounded-xl bg-amber-400/10 border border-amber-400/40 p-3 text-xs font-bold text-amber-200 leading-relaxed flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
            <span>
              {tr(
                'بەمزوانە هەموو ڕێگاکانی پارەدان لە کوردفیت بەردەست دەبێت',
                'ب نێزیکی هەمی ڕێکێن پارەدانێ د کوردفیت دا دێ بەردەست بن'
              )}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-2.5">
            {PAYMENT_METHODS.map((m) => {
              const active = m.enabled && selectedMethod === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={!m.enabled}
                  onClick={() => {
                    if (m.enabled) setSelectedMethod(m.id);
                  }}
                  className={`p-3 rounded-xl border text-right transition-colors ${
                    !m.enabled
                      ? 'bg-slate-950/60 border-white/5 text-slate-500 opacity-60 cursor-not-allowed'
                      : active
                      ? 'bg-cyan-400/15 border-cyan-400 text-white'
                      : 'bg-slate-900/80 border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{tr(m.nameKu)}</span>
                    {m.enabled ? (
                      <span className="text-[10px] font-extrabold text-lime-400">{tr('✓ چالاکە', '✓ چالاکە')}</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300/80">
                        <Lock className="w-3 h-3" aria-hidden="true" />
                        {tr('بەمزوانە', 'ب نێزیکی')}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{tr(m.hintKu)}</div>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl bg-slate-900 border border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs text-slate-400">
                  {tr(`زانیاریی ناردن بۆ ${activeMethod.nameKu}:`, `پێزانینێن هنارتنێ بۆ ${tr(activeMethod.nameKu)}:`)}
                </div>
                <div className="text-sm font-mono-num font-bold text-lime-300 mt-0.5" dir="ltr">
                  {activeMethod.accountInfo}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('method', activeMethod.accountInfo)}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                {copiedKey === 'method' ? tr('کۆپی کرا', 'هاتە کۆپیکرن') : tr('کۆپیکردن', 'کۆپیکرن')}
              </button>
            </div>
          </div>
        </div>

        {/* Submit Payment Confirmation + Discount Code */}
        <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 space-y-4">
          <h3 className="text-lg font-bold text-white">
            {tr('ناردنی پشتڕاستکردنەوەی پارەدان', 'هنارتنا پشتڕاستکرنا پارەدانێ')}
          </h3>

          {/* Discount Code Entry & Real-Time Price Breakdown */}
          <div className="rounded-xl bg-slate-900/90 border border-amber-400/35 p-4 space-y-3">
            <label className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" aria-hidden="true" />
              {tr('کۆدی داشکاندن (ئەگەر هەتە):', 'کۆدێ داشکاندنێ (ئەگەر تە هەبیت):')}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                dir="ltr"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="GOGGINS25"
                className="flex-1 rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-xs font-mono-num font-bold text-white uppercase"
              />
              {appliedCoupon ? (
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponInput('');
                    setCouponError(null);
                  }}
                  className="px-3 py-2 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-bold flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> {tr('لابردن', 'لادان')}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={couponLoading}
                  onClick={handleValidateCoupon}
                  className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs whitespace-nowrap disabled:opacity-50"
                >
                  {couponLoading ? tr('دەپشکنرێت...', 'دهێتە پشکنین...') : tr('پشکنین و جێبەجێکردن', 'پشکنین و بجهئینان')}
                </button>
              )}
            </div>

            {couponError && <div className="text-xs text-rose-300 font-semibold">{couponError}</div>}

            <div className="rounded-xl bg-slate-950/90 border border-white/10 p-3 space-y-1.5 text-xs font-mono-num">
              <div className="flex justify-between text-slate-300">
                <span>{tr('نرخی بنەڕەتی پاکێج:', 'بهایێ سەرەکی یێ پاکێجی:')}</span>
                <span>{priceBreakdown.originalIqd.toLocaleString()} IQD</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between text-lime-400 font-bold">
                  <span>
                    {tr('داشکاندن', 'داشکاندن')} ({appliedCoupon.code} ·{' '}
                    {appliedCoupon.discountType === 'percent'
                      ? `${appliedCoupon.discountValue}%`
                      : `${appliedCoupon.discountValue.toLocaleString()} IQD`}
                    ):
                  </span>
                  <span>-{priceBreakdown.discountIqd.toLocaleString()} IQD</span>
                </div>
              )}
              <div className="flex justify-between text-amber-300 font-extrabold text-sm pt-1 border-t border-white/10">
                <span>{tr('نرخی کۆتایی بۆ ناردن:', 'بهایێ دوماهیێ بۆ هنارتنێ:')}</span>
                <span>{priceBreakdown.finalIqd.toLocaleString()} IQD</span>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-400">
            {tr('دوای ناردنی بڕی', 'پشتی هنارتنا بڕێ')}{' '}
            <strong className="text-lime-300 font-mono-num">{priceBreakdown.finalIqd.toLocaleString()} IQD</strong>{' '}
            {tr('لە ڕێگەی', 'ب ڕێیا')}{' '}
            <strong className="text-cyan-300">{tr(activeMethod.nameKu)}</strong>،{' '}
            {tr('ژمارەی پڕۆسە یان تێبینییەکەت لێرە بنووسە:', 'ژمارا پرۆسێ یان تێبینیا خۆ ل ڤێرێ بنڤیسە:')}
          </p>

          <div>
            <label className="text-xs text-slate-300 block mb-1">
              {tr('ژمارەی حەواڵە / پسوولە / دوا ٤ ژمارەی کارت', 'ژمارا حەوالێ / وەسلێ / ٤ ژمارێن دوماهیێ یێن کارتێ')}
            </label>
            <input
              type="text"
              required={priceBreakdown.finalIqd > 0}
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder={
                priceBreakdown.finalIqd === 0
                  ? 'COUPON-FREE'
                  : tr('بۆ نموونە: FP-948271 یان ژمارەی مۆبایلی نێردەر', 'بۆ نموونە: FP-948271 یان ژمارا مۆبایلا هنێرەری')
              }
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div>
            <label className="text-xs text-slate-300 block mb-1">
              {tr('تێبینی (ئارەزوومەندانە)', 'تێبینی (ئارەزوومەندانە)')}
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={tr('زانیاریی زیاتر ئەگەر هەبێت...', 'پێزانینێن زێدەتر ئەگەر هەبن...')}
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs text-slate-300 block">
              {tr('ئەپڵۆدکردنی وێنەی پسوولە / سکرینشۆتی FIB', 'ئەپلۆدکرنا وێنێ وەسلێ / سکرینشۆتا FIB')}
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="cursor-pointer px-4 py-2.5 rounded-xl bg-slate-900 border border-cyan-400/40 hover:border-cyan-300 text-xs font-bold text-cyan-200 inline-flex items-center gap-2 transition-colors">
                <ImagePlus className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                <span>
                  {receiptImageData
                    ? tr('گۆڕینی وێنەی پسوولە', 'گوهۆڕینا وێنێ وەسلێ')
                    : tr('هەڵبژاردن و ئەپڵۆدکردنی وێنە', 'هەلبژارتن و ئەپلۆدکرنا وێنەی')}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/*"
                  onChange={handleReceiptUpload}
                  className="sr-only"
                />
              </label>
              {receiptImageData && (
                <button
                  type="button"
                  onClick={() => setReceiptImageData('')}
                  className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-400/35 text-xs font-bold text-rose-300 inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {tr('لابردن', 'لادان')}
                </button>
              )}
            </div>
            {uploadError && (
              <p className="text-xs text-rose-300 font-semibold">{uploadError}</p>
            )}
            {receiptImageData && (
              <div className="rounded-xl bg-slate-950 border border-lime-400/35 p-2.5 flex items-center gap-3">
                <img
                  src={receiptImageData}
                  alt={tr('وێنەی پسوولەی پارەدان', 'وێنێ وەسلا پارەدانێ')}
                  className="w-20 h-20 rounded-lg object-cover border border-white/15 shrink-0"
                />
                <div className="text-xs text-lime-300 font-semibold">
                  {tr(
                    'وێنەی پسوولە ئامادەیە و لەگەڵ داواکارییەکەت دەگاتە دەستی ئەدمین.',
                    'وێنێ وەسلێ بەرهەڤە و دگەل داخوازیناما تە دگەهیتە دەستێ ئەدمینی.'
                  )}
                </div>
              </div>
            )}
          </div>

          {submitMessage && (
            <div className="rounded-xl bg-lime-400/15 border border-lime-400/40 p-3 text-xs text-lime-200 font-semibold">
              {submitMessage}
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-4 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-bold text-sm hover:bg-lime-300 disabled:opacity-50 flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              {profile
                ? submitting
                  ? tr('دەنێردرێت...', 'دهێتە هنارتن...')
                  : tr('ناردنی دڵنیاکردنەوەی پارەدان', 'هنارتنا پشتڕاستکرنا پارەدانێ')
                : tr('سەرەتا بە گۆگڵ بچۆ ژوورەوە', 'دەستپێکێ ب گۆگڵی هەڕە ژوور')}
            </button>
          </div>

          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-3 text-xs">
            <span className="text-slate-400">
              {tr('ناردنی ڕاستەوخۆی پسوولە:', 'هنارتنا ڕاستەوخۆ یا وەسلێ:')}
            </span>
            <a
              href={`https://wa.me/9647517674074?text=${whatsappReceiptText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 font-semibold"
            >
              {tr('واتساپ', 'واتساپ')} <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={`https://t.me/share/url?url=KurdFit&text=${whatsappReceiptText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-500/20 text-sky-300 hover:bg-sky-500/30 font-semibold"
            >
              {tr('تێلێگرام', 'تێلێگرام')} <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </form>
      </div>

      {myRequests.length > 0 && (
        <div className="glass-panel rounded-2xl p-5 space-y-3">
          <h3 className="text-base font-bold text-white">
            {tr('داواکارییە تۆمارکراوەکانی پارەدانت', 'داخوازینامێن تە یێن تۆمارکری یێن پارەدانێ')}
          </h3>
          <div className="space-y-2">
            {myRequests.map((req) => (
              <div
                key={req.id}
                className="rounded-xl bg-slate-900/90 border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-bold text-white">{req.paymentMethod}</span> ·{' '}
                  <span className="font-mono-num text-slate-300">{req.transactionRef}</span>
                </div>
                <span
                  className={`font-bold ${
                    req.status === 'approved'
                      ? 'text-lime-400'
                      : req.status === 'rejected'
                      ? 'text-rose-400'
                      : 'text-amber-300'
                  }`}
                >
                  {req.status === 'approved'
                    ? tr('پەسەندکراو', 'پەسەندکری')
                    : req.status === 'rejected'
                    ? tr('ڕەتکراوە', 'ڕەتکری')
                    : tr('لە چاوەڕوانیدا', 'ل چاڤەڕێیێ دا')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
