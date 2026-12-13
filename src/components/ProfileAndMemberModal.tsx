import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Barcode,
  Bot,
  Camera,
  Check,
  Crown,
  Dumbbell,
  Eye,
  EyeOff,
  FileText,
  Flame,
  Lock,
  Palette,
  Shield,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import { APP_MEDIA } from '../assets/media';
import { useTr } from '../context/DialectContext';
import { LeaderboardEntry, UserProfile } from '../types/zindoofit';
import { KurdFitLogoBadge } from './KurdFitLogoBadge';
import { PandaHeroRig } from './PandaHeroRig';

const PRESET_AVATARS = [
  { id: 'athlete', label: 'وەرزشکار', labelBadini: 'وەرزشڤان', url: APP_MEDIA.heroZindooFitness },
  { id: 'panda_after', label: 'پاندای پاڵەوان', labelBadini: 'پاندایێ قەهرەمان', url: APP_MEDIA.userPandaAfter },
  { id: 'panda_fit', label: 'پاندای فیت', labelBadini: 'پاندایێ فیت', url: APP_MEDIA.mascotPandaFit },
  { id: 'panda_before', label: 'پاندای سەرەتا', labelBadini: 'پاندایێ دەستپێکێ', url: APP_MEDIA.userPandaBefore },
  { id: 'gym_hiit', label: 'ستۆدیۆی جیم', labelBadini: 'ستۆدیۆیا جیمێ', url: APP_MEDIA.workoutHiitStudio },
];

