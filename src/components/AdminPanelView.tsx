import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Ban,
  BellPlus,
  CheckCircle,
  Crown,
  Download,
  Image as ImageIcon,
  MessageSquareWarning,
  Pause,
  Play,
  Plus,
  Search,
  ShieldCheck,
  Tag,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { ADMIN_EMAILS, db, handleFirestoreError, OperationType } from '../firebase';
import {
  CommunityPost,
  DiscountCode,
  DiscountType,
  MealEntry,
  NotificationItem,
  PaymentRequest,
  UserProfile,
  VipPlanId,
} from '../types/zindoofit';
import { useTr } from '../context/DialectContext';
import { KurdFitLogoBadge } from './KurdFitLogoBadge';

interface AdminPanelViewProps {
  adminEmail: string;
}

const PLAN_DURATION_DAYS: Record<VipPlanId, number> = {
  monthly_lite: 30,
  quarterly_pro: 90,
  yearly_vip: 365,
};

const PLAN_LABEL_KU: Record<VipPlanId, string> = {
  monthly_lite: 'پاکێجی مانگانە (٣٠ ڕۆژ)',
  quarterly_pro: 'پاکێجی ٣ مانگە (٩٠ ڕۆژ)',
  yearly_vip: 'پاکێجی ساڵانە (٣٦٥ ڕۆژ)',
};

function getTrialStartMs(u: UserProfile): number {
  const raw = u.trialStartedAt as { toMillis?: () => number; seconds?: number } | undefined;
  if (!raw) return 0;
  if (typeof raw.toMillis === 'function') return raw.toMillis();
  if (typeof raw.seconds === 'number') return raw.seconds * 1000;
  return 0;
}

