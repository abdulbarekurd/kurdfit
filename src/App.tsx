import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  CalendarClock,
  Crown,
  Dumbbell,
  Edit3,
  Flame,
  Layers,
  LayoutDashboard,
  LogOut,
  Moon,
  Palette,
  ShieldCheck,
  Sparkles,
  Sun,
  Timer,
  Trophy,
  Users,
  Utensils,
  Zap,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  auth,
  checkRedirectSignInResult,
  db,
  handleFirestoreError,
  isAdminEmail,
  logoutUser,
  OperationType,
  signInWithGoogle,
  testConnection,
} from './firebase';
import {
  AppearanceMode,
  CommunityPost,
  DailyLog,
  Dialect,
  DiscountCode,
  GogginsFitnessLevel,
  GogginsGoal,
  GogginsPhotoEntry,
  GogginsProfileState,
  GogginsWorkoutSession,
  LeaderboardEntry,
  LuxuryTheme,
  MascotStyle,
  MealEntry,
  NavTab,
  NotificationItem,
  PaymentMethodId,
  PaymentRequest,
  UserProfile,
  VipPlanId,
} from './types/zindoofit';
import { DIALECT_LABELS } from './data/i18n';
import { toBadiniText } from './data/badiniTranslator';
import { DialectProvider } from './context/DialectContext';
import { APP_MEDIA } from './assets/media';
import { AnimatedImage } from './components/AnimatedImage';
import { MascotCompanion } from './components/MascotCompanion';
import { BeforeAfterMascotCard } from './components/BeforeAfterMascotCard';
import { AiAssistantView } from './components/AiAssistantView';
import { FoodDatabaseView } from './components/FoodDatabaseView';
import { FastingGymBioView } from './components/FastingGymBioView';
import { All100FeaturesHub } from './components/All100FeaturesHub';
import { VipLuxuryHubView } from './components/VipLuxuryHubView';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { AdminPanelView } from './components/AdminPanelView';
import { CommunityGamificationView } from './components/CommunityGamificationView';
import { GoogleLoginGate } from './components/GoogleLoginGate';
import { DailyPlannerView } from './components/DailyPlannerView';
import { AnalyticsStudioView } from './components/AnalyticsStudioView';
import { PandaHeroRig } from './components/PandaHeroRig';
import { ProLogicStudioView } from './components/ProLogicStudioView';
import { PrintableProgressReport } from './components/PrintableProgressReport';
import { GogginsModeView } from './components/GogginsModeView';
import {
  MemberPublicProfileModal,
  ProBadge,
  ProfileSettingsModal,
  VipBadge,
  VipCelebrationModal,
} from './components/ProfileAndMemberModal';
import { KurdFitLogoBadge } from './components/KurdFitLogoBadge';
import {
  getLifetimeFreeAiUsed,
  loadLocalAiQuotas,
  loadLocalLifetimeFreeAiUsed,
  mergeAiQuotas,
  saveLocalAiQuotas,
  saveLocalLifetimeFreeAiUsed,
  setActiveQuotaContext,
  subscribeAiQuotaUsage,
  subscribeLifetimeFreeAiUsage,
} from './utils/aiQuota';

const GOAL_LABELS_BY_DIALECT: Record<Dialect, Record<UserProfile['goal'], string>> = {
  sorani: {
    keto_cut: 'دابەزاندنی چەوری و کیتۆ',
    muscle_gain: 'زیادکردنی ماسولکە و جیم',
    maintain: 'پاراستنی کێش و تەندروستی',
    fasting: 'ڕۆژووی پچڕپچڕ و پاککردنەوە',
  },
  badini: {
    keto_cut: 'کێمکرنا ڕوینێ لەشی و کیتۆ',
    muscle_gain: 'زێدەکرنا ماسولکان و جیمێ',
    maintain: 'پاراستنا سەنگی و ساخلەمیێ',
    fasting: 'ڕۆژیا پچڕپچڕ و پاقژکرن',
  },
};

const PLAN_LABELS_BY_DIALECT: Record<Dialect, Record<string, string>> = {
  sorani: {
    monthly_lite: 'پاکێجی مانگانە (٣٠ ڕۆژ)',
    quarterly_pro: 'پاکێجی ٣ مانگە (٩٠ ڕۆژ)',
    yearly_vip: 'پاکێجی ساڵانەی VIP (٣٦٥ ڕۆژ)',
  },
  badini: {
    monthly_lite: 'پاکێجا هەیڤانە (٣٠ ڕۆژ)',
    quarterly_pro: 'پاکێجا ٣ هەیڤان (٩٠ ڕۆژ)',
    yearly_vip: 'پاکێجا سالانە یا VIP (٣٦٥ ڕۆژ)',
  },
};

const TODAY_KEY = () => new Date().toISOString().slice(0, 10);

const DEFAULT_LOG = (uid: string): DailyLog => ({
  userId: uid,
  dateKey: TODAY_KEY(),
  calories: 0,
  protein: 0,
  fat: 0,
  netCarbs: 0,
  waterMl: 0,
  weightKg: 0,
  sleepHours: 0,
  moodScore: 0,
  ketonesMmol: 0,
  glucoseMgDl: 0,
  fastingHours: 0,
  workoutsCount: 0,
});

const DAILY_LESSONS: Record<Dialect, string[]> = {
  sorani: [
    'کەمکردنەوەی کاربی سافی بۆ خوار ٢٠ گرام لە ڕۆژێکدا هۆرمۆنی ئینسۆلین دادەبەزێنێت و جەستە دەکاتە سوتێنەری چەوری.',
    'پێش خەوتن مەگنیسیۆم و ئاوی پێویست بخۆرەوە بۆ ئەوەی قووڵایی خەو و ئامادەباشی ماسولکەکانت زیاد بکات.',
    'خواردنی گۆشتی بەرخ و کەباب بێ نان لەگەڵ سەوزەی گەڵادار، کیتۆسز دەپارێزێت بێ ئەوەی برسی بیت.',
  ],
  badini: [
    'کێمکرنا کاربا سافی بۆ بن ٢٠ گرامان د ڕۆژەکێ دا هۆرمۆنێ ئینسۆلینی دادئێخیت و لەش دکەتە سۆتنا ڕوینی.',
    'بەری نڤستنێ مەگنیسیۆم و ئاڤا پێدڤی ڤەخۆ دا کو کویراتیا خەوا تە و ئامادەیا ماسولکێن تە زێدە ببیت.',
    'خوارنا گۆشتێ بەرخی و کەبابێ بێ نان دگەل کەسکاتیا بەلگدار، کیتۆسزێ دپارێزیت بێی کو برسی ببی.',
  ],
};

const VALID_NAV_TABS: readonly NavTab[] = [
  'dashboard',
  'goggins',
  'tactical',
  'planner',
  'analytics',
  'pro_tools',
  'ai',
  'foods',
  'fasting_gym',
  'features_100',
  'community',
  'vip',
  'admin',
];

