export type Dialect = 'sorani' | 'badini';

export type NavTab =
  | 'dashboard'
  | 'tactical'
  | 'goggins'
  | 'planner'
  | 'analytics'
  | 'pro_tools'
  | 'ai'
  | 'foods'
  | 'fasting_gym'
  | 'features_100'
  | 'community'
  | 'vip'
  | 'admin';

export type AppearanceMode = 'dark' | 'light';

export type MascotStyle = 'panda' | 'blob' | 'tiger';

export type LuxuryTheme = 'cyber' | 'gold' | 'amethyst' | 'crimson';

export type VipStatus = 'free' | 'pending' | 'active';

export type PaymentMethodId =
  | 'fastpay'
  | 'fib'
  | 'zaincash'
  | 'asiahawala'
  | 'bank_transfer'
  | 'card'
  | 'digital_link';

export type VipPlanId = 'monthly_lite' | 'quarterly_pro' | 'yearly_vip';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  bioKu?: string;
  dialect: Dialect;
  weightKg: number;
  targetWeightKg: number;
  heightCm: number;
  age: number;
  gender: 'male' | 'female';
  activityLevel: string;
  goal: 'keto_cut' | 'muscle_gain' | 'maintain' | 'fasting';
  dailyCalorieGoal: number;
  dailyNetCarbLimit: number;
  dailyWaterGoalMl: number;
  xp: number;
  streakDays: number;
  freeAiChatsUsed: number;
  vipStatus: VipStatus;
  vipPlan?: string;
  vipActivatedAtMs?: number;
  vipExpiresAtMs?: number;
  vipCelebrated?: boolean;
  vipExpiryNotifiedForMs?: number;
  trialExpiredNotified?: boolean;
  hideProfileFromOthers?: boolean;
  role: 'user' | 'admin';
  mascotStyle: MascotStyle;
  mascotPokes: number;
  ramadanMode: boolean;
  customTheme?: LuxuryTheme;
  trialStartedAt?: unknown;
  trialRevoked?: boolean;
  pushupProExpiresAtMs?: number;
  pushupProLastClaimAtMs?: number;
  pushupProBonusCount?: number;
  lastPushupRewardWorkoutId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AiDailyQuotaDoc {
  userId: string;
  dateKey: string;
  ai_assistant?: number;
  food_analyze?: number;
  motivation_help?: number;
  drill_sergeant?: number;
  workout_ai?: number;
  updatedAt?: unknown;
}

export interface DailyLog {
  userId: string;
  dateKey: string;
  calories: number;
  protein: number;
  fat: number;
  netCarbs: number;
  waterMl: number;
  weightKg: number;
  sleepHours: number;
  moodScore: number;
  ketonesMmol: number;
  glucoseMgDl: number;
  fastingHours: number;
  workoutsCount: number;
  notes?: string;
  updatedAt?: unknown;
}

export interface MealEntry {
  id?: string;
  userId: string;
  nameKu: string;
  calories: number;
  protein: number;
  fat: number;
  netCarbs: number;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'suhoor' | 'iftar';
  dateKey: string;
  isKeto: boolean;
  createdAt?: unknown;
}

export interface AiPlanEntry {
  id?: string;
  userId: string;
  type: 'chat' | 'meal_plan' | 'workout_plan' | 'food_scan';
  prompt: string;
  response: string;
  createdAt?: unknown;
}

export type DiscountType = 'percent' | 'fixed';

export interface DiscountCode {
  code: string;
  discountType: DiscountType;
  discountValue: number;
  startsAtMs: number;
  expiresAtMs: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  descriptionKu?: string;
  lastRedemptionPaymentId?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PaymentRequest {
  id?: string;
  userId: string;
  userEmail: string;
  userName?: string;
  planId: VipPlanId;
  originalAmountIqd?: number;
  discountCode?: string;
  discountAmountIqd?: number;
  amountIqd: number;
  paymentMethod: PaymentMethodId;
  transactionRef: string;
  note?: string;
  receiptImageData?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationItem {
  id: string;
  titleKu: string;
  bodyKu: string;
  category: 'public' | 'vip' | 'system' | 'admin_alert';
  targetUid: string;
  createdBy: string;
  createdAt?: unknown;
}

export interface CommunityPost {
  id: string;
  userId: string;
  authorName: string;
  authorPhotoURL?: string;
  authorIsVip?: boolean;
  category: 'story' | 'question';
  titleKu: string;
  bodyKu: string;
  likesCount: number;
  createdAt?: unknown;
}

export interface LeaderboardEntry {
  userId: string;
  displayName: string;
  photoURL?: string;
  isVip?: boolean;
  hideProfile?: boolean;
  bioKu?: string;
  goalKu?: string;
  xp: number;
  streakDays: number;
  level: number;
  updatedAt?: unknown;
}

export type FoodCategory =
  | 'main'
  | 'grill'
  | 'stew'
  | 'soup'
  | 'bread'
  | 'dairy'
  | 'dessert'
  | 'drink'
  | 'keto_adapt';

export interface KurdishDish {
  id: string;
  nameKu: string;
  nameBadini?: string;
  category: FoodCategory;
  servingKu: string;
  calories: number;
  protein: number;
  fat: number;
  netCarbs: number;
  isKeto: boolean;
  ketoTipKu: string;
}

export type FeaturePartId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface FeatureItem {
  id: number;
  part: FeaturePartId;
  titleKu: string;
  descKu: string;
  toolKey: string;
}

export type GogginsFitnessLevel = 'beginner' | 'intermediate' | 'advanced';
export type GogginsGoal = 'endurance' | 'fat_loss' | 'mental_strength';
export type GogginsCategoryId = 'A' | 'B' | 'C' | 'D' | 'E';

export interface GogginsProfileState {
  userId: string;
  age: number;
  fitnessLevel: GogginsFitnessLevel;
  goal: GogginsGoal;
  welcomeSeen?: boolean;
  onboardingCompleted: boolean;
  baselinePhotoId?: string;
  baselinePhotoAtMs?: number;
  noHalfReps?: boolean;
  streakDays?: number;
  lastActiveDateKey?: string;
  totalVerifiedReps?: number;
  totalWorkoutMinutes?: number;
  totalDistanceKm?: number;
  bootcampDay?: number;
  disciplineRank?: string;
  completedFeatureIds?: number[];
  cookieJarNotes?: string[];
  fearJournalEntries?: string[];
  accountabilityMirrorNote?: string;
  selfContractText?: string;
  weaknessTrackerText?: string;
  customWorkoutPlanJson?: string;
  waistCm?: number;
  chestCm?: number;
  armCm?: number;
  weightKg?: number;
  updatedAt?: unknown;
}

export interface GogginsPhotoEntry {
  id?: string;
  userId: string;
  kind: 'baseline' | 'progress';
  imageData: string;
  noteKu?: string;
  weightKg?: number;
  dateKey: string;
  capturedAtMs: number;
  createdAt?: unknown;
}

export interface GogginsWorkoutSession {
  id?: string;
  userId: string;
  exerciseId: string;
  exerciseTitleKu: string;
  reps: number;
  durationSec: number;
  accuracyPct: number;
  strictMode: boolean;
  cameraUsed: boolean;
  unbrokenPushups?: number;
  distanceKm?: number;
  notesKu?: string;
  dateKey: string;
  createdAt?: unknown;
}

export interface Goggins100Feature {
  id: number;
  category: GogginsCategoryId;
  titleKu: string;
  descKu: string;
  ageNoteKu?: string;
  toolKey: string;
}