function hasActiveTrial(u: UserProfile, nowMs: number): boolean {
  if (u.trialRevoked) return false;
  const startMs = getTrialStartMs(u);
  if (!startMs) return false;
  return nowMs - startMs < 7 * 24 * 60 * 60 * 1000;
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({ adminEmail }) => {
  const { tr } = useTr();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequest[]>([]);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [discountCodes, setDiscountCodes] = useState<DiscountCode[]>([]);
  const [newCode, setNewCode] = useState('');
  const [newDiscountType, setNewDiscountType] = useState<DiscountType>('percent');
  const [newDiscountValue, setNewDiscountValue] = useState<number>(25);
  const [newStartsDate, setNewStartsDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [newExpiresDate, setNewExpiresDate] = useState<string>(() => {
    const d = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [newMaxUses, setNewMaxUses] = useState<number>(100);
  const [newCodeDesc, setNewCodeDesc] = useState('');
  const [newCodeActive, setNewCodeActive] = useState<boolean>(true);

  const [selectedUserMeals, setSelectedUserMeals] = useState<MealEntry[]>([]);
  const [inspectedUser, setInspectedUser] = useState<UserProfile | null>(null);
  const [inspectedReceipt, setInspectedReceipt] = useState<PaymentRequest | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [customDaysInput, setCustomDaysInput] = useState(14);
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [notifTarget, setNotifTarget] = useState('all');
  const [notifCategory, setNotifCategory] = useState<NotificationItem['category']>('public');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [usersSnap, paySnap, postSnap, codesSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(120))),
        getDocs(query(collection(db, 'payment_requests'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'community_posts'), orderBy('createdAt', 'desc'), limit(40))),
        getDocs(query(collection(db, 'discount_codes'), orderBy('createdAt', 'desc'), limit(100))),
      ]);
      setUsers(usersSnap.docs.map((d) => d.data() as UserProfile));
      setPaymentRequests(
        paySnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRequest, 'id'>) }))
      );
      setCommunityPosts(
        postSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CommunityPost, 'id'>) }))
      );
      setDiscountCodes(codesSnap.docs.map((d) => d.data() as DiscountCode));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'admin_dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const discountAnalytics = useMemo(() => {
    const now = Date.now();
    let activeCount = 0;
    let expiredCount = 0;
    let totalRedemptions = 0;
    for (const c of discountCodes) {
      totalRedemptions += c.usedCount || 0;
      if (now > c.expiresAtMs || c.usedCount >= c.maxUses) {
        expiredCount++;
      } else if (c.active) {
        activeCount++;
      }
    }
    return { activeCount, expiredCount, totalRedemptions };
  }, [discountCodes]);

  const handleCreateDiscountCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const codeId = newCode.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{2,32}$/.test(codeId)) {
      setStatusBanner(tr('کۆد دەبێت تەنها پیت و ژمارەی ئینگلیزی بێت (٢ تا ٣٢ پیت).', 'کۆد دڤێت بتنێ پیت و ژمارێن ئینگلیزی بیت.'));
      return;
    }
    const startsAtMs = new Date(`${newStartsDate}T00:00:00`).getTime();
    const expiresAtMs = new Date(`${newExpiresDate}T23:59:59`).getTime();
    if (!Number.isFinite(startsAtMs) || !Number.isFinite(expiresAtMs) || expiresAtMs <= startsAtMs) {
      setStatusBanner(tr('بەرواری کۆتایی دەبێت دوای بەرواری دەستپێک بێت.', 'دەمێ دوماهیێ دڤێت پشتی دەمێ دەستپێکێ بیت.'));
      return;
    }
    const val =
      newDiscountType === 'percent'
        ? Math.max(1, Math.min(100, Math.round(newDiscountValue)))
        : Math.max(100, Math.min(500000, Math.round(newDiscountValue)));

    try {
      await setDoc(doc(db, 'discount_codes', codeId), {
        code: codeId,
        discountType: newDiscountType,
        discountValue: val,
        startsAtMs,
        expiresAtMs,
        maxUses: Math.max(1, Math.min(1000000, Math.round(newMaxUses))),
        usedCount: 0,
        active: newCodeActive,
        descriptionKu: newCodeDesc.trim().slice(0, 180),
        createdBy: adminEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewCode('');
      setNewCodeDesc('');
      setStatusBanner(tr(`کۆدی داشکاندنی ${codeId} بە سەرکەوتوویی دروست کرا.`, `کۆدێ داشکاندنا ${codeId} ب سەرکەفتی هاتە چێکرن.`));
      await loadAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `discount_codes/${codeId}`);
    }
  };

  const handleToggleDiscountActive = async (c: DiscountCode) => {
    try {
      await updateDoc(doc(db, 'discount_codes', c.code), {
        active: !c.active,
        updatedAt: serverTimestamp(),
      });
      setStatusBanner(
        tr(
          `کۆدی ${c.code} ${!c.active ? 'چالاک کرا' : 'وەستێنرا'}.`,
          `کۆدێ ${c.code} ${!c.active ? 'هاتە چالاککرن' : 'هاتە ڕاگرتن'}.`
        )
      );
      await loadAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `discount_codes/${c.code}`);
    }
  };

  const handleDeleteDiscountCode = async (codeId: string) => {
    try {
      await deleteDoc(doc(db, 'discount_codes', codeId));
      setStatusBanner(tr(`کۆدی ${codeId} سڕایەوە.`, `کۆدێ ${codeId} هاتە ژێبرن.`));
      await loadAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `discount_codes/${codeId}`);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.displayName || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.uid || '').toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const inspectUserMeals = async (u: UserProfile) => {
    setInspectedUser(u);
    try {
      const snap = await getDocs(query(collection(db, 'users', u.uid, 'meals'), limit(50)));
      setSelectedUserMeals(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MealEntry, 'id'>) })));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `users/${u.uid}/meals`);
    }
  };

  const activateVipWithDuration = async (
    targetUser: UserProfile,
    durationDays: number,
    planId: VipPlanId,
    labelKu: string
  ) => {
    const nowMs = Date.now();
    const safeDays = Math.max(1, Math.min(3650, Math.round(durationDays)));
    const expiresAtMs = nowMs + safeDays * 24 * 60 * 60 * 1000;

    try {
      await updateDoc(doc(db, 'users', targetUser.uid), {
        vipStatus: 'active',
        vipPlan: planId,
        vipActivatedAtMs: nowMs,
        vipExpiresAtMs: expiresAtMs,
        vipCelebrated: false,
        vipExpiryNotifiedForMs: 0,
        trialRevoked: false,
        customTheme: 'gold',
        updatedAt: serverTimestamp(),
      });

      const xpVal = targetUser.xp || 0;
      await setDoc(
        doc(db, 'leaderboard', targetUser.uid),
        {
          userId: targetUser.uid,
          displayName: targetUser.displayName || 'ئەندام',
          photoURL: (targetUser.photoURL || '').slice(0, 15900),
          isVip: true,
          hideProfile: Boolean(targetUser.hideProfileFromOthers),
          bioKu: (targetUser.bioKu || '').slice(0, 220),
          xp: xpVal,
          streakDays: targetUser.streakDays || 0,
          level: Math.max(1, Math.floor(xpVal / 250) + 1),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      await setDoc(doc(db, 'notifications', `vip_active_${targetUser.uid}_${nowMs}`), {
        titleKu: 'پیرۆزە! ئەندامێتی VIP چالاک کرا 👑',
        bodyKu: `${labelKu} (${safeDays} ڕۆژ) لەلایەن بەڕێوەبەری کوردفیتەوە بۆت چالاک کرا و ڕووکاری شاهانەی زێڕین و ڕەش کرایەوە.`,
        category: 'vip',
        targetUid: targetUser.uid,
        createdBy: adminEmail,
        createdAt: serverTimestamp(),
      });

      setStatusBanner(
        tr(
          `VIP (${safeDays} ڕۆژ) بۆ ${targetUser.displayName} چالاک کرا.`,
          `VIP (${safeDays} ڕۆژ) بۆ ${targetUser.displayName} هاتە چالاککرن.`
        )
      );
      await loadAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${targetUser.uid}`);
    }
  };

  const activateVipForUser = async (targetUser: UserProfile, planId: VipPlanId) => {
    const durationDays = PLAN_DURATION_DAYS[planId] || 30;
    await activateVipWithDuration(targetUser, durationDays, planId, PLAN_LABEL_KU[planId]);
  };

  const revokeProCompletely = async (targetUser: UserProfile) => {
    const nowMs = Date.now();
    try {
      await updateDoc(doc(db, 'users', targetUser.uid), {
        vipStatus: 'free',
        vipPlan: '',
        vipActivatedAtMs: 0,
        vipExpiresAtMs: 0,
        vipExpiryNotifiedForMs: nowMs,
        vipCelebrated: true,
        trialRevoked: true,
        trialExpiredNotified: true,
        customTheme: 'cyber',
        hideProfileFromOthers: false,
        updatedAt: serverTimestamp(),
      });

      const xpVal = targetUser.xp || 0;
      await setDoc(
        doc(db, 'leaderboard', targetUser.uid),
        {
          userId: targetUser.uid,
          displayName: targetUser.displayName || 'ئەندام',
          photoURL: (targetUser.photoURL || '').slice(0, 15900),
          isVip: false,
          hideProfile: false,
          bioKu: (targetUser.bioKu || '').slice(0, 220),
          xp: xpVal,
          streakDays: targetUser.streakDays || 0,
          level: Math.max(1, Math.floor(xpVal / 250) + 1),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      await setDoc(doc(db, 'notifications', `vip_revoked_admin_${targetUser.uid}_${nowMs}`), {
        titleKu: 'ئاگاداری: وەرگرتنەوەی ئەندامێتیی پڕۆ و گۆڵد',
        bodyKu:
          'ئەندامێتیی پڕۆ (VIP / تاقیکردنەوە) لەلایەن خاوەنی کوردفیتەوە وەرگیرایەوە و ڕووکاری ئەپەکە گەڕایەوە باری ئاسایی.',
        category: 'system',
        targetUid: targetUser.uid,
        createdBy: adminEmail,
        createdAt: serverTimestamp(),
      });

      setStatusBanner(
        tr(
          `پڕۆ، نیشانەی VIP و ڕووکاری زێڕین لە ${targetUser.displayName} وەرگیرایەوە و گەڕێندرایەوە باری ئاسایی.`,
          `پرۆ، نیشانا VIP و ڕووکارێ زێڕین ژ ${targetUser.displayName} هاتە وەرگرتن و زڤڕیە ڕەوشا ئاسایی.`
        )
      );
      await loadAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${targetUser.uid}`);
    }
  };

  const handlePaymentDecision = async (req: PaymentRequest, decision: 'approved' | 'rejected') => {
    if (!req.id) return;
    try {
      await updateDoc(doc(db, 'payment_requests', req.id), {
        status: decision,
        updatedAt: serverTimestamp(),
      });

      const matchedUser = users.find((u) => u.uid === req.userId);
      const nowMs = Date.now();

      if (decision === 'approved') {
        const durationDays = PLAN_DURATION_DAYS[req.planId] || 30;
        const expiresAtMs = nowMs + durationDays * 24 * 60 * 60 * 1000;

        await updateDoc(doc(db, 'users', req.userId), {
          vipStatus: 'active',
          vipPlan: req.planId,
          vipActivatedAtMs: nowMs,
          vipExpiresAtMs: expiresAtMs,
          vipCelebrated: false,
          vipExpiryNotifiedForMs: 0,
          trialRevoked: false,
          customTheme: 'gold',
          updatedAt: serverTimestamp(),
        });

        const xpVal = matchedUser?.xp || 0;
        await setDoc(
          doc(db, 'leaderboard', req.userId),
          {
            userId: req.userId,
            displayName: matchedUser?.displayName || req.userName || 'ئەندام',
            photoURL: (matchedUser?.photoURL || '').slice(0, 15900),
            isVip: true,
            hideProfile: Boolean(matchedUser?.hideProfileFromOthers),
            bioKu: (matchedUser?.bioKu || '').slice(0, 220),
            xp: xpVal,
            streakDays: matchedUser?.streakDays || 0,
            level: Math.max(1, Math.floor(xpVal / 250) + 1),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } else if (req.status === 'approved' && matchedUser) {
        await revokeProCompletely(matchedUser);
        return;
      }

      const notifId = `vip_${req.id}_${nowMs}`;
      await setDoc(doc(db, 'notifications', notifId), {
        titleKu: decision === 'approved' ? 'پیرۆزە! ئەندامێتی VIP چالاک کرا 👑' : 'داواکاریی VIP ڕەتکرایەوە',
        bodyKu:
          decision === 'approved'
            ? `پیرۆزە! پارەدانەکەت بۆ ${PLAN_LABEL_KU[req.planId] || 'VIP'} پەسەند کرا و هەموو تایبەتمەندییەکانی VIP و ڕووکاری زێڕین و ڕەش بۆت کرانەوە.`
            : 'ببورە، ژمارەی حەواڵەکەت یان پسوولەی FIB نەتوانرا پشتڕاست بکرێتەوە. تکایە دووبارە پەیوەندی بکە.',
        category: 'vip',
        targetUid: req.userId,
        createdBy: adminEmail,
        createdAt: serverTimestamp(),
      });

      setStatusBanner(
        tr(
          `داواکاریی ${req.userEmail} بە سەرکەوتوویی ${decision === 'approved' ? 'پەسەند' : 'ڕەت'} کرایەوە.`,
          `داخوازیناما ${req.userEmail} ب سەرکەفتی ${decision === 'approved' ? 'هاتە پەسەندکرن' : 'هاتە ڕەتکرن'}.`
        )
      );
      await loadAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `payment_requests/${req.id}`);
    }
  };

  const handleDeletePaymentRequest = async (reqId: string) => {
    try {
      await deleteDoc(doc(db, 'payment_requests', reqId));
      setStatusBanner(tr('تۆماری پارەدان سڕایەوە.', 'تۆمارا پارەدانێ هاتە ژێبرن.'));
      await loadAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `payment_requests/${reqId}`);
    }
  };

  const handleDeleteCommunityPost = async (postId: string) => {
    try {
      await deleteDoc(doc(db, 'community_posts', postId));
      setStatusBanner(tr('پۆستی کۆمەڵگا لەلایەن ئەدمینەوە سڕایەوە.', 'پۆستا جڤاکی ژ لایێ ئەدمینی ڤە هاتە ژێبرن.'));
      await loadAdminData();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `community_posts/${postId}`);
    }
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifBody.trim()) return;
    const notifId = `admin_${Date.now()}`;
    try {
      await setDoc(doc(db, 'notifications', notifId), {
        titleKu: notifTitle.trim(),
        bodyKu: notifBody.trim(),
        category: notifCategory,
        targetUid: notifTarget.trim() || 'all',
        createdBy: adminEmail,
        createdAt: serverTimestamp(),
      });
      setNotifTitle('');
      setNotifBody('');
      setStatusBanner(
        tr('ئاگادارکردنەوەکە بە شێوەی ڕاستەوخۆ نێردرا.', 'ئاگەهداری ب شێوەیەکێ ڕاستەوخۆ هاتە هنارتن.')
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `notifications/${notifId}`);
    }
  };

  const handleExportAllData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      usersCount: users.length,
      paymentRequestsCount: paymentRequests.length,
      users,
      paymentRequests,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kurdfit-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const currentNowMs = Date.now();

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 border border-lime-400/30">
        <div className="flex items-start gap-3">
          <KurdFitLogoBadge size="sm" className="mt-0.5" />
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-lime-400" aria-hidden="true" />
              {tr(`پانێڵی کۆنترۆڵی تەواوی خاوەن (${adminEmail})`, `پانێلێ کۆنترۆلا تەمام یا خودانی (${adminEmail})`)}
            </h2>
          <p className="text-sm text-slate-400 mt-1">
            {tr(
              'پشکنینی پسوولەی وێنەیی FIB، چالاککردن و وەرگرتنەوەی پڕۆ لە هەر کاتێکدا، کۆنترۆڵی ئەندامان و پۆستەکان و ناردنی ئاگاداری.',
              'پشکنینا وەسلا وێنەیی یا FIB، چالاککرن و وەرگرتنا پرۆ ل هەر دەمەکی، کۆنترۆلا ئەندام و پۆستان و هنارتنا ئاگەهداریان.'
            )}
          </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleExportAllData}
          className="px-4 py-2.5 rounded-xl bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-2 whitespace-nowrap"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          {tr('دەرکردنی تەواوی داتا (JSON)', 'دەرخستنا تەمامیا داتایان (JSON)')}
        </button>
      </div>

      {statusBanner && (
        <div className="rounded-xl bg-lime-400/15 border border-lime-400/40 px-4 py-3 text-sm text-lime-200 font-semibold">
          {statusBanner}
        </div>
      )}

      {/* Payment Requests Approval Queue + Receipt Photo Inspection */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <h3 className="text-lg font-bold text-white">
          {tr(`داواکارییەکانی پارەدانی FIB (${paymentRequests.length})`, `داخوازینامێن پارەدانا FIB (${paymentRequests.length})`)}
        </h3>
        {loading ? (
          <p className="text-xs text-slate-400">
            {tr('چاوەڕوانی هێنانی داتاکان بە...', 'چاڤەڕێی ئینانا داتایان بە...')}
          </p>
        ) : paymentRequests.length === 0 ? (
          <p className="text-xs text-slate-400">
            {tr('هیچ داواکارییەکی پارەدان لە ئێستادا نییە.', 'چ داخوازینامێن پارەدانێ د نوکەدا نینن.')}
          </p>
        ) : (
          <div className="space-y-3">
            {paymentRequests.map((req) => (
              <div
                key={req.id}
                className="rounded-xl bg-slate-900/90 border border-white/10 p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {req.receiptImageData && (
                    <button
                      type="button"
                      onClick={() => setInspectedReceipt(req)}
                      title={tr('بینینی وێنەی پسوولە بە گەورەیی', 'دیتنا وێنێ وەسلێ ب مەزنی')}
                      className="shrink-0 w-16 h-16 rounded-xl overflow-hidden border border-cyan-400/50 hover:border-amber-300 transition-colors bg-black"
                    >
                      <img
                        src={req.receiptImageData}
                        alt={tr('پسوولەی FIB', 'وەسلا FIB')}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  )}

                  <div className="space-y-1 text-xs min-w-0">
                    <div className="font-bold text-white">
                      {req.userName || req.userEmail} ·{' '}
                      <span className="text-lime-400 font-mono-num">
                        {req.amountIqd.toLocaleString()} {tr('دینار', 'دینار')}
                      </span>{' '}
                      {req.discountCode && (
                        <span className="text-amber-300 font-mono-num">
                          ({tr('کۆد:', 'کۆد:')} {req.discountCode} · -{req.discountAmountIqd?.toLocaleString() || 0})
                        </span>
                      )}{' '}
                      · <span className="text-amber-300">{tr(PLAN_LABEL_KU[req.planId] || req.planId)}</span>
                    </div>
                    <div className="text-slate-400">
                      {tr('ڕێگە:', 'ڕێک:')} {req.paymentMethod} · {tr('ژمارەی پڕۆسە:', 'ژمارا پرۆسێ:')}{' '}
                      <span className="font-mono-num text-cyan-300">{req.transactionRef}</span>
                    </div>
                    {req.note && (
                      <div className="text-slate-300">
                        {tr('تێبینی:', 'تێبینی:')} {req.note}
                      </div>
                    )}
                    {req.receiptImageData && (
                      <button
                        type="button"
                        onClick={() => setInspectedReceipt(req)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-300 hover:text-cyan-200"
                      >
                        <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        {tr('بینینی پسوولەی ئەپڵۆدکراو', 'دیتنا وەسلا ئەپلۆدکری')}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                      req.status === 'approved'
                        ? 'bg-lime-400/20 text-lime-300'
                        : req.status === 'rejected'
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {req.status === 'approved'
                      ? tr('پەسەندکراو', 'پەسەندکری')
                      : req.status === 'rejected'
                      ? tr('ڕەتکراوە', 'ڕەتکری')
                      : tr('چاوەڕوانە', 'ل چاڤەڕێیێ دا')}
                  </span>

                  {req.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handlePaymentDecision(req, 'approved')}
                        className="px-3 py-1.5 rounded-lg bg-lime-400 text-slate-950 font-bold text-xs flex items-center gap-1"
                      >
                        <CheckCircle className="w-3.5 h-3.5" /> {tr('پەسەندکردن', 'پەسەندکرن')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePaymentDecision(req, 'rejected')}
                        className="px-3 py-1.5 rounded-lg bg-rose-500/20 text-rose-300 font-bold text-xs flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> {tr('ڕەتکردنەوە', 'ڕەتکرن')}
                      </button>
                    </>
                  )}

                  {req.status === 'approved' && (
                    <button
                      type="button"
                      onClick={() => handlePaymentDecision(req, 'rejected')}
                      className="px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-200 font-bold text-xs flex items-center gap-1"
                    >
                      <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                      {tr('وەرگرتنەوەی پڕۆ', 'وەرگرتنا پرۆ')}
                    </button>
                  )}

                  {req.id && (
                    <button
                      type="button"
                      onClick={() => req.id && handleDeletePaymentRequest(req.id)}
                      title={tr('سڕینەوەی تۆمار', 'ژێبرنا تۆمارێ')}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/25 text-slate-300 hover:text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Discount Codes Management & Analytics (Kurdish Admin Dashboard) */}
      <div className="glass-panel rounded-2xl p-6 space-y-5 border border-amber-400/30">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Tag className="w-5 h-5 text-amber-400" aria-hidden="true" />
              {tr('بەڕێوەبردنی کۆدەکانی داشکاندن و شیکاری', 'ڕێڤەبرنا کۆدێن داشکاندنێ و شیکاری')}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {tr(
                'دروستکردنی کۆدی ڕێژەیی یان بڕی جێگیر، دیاریکردنی کات و سنووری بەکارهێنان و چاودێریکردنی ئامارەکان.',
                'چێکرنا کۆدێن ڕێژەیی یان بڕێ جێگیر، دیارکرنا دەم و سنۆرێ بکارئینانێ و چاڤدێریا ئاماران.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs font-mono-num">
            <div className="rounded-xl bg-slate-900 border border-lime-400/35 px-3 py-2 text-center">
              <div className="text-slate-400">{tr('چالاک', 'چالاک')}</div>
              <div className="text-lg font-extrabold text-lime-400">{discountAnalytics.activeCount}</div>
            </div>
            <div className="rounded-xl bg-slate-900 border border-rose-400/35 px-3 py-2 text-center">
              <div className="text-slate-400">{tr('بەسەرچوو/پڕ', 'ب سەرچوویی')}</div>
              <div className="text-lg font-extrabold text-rose-300">{discountAnalytics.expiredCount}</div>
            </div>
            <div className="rounded-xl bg-slate-900 border border-cyan-400/35 px-3 py-2 text-center">
              <div className="text-slate-400">{tr('بەکارهێنان', 'بکارئینان')}</div>
              <div className="text-lg font-extrabold text-cyan-300">{discountAnalytics.totalRedemptions}</div>
            </div>
          </div>
        </div>

        <form onSubmit={handleCreateDiscountCode} className="rounded-2xl bg-slate-900/80 border border-white/10 p-4 space-y-3 text-xs">
          <div className="font-extrabold text-amber-300 flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> {tr('دروستکردنی کۆدی داشکاندنی نوێ', 'چێکرنا کۆدەکێ داشکاندنێ یێ نوو')}
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <div className="lg:col-span-2">
              <label className="text-slate-400 block mb-1">{tr('کۆد (ئینگلیزی):', 'کۆد (ئینگلیزی):')}</label>
              <input
                type="text"
                dir="ltr"
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                placeholder="GOGGINS25"
                className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-white font-mono-num font-bold uppercase"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">{tr('جۆری داشکاندن:', 'جۆرێ داشکاندنێ:')}</label>
              <select
                value={newDiscountType}
                onChange={(e) => setNewDiscountType(e.target.value as DiscountType)}
                className="w-full rounded-xl bg-slate-950 border border-white/15 px-2.5 py-2 text-white"
              >
                <option value="percent">{tr('سەدی (%)', 'سەدی (%)')}</option>
                <option value="fixed">{tr('بڕی جێگیر (IQD)', 'بڕێ جێگیر (IQD)')}</option>
              </select>
            </div>
            <div>
              <label className="text-slate-400 block mb-1">
                {newDiscountType === 'percent' ? tr('ڕێژە (١–١٠٠٪):', 'ڕێژە (١–١٠٠٪):') : tr('بڕ (IQD):', 'بڕ (IQD):')}
              </label>
              <input
                type="number"
                required
                min={newDiscountType === 'percent' ? 1 : 100}
                max={newDiscountType === 'percent' ? 100 : 500000}
                value={newDiscountValue}
                onChange={(e) => setNewDiscountValue(Number(e.target.value) || 0)}
                className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-white font-mono-num font-bold"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">{tr('سنووری بەکارهێنان:', 'سنۆرێ بکارئینانێ:')}</label>
              <input
                type="number"
                required
                min={1}
                max={1000000}
                value={newMaxUses}
                onChange={(e) => setNewMaxUses(Number(e.target.value) || 1)}
                className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-white font-mono-num"
              />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer px-3 py-2 rounded-xl bg-slate-950 border border-white/10 w-full">
                <input
                  type="checkbox"
                  checked={newCodeActive}
                  onChange={(e) => setNewCodeActive(e.target.checked)}
                  className="accent-lime-400"
                />
                <span className="font-bold text-slate-200">{tr('چالاک بێت', 'چالاک بیت')}</span>
              </label>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-2.5">
            <div>
              <label className="text-slate-400 block mb-1">{tr('بەرواری دەستپێک:', 'دەمێ دەستپێکێ:')}</label>
              <input
                type="date"
                required
                value={newStartsDate}
                onChange={(e) => setNewStartsDate(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-white font-mono-num"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">{tr('بەرواری بەسەرچوون:', 'دەمێ دوماهیێ:')}</label>
              <input
                type="date"
                required
                value={newExpiresDate}
                onChange={(e) => setNewExpiresDate(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-white font-mono-num"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">{tr('وەسفی کورت (ئارەزوومەندانە):', 'وەسف (ئارەزوومەندانە):')}</label>
              <input
                type="text"
                value={newCodeDesc}
                onChange={(e) => setNewCodeDesc(e.target.value)}
                placeholder={tr('بۆ کەمپەینی گۆگینز', 'بۆ کەمپەینا گۆگینز')}
                className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-lime-400 text-slate-950 font-extrabold text-xs"
          >
            {tr('پاشەکەوتکردن و بڵاوکردنەوەی کۆدی داشکاندن', 'پاشەکەوتکرن و بەلاڤکرنا کۆدێ داشکاندنێ')}
          </button>
        </form>

        {/* Active & Expired Codes Table */}
        {discountCodes.length === 0 ? (
          <p className="text-xs text-slate-400">{tr('هێشتا هیچ کۆدێکی داشکاندن دروست نەکراوە.', 'هێشتا چ کۆدێن داشکاندنێ نەهاتینە چێکرن.')}</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {discountCodes.map((c) => {
              const expired = currentNowMs > c.expiresAtMs || c.usedCount >= c.maxUses;
              return (
                <div
                  key={c.code}
                  className="rounded-xl bg-slate-900/90 border border-white/10 p-3.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num font-extrabold text-amber-300 text-sm" dir="ltr">{c.code}</span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          expired
                            ? 'bg-rose-500/20 text-rose-300'
                            : c.active
                            ? 'bg-lime-400/20 text-lime-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {expired ? tr('بەسەرچوو/پڕبوو', 'ب سەرچوویی') : c.active ? tr('چالاکە', 'چالاکە') : tr('وەستاوە', 'ڕاوەستیایە')}
                      </span>
                    </div>
                    <div className="text-slate-300 font-mono-num">
                      {c.discountType === 'percent' ? `${c.discountValue}%` : `${c.discountValue.toLocaleString()} IQD`} ·{' '}
                      {tr('بەکارهێنان:', 'بکارئینان:')} {c.usedCount} / {c.maxUses}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono-num">
                      {new Date(c.startsAtMs).toISOString().slice(0, 10)} → {new Date(c.expiresAtMs).toISOString().slice(0, 10)}
                      {c.descriptionKu ? ` · ${c.descriptionKu}` : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleDiscountActive(c)}
                      title={c.active ? tr('وەستاندن', 'ڕاگرتن') : tr('چالاککردن', 'چالاککرن')}
                      className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300"
                    >
                      {c.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteDiscountCode(c.code)}
                      title={tr('سڕینەوە', 'ژێبرن')}
                      className="p-2 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Broadcast / Targeted Notification Composer + User Management */}
      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={handleSendNotification} className="glass-panel rounded-2xl p-6 space-y-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <BellPlus className="w-5 h-5 text-cyan-400" aria-hidden="true" />
            {tr('ناردنی ئاگادارکردنەوەی ڕاستەوخۆ', 'هنارتنا ئاگەهداریا ڕاستەوخۆ')}
          </h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400 block mb-1">
                {tr('جۆری ئاگاداری', 'جۆرێ ئاگەهداریێ')}
              </label>
              <select
                value={notifCategory}
                onChange={(e) => setNotifCategory(e.target.value as NotificationItem['category'])}
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              >
                <option value="public">{tr('ڕاگەیاندنی گشتی', 'ڕاگەهاندنا گشتی')}</option>
                <option value="vip">{tr('تایبەت بە VIP', 'تایبەت ب VIP')}</option>
                <option value="admin_alert">{tr('ئاگاداریی ئەدمین', 'ئاگەهداریا ئەدمینی')}</option>
                <option value="system">{tr('سیستەم', 'سیستەم')}</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">
                {tr('ئامانج (all یان UID)', 'ئارمانج (all یان UID)')}
              </label>
              <input
                type="text"
                value={notifTarget}
                onChange={(e) => setNotifTarget(e.target.value)}
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white font-mono-num"
              />
            </div>
          </div>
          <input
            type="text"
            required
            value={notifTitle}
            onChange={(e) => setNotifTitle(e.target.value)}
            placeholder={tr('ناونیشانی ئاگادارکردنەوە...', 'ناڤونیشانێ ئاگەهداریێ...')}
            className="w-full rounded-xl bg-slate-900 border border-white/10 px-3.5 py-2.5 text-sm text-white"
          />
          <textarea
            rows={3}
            required
            value={notifBody}
            onChange={(e) => setNotifBody(e.target.value)}
            placeholder={tr('ناوەڕۆکی پەیامەکە بە کوردی...', 'ناڤەرۆکا پەیامێ ب کوردی...')}
            className="w-full rounded-xl bg-slate-900 border border-white/10 px-3.5 py-2.5 text-sm text-white"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-bold text-sm"
          >
            {tr('ناردنی ئاگادارکردنەوە بۆ داتابەیسی هاوبەش', 'هنارتنا ئاگەهداریێ بۆ داتابەیسا هەڤپشک')}
          </button>
        </form>

        {/* Live User VIP Activation, Custom Days, Full Revocation & Meal Inspection */}
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-lime-400" aria-hidden="true" />
              {tr(
                `بەڕێوەبردنی تەواوی ئەندامان (${users.length})`,
                `ڕێڤەبرنا تەمام یا ئەندامان (${users.length})`
              )}
            </h3>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400">{tr('ڕۆژی دڵخواز:', 'ڕۆژێن دڵخواز:')}</span>
              <input
                type="number"
                min={1}
                max={3650}
                value={customDaysInput}
                onChange={(e) => setCustomDaysInput(Math.max(1, Number(e.target.value) || 1))}
                className="w-16 rounded-lg bg-slate-900 border border-white/15 px-2 py-1 text-white font-mono-num"
              />
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder={tr('گەڕان بەدوای ناو یان ئیمێڵی ئەندام...', 'لێگەڕیان ب ناڤ یان ئیمێلێ ئەندامی...')}
              className="w-full rounded-xl bg-slate-900 border border-white/10 pr-9 pl-3 py-2 text-xs text-white"
            />
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto">
            {filteredUsers.map((u) => {
              const trialLive = hasActiveTrial(u, currentNowMs);
              const canRevoke =
                u.vipStatus === 'active' ||
                u.vipStatus === 'pending' ||
                u.customTheme === 'gold' ||
                trialLive;
              const daysLeft =
                u.vipStatus === 'active' && u.vipExpiresAtMs && u.vipExpiresAtMs > currentNowMs
                  ? Math.max(1, Math.ceil((u.vipExpiresAtMs - currentNowMs) / (1000 * 60 * 60 * 24)))
                  : 0;

              return (
                <div
                  key={u.uid}
                  className="rounded-xl bg-slate-900/85 border border-white/10 p-3 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate flex items-center gap-1.5">
                        {u.displayName}
                        {(u.vipStatus === 'active' || trialLive) && (
                          <Crown className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                        )}
                      </div>
                      <div className="text-slate-400 truncate">
                        {u.email} ·{' '}
                        <span className="text-amber-300 font-semibold">
                          {u.vipStatus === 'active'
                            ? tr(`VIP (${daysLeft || '∞'} ڕۆژ)`, `VIP (${daysLeft || '∞'} ڕۆژ)`)
                            : trialLive
                            ? tr('تاقیکردنەوەی ٧ ڕۆژە', 'جەرباندنا ٧ ڕۆژی')
                            : u.trialRevoked
                            ? tr('پڕۆ وەرگیراوەتەوە', 'پرۆ هاتیە وەرگرتن')
                            : u.vipStatus}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => inspectUserMeals(u)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold whitespace-nowrap"
                    >
                      {tr('ژەمەکان', 'دان')}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => activateVipForUser(u, 'monthly_lite')}
                      className="px-2.5 py-1 rounded-lg bg-amber-400/20 border border-amber-400/40 text-amber-200 font-bold hover:bg-amber-400/30"
                    >
                      {tr('+١ مانگ VIP', '+١ هەیڤ VIP')}
                    </button>
                    <button
                      type="button"
                      onClick={() => activateVipForUser(u, 'quarterly_pro')}
                      className="px-2.5 py-1 rounded-lg bg-amber-400/20 border border-amber-400/40 text-amber-200 font-bold hover:bg-amber-400/30"
                    >
                      {tr('+٣ مانگ VIP', '+٣ هەیڤ VIP')}
                    </button>
                    <button
                      type="button"
                      onClick={() => activateVipForUser(u, 'yearly_vip')}
                      className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-extrabold hover:brightness-105"
                    >
                      {tr('+١ ساڵ VIP', '+١ سال VIP')}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        activateVipWithDuration(
                          u,
                          customDaysInput,
                          'monthly_lite',
                          `پاکێجی تایبەتی ئەدمین (${customDaysInput} ڕۆژ)`
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-cyan-400/20 border border-cyan-400/40 text-cyan-200 font-bold hover:bg-cyan-400/30"
                    >
                      +{customDaysInput} {tr('ڕۆژ', 'ڕۆژ')}
                    </button>
                    {canRevoke && (
                      <button
                        type="button"
                        onClick={() => revokeProCompletely(u)}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-300 font-bold hover:bg-rose-500/30 flex items-center gap-1"
                      >
                        <Ban className="w-3 h-3" aria-hidden="true" />
                        {tr('وەرگرتنەوەی پڕۆ', 'وەرگرتنا پرۆ')}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {inspectedUser && (
            <div className="rounded-xl bg-slate-900 border border-cyan-400/30 p-3.5 space-y-2 text-xs">
              <div className="font-bold text-cyan-300">
                {tr(
                  `ژەمەکانی ${inspectedUser.displayName} (${selectedUserMeals.length}):`,
                  `دانێن ${inspectedUser.displayName} (${selectedUserMeals.length}):`
                )}
              </div>
              {selectedUserMeals.length === 0 ? (
                <div className="text-slate-400">
                  {tr('هیچ ژەمێکی تۆمارنەکردووە.', 'چ دان تۆمار نەکرینە.')}
                </div>
              ) : (
                selectedUserMeals.slice(0, 6).map((m, i) => (
                  <div key={m.id || i} className="flex justify-between text-slate-200">
                    <span>{tr(m.nameKu)}</span>
                    <span className="font-mono-num text-lime-300">
                      {m.calories} {tr('ک.ک', 'ک.ک')}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Community Moderation */}
      <div className="glass-panel rounded-2xl p-6 space-y-3">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <MessageSquareWarning className="w-5 h-5 text-amber-300" aria-hidden="true" />
          {tr(`بەڕێوەبردنی پۆستەکانی کۆمەڵگا (${communityPosts.length})`, `ڕێڤەبرنا پۆستێن جڤاکی (${communityPosts.length})`)}
        </h3>
        {communityPosts.length === 0 ? (
          <p className="text-xs text-slate-400">{tr('هیچ پۆستێک نییە.', 'چ پۆست نینن.')}</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-3 max-h-64 overflow-y-auto">
            {communityPosts.map((p) => (
              <div key={p.id} className="rounded-xl bg-slate-900/85 border border-white/10 p-3 flex items-start justify-between gap-3 text-xs">
                <div className="min-w-0 space-y-1">
                  <div className="font-bold text-white truncate">{p.titleKu}</div>
                  <div className="text-slate-400 truncate">{p.authorName} · {p.bodyKu}</div>
                </div>
                {p.id && (
                  <button
                    type="button"
                    onClick={() => p.id && handleDeleteCommunityPost(p.id)}
                    className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 font-bold shrink-0 hover:bg-rose-500/35 flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    {tr('سڕینەوە', 'ژێبرن')}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Receipt Image Lightbox Modal */}
      {inspectedReceipt?.receiptImageData && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setInspectedReceipt(null)}
        >
          <div
            className="max-w-lg w-full luxury-card rounded-3xl p-5 space-y-4 border border-amber-400/50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold text-white">
                {tr('وێنەی پسوولەی پارەدانی FIB', 'وێنێ وەسلا پارەدانا FIB')} ·{' '}
                <span className="font-mono-num text-cyan-300">{inspectedReceipt.transactionRef}</span>
              </div>
              <button
                type="button"
                onClick={() => setInspectedReceipt(null)}
                className="p-1.5 rounded-xl bg-slate-900 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={inspectedReceipt.receiptImageData}
              alt={tr('وێنەی پسوولە', 'وێنێ وەسلێ')}
              className="w-full max-h-[65vh] object-contain rounded-2xl bg-black border border-white/10"
            />
          </div>
        </div>
      )}

      {/* Security Rules Guidance */}
      <div className="rounded-2xl bg-slate-900/90 border border-white/10 p-5 text-xs text-slate-300 space-y-1.5 leading-relaxed">
        <div className="font-bold text-amber-300">
          {tr('ئاسایشی باڵای فایەربەیس چالاکە:', 'ئاسایشا بلند یا فایەربەیسی چالاکە:')}
        </div>
        <p>
          {tr(
            'یاساکانی Firestore ئێستا چالاکن و تەنها خاوەن هەژمار و ئەدمینی سەلمێنراو',
            'یاسایێن Firestore نوکە چالاکن و بتنێ خودانێ هەژمارێ و ئەدمینێ پشتڕاستکری'
          )}{' '}
          (<span className="font-mono-num">{ADMIN_EMAILS.join(' · ')}</span>){' '}
          {tr(
            'دەتوانن دەسەڵاتی تەواو، بینینی پسوولەی FIB، وەرگرتنەوەی پڕۆ و پەسەندکردنی VIP بەکاربهێنن.',
            'دشێن دەسهەلاتا تەمام، دیتنا وەسلێن FIB، وەرگرتنا پرۆ و پەسەندکرنا VIP بکاربینن.'
          )}
        </p>
      </div>
    </div>
  );
};
