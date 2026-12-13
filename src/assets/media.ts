import heroZindooFitness from './images/hero_gym_athlete_1796735166930.jpg';
import kurdishKetoFeast from './images/kurdish_keto_feast_1796724294746.jpg';
import mascotPandaFit from './images/mascot_panda_fit_1796724294559.jpg';
import mascotBeforeHeavy from './images/mascot_before_heavy_1796724295382.jpg';
import mascotAfterRipped from './images/mascot_after_ripped_1796724295285.jpg';
import workoutHiitStudio from './images/workout_hiit_studio_1796724296666.jpg';
import proVipShowcase from './images/zindfit_pro_showcase_1796804124317.jpg';

const BASE = import.meta.env.BASE_URL || '/';

export const APP_MEDIA = {
  heroZindooFitness,
  kurdishKetoFeast,
  mascotPandaFit,
  mascotBeforeHeavy,
  mascotAfterRipped,
  workoutHiitStudio,
  proVipShowcase,
  kurdfitLogo: `${BASE}assets/aistudio/Gemini_Generated_Image_5w4ebg5w4ebg5w4e__1__18e1945f.jpeg`,
  zindfitLogo: `${BASE}assets/aistudio/Gemini_Generated_Image_5w4ebg5w4ebg5w4e__1__18e1945f.jpeg`,
  userPandaAfter: `${BASE}assets/aistudio/Gemini_Generated_Image_yxwygvyxwygvyxwy_9dbc4a1a.png`,
  userPandaBefore: `${BASE}assets/aistudio/Gemini_Generated_Image_a2fad9a2fad9a2fa_06238fb7.png`,
} as const;