function readTabFromHash(): NavTab {
  try {
    const raw = (window.location.hash || '').replace(/^#\/?/, '').trim();
    if ((VALID_NAV_TABS as readonly string[]).includes(raw)) {
      return raw as NavTab;
    }
  } catch {
    // ignore hash access errors
  }
  return 'dashboard';
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [dialect, setDialect] = useState<Dialect>(() => {
    try {
      return localStorage.getItem('zindoofit_dialect') === 'badini' ? 'badini' : 'sorani';
    } catch {
      return 'sorani';
    }
  });
  const [activeTab, setActiveTabState] = useState<NavTab>(() => readTabFromHash());
  const setActiveTab = useCallback((nextTab: NavTab) => {
    setActiveTabState(nextTab);
    try {
      const targetHash = `#/${nextTab}`;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    } catch {
      // ignore hash write errors in restricted environments
    }
  }, []);
  const [todayLog, setTodayLog] = useState<DailyLog>(() => DEFAULT_LOG('guest'));
  const [recentLogs, setRecentLogs] = useState<DailyLog[]>([]);
  const [loggedMealsToday, setLoggedMealsToday] = useState<MealEntry[]>([]);
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [readNotifIds, setReadNotifIds] = useState<string[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [liveToast, setLiveToast] = useState<NotificationItem | null>(null);
  const [myPayments, setMyPayments] = useState<PaymentRequest[]>([]);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [gogginsState, setGogginsState] = useState<GogginsProfileState | null>(null);
  const [gogginsPhotos, setGogginsPhotos] = useState<GogginsPhotoEntry[]>([]);
  const [gogginsWorkouts, setGogginsWorkouts] = useState<GogginsWorkoutSession[]>([]);
  const [connectionStatus, setConnectionStatus] = useState({
    ok: true,
    messageKu: 'پشکنینی پەیوەندی...',
  });
  const [localFreeChats, setLocalFreeChats] = useState<number>(() =>
    loadLocalLifetimeFreeAiUsed('guest')
  );
  const [localMascotStyle, setLocalMascotStyle] = useState<MascotStyle>('panda');
  const [localMascotPokes, setLocalMascotPokes] = useState<number>(0);
  const [localRamadanMode, setLocalRamadanMode] = useState<boolean>(false);
  const [localTheme, setLocalTheme] = useState<LuxuryTheme>(() => {
    try {
      const saved = localStorage.getItem('zindoofit_theme') as LuxuryTheme | null;
      return saved && ['cyber', 'amethyst', 'crimson'].includes(saved) ? saved : 'cyber';
    } catch {
      return 'cyber';
    }
  });
  const [appearance, setAppearance] = useState<AppearanceMode>(() => {
    try {
      return localStorage.getItem('zindoofit_appearance') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [scaleFreeMode, setScaleFreeMode] = useState<boolean>(false);
  const [signingIn, setSigningIn] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState<boolean>(false);
  const [inspectedMember, setInspectedMember] = useState<LeaderboardEntry | null>(null);
  const [celebrationOpen, setCelebrationOpen] = useState<boolean>(false);
  const [celebrationIsTrial, setCelebrationIsTrial] = useState<boolean>(false);
  const [cssMorphWave, setCssMorphWave] = useState<boolean>(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState<boolean>(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const expiryCheckInFlightRef = useRef<boolean>(false);
  const celebratedRef = useRef<boolean>(false);

  const isAdmin = isAdminEmail(user?.email);
  const trialUsed = Boolean(profile?.trialStartedAt || profile?.trialRevoked);
  const trialDaysLeft = useMemo(() => {
    if (profile?.trialRevoked) return 0;
    const raw = profile?.trialStartedAt as { toMillis?: () => number; seconds?: number } | undefined;
    if (!raw) return 0;
    const startMs =
      typeof raw.toMillis === 'function'
        ? raw.toMillis()
        : typeof raw.seconds === 'number'
        ? raw.seconds * 1000
        : 0;
    if (!startMs) return 0;
    const diffDays = (nowMs - startMs) / (1000 * 60 * 60 * 24);
    return diffDays < 7 ? Math.max(1, Math.ceil(7 - diffDays)) : 0;
  }, [profile?.trialStartedAt, profile?.trialRevoked, nowMs]);

  const isPaidVipActive = Boolean(
    profile?.vipStatus === 'active' && (!profile.vipExpiresAtMs || profile.vipExpiresAtMs > nowMs)
  );
  const pushupProDaysLeft = useMemo(() => {
    const expMs = profile?.pushupProExpiresAtMs || 0;
    if (!expMs || expMs <= nowMs) return 0;
    return Math.max(1, Math.ceil((expMs - nowMs) / (1000 * 60 * 60 * 24)));
  }, [profile?.pushupProExpiresAtMs, nowMs]);
  const isVipEffective = isAdmin || isPaidVipActive || trialDaysLeft > 0 || pushupProDaysLeft > 0;
  const nonVipTheme: LuxuryTheme =
    profile?.customTheme && profile.customTheme !== 'gold'
      ? profile.customTheme
      : localTheme !== 'gold'
      ? localTheme
      : 'cyber';
  const activeTheme: LuxuryTheme = isVipEffective ? 'gold' : nonVipTheme;
  const freeChatsUsed = profile
    ? Math.max(profile.freeAiChatsUsed || 0, localFreeChats, getLifetimeFreeAiUsed(user?.uid))
    : Math.max(localFreeChats, getLifetimeFreeAiUsed('guest'));

  const isVipEffectiveRef = useRef(isVipEffective);
  isVipEffectiveRef.current = isVipEffective;
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const localFreeChatsRef = useRef(localFreeChats);
  localFreeChatsRef.current = localFreeChats;

  useEffect(() => {
    setActiveQuotaContext({
      uid: user?.uid || 'guest',
      isPro: isVipEffective,
      profileFreeUsed: profile?.freeAiChatsUsed ?? localFreeChats,
    });
  }, [user?.uid, isVipEffective, profile?.freeAiChatsUsed, localFreeChats]);

  useEffect(() => {
    const unsub = subscribeLifetimeFreeAiUsage((nextUsed) => {
      const targetUid = user?.uid || 'guest';
      setLocalFreeChats((prev) => Math.max(prev, nextUsed));
      saveLocalLifetimeFreeAiUsed(targetUid, nextUsed);
      if (
        user &&
        !isVipEffectiveRef.current &&
        nextUsed > (profileRef.current?.freeAiChatsUsed || 0)
      ) {
        void updateDoc(doc(db, 'users', user.uid), {
          freeAiChatsUsed: nextUsed,
          updatedAt: serverTimestamp(),
        }).catch(() => undefined);
      }
    });
    return unsub;
  }, [user]);

  // Sync hash-based navigation (back/forward inside standalone WebView/APK)
  useEffect(() => {
    try {
      if (!window.location.hash) {
        window.history.replaceState(null, '', '#/dashboard');
      }
    } catch {
      // ignore restricted history environments
    }
    const onHashChange = () => {
      setProfileModalOpen(false);
      setNotifOpen(false);
      setPrintPreviewOpen(false);
      setInspectedMember(null);
      setActiveTabState(readTabFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Tier 2: Listen for Google Maps Platform Demo Key quota exhaustion
  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Periodic clock tick for real-time trial & VIP expiration detection
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const tr = useCallback(
    (sorani: string, badini?: string): string => {
      if (dialect === 'sorani') return sorani;
      return badini ?? toBadiniText(sorani);
    },
    [dialect]
  );

  const syncPublicLeaderboard = useCallback(
    async (p: UserProfile, vipFlag: boolean, xpOverride?: number) => {
      try {
        const xpVal = Math.max(0, Math.round(xpOverride ?? (p.xp || 0)));
        await setDoc(
          doc(db, 'leaderboard', p.uid),
          {
            userId: p.uid,
            displayName: (p.displayName || 'ئەندامی کوردفیت').slice(0, 80),
            photoURL: (p.photoURL || '').slice(0, 15900),
            isVip: vipFlag,
            hideProfile: Boolean(vipFlag && p.hideProfileFromOthers),
            bioKu: (p.bioKu || '').slice(0, 220),
            goalKu: GOAL_LABELS_BY_DIALECT[dialect][p.goal] || 'کیتۆ و لەشجوانی',
            xp: xpVal,
            streakDays: Math.max(0, Math.round(p.streakDays || 0)),
            level: Math.max(1, Math.floor(xpVal / 250) + 1),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch {
        // Non-blocking leaderboard sync
      }
    },
    [dialect]
  );

  // Startup Firestore connection check & Android WebView redirect auth completion
  useEffect(() => {
    testConnection().then(setConnectionStatus);
    checkRedirectSignInResult().catch(() => undefined);
  }, []);

  // Auth Readiness Gate & Profile bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      const targetUid = firebaseUser?.uid || 'guest';
      const syncedLocalFree = loadLocalLifetimeFreeAiUsed(targetUid);
      setUser(firebaseUser);
      setLocalFreeChats(syncedLocalFree);
      setAuthReady(true);

      if (!firebaseUser) {
        setProfile(null);
        celebratedRef.current = false;
        return;
      }

      const userRef = doc(db, 'users', firebaseUser.uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const initialProfile: UserProfile = {
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName || 'بەکارهێنەری کوردفیت',
            email: firebaseUser.email || '',
            photoURL: (firebaseUser.photoURL || '').slice(0, 15900),
            bioKu: '',
            dialect,
            weightKg: 78,
            targetWeightKg: 70,
            heightCm: 175,
            age: 26,
            gender: 'male',
            activityLevel: 'moderate',
            goal: 'keto_cut',
            dailyCalorieGoal: 1950,
            dailyNetCarbLimit: 25,
            dailyWaterGoalMl: 2800,
            xp: 0,
            streakDays: 0,
            freeAiChatsUsed: Math.max(localFreeChatsRef.current, syncedLocalFree),
            vipStatus: 'free',
            vipPlan: '',
            vipCelebrated: true,
            vipExpiryNotifiedForMs: 0,
            trialExpiredNotified: false,
            hideProfileFromOthers: false,
            role: 'user',
            mascotStyle: 'panda',
            mascotPokes: 0,
            ramadanMode: false,
            customTheme: localTheme,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, initialProfile);
          setProfile(initialProfile);
          const initAdmin = isAdminEmail(firebaseUser.email);
          await syncPublicLeaderboard(initialProfile, initAdmin);
        } else {
          const data = snap.data() as UserProfile;
          setProfile(data);
          setLocalFreeChats(Math.max(syncedLocalFree, data.freeAiChatsUsed || 0));
          const resolvedDialect = data.dialect || dialect;
          setDialect(resolvedDialect);
          try {
            localStorage.setItem('zindoofit_dialect', resolvedDialect);
          } catch {
            // ignore storage error
          }
          const existingAdmin = isAdminEmail(firebaseUser.email);
          const existingPaidVip = Boolean(
            data.vipStatus === 'active' && (!data.vipExpiresAtMs || data.vipExpiresAtMs > Date.now())
          );
          const rawTrial = data.trialStartedAt as { toMillis?: () => number; seconds?: number } | undefined;
          const trialMs =
            rawTrial && typeof rawTrial.toMillis === 'function'
              ? rawTrial.toMillis()
              : rawTrial && typeof rawTrial.seconds === 'number'
              ? rawTrial.seconds * 1000
              : 0;
          const existingTrialActive = Boolean(
            !data.trialRevoked && trialMs > 0 && Date.now() - trialMs < 7 * 24 * 60 * 60 * 1000
          );
          const existingPushupProActive = Boolean(
            data.pushupProExpiresAtMs && data.pushupProExpiresAtMs > Date.now()
          );
          await syncPublicLeaderboard(
            data,
            existingAdmin || existingPaidVip || existingTrialActive || existingPushupProActive
          );
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
      }
    });
    return unsub;
  }, [syncPublicLeaderboard]);

  // Live Firestore Listeners (strictly gated on authReady && user)
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;
    const dateKey = TODAY_KEY();

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const p = snap.data() as UserProfile;
          setProfile(p);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    );

    const unsubLog = onSnapshot(
      doc(db, 'users', uid, 'dailyLogs', dateKey),
      (snap) => {
        if (snap.exists()) {
          setTodayLog(snap.data() as DailyLog);
        } else {
          setTodayLog(DEFAULT_LOG(uid));
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/dailyLogs/${dateKey}`)
    );

    const unsubRecentLogs = onSnapshot(
      query(collection(db, 'users', uid, 'dailyLogs'), orderBy('dateKey', 'desc'), limit(14)),
      (snap) => {
        setRecentLogs(snap.docs.map((d) => d.data() as DailyLog));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/dailyLogs`)
    );

    const unsubMeals = onSnapshot(
      query(
        collection(db, 'users', uid, 'meals'),
        where('dateKey', '==', dateKey),
        limit(40)
      ),
      (snap) => {
        setLoggedMealsToday(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MealEntry, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/meals`)
    );

    const unsubNotifsPublic = onSnapshot(
      query(
        collection(db, 'notifications'),
        where('targetUid', 'in', ['all', uid]),
        limit(40)
      ),
      (snap) => {
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<NotificationItem, 'id'>),
        }));
        setNotifications(items);
        if (items.length > 0 && !snap.metadata.fromCache) {
          const latest = items[0];
          setLiveToast(latest);
          window.setTimeout(() => setLiveToast(null), 5000);
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    );

    const unsubReadNotifs = onSnapshot(
      query(collection(db, 'users', uid, 'readNotifications'), limit(100)),
      (snap) => {
        setReadNotifIds(snap.docs.map((d) => d.id));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/readNotifications`)
    );

    const unsubPayments = onSnapshot(
      query(collection(db, 'payment_requests'), where('userId', '==', uid), limit(20)),
      (snap) => {
        setMyPayments(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRequest, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'payment_requests')
    );

    const unsubPosts = onSnapshot(
      query(collection(db, 'community_posts'), orderBy('createdAt', 'desc'), limit(25)),
      (snap) => {
        setCommunityPosts(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CommunityPost, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'community_posts')
    );

    const unsubLeader = onSnapshot(
      query(collection(db, 'leaderboard'), orderBy('xp', 'desc'), limit(15)),
      (snap) => {
        setLeaderboard(snap.docs.map((d) => d.data() as LeaderboardEntry));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'leaderboard')
    );

    const unsubGogginsState = onSnapshot(
      doc(db, 'users', uid, 'gogginsState', 'profile'),
      (snap) => {
        setGogginsState(snap.exists() ? (snap.data() as GogginsProfileState) : null);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/gogginsState/profile`)
    );

    const unsubGogginsPhotos = onSnapshot(
      query(collection(db, 'users', uid, 'gogginsPhotos'), orderBy('capturedAtMs', 'desc'), limit(40)),
      (snap) => {
        setGogginsPhotos(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GogginsPhotoEntry, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/gogginsPhotos`)
    );

    const unsubGogginsWorkouts = onSnapshot(
      query(collection(db, 'users', uid, 'gogginsWorkouts'), orderBy('createdAt', 'desc'), limit(60)),
      (snap) => {
        setGogginsWorkouts(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GogginsWorkoutSession, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/gogginsWorkouts`)
    );

    const quotaDocRef = doc(db, 'users', uid, 'aiDailyQuotas', dateKey);
    const unsubAiQuotas = onSnapshot(
      quotaDocRef,
      (snap) => {
        if (snap.exists()) {
          const remote = snap.data() as Record<string, unknown>;
          const merged = mergeAiQuotas(loadLocalAiQuotas(uid), {
            ai_assistant: Number(remote.ai_assistant) || 0,
            food_analyze: Number(remote.food_analyze) || 0,
            motivation_help: Number(remote.motivation_help) || 0,
            drill_sergeant: Number(remote.drill_sergeant) || 0,
            workout_ai: Number(remote.workout_ai) || 0,
          });
          saveLocalAiQuotas(uid, merged);
        }
      },
      () => undefined
    );

    const unsubLocalQuotaSync = subscribeAiQuotaUsage(() => {
      if (!isVipEffectiveRef.current) return;
      const latest = loadLocalAiQuotas(uid);
      void setDoc(
        quotaDocRef,
        {
          userId: uid,
          dateKey,
          ...latest,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ).catch(() => undefined);
    });

    return () => {
      unsubProfile();
      unsubLog();
      unsubRecentLogs();
      unsubMeals();
      unsubNotifsPublic();
      unsubReadNotifs();
      unsubPayments();
      unsubPosts();
      unsubLeader();
      unsubGogginsState();
      unsubGogginsPhotos();
      unsubGogginsWorkouts();
      unsubAiQuotas();
      unsubLocalQuotaSync();
    };
  }, [authReady, user]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch {
      setAuthError('نەتوانرا چوونەژوورەوە لە ڕێگەی گۆگڵ تەواو بکرێت. تکایە دووبارە هەوڵ بدە.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleUpdateProfileField = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!user) return;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [user]
  );

  const handleChangeDialect = useCallback(
    (nextDialect: Dialect) => {
      setDialect(nextDialect);
      try {
        localStorage.setItem('zindoofit_dialect', nextDialect);
      } catch {
        // ignore storage errors
      }
      if (user) {
        void handleUpdateProfileField({ dialect: nextDialect }).catch((err) => {
          console.warn('Dialect sync skipped:', err);
        });
      }
    },
    [user, handleUpdateProfileField]
  );

  const handleChangeTheme = useCallback(
    async (theme: LuxuryTheme) => {
      if (theme === 'gold' && !isVipEffective) {
        return;
      }
      setLocalTheme(theme);
      try {
        localStorage.setItem('zindoofit_theme', theme);
      } catch {
        // ignore storage errors
      }
      if (user) {
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            customTheme: theme,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Theme sync skipped:', err);
        }
      }
    },
    [user, isVipEffective]
  );

  // Admin VIP activation celebration + Auto-switch permanently to Gold & Black Royal CSS
  useEffect(() => {
    if (
      !user ||
      !profile ||
      profile.vipStatus !== 'active' ||
      !isPaidVipActive ||
      profile.vipCelebrated !== false ||
      celebratedRef.current
    ) {
      return;
    }

    celebratedRef.current = true;
    setCelebrationIsTrial(false);
    setCelebrationOpen(true);
    handleChangeTheme('gold');
    updateDoc(doc(db, 'users', user.uid), {
      vipCelebrated: true,
      updatedAt: serverTimestamp(),
    }).catch(() => undefined);
    syncPublicLeaderboard(profile, true);
  }, [user, profile, isPaidVipActive, handleChangeTheme, syncPublicLeaderboard]);

  // Automatic Expiration & Direct System Notification for Paid VIP and 1-Time 7-Day Trial
  useEffect(() => {
    if (!user || !profile || expiryCheckInFlightRef.current) return;

    const paidExpired = Boolean(
      profile.vipStatus === 'active' &&
        profile.vipExpiresAtMs &&
        profile.vipExpiresAtMs > 0 &&
        nowMs > profile.vipExpiresAtMs &&
        profile.vipExpiryNotifiedForMs !== profile.vipExpiresAtMs
    );

    const trialExpired = Boolean(
      profile.trialStartedAt &&
        profile.vipStatus !== 'active' &&
        trialDaysLeft === 0 &&
        !profile.trialExpiredNotified
    );

    if (!paidExpired && !trialExpired) return;

    expiryCheckInFlightRef.current = true;
    (async () => {
      try {
        if (paidExpired && profile.vipExpiresAtMs) {
          const expiredMs = profile.vipExpiresAtMs;
          await updateDoc(doc(db, 'users', user.uid), {
            vipStatus: 'free',
            vipExpiryNotifiedForMs: expiredMs,
            hideProfileFromOthers: false,
            customTheme: trialDaysLeft > 0 || isAdmin ? 'gold' : 'cyber',
            updatedAt: serverTimestamp(),
          });

          const notifId = `exp_vip_${user.uid}_${expiredMs}_${Date.now()}`;
          const notifPayload = {
            titleKu: 'ماوەی ئەندامێتیی VIPـەکەت کۆتایی هات',
            bodyKu:
              'ماوەی بەشداریکردنی VIPـت لە کوردفیت تەواو بوو و نیشانەی VIP و جلی شاهانەی پاندا وەستێنرا. دەتوانیت هەر کاتێک پاکێجێکی نوێ بکڕیتەوە.',
            category: 'system' as const,
            targetUid: user.uid,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
          };
          await setDoc(doc(db, 'notifications', notifId), notifPayload);
          await syncPublicLeaderboard({ ...profile, hideProfileFromOthers: false }, isAdmin || trialDaysLeft > 0);
          setLiveToast({ id: notifId, ...notifPayload });
        }

        if (trialExpired) {
          await updateDoc(doc(db, 'users', user.uid), {
            trialExpiredNotified: true,
            hideProfileFromOthers: false,
            customTheme: isAdmin || isPaidVipActive ? 'gold' : 'cyber',
            updatedAt: serverTimestamp(),
          });

          const notifId = `exp_trial_${user.uid}_${Date.now()}`;
          const notifPayload = {
            titleKu: 'ماوەی تاقیکردنەوەی ٧ ڕۆژە کۆتایی هات',
            bodyKu:
              'ماوەی تاقیکردنەوەی بێبەرامبەری یەکجاریت تەواو بوو. بۆ گەڕانەوە بۆ تایبەتمەندییە VIPـەکان و جلی شاهانەی پاندا، یەکێک لە پاکێجەکان هەڵبژێرە.',
            category: 'system' as const,
            targetUid: user.uid,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
          };
          await setDoc(doc(db, 'notifications', notifId), notifPayload);
          await syncPublicLeaderboard({ ...profile, hideProfileFromOthers: false }, isAdmin || isPaidVipActive);
          setLiveToast({ id: notifId, ...notifPayload });
        }
      } catch {
        // Retry silently on next tick if transient error
      } finally {
        expiryCheckInFlightRef.current = false;
      }
    })();
  }, [user, profile, nowMs, trialDaysLeft, isAdmin, isPaidVipActive, syncPublicLeaderboard]);

  const handleSaveProfileDetails = async (patch: {
    displayName: string;
    photoURL: string;
    bioKu: string;
    hideProfileFromOthers: boolean;
  }) => {
    if (!user || !profile) return;
    await updateDoc(doc(db, 'users', user.uid), {
      displayName: patch.displayName,
      photoURL: patch.photoURL,
      bioKu: patch.bioKu,
      hideProfileFromOthers: isVipEffective ? patch.hideProfileFromOthers : false,
      updatedAt: serverTimestamp(),
    });
    const updatedProfile: UserProfile = {
      ...profile,
      ...patch,
      hideProfileFromOthers: isVipEffective ? patch.hideProfileFromOthers : false,
    };
    setProfile(updatedProfile);
    await syncPublicLeaderboard(updatedProfile, isVipEffective);
  };

  const handleStartFreeTrial = async () => {
    if (!user || profile?.trialStartedAt || profile?.trialRevoked) return;
    try {
      setCelebrationIsTrial(true);
      setCelebrationOpen(true);
      setLocalTheme('gold');
      await updateDoc(doc(db, 'users', user.uid), {
        trialStartedAt: serverTimestamp(),
        trialExpiredNotified: false,
        customTheme: 'gold',
        updatedAt: serverTimestamp(),
      });
      if (profile) {
        await syncPublicLeaderboard(profile, true);
      }
    } catch (error) {
      setCelebrationOpen(false);
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleUpdateTodayLog = async (patch: Partial<DailyLog>) => {
    const nextLog: DailyLog = { ...todayLog, ...patch, dateKey: TODAY_KEY() };
    setTodayLog(nextLog);
    if (!user) return;

    const payload: Record<string, unknown> = {
      userId: user.uid,
      dateKey: TODAY_KEY(),
      calories: Math.max(0, Math.round(nextLog.calories || 0)),
      protein: Math.max(0, Math.round(nextLog.protein || 0)),
      fat: Math.max(0, Math.round(nextLog.fat || 0)),
      netCarbs: Math.max(0, Math.round(nextLog.netCarbs || 0)),
      waterMl: Math.max(0, Math.round(nextLog.waterMl || 0)),
      sleepHours: Math.min(24, Math.max(0, Number(nextLog.sleepHours || 0))),
      ketonesMmol: Math.min(15, Math.max(0, Number(nextLog.ketonesMmol || 0))),
      fastingHours: Math.min(168, Math.max(0, Number(nextLog.fastingHours || 0))),
      workoutsCount: Math.max(0, Math.round(nextLog.workoutsCount || 0)),
      updatedAt: serverTimestamp(),
    };
    if (nextLog.weightKg && nextLog.weightKg >= 20 && nextLog.weightKg <= 400) {
      payload.weightKg = Number(nextLog.weightKg);
    }
    if (nextLog.moodScore && nextLog.moodScore >= 1 && nextLog.moodScore <= 10) {
      payload.moodScore = Math.round(nextLog.moodScore);
    }
    if (nextLog.glucoseMgDl && nextLog.glucoseMgDl >= 30 && nextLog.glucoseMgDl <= 600) {
      payload.glucoseMgDl = Math.round(nextLog.glucoseMgDl);
    }
    if (nextLog.notes && nextLog.notes.trim()) {
      payload.notes = nextLog.notes.slice(0, 580);
    }

    try {
      await setDoc(doc(db, 'users', user.uid, 'dailyLogs', TODAY_KEY()), payload, { merge: true });
      await updateDoc(doc(db, 'users', user.uid), {
        xp: increment(15),
        updatedAt: serverTimestamp(),
      });
      if (profile) {
        await syncPublicLeaderboard(profile, isVipEffective, (profile.xp || 0) + 15);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/dailyLogs/${TODAY_KEY()}`);
    }
  };

  const handleLogMeal = async (meal: Omit<MealEntry, 'id' | 'userId' | 'createdAt'>) => {
    const updatedTotals: Partial<DailyLog> = {
      calories: (todayLog.calories || 0) + meal.calories,
      protein: (todayLog.protein || 0) + meal.protein,
      fat: (todayLog.fat || 0) + meal.fat,
      netCarbs: (todayLog.netCarbs || 0) + meal.netCarbs,
    };

    if (!user) {
      setTodayLog((p) => ({ ...p, ...updatedTotals }));
      setLoggedMealsToday((p) => [{ ...meal, userId: 'guest' }, ...p]);
      return;
    }

    const mealId = `meal_${Date.now()}`;
    try {
      await setDoc(doc(db, 'users', user.uid, 'meals', mealId), {
        ...meal,
        userId: user.uid,
        createdAt: serverTimestamp(),
      });
      await handleUpdateTodayLog(updatedTotals);
      const nextXp = (profile?.xp || 0) + 25;
      if (profile) {
        await syncPublicLeaderboard(profile, isVipEffective, nextXp);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/meals/${mealId}`);
    }
  };

  const handleConsumeFreeChat = async () => {
    if (isVipEffective) return;
    const targetUid = user?.uid || 'guest';
    const nextCount = Math.max(freeChatsUsed, getLifetimeFreeAiUsed(targetUid));
    setLocalFreeChats((prev) => Math.max(prev, nextCount));
    saveLocalLifetimeFreeAiUsed(targetUid, nextCount);
    if (user && nextCount > (profile?.freeAiChatsUsed || 0)) {
      try {
        await handleUpdateProfileField({ freeAiChatsUsed: nextCount });
      } catch (err) {
        console.warn('Free chat counter sync skipped:', err);
      }
    }
  };

  const handleSaveAiPlan = async (
    type: 'chat' | 'meal_plan' | 'workout_plan' | 'food_scan',
    prompt: string,
    response: string
  ) => {
    if (!user) return;
    const planId = `plan_${Date.now()}`;
    try {
      await setDoc(doc(db, 'users', user.uid, 'aiPlans', planId), {
        userId: user.uid,
        type,
        prompt: prompt.slice(0, 950),
        response: response.slice(0, 7800),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/aiPlans/${planId}`);
    }
  };

  const handleSubmitPayment = async (payload: {
    planId: VipPlanId;
    originalAmountIqd: number;
    discountCode?: string;
    discountAmountIqd?: number;
    amountIqd: number;
    paymentMethod: PaymentMethodId;
    transactionRef: string;
    note: string;
    receiptImageData?: string;
  }) => {
    if (!user) return;
    const reqId = `pay_${Date.now()}`;
    const cleanCode = payload.discountCode ? payload.discountCode.trim().toUpperCase() : '';
    const docPayload: Record<string, unknown> = {
      userId: user.uid,
      userEmail: (user.email || '').slice(0, 160),
      userName: (profile?.displayName || user.displayName || '').slice(0, 120),
      planId: payload.planId,
      originalAmountIqd: payload.originalAmountIqd,
      discountAmountIqd: payload.discountAmountIqd || 0,
      amountIqd: payload.amountIqd,
      paymentMethod: 'fib',
      transactionRef: payload.transactionRef.trim().slice(0, 120),
      note: payload.note.trim().slice(0, 500),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (cleanCode) {
      docPayload.discountCode = cleanCode;
    }
    if (
      payload.receiptImageData &&
      payload.receiptImageData.length <= 215000 &&
      /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(payload.receiptImageData)
    ) {
      docPayload.receiptImageData = payload.receiptImageData;
    }
    try {
      if (cleanCode) {
        await runTransaction(db, async (tx) => {
          const couponRef = doc(db, 'discount_codes', cleanCode);
          const couponSnap = await tx.get(couponRef);
          if (!couponSnap.exists()) {
            throw new Error('coupon_not_found');
          }
          const coupon = couponSnap.data() as DiscountCode;
          const now = Date.now();
          if (!coupon.active || now < coupon.startsAtMs || now > coupon.expiresAtMs || coupon.usedCount >= coupon.maxUses) {
            throw new Error('coupon_invalid_or_expired');
          }
          const payRef = doc(db, 'payment_requests', reqId);
          tx.set(payRef, docPayload);
          tx.update(couponRef, {
            usedCount: (coupon.usedCount || 0) + 1,
            lastRedemptionPaymentId: reqId,
            updatedAt: serverTimestamp(),
          });
        });
      } else {
        await setDoc(doc(db, 'payment_requests', reqId), docPayload);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `payment_requests/${reqId}`);
    }
  };

  const handleCompleteGogginsOnboarding = async (payload: {
    age: number;
    fitnessLevel: GogginsFitnessLevel;
    goal: GogginsGoal;
    baselineImageData: string;
    weightKg?: number;
    noteKu?: string;
  }) => {
    if (!user) return;
    const nowMs = Date.now();
    const photoId = `baseline_${nowMs}`;
    const stateRef = doc(db, 'users', user.uid, 'gogginsState', 'profile');
    const photoRef = doc(db, 'users', user.uid, 'gogginsPhotos', photoId);

    const nextState: GogginsProfileState = {
      userId: user.uid,
      age: Math.max(13, Math.min(95, Math.round(payload.age))),
      fitnessLevel: payload.fitnessLevel,
      goal: payload.goal,
      welcomeSeen: true,
      onboardingCompleted: true,
      baselinePhotoId: photoId,
      baselinePhotoAtMs: nowMs,
      noHalfReps: true,
      streakDays: gogginsState?.streakDays ?? 1,
      lastActiveDateKey: TODAY_KEY(),
      totalVerifiedReps: gogginsState?.totalVerifiedReps ?? 0,
      totalWorkoutMinutes: gogginsState?.totalWorkoutMinutes ?? 0,
      totalDistanceKm: gogginsState?.totalDistanceKm ?? 0,
      bootcampDay: gogginsState?.bootcampDay ?? 1,
      completedFeatureIds: gogginsState?.completedFeatureIds ?? [81],
      weightKg: payload.weightKg || profile?.weightKg || 78,
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(photoRef, {
        userId: user.uid,
        kind: 'baseline',
        imageData: payload.baselineImageData,
        noteKu: (payload.noteKu || '').slice(0, 280),
        weightKg: payload.weightKg || profile?.weightKg || 78,
        dateKey: TODAY_KEY(),
        capturedAtMs: nowMs,
        createdAt: serverTimestamp(),
      });
      await setDoc(stateRef, nextState, { merge: true });
      await handleUpdateProfileField({ age: nextState.age });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/gogginsState`);
    }
  };

  const handleSaveGogginsStatePatch = async (patch: Partial<GogginsProfileState>) => {
    if (!user) return;
    try {
      const merged: GogginsProfileState = {
        userId: user.uid,
        age: gogginsState?.age || profile?.age || 26,
        fitnessLevel: gogginsState?.fitnessLevel || 'intermediate',
        goal: gogginsState?.goal || 'mental_strength',
        onboardingCompleted: gogginsState?.onboardingCompleted ?? true,
        ...gogginsState,
        ...patch,
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'users', user.uid, 'gogginsState', 'profile'), merged, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/gogginsState/profile`);
    }
  };

  const handleAddGogginsPhoto = async (payload: {
    imageData: string;
    weightKg?: number;
    noteKu?: string;
  }) => {
    if (!user) return;
    const nowMs = Date.now();
    const photoId = `progress_${nowMs}`;
    try {
      await setDoc(doc(db, 'users', user.uid, 'gogginsPhotos', photoId), {
        userId: user.uid,
        kind: 'progress',
        imageData: payload.imageData,
        noteKu: (payload.noteKu || '').slice(0, 280),
        weightKg: payload.weightKg || profile?.weightKg || 78,
        dateKey: TODAY_KEY(),
        capturedAtMs: nowMs,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/gogginsPhotos/${photoId}`);
    }
  };

  const handleLogGogginsWorkout = async (payload: {
    exerciseId: string;
    exerciseTitleKu: string;
    reps: number;
    durationSec: number;
    accuracyPct: number;
    strictMode: boolean;
    cameraUsed: boolean;
    distanceKm?: number;
    notesKu?: string;
  }) => {
    if (!user) return;
    const workoutId = `gw_${Date.now()}`;
    try {
      await setDoc(doc(db, 'users', user.uid, 'gogginsWorkouts', workoutId), {
        userId: user.uid,
        exerciseId: payload.exerciseId.slice(0, 60),
        exerciseTitleKu: payload.exerciseTitleKu.slice(0, 130),
        reps: Math.max(0, Math.round(payload.reps)),
        durationSec: Math.max(0, Math.round(payload.durationSec)),
        accuracyPct: Math.max(0, Math.min(100, Math.round(payload.accuracyPct))),
        strictMode: payload.strictMode,
        cameraUsed: payload.cameraUsed,
        distanceKm: payload.distanceKm || 0,
        notesKu: (payload.notesKu || '').slice(0, 350),
        dateKey: TODAY_KEY(),
        createdAt: serverTimestamp(),
      });

      const prevReps = gogginsState?.totalVerifiedReps || 0;
      const prevMin = gogginsState?.totalWorkoutMinutes || 0;
      const prevDist = gogginsState?.totalDistanceKm || 0;
      const prevStreak = gogginsState?.streakDays || 0;
      const todayKey = TODAY_KEY();
      const nextStreak = gogginsState?.lastActiveDateKey === todayKey ? Math.max(1, prevStreak) : prevStreak + 1;

      await handleSaveGogginsStatePatch({
        totalVerifiedReps: prevReps + Math.max(0, Math.round(payload.reps)),
        totalWorkoutMinutes: prevMin + Math.max(1, Math.round(payload.durationSec / 60)),
        totalDistanceKm: Number((prevDist + (payload.distanceKm || 0)).toFixed(2)),
        lastActiveDateKey: todayKey,
        streakDays: nextStreak,
      });

      await handleUpdateTodayLog({ workoutsCount: (todayLog.workoutsCount || 0) + 1 });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/gogginsWorkouts/${workoutId}`);
    }
  };

  const handleClaim100PushupProReward = async (payload: {
    reps: number;
    durationSec: number;
    accuracyPct: number;
    strictMode: boolean;
    unbrokenPushups: number;
    notesKu?: string;
  }) => {
    if (!user) {
      throw new Error('پێویستە چووبیتە ژوورەوە بە هەژماری گۆگڵ.');
    }
    if (payload.unbrokenPushups < 100 || payload.reps < 100) {
      throw new Error('پێویستە ١٠٠ شناوی بەردەوام بە کامێرا تەواو بکەیت.');
    }

    const workoutId = `gw_pro_${Date.now()}`;
    const userRef = doc(db, 'users', user.uid);
    const workoutRef = doc(db, 'users', user.uid, 'gogginsWorkouts', workoutId);
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const cooldownMs = 12 * 60 * 60 * 1000;
    const nowClient = Date.now();

    await runTransaction(db, async (tx) => {
      const userSnap = await tx.get(userRef);
      if (!userSnap.exists()) {
        throw new Error('پڕۆفایلی بەکارهێنەر نەدۆزرایەوە.');
      }
      const existingData = userSnap.data() as UserProfile;
      const lastClaimMs = Number(existingData.pushupProLastClaimAtMs || 0);
      if (lastClaimMs > 0 && nowClient < lastClaimMs + cooldownMs) {
        throw new Error('خەڵاتی ١٠٠ شناو هەر ١٢ کاتژمێر جارێک دەدرێت — دوای کەمێکی تر دووبارە تاقی بکەرەوە.');
      }

      const rawTrial = existingData.trialStartedAt as { toMillis?: () => number; seconds?: number } | undefined;
      const trialStartMs =
        rawTrial && typeof rawTrial.toMillis === 'function'
          ? rawTrial.toMillis()
          : rawTrial && typeof rawTrial.seconds === 'number'
          ? rawTrial.seconds * 1000
          : 0;
      const activeTrialEndMs =
        !existingData.trialRevoked && trialStartMs > 0 && trialStartMs + sevenDaysMs > nowClient
          ? trialStartMs + sevenDaysMs
          : 0;
      const currentPushupProEndMs = Number(existingData.pushupProExpiresAtMs || 0);

      let baseExpiryMs = nowClient;
      if (currentPushupProEndMs > nowClient && (!activeTrialEndMs || currentPushupProEndMs >= activeTrialEndMs)) {
        baseExpiryMs = currentPushupProEndMs;
      } else if (activeTrialEndMs > nowClient) {
        baseExpiryMs = activeTrialEndMs;
      }

      const nextExpiresAtMs = baseExpiryMs + sevenDaysMs;

      tx.set(workoutRef, {
        userId: user.uid,
        exerciseId: 'pushups',
        exerciseTitleKu: 'شناوی تەواو (تەحەدای ١٠٠ شناوی بەردەوام)',
        reps: Math.max(100, Math.round(payload.reps)),
        durationSec: Math.max(10, Math.round(payload.durationSec)),
        accuracyPct: Math.max(0, Math.min(100, Math.round(payload.accuracyPct))),
        strictMode: Boolean(payload.strictMode),
        cameraUsed: true,
        unbrokenPushups: Math.max(100, Math.round(payload.unbrokenPushups)),
        distanceKm: 0,
        notesKu: (payload.notesKu || 'تەحەدای ١٠٠ شناوی بەردەوامی کامێرا — +٧ ڕۆژ PRO بێبەرامبەر').slice(0, 350),
        dateKey: TODAY_KEY(),
        createdAt: serverTimestamp(),
      });

      tx.update(userRef, {
        pushupProExpiresAtMs: nextExpiresAtMs,
        pushupProLastClaimAtMs: nowClient,
        pushupProBonusCount: (Number(existingData.pushupProBonusCount) || 0) + 1,
        lastPushupRewardWorkoutId: workoutId,
        customTheme: 'gold',
        updatedAt: serverTimestamp(),
      });
    });

    const prevReps = gogginsState?.totalVerifiedReps || 0;
    const prevMin = gogginsState?.totalWorkoutMinutes || 0;
    const prevStreak = gogginsState?.streakDays || 0;
    const todayKey = TODAY_KEY();
    const nextStreak = gogginsState?.lastActiveDateKey === todayKey ? Math.max(1, prevStreak) : prevStreak + 1;

    await handleSaveGogginsStatePatch({
      totalVerifiedReps: prevReps + Math.max(100, Math.round(payload.reps)),
      totalWorkoutMinutes: prevMin + Math.max(1, Math.round(payload.durationSec / 60)),
      lastActiveDateKey: todayKey,
      streakDays: nextStreak,
    });
    await handleUpdateTodayLog({ workoutsCount: (todayLog.workoutsCount || 0) + 1 });

    if (profile) {
      await syncPublicLeaderboard(profile, true);
    }

    setLocalTheme('gold');
    setCelebrationIsTrial(true);
    setCelebrationOpen(true);
    setLiveToast({
      id: `pushup_pro_${nowClient}`,
      titleKu: 'پیرۆزە! +٧ ڕۆژ PRO بە ١٠٠ شناوی بەردەوام',
      bodyKu: '١٠٠ شناوی بەردەوامت بە کامێرا تەواو کرد و ٧ ڕۆژی تر ئەندامێتی PRO بێبەرامبەر زیادکرا بۆ هەژمارەکەت.',
      category: 'vip',
      targetUid: user.uid,
      createdBy: user.uid,
    });
  };

  const handleMarkNotifRead = async (notifId: string) => {
    if (!user || readNotifIds.includes(notifId)) return;
    try {
      await setDoc(doc(db, 'users', user.uid, 'readNotifications', notifId), {
        notifId,
        readAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/readNotifications/${notifId}`);
    }
  };

  const handleMarkAllNotifsRead = async () => {
    for (const n of notifications) {
      if (!readNotifIds.includes(n.id)) {
        await handleMarkNotifRead(n.id);
      }
    }
  };

  const handleCreatePost = async (payload: {
    category: 'story' | 'question';
    titleKu: string;
    bodyKu: string;
  }) => {
    if (!user) return;
    const postId = `post_${Date.now()}`;
    try {
      await setDoc(doc(db, 'community_posts', postId), {
        userId: user.uid,
        authorName: profile?.displayName || user.displayName || 'ئەندام',
        authorPhotoURL: (profile?.photoURL || user.photoURL || '').slice(0, 15900),
        authorIsVip: isVipEffective,
        category: payload.category,
        titleKu: payload.titleKu,
        bodyKu: payload.bodyKu,
        likesCount: 0,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `community_posts/${postId}`);
    }
  };

  const handleLikePost = async (postId: string) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'community_posts', postId), {
        likesCount: increment(1),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `community_posts/${postId}`);
    }
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readNotifIds.includes(n.id)).length,
    [notifications, readNotifIds]
  );

  const labels = DIALECT_LABELS[dialect];
  const calGoal = profile?.dailyCalorieGoal || 1950;
  const carbLimit = profile?.dailyNetCarbLimit || 25;
  const waterGoal = profile?.dailyWaterGoalMl || 2800;
  const ketosisWarning = (todayLog.netCarbs || 0) >= Math.max(15, carbLimit - 5);

  const mascotStyle = profile?.mascotStyle || localMascotStyle;
  const mascotPokes = profile?.mascotPokes ?? localMascotPokes;
  const ramadanMode = profile?.ramadanMode ?? localRamadanMode;

  const translatedConnection = {
    ok: connectionStatus.ok,
    messageKu: tr(connectionStatus.messageKu),
  };

  if (!authReady) {
    return (
      <DialectProvider dialect={dialect} setDialect={handleChangeDialect}>
        <div
          dir="rtl"
          data-theme="cyber"
          className="min-h-screen bg-[#05080F] text-slate-100 flex flex-col items-center justify-center gap-4 p-6"
        >
          <KurdFitLogoBadge size="xl" className="border-2 border-lime-400/70 shadow-2xl shadow-lime-400/20" />
          <div className="w-8 h-8 rounded-full border-2 border-lime-400 border-t-transparent animate-spin" />
          <div className="text-sm font-bold text-lime-300 text-center">
            {tr(
              'ئامادەکردنی کوردفیت و دڵنیابوونەوە لە هەژماری گۆگڵ...',
              'ئامادەکرنا کوردفیت و پشتڕاستکرنا هەژمارا گۆگڵی...'
            )}
          </div>
        </div>
      </DialectProvider>
    );
  }

  if (!user) {
    return (
      <DialectProvider dialect={dialect} setDialect={handleChangeDialect}>
        <div data-theme="cyber">
          <GoogleLoginGate
            onSignIn={handleGoogleSignIn}
            loadingAuth={signingIn}
            authError={authError ? tr(authError) : null}
            connectionStatus={translatedConnection}
          />
        </div>
      </DialectProvider>
    );
  }

  return (
    <DialectProvider dialect={dialect} setDialect={handleChangeDialect}>
    <div
      dir="rtl"
      data-theme={activeTheme}
      data-vip-mode={isVipEffective ? 'royal' : 'standard'}
      data-appearance={appearance}
      className="min-h-screen bg-[var(--surface-bg)] text-slate-100 relative overflow-x-hidden pb-24 transition-all duration-700"
    >
      {/* Google Maps Platform Demo Key Quota Banner (Tier 2) */}
      {mapsQuotaExceeded && (
        <div className="sticky top-0 z-50 bg-red-700/95 border-b border-red-400/50 text-white px-4 py-2.5 text-center text-xs font-bold flex flex-wrap items-center justify-center gap-3 shadow-lg no-print">
          <span>
            کۆتای ڕۆژانەی گۆگڵ ماپس تەواو بووە — دەتوانیت لە ڕێگەی بەستەری فەرمییەوە کلیلێکی نوێ زیاد بکەیت.
          </span>
          <a
            href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
            target="_blank"
            rel="noopener noreferrer"
            className="underline text-amber-200 hover:text-white"
          >
            ڕێنمایی کۆتای Google Maps
          </a>
        </div>
      )}

      {/* Full-Site Golden CSS Transformation Wave right after clicking "ڕازیم" */}
      {cssMorphWave && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[90] vip-css-morph-wave bg-[radial-gradient(circle_at_center,rgba(250,204,21,0.55),rgba(217,119,6,0.35),rgba(0,0,0,0.85))] no-print"
        />
      )}

      {/* Skip to main content accessibility link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-lime-400 focus:text-slate-950 focus:font-bold"
      >
        {labels.skipToContent}
      </a>

      {/* Ambient Subtle Background Motion */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-40 -right-40 w-96 h-96 rounded-full bg-lime-500/15 blur-3xl ambient-glow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-1/3 -left-40 w-96 h-96 rounded-full bg-cyan-500/10 blur-3xl ambient-glow"
      />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#070A0F]/85 backdrop-blur-xl no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Official KurdFit Brand Logo & Wordmark */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-white whitespace-nowrap hover:text-amber-300 transition-colors"
            >
              <KurdFitLogoBadge size="md" className="border-amber-400/60" />
              <span>کوردفیت</span>
            </button>
            {isVipEffective && (
              <div className="flex items-center gap-1.5">
                <ProBadge compact />
                <VipBadge compact />
              </div>
            )}
          </div>

          {/* Zone 2: Single-Line Navigation Links */}
          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-300">
            {[
              { id: 'dashboard', label: labels.navDashboard },
              { id: 'goggins', label: labels.navGoggins },
              { id: 'ai', label: labels.navAi },
              { id: 'foods', label: labels.navFoods },
              { id: 'fasting_gym', label: labels.navFastingGym },
              { id: 'features_100', label: labels.navFeatures100 },
            ].map((item) => {
              const isItemActive =
                activeTab === item.id || (item.id === 'goggins' && activeTab === 'tactical');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as NavTab)}
                  className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b-2 ${
                    isItemActive
                      ? item.id === 'goggins'
                        ? 'text-orange-400 border-orange-400 font-bold'
                        : 'text-lime-400 border-lime-400 font-bold'
                      : item.id === 'goggins'
                      ? 'border-transparent text-orange-300 hover:text-orange-200 font-bold'
                      : 'border-transparent hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Profile Edit, Notifications & Sign Out */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              aria-label="پڕۆفایل و وێنەکەم"
              className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-white/10 hover:border-amber-400/60 transition-colors flex items-center gap-2 text-xs font-bold text-slate-100 max-w-[160px]"
            >
              {profile?.photoURL || user.photoURL ? (
                <img
                  src={profile?.photoURL || user.photoURL || ''}
                  alt={profile?.displayName || 'پڕۆفایل'}
                  className="w-6 h-6 rounded-lg object-cover border border-amber-400/40 shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="w-6 h-6 rounded-lg bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
                  {(profile?.displayName || 'ز').slice(0, 1)}
                </span>
              )}
              <span className="truncate hidden sm:inline">{profile?.displayName || user.displayName}</span>
              <Edit3 className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="ئاگادارکردنەوەکان"
              className="relative p-2.5 rounded-xl bg-slate-900 border border-white/10 text-slate-200 hover:border-lime-400/50 transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-slate-950 font-mono-num font-bold text-[10px] flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => logoutUser()}
                className="px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs font-bold text-slate-200 hover:border-rose-400/50 hover:text-rose-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{labels.signOut}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="px-4 py-2 rounded-xl bg-lime-400 text-slate-950 text-xs font-extrabold hover:bg-lime-300 transition-colors whitespace-nowrap shrink-0"
              >
                {labels.signInGoogle}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Sub-Toolbar for Planner, Analytics, Community, VIP, Themes, Dialect & Admin */}
      <div className="border-b border-white/10 bg-slate-950/75 backdrop-blur-lg no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('goggins')}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'goggins' || activeTab === 'tactical'
                  ? 'bg-gradient-to-r from-orange-400 to-red-500 text-slate-950'
                  : 'bg-orange-500/15 border border-orange-400/40 text-orange-300 hover:bg-orange-500/25'
              }`}
            >
              <Flame className="w-3.5 h-3.5" aria-hidden="true" /> {tr('گۆگێنز و تاکتیکی (٢٠٧)', 'گۆگینز و تاکتیکی (٢٠٧)')}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('planner')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'planner' ? 'bg-lime-400 text-slate-950 font-bold' : 'bg-slate-900 text-slate-200 hover:text-white'
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" /> {tr('پلاندانەری ڕۆژانە', 'پلاندانەرێ ڕۆژانە')}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'analytics' ? 'bg-cyan-400 text-slate-950 font-bold' : 'bg-slate-900 text-cyan-200 hover:text-white'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" /> {tr('شیکاری و ڕاپۆرت', 'شیکاری و ڕاپۆرت')}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('pro_tools')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'pro_tools' ? 'bg-emerald-400 text-slate-950 font-bold' : 'bg-slate-900 text-emerald-300 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" /> {tr('ئامرازە پڕۆکان (٣٠)', 'ئامرازێن پرۆ (٣٠)')}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('community')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'community' ? 'bg-cyan-400 text-slate-950' : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" /> {labels.navCommunity}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('vip')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'vip' ? 'bg-amber-400 text-slate-950 font-bold' : 'bg-slate-900 text-amber-300 hover:bg-slate-800'
              }`}
            >
              <Crown className="w-3.5 h-3.5" aria-hidden="true" /> {labels.navVip}
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'admin' ? 'bg-lime-400 text-slate-950' : 'bg-emerald-500/20 text-lime-300 border border-lime-400/40'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" /> {labels.navAdmin}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => {
                const next: AppearanceMode = appearance === 'dark' ? 'light' : 'dark';
                setAppearance(next);
                try {
                  localStorage.setItem('zindoofit_appearance', next);
                } catch {
                  // ignore storage errors
                }
              }}
              aria-label={tr('گۆڕینی دۆخی ڕووناک و تاریک', 'گوهۆرینا دۆخێ ڕوناهی و تاری')}
              className="p-1.5 rounded-lg bg-slate-900 border border-white/10 text-amber-300 hover:border-amber-300/60"
            >
              {appearance === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5 text-cyan-500" />}
            </button>

            {/* Locked Royal Gold Badge for VIP/Trial vs 4 Theme Dots for Standard Users */}
            {isVipEffective ? (
              <span className="px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-400/50 text-amber-200 font-bold text-[11px] flex items-center gap-1 whitespace-nowrap">
                <Crown className="w-3 h-3" aria-hidden="true" />
                {tr('ڕووکاری شاهانەی زێڕین و ڕەش', 'ڕووکارێ شاهانە یێ زێڕین و ڕەش')}
              </span>
            ) : (
              <div className="flex items-center gap-1.5 bg-slate-900 border border-white/10 rounded-lg px-2 py-1">
                <Palette className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                {(
                  [
                    { id: 'cyber', label: tr('سایبەر', 'سایبەر'), swatch: 'bg-lime-400' },
                    { id: 'amethyst', label: tr('ئەڵماس', 'ئەلماس'), swatch: 'bg-purple-400' },
                    { id: 'crimson', label: tr('یاقووت', 'یاقووت'), swatch: 'bg-rose-400' },
                  ] as const
                ).map((thm) => (
                  <button
                    key={thm.id}
                    type="button"
                    title={thm.label}
                    aria-label={thm.label}
                    onClick={() => handleChangeTheme(thm.id)}
                    className={`w-4 h-4 rounded-full ${thm.swatch} transition-transform ${
                      activeTheme === thm.id ? 'scale-125 ring-2 ring-white' : 'opacity-65 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            )}

            <div className="flex items-center gap-2">
              <span className="text-slate-400">{labels.dialectLabel}:</span>
              <div className="flex p-0.5 rounded-lg bg-slate-900 border border-white/10">
                <button
                  type="button"
                  onClick={() => handleChangeDialect('sorani')}
                  className={`px-2.5 py-1 rounded-md font-semibold ${
                    dialect === 'sorani' ? 'bg-lime-400 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  سۆرانی
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeDialect('badini')}
                  className={`px-2.5 py-1 rounded-md font-semibold ${
                    dialect === 'badini' ? 'bg-lime-400 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  بادینی
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live Notification Popup */}
      {liveToast && (
        <div className="fixed top-20 left-4 z-50 max-w-sm glass-panel rounded-2xl p-4 border border-lime-400/50 shadow-2xl no-print">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-lime-400">{tr('ئاگادارکردنەوەی نوێ', 'ئاگەهداریا نوو')}</div>
              <div className="text-sm font-bold text-white mt-0.5">{tr(liveToast.titleKu)}</div>
              <p className="text-xs text-slate-300 mt-1">{tr(liveToast.bodyKu)}</p>
            </div>
            <button
              type="button"
              onClick={() => setLiveToast(null)}
              className="text-xs text-slate-400 hover:text-white"
            >
              {tr('داخستن', 'گرتن')}
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main id="main-content" className="max-w-7xl mx-auto px-3 sm:px-6 pt-6 pb-24 lg:pb-8 space-y-8 relative z-10 no-print">
        {authError && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-4 py-3 text-sm text-rose-200">
            {authError}
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            {/* Royal Executive Hero 2-Column Split */}
            <section className="grid lg:grid-cols-12 gap-6 items-stretch">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-7 luxury-card royal-shimmer rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2.5">
                      {(profile?.photoURL || user.photoURL) && (
                        <img
                          src={profile?.photoURL || user.photoURL || ''}
                          alt={profile?.displayName || 'ئەندام'}
                          className="w-9 h-9 rounded-full border border-lime-400/50 object-cover"
                          referrerPolicy="no-referrer"
                        />
                      )}
                      <div>
                        <div className="text-lime-400 font-bold flex flex-wrap items-center gap-1.5">
                          <span>{tr('بەخێربێیتەوە،', 'بخێرهاتیڤە،')} {profile?.displayName || user.displayName}</span>
                          {isVipEffective && <ProBadge compact />}
                          {isVipEffective && <VipBadge compact />}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono-num">
                          {tr('ئاستی', 'ئاستێ')} {Math.max(1, Math.floor((profile?.xp || 0) / 250) + 1)} · {profile?.xp || 0} XP · {tr('زنجیرەی', 'زنجیرەیا')} {profile?.streakDays || 0} {tr('ڕۆژ', 'ڕۆژ')}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-amber-300 font-bold flex items-center gap-1">
                        <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                        {isVipEffective
                          ? trialDaysLeft > 0
                            ? tr(`VIP تاقیکردنەوە (${trialDaysLeft} ڕۆژ ماوە)`, `VIP جەرباندن (${trialDaysLeft} ڕۆژ ماینە)`)
                            : tr('ئەندامی شاهانەی VIP', 'ئەندامێ شاهانە یێ VIP')
                          : tr('ئەژماری ئاسایی · ئامادە بۆ VIP', 'هەژمارا ئاسایی · بەرهەڤ بۆ VIP')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setProfileModalOpen(true)}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 border border-white/10 text-[11px] text-slate-200 hover:border-amber-400/60"
                      >
                        {tr('دەستکاری', 'دەستکاری')}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <KurdFitLogoBadge size="md" />
                    <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight luxury-gradient-text">
                      {labels.welcomeHero}
                    </h1>
                  </div>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                    {labels.heroSubtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('ai')}
                    className="px-5 py-3 rounded-xl bg-gradient-to-r from-lime-400 to-cyan-300 text-slate-950 font-extrabold text-sm hover:brightness-105 transition-all flex items-center gap-2 whitespace-nowrap shadow-lg shadow-lime-400/20"
                  >
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    {tr('گفتوگۆ لەگەڵ «یارمەتیدەری تۆ»', 'ئاخفتن دگەل «هاریکارێ تە»')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('planner')}
                    className="px-5 py-3 rounded-xl bg-slate-900 border border-amber-400/35 text-amber-300 font-bold text-sm hover:border-amber-300 transition-colors whitespace-nowrap flex items-center gap-1.5"
                  >
                    <CalendarClock className="w-4 h-4" aria-hidden="true" />
                    {tr('پلاندانەری ڕۆژانە', 'پلاندانەرێ ڕۆژانە')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('foods')}
                    className="px-4 py-3 rounded-xl bg-slate-900 border border-white/15 text-white font-bold text-sm hover:border-cyan-400/60 transition-colors whitespace-nowrap"
                  >
                    {tr('خواردنە کوردییەکان (٢٨٠+)', 'خوارنێن کوردی (٢٨٠+)')}
                  </button>
                </div>
              </motion.div>

              <div className="lg:col-span-5 flex flex-col gap-4">
                <div className="luxury-card rounded-3xl p-4 flex items-center justify-between gap-4 bg-gradient-to-br from-slate-900/95 via-[#0B111E] to-lime-950/20">
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      <Trophy className="w-4 h-4" aria-hidden="true" />
                      {isVipEffective
                        ? tr('پاندای شاهانەی VIPـی تۆ', 'پاندایێ شاهانە یێ VIP یێ تە')
                        : tr('هاوڕێی پاڵەوانی ئەمڕۆت', 'هەڤالێ قەهرەمانێ تە یێ ئەڤرۆ')}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {isVipEffective
                        ? tr('پاندای کوردفیت بە تاجی زێڕین و جلی شاهانەی VIPـەوە لە خوارەوەی شاشەکە ئامادەیە!', 'پاندایێ کوردفیت ب تاجا زێڕین و جلکێن شاهانە یێن VIP ل خوارێ شاشێ بەرهەڤە!')
                        : tr('پاندای کوردفیت ئامادەیە! لە خوارەوەی شاشەکە دەتوانیت یاریی لەگەڵ بکەیت و ڕاستەوخۆ یارمەتیت بدات.', 'پاندایێ کوردفیت بەرهەڤە! ل خوارێ شاشێ دشێی یاریێ دگەل بکەی و ئێکسەر هاریکاریا تە بکەت.')}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('analytics')}
                      className="text-xs font-bold text-lime-300 hover:text-lime-200 inline-flex items-center gap-1"
                    >
                      {tr('بینینی شیکاریی تەواو ←', 'دیتنا شیکاریا تەمام ←')}
                    </button>
                  </div>
                  <div className="shrink-0 float-slow">
                    <PandaHeroRig variant="after" actionMode="workout" vipOutfit={isVipEffective} className="w-24 h-28" />
                  </div>
                </div>

                <AnimatedImage
                  src={APP_MEDIA.heroZindooFitness}
                  alt={tr('ستۆدیۆی لەشجوانی و کیتۆی کوردفیت', 'ستۆدیۆیا لەشجوانی و کیتۆیا کوردفیت')}
                  aspectClassName="flex-1 min-h-[150px] rounded-3xl border border-white/10"
                  fallbackTitle="کوردفیت"
                  priority
                />
              </div>
            </section>

            {/* 6-Module Royal Quick Command Strip */}
            <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { id: 'goggins', title: tr('دۆخی دەیڤد گۆگینز', 'دۆخێ دەیڤد گۆگینز'), sub: tr('١٠٠ ئامراز + کامێرای جەستە', '١٠٠ ئامراز + کامێرایا لەشی'), icon: Flame, color: 'text-orange-400', border: 'hover:border-orange-400/60' },
                { id: 'planner', title: tr('پلاندانەری ڕۆژانە', 'پلاندانەرێ ڕۆژانە'), sub: tr('BMR و خشتەی کاتژمێر', 'BMR و خشتێ دەمژمێرێ'), icon: CalendarClock, color: 'text-lime-400', border: 'hover:border-lime-400/60' },
                { id: 'analytics', title: tr('شیکاری و ڕاپۆرت', 'شیکاری و ڕاپۆرت'), sub: tr('بازنەی ماکرۆ و کێش', 'بازنەیا ماکرۆ و سەنگی'), icon: BarChart3, color: 'text-cyan-300', border: 'hover:border-cyan-400/60' },
                { id: 'foods', title: tr('٢٨٠+ خواردنی کوردی', '٢٨٠+ خوارنێن کوردی'), sub: tr('کالۆری و دۆخی ڕەمەزان', 'کالۆری و دۆخێ ڕەمەزانێ'), icon: Utensils, color: 'text-emerald-300', border: 'hover:border-emerald-400/60' },
                { id: 'fasting_gym', title: tr('جیم و ڕۆژوو', 'جیم و ڕۆژی'), sub: tr('تایمەری ١٦:٨ و 1RM', 'دەمژمێرا ١٦:٨ و 1RM'), icon: Dumbbell, color: 'text-amber-300', border: 'hover:border-amber-400/60' },
                { id: 'vip', title: tr('ستۆدیۆی VIP', 'ستۆدیۆیا VIP'), sub: tr('پاکێج و کۆدی داشکاندن', 'پاکێج و کۆدێ داشکاندنێ'), icon: Crown, color: 'text-fuchsia-300', border: 'hover:border-fuchsia-400/60' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id as NavTab)}
                    className={`luxury-card text-right rounded-2xl p-4 space-y-1.5 border border-white/10 ${item.border}`}
                  >
                    <Icon className={`w-5 h-5 ${item.color}`} aria-hidden="true" />
                    <div className="text-xs font-extrabold text-white">{item.title}</div>
                    <div className="text-[11px] text-slate-400">{item.sub}</div>
                  </button>
                );
              })}
            </section>

            {/* Ketosis Risk Alert (#7) */}
            {ketosisWarning && (
              <div className="rounded-2xl bg-orange-500/15 border border-orange-400/40 p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-sm text-orange-200 font-semibold">
                  <AlertTriangle className="w-5 h-5 text-orange-400 shrink-0" aria-hidden="true" />
                  <span>
                    {tr(
                      `هۆشداریی کیتۆسز: کاربی سافیی ئەمڕۆت گەیشتووەتە ${todayLog.netCarbs} گرام لە سنووری ${carbLimit} گرام!`,
                      `ئاگەهداریا کیتۆسزێ: کاربا سافی یا ئەڤرۆ گەهشتە ${todayLog.netCarbs} گرامان ژ سنۆرێ ${carbLimit} گرامان!`
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('foods')}
                  className="px-3 py-1.5 rounded-lg bg-orange-400 text-slate-950 font-bold text-xs whitespace-nowrap"
                >
                  {tr('خواردنی بێ کارب هەڵبژێرە', 'خوارنا بێ کارب هەلبژێرە')}
                </button>
              </div>
            )}

            {/* 6-Column Bio-Telemetry KPI Strip */}
            <section className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 font-mono-num">
              <div className="luxury-card rounded-2xl p-4 space-y-2">
                <div className="text-xs text-slate-400">{labels.todayCalories}</div>
                <div className="text-xl font-extrabold text-white">
                  {todayLog.calories || 0} <span className="text-xs text-slate-400">/ {calGoal}</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-lime-400 to-emerald-400 transition-all duration-500"
                    style={{ width: `${Math.min(100, ((todayLog.calories || 0) / calGoal) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="luxury-card rounded-2xl p-4 space-y-2">
                <div className="text-xs text-slate-400">{labels.netCarbs}</div>
                <div className="text-xl font-extrabold text-orange-300">
                  {todayLog.netCarbs || 0}گ <span className="text-xs text-slate-400">/ {carbLimit}گ</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-orange-400 to-amber-300 transition-all duration-500"
                    style={{ width: `${Math.min(100, ((todayLog.netCarbs || 0) / carbLimit) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="luxury-card rounded-2xl p-4 space-y-2">
                <div className="text-xs text-slate-400">{labels.proteinGoal}</div>
                <div className="text-xl font-extrabold text-cyan-300">
                  {todayLog.protein || 0}گ <span className="text-xs text-slate-400">/ ١٣٥گ</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-sky-400 transition-all duration-500"
                    style={{ width: `${Math.min(100, ((todayLog.protein || 0) / 135) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="luxury-card rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{labels.waterIntake}</span>
                  <button
                    type="button"
                    onClick={() => handleUpdateTodayLog({ waterMl: (todayLog.waterMl || 0) + 250 })}
                    className="text-cyan-300 hover:text-cyan-200 font-bold"
                  >
                    +٢٥٠ مل
                  </button>
                </div>
                <div className="text-xl font-extrabold text-cyan-200">
                  {todayLog.waterMl || 0} <span className="text-xs text-slate-400">/ {waterGoal}</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-fuchsia-400 transition-all duration-500"
                    style={{ width: `${Math.min(100, ((todayLog.waterMl || 0) / waterGoal) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="luxury-card rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>کیتۆن</span>
                  <Activity className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                </div>
                <div className="text-xl font-extrabold text-amber-300">
                  {todayLog.ketonesMmol || 0} <span className="text-xs text-slate-400">mmol</span>
                </div>
                <div className="text-[11px] text-emerald-300">
                  {(todayLog.ketonesMmol || 0) === 0
                    ? tr('هێشتا تۆمار نەکراوە', 'هێشتا نەهاتیە تۆمارکرن')
                    : (todayLog.ketonesMmol || 0) >= 0.8
                    ? tr('کیتۆسیسی چالاکە', 'کیتۆسیس یا چالاکە')
                    : tr('سەرەتایی', 'دەستپێکی')}
                </div>
              </div>

              <div className="luxury-card rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{tr('خەو و جیم', 'خەو و جیم')}</span>
                  <Moon className="w-3.5 h-3.5 text-fuchsia-300" aria-hidden="true" />
                </div>
                <div className="text-xl font-extrabold text-fuchsia-200">
                  {todayLog.sleepHours || 0} <span className="text-xs text-slate-400">{tr('کاتژمێر', 'دەمژمێر')}</span>
                </div>
                <div className="text-[11px] text-slate-300">
                  {tr('ڕاهێنانی ئەمڕۆ:', 'ڕاهێنانا ئەڤرۆ:')} {todayLog.workoutsCount || 0}
                </div>
              </div>
            </section>

            {/* Before & After Card (150kg -> 60kg) + Weekly Weight Trend + Daily Lesson */}
            <section className="grid lg:grid-cols-2 gap-6 items-stretch">
              <BeforeAfterMascotCard vipOutfit={isVipEffective} />

              <div className="luxury-card rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Flame className="w-5 h-5 text-lime-400" aria-hidden="true" />
                      {tr('ڕەوتی کێشی تۆمارکراو و وانەی ڕۆژانە', 'ڕەوتا سەنگێ تۆمارکری و وانەیا ڕۆژانە')}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {tr('تەنها داتای ڕاستەقینەی تۆمارکراوی کێشەکانت لێرە دەردەکەوێت', 'بتنێ داتایێن ڕاستەقینە یێن تۆمارکری یێن سەنگێ تە ل ڤێرێ دەردکەڤن')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('analytics')}
                    className="text-xs font-bold text-cyan-300 hover:text-cyan-200 whitespace-nowrap"
                  >
                    {tr('شیکاریی زیاتر', 'شیکاریا زێدەتر')}
                  </button>
                </div>

                {/* Real Logged Weight Trend SVG (zero fabricated data) */}
                {(() => {
                  const weightPoints = [...recentLogs]
                    .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
                    .filter((l) => (l.weightKg || 0) >= 20)
                    .slice(-7);
                  if (weightPoints.length === 0) {
                    return (
                      <div className="h-28 rounded-xl bg-slate-900/70 border border-white/10 flex items-center justify-center text-center text-xs text-slate-400 px-4">
                        {tr(
                          'هێشتا هیچ کێشێکت تۆمار نەکردووە — لە پلاندانەری ڕۆژانەدا کێشت تۆمار بکە تا هێڵکاریی ڕاستەقینە دەربکەوێت.',
                          'هێشتا تە چ سەنگ تۆمار نەکریە — د پلاندانەرێ ڕۆژانە دا سەنگێ خۆ تۆمار بکە دا گرافێ ڕاستەقینە دەربکەڤیت.'
                        )}
                      </div>
                    );
                  }
                  const minW = Math.min(...weightPoints.map((w) => w.weightKg || 0));
                  const maxW = Math.max(...weightPoints.map((w) => w.weightKg || 0));
                  const rW = Math.max(0.5, maxW - minW);
                  const pts = weightPoints.map((w, idx) => ({
                    x: weightPoints.length === 1 ? 180 : 25 + (idx * 310) / Math.max(1, weightPoints.length - 1),
                    y: weightPoints.length === 1 ? 55 : 80 - (((w.weightKg || 0) - minW) / rW) * 55,
                    val: w.weightKg || 0,
                  }));
                  const dPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                  return (
                    <svg viewBox="0 0 360 110" className="w-full h-28">
                      {pts.length > 1 && (
                        <path d={dPath} fill="none" stroke="#A3E635" strokeWidth="3" strokeLinecap="round" />
                      )}
                      {pts.map((p, idx) => (
                        <g key={idx}>
                          <circle cx={p.x} cy={p.y} r="4.5" fill="#22D3EE" />
                          <text x={p.x} y={p.y - 10} textAnchor="middle" fill="#CBD5E1" fontSize="9" fontFamily="JetBrains Mono, monospace">
                            {p.val}
                          </text>
                        </g>
                      ))}
                    </svg>
                  );
                })()}

                <div className="rounded-xl bg-slate-900/90 border border-white/10 p-4 space-y-1.5">
                  <div className="text-xs font-bold text-cyan-300">{tr('وانەی ١ خولەکیی ئەمڕۆ:', 'وانەیا ١ خۆلەکی یا ئەڤرۆ:')}</div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {DAILY_LESSONS[dialect][new Date().getDate() % DAILY_LESSONS[dialect].length]}
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}

        {(activeTab === 'goggins' || activeTab === 'tactical') && user && (
          <GogginsModeView
            userUid={user.uid}
            displayName={profile?.displayName || user.displayName || tr('پاڵەوان', 'قەهرەمان')}
            profile={profile}
            todayLog={todayLog}
            isVipEffective={isVipEffective}
            trialDaysLeft={trialDaysLeft}
            pushupProDaysLeft={pushupProDaysLeft}
            trialUsed={trialUsed}
            initialSection={activeTab === 'tactical' ? 'tactical' : undefined}
            gogginsState={gogginsState}
            photos={gogginsPhotos}
            workouts={gogginsWorkouts}
            onCompleteOnboarding={handleCompleteGogginsOnboarding}
            onSaveStatePatch={handleSaveGogginsStatePatch}
            onAddPhoto={handleAddGogginsPhoto}
            onLogWorkout={handleLogGogginsWorkout}
            onClaim100PushupProReward={handleClaim100PushupProReward}
            onStartFreeTrial={handleStartFreeTrial}
            onNavigateTab={setActiveTab}
            onPrintReport={() => setPrintPreviewOpen(true)}
          />
        )}

        {activeTab === 'planner' && (
          <DailyPlannerView
            profile={profile}
            todayLog={todayLog}
            onUpdateLog={handleUpdateTodayLog}
            onSaveProfilePatch={handleUpdateProfileField}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsStudioView
            profile={profile}
            todayLog={todayLog}
            recentLogs={recentLogs}
            loggedMealsToday={loggedMealsToday}
            onNavigateTab={setActiveTab}
            onOpenPrintReport={() => setPrintPreviewOpen(true)}
          />
        )}

        {activeTab === 'pro_tools' && (
          <ProLogicStudioView
            profile={profile}
            todayLog={todayLog}
            isVipEffective={isVipEffective}
            appearance={appearance}
            onToggleAppearance={(mode) => {
              setAppearance(mode);
              try {
                localStorage.setItem('zindoofit_appearance', mode);
              } catch {
                // ignore storage errors
              }
            }}
            scaleFreeMode={scaleFreeMode}
            onToggleScaleFree={() => setScaleFreeMode((v) => !v)}
            dialect={dialect}
            onChangeDialect={handleChangeDialect}
            onUpdateLog={handleUpdateTodayLog}
            onNavigateTab={setActiveTab}
            onPrintReport={() => setPrintPreviewOpen(true)}
          />
        )}

        {activeTab === 'ai' && (
          <AiAssistantView
            userUid={user?.uid}
            dialect={dialect}
            profile={profile}
            freeChatsUsed={freeChatsUsed}
            isVip={isVipEffective}
            onConsumeFreeChat={handleConsumeFreeChat}
            onSaveAiPlan={handleSaveAiPlan}
            onGoVip={() => setActiveTab('vip')}
          />
        )}

        {activeTab === 'foods' && (
          <FoodDatabaseView
            dialect={dialect}
            ramadanMode={ramadanMode}
            onToggleRamadan={() => {
              const next = !ramadanMode;
              setLocalRamadanMode(next);
              void handleUpdateProfileField({ ramadanMode: next }).catch((err) => {
                console.warn('Ramadan mode sync skipped:', err);
              });
            }}
            onLogMeal={handleLogMeal}
            loggedMealsToday={loggedMealsToday}
          />
        )}

        {activeTab === 'fasting_gym' && (
          <FastingGymBioView
            dialect={dialect}
            profile={profile}
            todayLog={todayLog}
            onUpdateLog={handleUpdateTodayLog}
            onPrintReport={() => setPrintPreviewOpen(true)}
          />
        )}

        {activeTab === 'features_100' && (
          <All100FeaturesHub
            profile={profile}
            todayLog={todayLog}
            ramadanMode={ramadanMode}
            isVipEffective={isVipEffective}
            posts={communityPosts}
            leaderboard={leaderboard}
            onNavigateTab={setActiveTab}
            onUpdateLog={handleUpdateTodayLog}
            onLogMeal={handleLogMeal}
            onChangeDialect={handleChangeDialect}
            onToggleRamadan={() => {
              const next = !ramadanMode;
              setLocalRamadanMode(next);
              if (user) {
                void handleUpdateProfileField({ ramadanMode: next }).catch((err) => {
                  console.warn('Ramadan mode sync skipped:', err);
                });
              }
            }}
            onPrintReport={() => setPrintPreviewOpen(true)}
            onVoiceLogMeal={(spoken) => {
              void handleLogMeal({
                nameKu: spoken,
                calories: 320,
                protein: 22,
                fat: 20,
                netCarbs: 6,
                mealType: 'lunch',
                dateKey: TODAY_KEY(),
                isKeto: true,
              }).catch((err) => {
                console.warn('Voice meal log skipped:', err);
              });
            }}
          />
        )}

        {activeTab === 'community' && (
          <CommunityGamificationView
            profile={profile}
            posts={communityPosts}
            leaderboard={leaderboard}
            onCreatePost={handleCreatePost}
            onLikePost={handleLikePost}
            onSignIn={handleGoogleSignIn}
            onInspectMember={setInspectedMember}
          />
        )}

        {activeTab === 'vip' && (
          <VipLuxuryHubView
            profile={profile}
            todayLog={todayLog}
            isVipEffective={isVipEffective}
            trialDaysLeft={trialDaysLeft}
            trialUsed={trialUsed}
            activeTheme={activeTheme}
            onChangeTheme={handleChangeTheme}
            onStartFreeTrial={handleStartFreeTrial}
            onUpdateLog={handleUpdateTodayLog}
            onNavigateTab={setActiveTab}
            myRequests={myPayments}
            onSubmitPayment={handleSubmitPayment}
            onSignIn={handleGoogleSignIn}
            onPrintReport={() => setPrintPreviewOpen(true)}
          />
        )}

        {activeTab === 'admin' && isAdmin && (
          <AdminPanelView adminEmail={user?.email || ADMIN_EMAIL} />
        )}
      </main>

      {/* Mobile Compact Bottom Navigation (<= 15% viewport height cap) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#070A0F]/95 border-t border-white/10 px-2 py-1.5 flex items-center justify-around no-print">
        {[
          { id: 'dashboard', label: labels.navDashboard, icon: LayoutDashboard },
          { id: 'goggins', label: tr('گۆگینز', 'گۆگینز'), icon: Flame },
          { id: 'ai', label: tr('یارمەتیدەر', 'هاریکار'), icon: Sparkles },
          { id: 'foods', label: tr('خواردن', 'خوارن'), icon: Utensils },
          { id: 'vip', label: 'VIP', icon: Crown },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id || (item.id === 'goggins' && activeTab === 'tactical');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id as NavTab)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-semibold ${
                active ? (item.id === 'goggins' ? 'text-orange-400' : 'text-lime-400') : 'text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Upright Bounded Interactive Play & Helper Mascot Companion */}
      <MascotCompanion
        style={mascotStyle}
        pokesCount={mascotPokes}
        vipOutfit={isVipEffective}
        todayLog={todayLog}
        onQuickWater={() => handleUpdateTodayLog({ waterMl: (todayLog.waterMl || 0) + 250 })}
        onQuickWorkout={() =>
          handleUpdateTodayLog({
            workoutsCount: (todayLog.workoutsCount || 0) + 1,
            calories: todayLog.calories || 0,
          })
        }
        onNavigateTab={setActiveTab}
        onStyleChange={(nextStyle) => {
          setLocalMascotStyle(nextStyle);
          void handleUpdateProfileField({ mascotStyle: nextStyle }).catch((err) => {
            console.warn('Mascot style sync skipped:', err);
          });
        }}
        onPoke={() => {
          const nextPokes = mascotPokes + 1;
          setLocalMascotPokes(nextPokes);
          void handleUpdateProfileField({ mascotPokes: nextPokes }).catch((err) => {
            console.warn('Mascot poke sync skipped:', err);
          });
        }}
      />

      {/* Profile Editor, Member Public Inspector & VIP Activation Celebration */}
      <ProfileSettingsModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        profile={profile}
        googlePhotoUrl={user?.photoURL}
        isVipEffective={isVipEffective}
        onSaveProfile={handleSaveProfileDetails}
      />

      <MemberPublicProfileModal
        member={inspectedMember}
        currentUid={user?.uid}
        onClose={() => setInspectedMember(null)}
      />

      <VipCelebrationModal
        open={celebrationOpen}
        displayName={profile?.displayName || user?.displayName || tr('پاڵەوان', 'قەهرەمان')}
        isTrial={celebrationIsTrial}
        planNameKu={PLAN_LABELS_BY_DIALECT[dialect][profile?.vipPlan || ''] || tr('ئەندامێتیی VIP', 'ئەندامبوونا VIP')}
        onAccept={() => {
          setCelebrationOpen(false);
          setCssMorphWave(true);
          window.setTimeout(() => setCssMorphWave(false), 1500);
        }}
      />

      {/* Real-Time Notifications Drawer */}
      <NotificationsDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={notifications}
        readIds={readNotifIds}
        onMarkRead={handleMarkNotifRead}
        onMarkAllRead={handleMarkAllNotifsRead}
        connectionStatus={translatedConnection}
      />

      {/* Official Printable Progress Report */}
      <PrintableProgressReport
        profile={profile}
        todayLog={todayLog}
        recentLogs={recentLogs}
        loggedMealsToday={loggedMealsToday}
        isVipEffective={isVipEffective}
        previewOpen={printPreviewOpen}
        onClosePreview={() => setPrintPreviewOpen(false)}
        onTriggerPrint={() => window.print()}
      />

      {/* Quiet Footer */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-4 text-center text-xs text-slate-500 border-t border-white/5 no-print flex flex-col items-center gap-2">
        <KurdFitLogoBadge size="sm" />
        <div>
          {tr(
            'کوردفیت — ژیریی لەشجوانی و کیتۆ · پەرەپێدراوە لە هەولێر لەلایەن عبدالباری (a.b.k.9)',
            'کوردفیت — ژیریا لەشجوانی و کیتۆ · پەرەپێدای ل هەولێرێ ژ لایێ عبدالباری (a.b.k.9)'
          )}
        </div>
      </footer>
    </div>
    </DialectProvider>
  );
}