export const VipBadge: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full font-extrabold tracking-wide bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-slate-950 shadow-md shadow-amber-500/30 ${
      compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
    }`}
  >
    <Crown className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} aria-hidden="true" />
    VIP
  </span>
);

export const ProBadge: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <span
    title="ئەندامی PRO"
    className={`inline-flex items-center gap-1 rounded-full font-black tracking-wider bg-gradient-to-r from-emerald-300 via-cyan-300 to-amber-300 text-slate-950 border border-amber-200/70 shadow-md shadow-emerald-500/25 ${
      compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
    }`}
  >
    <ShieldCheck className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} aria-hidden="true" />
    PRO
  </span>
);

interface ProfileSettingsModalProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile | null;
  googlePhotoUrl?: string | null;
  isVipEffective: boolean;
  onSaveProfile: (patch: {
    displayName: string;
    photoURL: string;
    bioKu: string;
    hideProfileFromOthers: boolean;
  }) => Promise<void>;
}

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  open,
  onClose,
  profile,
  googlePhotoUrl,
  isVipEffective,
  onSaveProfile,
}) => {
  const { tr } = useTr();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || '');
  const [bioKu, setBioKu] = useState(profile?.bioKu || '');
  const [hideProfile, setHideProfile] = useState(Boolean(profile?.hideProfileFromOthers));
  const [saving, setSaving] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setDisplayName(profile?.displayName || '');
    setPhotoURL(profile?.photoURL || googlePhotoUrl || '');
    setBioKu(profile?.bioKu || '');
    setHideProfile(Boolean(profile?.hideProfileFromOthers));
    setUploadError(null);
  }, [open, profile, googlePhotoUrl]);

  if (!open) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 96;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        if (compressed.length > 15500) {
          setUploadError(tr('وێنەکە زۆر قەبارەی گەورەیە؛ تکایە وێنەیەکی تر هەڵبژێرە.', 'قەبارێ وێنەی گەلەک مەزنە؛ هیڤیە وێنەیەکێ دی هەلبژێرە.'));
          return;
        }
        setPhotoURL(compressed);
      };
      img.onerror = () => setUploadError(tr('نەتوانرا وێنەکە بخوێنرێتەوە.', 'نەشیا وێنەی بخوینیت.'));
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSaving(true);
    try {
      await onSaveProfile({
        displayName: displayName.trim().slice(0, 80),
        photoURL: photoURL.trim().slice(0, 15900),
        bioKu: bioKu.trim().slice(0, 220),
        hideProfileFromOthers: isVipEffective ? hideProfile : false,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 no-print"
      dir="rtl"
    >
      <motion.form
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onSubmit={handleSubmit}
        className="max-w-lg w-full luxury-card rounded-3xl p-6 space-y-5 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <KurdFitLogoBadge size="xs" />
            <UserCheck className="w-5 h-5 text-lime-400" aria-hidden="true" />
            <h3 className="text-lg font-extrabold text-white">{tr('دەستکاریکردنی پڕۆفایل و وێنە', 'دەستکاریکرنا پرۆفایل و وێنەی')}</h3>
            {isVipEffective && (
              <span className="inline-flex items-center gap-1">
                <ProBadge compact />
                <VipBadge compact />
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('داخستن', 'گرتن')}
            className="p-1.5 rounded-xl bg-slate-900 text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Avatar Preview & Upload */}
        <div className="flex items-center gap-4">
          <div className="relative w-20 h-20 rounded-2xl overflow-hidden border-2 border-amber-400/60 bg-slate-900 shrink-0 flex items-center justify-center">
            {photoURL ? (
              <img
                src={photoURL}
                alt={displayName || tr('پڕۆفایل', 'پرۆفایل')}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="text-2xl font-black text-amber-300">
                {(displayName || 'ز').slice(0, 1)}
              </span>
            )}
          </div>
          <div className="space-y-2 flex-1">
            <div className="text-xs font-bold text-slate-200">{tr('وێنەی پڕۆفایل بگۆڕە', 'وێنێ پرۆفایلی بگوهۆڕە')}</div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="px-3 py-1.5 rounded-xl bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 hover:brightness-105"
              >
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                {tr('بارکردنی وێنە لە مۆبایل', 'ئینانا وێنەی ژ مۆبایلێ')}
              </button>
              {googlePhotoUrl && (
                <button
                  type="button"
                  onClick={() => setPhotoURL(googlePhotoUrl)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 border border-white/10 text-xs text-slate-200 hover:text-white"
                >
                  {tr('وێنەی گۆگڵ', 'وێنێ گۆگڵی')}
                </button>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            {uploadError && <p className="text-[11px] text-rose-400">{uploadError}</p>}
          </div>
        </div>

        {/* Preset Avatars */}
        <div className="space-y-1.5">
          <div className="text-xs text-slate-400">{tr('یان یەکێک لە وێنە ئامادەکان هەڵبژێرە:', 'یان ئێک ژ وێنێن بەرهەڤ هەلبژێرە:')}</div>
          <div className="flex flex-wrap gap-2">
            {PRESET_AVATARS.map((av) => (
              <button
                key={av.id}
                type="button"
                onClick={() => setPhotoURL(av.url)}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs transition-all ${
                  photoURL === av.url
                    ? 'border-amber-400 bg-amber-400/15 text-amber-200 font-bold'
                    : 'border-white/10 bg-slate-900 text-slate-300 hover:border-white/25'
                }`}
              >
                <img src={av.url} alt={tr(av.label, av.labelBadini)} className="w-6 h-6 rounded-lg object-cover" />
                <span>{tr(av.label, av.labelBadini)}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Display Name & Bio */}
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">{tr('ناوی تۆ لە کوردفیت', 'ناڤێ تە د کوردفیت دا')}</label>
            <input
              type="text"
              required
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={tr('ناوی خۆت بنووسە...', 'ناڤێ خۆ بنڤیسە...')}
              className="w-full rounded-xl bg-slate-900 border border-white/15 px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">{tr('ناساندنی کورت یان وتەی هاندان (ئارەزوومەندانە)', 'ناساندنا کورت یان گوتنا هاندانێ (ئارەزوومەندانە)')}</label>
            <input
              type="text"
              maxLength={200}
              value={bioKu}
              onChange={(e) => setBioKu(e.target.value)}
              placeholder={tr('بۆ نموونە: بەردەوامم لە کیتۆ و جیم بۆ گەیشتن بە ئامانج!', 'بۆ نموونە: ئەز بەردەوامم ل کیتۆ و جیمێ بۆ گەهشتن ب ئارمانجێ!')}
              className="w-full rounded-xl bg-slate-900 border border-white/15 px-3.5 py-2.5 text-sm text-white"
            />
          </div>
        </div>

        {/* VIP Privacy Protection Toggle */}
        <div
          className={`rounded-2xl p-4 border space-y-2 ${
            isVipEffective
              ? 'bg-amber-500/10 border-amber-400/45'
              : 'bg-slate-900/80 border-white/10 opacity-85'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                {isVipEffective ? <Shield className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                {tr('شاردنەوەی داتاکانم لە ئەندامانی تر (تایبەت بە VIP)', 'ڤەشارتنا داتایێن من ژ ئەندامێن دی (تایبەت ب VIP)')}
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                {isVipEffective
                  ? tr(
                      'کاتێک چالاک بێت، کەسانی تر ناتوانن خاڵی XP و ئامار و ئامانجت ببینن؛ تەنها ناو و نیشانەی VIPـەکەت دەبینن.',
                      'دەمێ چالاک بیت، کەسێن دی نەشێن خالێن XP و ئامار و ئارمانجا تە ببینن؛ بتنێ ناڤ و نیشانا تە یا VIP دبینن.'
                    )
                  : tr('ئەم تایبەتمەندییە پارێزراوە تەنها بۆ ئەندامانی VIP کراوەیە.', 'ئەڤ تایبەتمەندیا پارێزراو بتنێ بۆ ئەندامێن VIP ڤەکریە.')}
              </p>
            </div>

            <button
              type="button"
              disabled={!isVipEffective}
              onClick={() => isVipEffective && setHideProfile((v) => !v)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shrink-0 transition-colors ${
                !isVipEffective
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : hideProfile
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 text-slate-200 border border-white/15'
              }`}
            >
              {hideProfile ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {hideProfile ? tr('شاردراوەتەوە', 'هاتیە ڤەشارتن') : tr('دیارە', 'دیارە')}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-xs font-bold text-slate-300"
          >
            {tr('پاشگەزبوونەوە', 'پەشیمانبوون')}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-lime-400 to-amber-300 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 hover:brightness-105 disabled:opacity-50"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            {saving ? tr('پاشەکەوت دەکرێت...', 'تێ پاشەکەوتکرن...') : tr('پاشەکەوتکردنی پڕۆفایل', 'پاشەکەوتکرنا پرۆفایلی')}
          </button>
        </div>
      </motion.form>
    </div>
  );
};

interface MemberPublicProfileModalProps {
  member: LeaderboardEntry | null;
  currentUid?: string;
  onClose: () => void;
}

export const MemberPublicProfileModal: React.FC<MemberPublicProfileModalProps> = ({
  member,
  currentUid,
  onClose,
}) => {
  const { tr } = useTr();
  if (!member) return null;
  const isSelf = Boolean(currentUid && member.userId === currentUid);
  const isPrivacyLocked = Boolean(member.hideProfile && member.isVip && !isSelf);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 no-print"
      dir="rtl"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className={`max-w-md w-full luxury-card rounded-3xl p-6 space-y-5 ${
          member.isVip ? 'border-amber-400/60' : 'border-white/15'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div
              className={`w-16 h-16 rounded-2xl overflow-hidden border-2 flex items-center justify-center bg-slate-900 shrink-0 ${
                member.isVip ? 'border-amber-400 shadow-lg shadow-amber-400/25' : 'border-lime-400/40'
              }`}
            >
              {member.photoURL ? (
                <img
                  src={member.photoURL}
                  alt={member.displayName}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="text-xl font-black text-lime-300">
                  {member.displayName.slice(0, 1)}
                </span>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-extrabold text-white">{member.displayName}</h3>
                {member.isVip && (
                  <>
                    <ProBadge />
                    <VipBadge />
                  </>
                )}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                {member.isVip ? tr('ئەندامی شاهانەی کوردفیت', 'ئەندامێ شاهانە یێ کوردفیت') : tr('ئەندامی کوردفیت', 'ئەندامێ کوردفیت')}
                {isSelf && tr(' · (هەژماری خۆت)', ' · (هەژمارا تە)')}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tr('داخستن', 'گرتن')}
            className="p-1.5 rounded-xl bg-slate-900 text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isPrivacyLocked ? (
          <div className="rounded-2xl bg-gradient-to-br from-amber-500/15 via-slate-950 to-amber-900/15 border border-amber-400/45 p-5 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center mx-auto text-amber-300">
              <Shield className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="text-sm font-extrabold text-amber-300">
              {tr('داتاکان بە پاراستنی VIP شاردراونەتەوە', 'داتا ب پاراستنا VIP هاتینە ڤەشارتن')}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {tr(
                'ئەم ئەندامە خاوەنی نیشانەی VIPـیە و دۆخی پاراستنی نهێنی چالاک کردووە، بۆیە ئاست و خاڵ و زنجیرە و ئامانجەکانی پیشان نادرێن.',
                'ئەڤ ئەندامە خودانێ نیشانا VIP یە و دۆخێ پاراستنا نهێنیێ چالاک کریە، لەوما ئاست و خال و زنجیرە و ئارمانجێن وی ناهێنە نیشاندان.'
              )}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {isSelf && member.hideProfile && member.isVip && (
              <div className="rounded-xl bg-amber-400/15 border border-amber-400/40 px-3 py-2 text-[11px] text-amber-200 font-semibold flex items-center gap-1.5">
                <EyeOff className="w-3.5 h-3.5 shrink-0" />
                {tr('تۆ داتاکانت لە ئەندامانی تر شاردووەتەوە (ئەوان تەنها نیشانەی VIPـەکەت دەبینن).', 'تە داتایێن خۆ ژ ئەندامێن دی ڤەشارتینە (ئەو بتنێ نیشانا تە یا VIP دبینن).')}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5 font-mono-num text-center">
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-3">
                <div className="text-[11px] text-slate-400 font-sans">{tr('ئاست', 'ئاست')}</div>
                <div className="text-lg font-extrabold text-lime-400 mt-0.5">{member.level}</div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-3">
                <div className="text-[11px] text-slate-400 font-sans">{tr('خاڵی XP', 'خالێن XP')}</div>
                <div className="text-lg font-extrabold text-cyan-300 mt-0.5">{member.xp}</div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-3">
                <div className="text-[11px] text-slate-400 font-sans">{tr('زنجیرە', 'زنجیرە')}</div>
                <div className="text-lg font-extrabold text-orange-300 mt-0.5 flex items-center justify-center gap-1">
                  <Flame className="w-4 h-4" aria-hidden="true" />
                  {member.streakDays}
                </div>
              </div>
            </div>

            {member.goalKu && (
              <div className="rounded-xl bg-slate-900/80 border border-white/10 p-3 text-xs flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-300" aria-hidden="true" /> {tr('ئامانجی ئەندام:', 'ئارمانجا ئەندامی:')}
                </span>
                <span className="font-bold text-white">{tr(member.goalKu)}</span>
              </div>
            )}

            <div className="rounded-xl bg-slate-900/80 border border-white/10 p-3.5 text-xs text-slate-200 leading-relaxed">
              {member.bioKu || tr('ئەندامێکی چالاکی کوردفیت لە گەشتی کیتۆ و لەشجوانیدا.', 'ئەندامەکێ چالاکێ کوردفیت د گەشتا کیتۆ و لەشجوانیێ دا.')}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

interface VipCelebrationModalProps {
  open: boolean;
  displayName: string;
  isTrial?: boolean;
  planNameKu: string;
  onAccept: () => void;
}

const VIP_SHOWCASE_FEATURES = [
  {
    icon: Palette,
    title: 'گۆڕینی ١٠٠٪ـی ڕووکار بۆ زێڕین و ڕەش',
    desc: 'هەموو وێبسایت و کارت و دوگمەکان بە ئەنیمەیشن دەگۆڕێن بۆ ستایلی شاهانەی زێڕی عەیارە ٢٤.',
    glow: 'from-amber-400/25 via-yellow-500/10 to-amber-700/20',
  },
  {
    icon: Crown,
    title: 'تاج و جلی شاهانەی پاندای VIP',
    desc: 'هاوڕێ پانداکەت تاجی زێڕین، چاکەتی شاهانە، پشتوێنی پاڵەوان و دەمبڵی زێڕین دەپۆشێت.',
    glow: 'from-yellow-300/25 via-amber-500/15 to-orange-500/15',
  },
  {
    icon: Shield,
    title: 'پاراستن و شاردنەوەی داتا لە ئەندامان',
    desc: 'دەتوانیت خاڵ و ئامارەکانت بشاریتەوە و تەنها نیشانەی شاهانەی VIP پیشان بدرێت.',
    glow: 'from-amber-500/20 via-amber-900/20 to-yellow-400/15',
  },
  {
    icon: Bot,
    title: 'چاتی بێسنوور لەگەڵ «یارمەتیدەری تۆ»',
    desc: '٢٤ کاتژمێر ڕاوێژی خۆراکی، کیتۆ و وەرزشی بێ هیچ سنوورێک بە سۆرانی و بادینی.',
    glow: 'from-yellow-400/20 via-amber-600/15 to-yellow-300/15',
  },
  {
    icon: Camera,
    title: 'وێنەخوێنی خواردن و پلانی کەسی',
    desc: 'وێنەی قاپەکەت بگرە بۆ شیکردنەوەی خێرای کالۆری، پڕۆتین، چەوری و کاربی سافی.',
    glow: 'from-amber-300/20 via-orange-500/10 to-yellow-500/20',
  },
  {
    icon: Barcode,
    title: 'سکانەری بارکۆد و ئەلیکترۆلایت',
    desc: 'پشکنینی بەرهەمەکان بۆ کیتۆ لەگەڵ هاوسەنگکردنی ئاو، سۆدیۆم و مەگنیسیۆم.',
    glow: 'from-yellow-500/20 via-amber-700/15 to-amber-300/15',
  },
  {
    icon: Dumbbell,
    title: 'نەخشەی سێ ڕەهەندی و فێرکاریی 4K',
    desc: '٤٠ + ١٢ تایبەتمەندیی پڕۆ بۆ جیم، تایمەری پشووی دەنگی و مۆسیقای بێ ڕیکلام.',
    glow: 'from-amber-400/25 via-yellow-600/15 to-orange-400/15',
  },
  {
    icon: FileText,
    title: 'ڕاپۆڕتی فەرمیی PDF و پلانی هەفتانە',
    desc: 'دروستکردنی خشتەی ژەمە کوردییەکان و چاپکردنی ڕاپۆڕتی وردی پێشکەوتن.',
    glow: 'from-yellow-300/20 via-amber-500/15 to-amber-800/20',
  },
];

export const VipCelebrationModal: React.FC<VipCelebrationModalProps> = ({
  open,
  displayName,
  isTrial = false,
  planNameKu,
  onAccept,
}) => {
  const { tr } = useTr();
  const [stage, setStage] = useState<'blackout' | 'showcase'>('blackout');
  const [opacityPercent, setOpacityPercent] = useState(0);

  useEffect(() => {
    if (!open) {
      setStage('blackout');
      setOpacityPercent(0);
      return;
    }

    setStage('blackout');
    setOpacityPercent(0);

    const durationMs = 6000;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / durationMs);
      setOpacityPercent(Math.round(ratio * 100));
      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setStage('showcase');
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [open]);

  if (!open) return null;

  const opacityValue = opacityPercent / 100;
  const secondsLeft = Math.max(0, Math.ceil(((100 - opacityPercent) / 100) * 6));

  if (stage === 'blackout') {
    return (
      <div
        className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center p-6 no-print overflow-hidden"
        dir="rtl"
      >
        <div
          style={{ opacity: opacityValue }}
          className="relative max-w-md w-full text-center space-y-6 will-change-[opacity,transform]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-16 rounded-full bg-amber-400/20 blur-3xl"
          />

          <div className="relative mx-auto w-28 h-28 rounded-3xl border-2 border-amber-400/80 bg-white p-2 shadow-[0_0_70px_-5px_rgba(250,204,21,0.65)] flex items-center justify-center">
            <img
              src={APP_MEDIA.kurdfitLogo}
              alt={tr('لۆگۆی کوردفیت', 'لۆگۆیا کوردفیت')}
              className="w-full h-full object-contain"
              referrerPolicy="no-referrer"
            />
          </div>

          <div className="space-y-2 relative">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold text-amber-300 tracking-wide">
              <Crown className="w-4 h-4" aria-hidden="true" />
              {tr('ئامادەکردنی جیهانی شاهانەی کوردفیت VIP', 'ئامادەکرنا جیهانا شاهانە یا کوردفیت VIP')}
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-amber-100">
              {displayName}
            </h2>
            <p className="text-xs sm:text-sm text-amber-200/80">
              {isTrial
                ? tr('تاقیکردنەوەی ٧ ڕۆژەی پڕۆ چالاک دەکرێت و شاشەکە دەگۆڕێت...', 'جەرباندنا ٧ ڕۆژی یا پرۆ تێ چالاککرن و شاشە دگوهۆڕیت...')
                : tr(`${planNameKu} چالاک دەکرێت و هەموو وێبسایت دەگۆڕێت بۆ شاهانە...`, `${planNameKu} تێ چالاککرن و هەمی وێبسایت دگوهۆڕیت بۆ شاهانە...`)}
            </p>
          </div>

          <div className="space-y-2 relative">
            <div className="flex items-center justify-between text-xs font-mono-num text-amber-300 font-bold">
              <span>{opacityPercent}%</span>
              <span>{secondsLeft > 0 ? `${secondsLeft} ${tr('چرکە', 'چرکە')}` : tr('ئامادەیە!', 'بەرهەڤە!')}</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-neutral-900 border border-amber-400/35 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-200 transition-[width] duration-75"
                style={{ width: `${opacityPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-2xl flex items-start sm:items-center justify-center p-3 sm:p-6 overflow-y-auto no-print"
      dir="rtl"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(250,204,21,0.22),transparent_55%),radial-gradient(circle_at_15%_85%,rgba(217,119,6,0.18),transparent_50%),radial-gradient(circle_at_85%_80%,rgba(254,240,138,0.14),transparent_50%)]"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="relative max-w-4xl w-full rounded-[2rem] border-2 border-amber-400/80 bg-gradient-to-b from-[#171205]/95 via-[#070603]/98 to-[#120d04]/95 p-5 sm:p-8 shadow-[0_0_110px_-10px_rgba(250,204,21,0.55)] space-y-6 my-auto overflow-hidden"
      >
        <motion.div
          aria-hidden="true"
          animate={{ x: ['-100%', '180%'] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-amber-200 to-transparent"
        />

        <div className="grid md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-8 space-y-3 text-right">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.12, duration: 0.5 }}
              className="inline-flex items-center gap-2 text-xs font-extrabold text-amber-300"
            >
              <KurdFitLogoBadge size="xs" />
              <Sparkles className="w-4 h-4 animate-pulse" aria-hidden="true" />
              {isTrial
                ? tr('تاقیکردنەوەی ٧ ڕۆژەی پڕۆ بە فەرمی کرایەوە', 'جەرباندنا ٧ ڕۆژی یا پرۆ ب فەرمی هاتە ڤەکرن')
                : `${tr('ئەندامێتیی شاهانە', 'ئەندامبوونا شاهانە')} · ${planNameKu}`}
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.22, duration: 0.6 }}
              className="text-3xl sm:text-5xl font-black leading-tight bg-gradient-to-r from-amber-100 via-yellow-300 to-amber-500 bg-clip-text text-transparent"
            >
              {tr('پیرۆزە', 'پیرۆزە')} {displayName}!
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.34, duration: 0.5 }}
              className="rounded-2xl bg-black/70 border border-amber-400/45 p-4 space-y-1.5 shadow-inner"
            >
              <div className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                <Trophy className="w-4 h-4" aria-hidden="true" />
                {tr('پیرۆزبایی ورچەکەی کوردفیت بۆ تۆ:', 'پیرۆزباهیا هرچێ کوردفیت بۆ تە:')}
              </div>
              <p className="text-xs sm:text-sm text-amber-50/90 leading-relaxed">
                {tr('«سڵاو', '«سلاڤ')}{' '}
                <strong className="text-amber-300">{displayName}</strong>!{' '}
                {tr(
                  'من پاندای کوردفیتم — بە گەرمی پیرۆزباییت لێ دەکەم! تاجی زێڕینم لەسەر نا و هەموو وێبسایت و تایبەتمەندییە شاهانەکانی VIP بە تەواوی بۆ تۆ کرانەوە!»',
                  'ئەز پاندایێ کوردفیتم — ب گەرمی پیرۆزباهیێ ل تە دکەم! تاجا زێڕین ل سەر سەرێ خۆ دانا و هەمی وێبسایت و تایبەتمەندیێن شاهانە یێن VIP ب تەمامی بۆ تە هاتنە ڤەکرن!»'
                )}
              </p>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.75, rotate: -6 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ delay: 0.2, duration: 0.7, type: 'spring', bounce: 0.4 }}
            className="md:col-span-4 flex flex-col items-center justify-center rounded-3xl bg-gradient-to-b from-amber-400/20 via-black/80 to-amber-900/25 border border-amber-400/55 p-4 relative overflow-hidden"
          >
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            >
              <PandaHeroRig
                variant="after"
                actionMode="dance"
                excited
                vipOutfit
                className="w-32 h-36 sm:w-36 sm:h-40"
              />
            </motion.div>
            <div className="mt-1 text-[11px] font-extrabold text-amber-300 flex items-center gap-1">
              <Crown className="w-3.5 h-3.5" aria-hidden="true" />
              {tr('پاندای شاهانەی VIP', 'پاندایێ شاهانە یێ VIP')}
            </div>
          </motion.div>
        </div>

        <div className="space-y-2.5">
          <div className="text-xs font-extrabold text-amber-200 flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-300" aria-hidden="true" />
            {tr('ئەو تایبەتمەندییە نوێ و شاهانانەی ئێستا بۆت کرانەوە:', 'ئەو تایبەتمەندیێن نوو و شاهانە یێن نوکە بۆ تە هاتینە ڤەکرن:')}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {VIP_SHOWCASE_FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <motion.div
                  key={feat.title}
                  initial={{ opacity: 0, y: 18, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    delay: 0.28 + idx * 0.1,
                    duration: 0.48,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={{ y: -4, scale: 1.03 }}
                  className={`relative rounded-2xl border border-amber-400/45 bg-gradient-to-br ${feat.glow} p-3.5 space-y-1.5 overflow-hidden shadow-lg shadow-black/60`}
                >
                  <div className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-300/50 flex items-center justify-center text-amber-300">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="text-xs font-extrabold text-amber-100 leading-snug">
                    {tr(feat.title)}
                  </div>
                  <p className="text-[11px] text-amber-100/75 leading-relaxed">
                    {tr(feat.desc)}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.15, duration: 0.45 }}
          className="pt-2 flex flex-col items-center gap-2"
        >
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onAccept}
            className="w-full sm:w-auto min-w-[280px] py-4 px-10 rounded-2xl bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 text-slate-950 font-black text-base shadow-[0_0_45px_rgba(250,204,21,0.55)] hover:brightness-105 flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <Check className="w-5 h-5 stroke-[3]" aria-hidden="true" />
            {tr('ڕازیم — گۆڕینی تەواوی وێبسایت بۆ شاهانە 👑', 'ڕازیمە — گوهۆرینا هەمی وێبسایتی بۆ شاهانە 👑')}
          </motion.button>
          <span className="text-[11px] text-amber-200/75">
            {tr(
              'بە کلیککردن لەسەر «ڕازیم»، هەموو وێبسایت ١٠٠٪ دەگۆڕێت بۆ ڕووکار و ستایلی شاهانەی زێڕین و ڕەش',
              'ب کلیککرنێ ل سەر «ڕازیمە»، هەمی وێبسایت ١٠٠٪ دگوهۆڕیت بۆ ڕووکار و ستایلێ شاهانە یێ زێڕین و ڕەش'
            )}
          </span>
        </motion.div>
      </motion.div>
    </div>
  );
};
