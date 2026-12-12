import React from 'react';

export type PandaVariant = 'after' | 'before';
export type PandaActionMode = 'walk' | 'workout' | 'dance' | 'eat' | 'happy';

interface PandaHeroRigProps {
  variant?: PandaVariant;
  actionMode?: PandaActionMode;
  excited?: boolean;
  vipOutfit?: boolean;
  className?: string;
}

export const PandaHeroRig: React.FC<PandaHeroRigProps> = ({
  variant = 'after',
  actionMode = 'walk',
  excited = false,
  vipOutfit = false,
  className = 'w-24 h-28',
}) => {
  const modeClass =
    actionMode === 'workout'
      ? 'panda-mode-workout'
      : actionMode === 'dance'
      ? 'panda-mode-dance'
      : actionMode === 'eat'
      ? 'panda-mode-eat'
      : '';

  const isBefore = variant === 'before';

  return (
    <svg
      viewBox="0 0 120 144"
      className={`${className} overflow-visible ${modeClass} ${excited || actionMode === 'happy' ? 'panda-excited' : ''}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="vipGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="vipObsidianGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="50%" stopColor="#090D16" />
          <stop offset="100%" stopColor="#020305" />
        </linearGradient>
      </defs>

      {/* Dynamic ground shadow */}
      <ellipse
        cx="60"
        cy="134"
        rx={isBefore ? 35 : 30}
        ry="5.8"
        fill={vipOutfit ? 'rgba(250, 204, 21, 0.32)' : 'rgba(163, 230, 53, 0.25)'}
      />

      {/* Luxury VIP Aura Sparkles */}
      {vipOutfit && (
        <g opacity="0.95">
          <polygon points="16,32 18,36 22,37 18,38 16,42 14,38 10,37 14,36" fill="#FDE047" />
          <polygon points="104,26 106,30 110,31 106,32 104,36 102,32 98,31 102,30" fill="#FACC15" />
          <polygon points="106,82 107.5,85 110.5,85.5 107.5,86.5 106,89.5 104.5,86.5 101.5,85.5 104.5,85" fill="#FEF08A" />
        </g>
      )}

      {/* Royal VIP Flowing Cape behind torso */}
      {vipOutfit && (
        <g className="panda-torso">
          <path
            d="M34 68 L22 114 Q60 124 98 114 L86 68 Z"
            fill="url(#vipObsidianGrad)"
            stroke="url(#vipGoldGrad)"
            strokeWidth="1.8"
          />
          <path d="M25 111 Q60 120 95 111" stroke="#FACC15" strokeWidth="1.3" fill="none" strokeDasharray="3 2" />
        </g>
      )}

      {/* Cute fluffy tail */}
      <circle cx="91" cy="106" r="8" fill="#8A9BA8" stroke="#5A4232" strokeWidth="1.6" />

      {/* LEFT LEG + ARTICULATED FOOT & TOES */}
      <g className="panda-leg-l">
        <path
          d={isBefore ? 'M38 104 Q36 120 40 127 L53 127 Q54 116 53 104 Z' : 'M41 100 Q40 116 42 127 L53 127 Q54 114 54 100 Z'}
          fill={vipOutfit ? '#0F172A' : '#8A9BA8'}
          stroke={vipOutfit ? '#FACC15' : '#5A4232'}
          strokeWidth="1.8"
        />
        <g className="panda-foot-l">
          <ellipse
            cx="45"
            cy="128"
            rx="10"
            ry="5.2"
            fill={vipOutfit ? '#1E293B' : '#CFA078'}
            stroke={vipOutfit ? '#FACC15' : '#5A4232'}
            strokeWidth="1.7"
          />
          {vipOutfit ? (
            <path d="M37 128 H52" stroke="#FDE047" strokeWidth="1.6" strokeLinecap="round" />
          ) : (
            <>
              <circle cx="38" cy="128" r="1.7" fill="#5A4232" />
              <circle cx="43" cy="126.5" r="1.7" fill="#5A4232" />
              <circle cx="48" cy="127.5" r="1.7" fill="#5A4232" />
            </>
          )}
        </g>
      </g>

      {/* RIGHT LEG + ARTICULATED FOOT & TOES */}
      <g className="panda-leg-r">
        <path
          d={isBefore ? 'M67 104 Q66 116 67 127 L80 127 Q84 120 82 104 Z' : 'M66 100 Q66 114 67 127 L78 127 Q80 116 79 100 Z'}
          fill={vipOutfit ? '#0F172A' : '#8A9BA8'}
          stroke={vipOutfit ? '#FACC15' : '#5A4232'}
          strokeWidth="1.8"
        />
        <g className="panda-foot-r">
          <ellipse
            cx="75"
            cy="128"
            rx="10"
            ry="5.2"
            fill={vipOutfit ? '#1E293B' : '#CFA078'}
            stroke={vipOutfit ? '#FACC15' : '#5A4232'}
            strokeWidth="1.7"
          />
          {vipOutfit ? (
            <path d="M68 128 H83" stroke="#FDE047" strokeWidth="1.6" strokeLinecap="round" />
          ) : (
            <>
              <circle cx="72" cy="127.5" r="1.7" fill="#5A4232" />
              <circle cx="77" cy="126.5" r="1.7" fill="#5A4232" />
              <circle cx="82" cy="128" r="1.7" fill="#5A4232" />
            </>
          )}
        </g>
      </g>

      {/* TORSO (MUSCULAR ABS / ROYAL VIP TUXEDO JACKET vs CHUBBY BELLY) */}
      <g className="panda-torso">
        {isBefore ? (
          <>
            <ellipse cx="60" cy="94" rx="31" ry="27" fill="#8A9BA8" stroke="#5A4232" strokeWidth="2" />
            <ellipse cx="59" cy="97" rx="24" ry="23" fill="#FAF5EB" stroke="#E2D5C3" strokeWidth="1.2" />
            <path
              d="M72 101 c-1.5-2 -4-0.5 -4 1.5 c0 2 4 4.2 4 4.2 s4-2.2 4-4.2 c0-2 -2.5-3.5 -4-1.5 z"
              fill="#94A3B8"
              opacity="0.7"
            />
            <path
              d="M65 105 c-1-1.3 -2.6-0.3 -2.6 1 c0 1.3 2.6 2.8 2.6 2.8 s2.6-1.5 2.6-2.8 c0-1.3 -1.6-2.3 -2.6-1 z"
              fill="#94A3B8"
              opacity="0.55"
            />
          </>
        ) : (
          <>
            <path
              d="M36 72 Q60 66 84 72 L79 108 Q60 113 41 108 Z"
              fill="#8A9BA8"
              stroke="#5A4232"
              strokeWidth="2"
            />
            <path d="M42 74 Q60 71 78 74 L74 105 Q60 110 46 105 Z" fill="#FAF5EB" />
            <path d="M44 82 Q52 85 59 81 M61 81 Q68 85 76 82" stroke="#D6C4B0" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <line x1="60" y1="82" x2="60" y2="102" stroke="#D6C4B0" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M51 90 Q60 92 69 90 M52 97 Q60 99 68 97" stroke="#D6C4B0" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          </>
        )}

        {/* Royal VIP Embroidered Obsidian & 24K Gold Jacket + Championship Belt */}
        {vipOutfit && (
          <>
            {/* Open Royal Tuxedo Vest showing chest or fit belly */}
            <path
              d={isBefore ? 'M32 76 L46 72 L52 106 L33 104 Z' : 'M35 71 L49 71 L53 106 L40 107 Z'}
              fill="url(#vipObsidianGrad)"
              stroke="url(#vipGoldGrad)"
              strokeWidth="1.6"
            />
            <path
              d={isBefore ? 'M88 76 L74 72 L68 106 L87 104 Z' : 'M85 71 L71 71 L67 106 L80 107 Z'}
              fill="url(#vipObsidianGrad)"
              stroke="url(#vipGoldGrad)"
              strokeWidth="1.6"
            />
            {/* Royal Gold Lapel Trim & Buttons */}
            <circle cx="48" cy="86" r="1.7" fill="#FACC15" />
            <circle cx="48" cy="94" r="1.7" fill="#FACC15" />
            <circle cx="72" cy="86" r="1.7" fill="#FACC15" />
            <circle cx="72" cy="94" r="1.7" fill="#FACC15" />
            {/* 24K Gold Championship VIP Belt */}
            <rect x="40" y="99" width="40" height="6" rx="2.5" fill="url(#vipGoldGrad)" stroke="#78350F" strokeWidth="1.2" />
            <rect x="52" y="97.5" width="16" height="9" rx="3" fill="#0F172A" stroke="#FEF08A" strokeWidth="1.4" />
            <text x="60" y="104" textAnchor="middle" fill="#FACC15" fontSize="5.2" fontWeight="900">
              VIP
            </text>
          </>
        )}

        {/* Silk Bandana / Scarf (Gold-trimmed when VIP) */}
        <g className="panda-bandana-knot">
          <path
            d="M82 69 Q96 64 99 69 Q91 73 83 72 Z"
            fill={vipOutfit ? '#FDE047' : '#FBBF24'}
            stroke={vipOutfit ? '#78350F' : '#92400E'}
            strokeWidth="1.4"
          />
          <path
            d="M83 72 Q94 75 96 80 Q88 79 82 74 Z"
            fill={vipOutfit ? '#D97706' : '#F59E0B'}
            stroke={vipOutfit ? '#78350F' : '#92400E'}
            strokeWidth="1.4"
          />
        </g>
        <path
          d="M35 64 Q60 72 85 64 Q74 80 58 82 Q43 78 35 64 Z"
          fill={vipOutfit ? 'url(#vipGoldGrad)' : '#FCD34D'}
          stroke={vipOutfit ? '#78350F' : '#92400E'}
          strokeWidth="1.7"
        />
        {vipOutfit ? (
          <circle cx="60" cy="73" r="3.2" fill="#0F172A" stroke="#FEF08A" strokeWidth="1.2" />
        ) : (
          <path
            d="M44 69 L48 73 L52 69 M55 71 L59 75 L63 71 M66 70 L70 74 L74 70"
            stroke="#D97706"
            strokeWidth="1.3"
            fill="none"
            strokeLinecap="round"
          />
        )}
      </g>

      {/* LEFT ARM + ARTICULATED PAW/FINGERS */}
      <g className="panda-arm-l">
        {isBefore ? (
          <>
            <path d="M35 73 Q20 80 23 92 Q28 97 37 93 Q42 85 38 75 Z" fill={vipOutfit ? '#0F172A' : '#8A9BA8'} stroke={vipOutfit ? '#FACC15' : '#5A4232'} strokeWidth="1.8" />
            <g className="panda-fingers-l">
              <ellipse cx="33" cy="92" rx="7" ry="5.5" fill="#CFA078" stroke="#5A4232" strokeWidth="1.6" />
              <line x1="37" y1="90" x2="40" y2="91" stroke="#5A4232" strokeWidth="1.4" strokeLinecap="round" />
              <line x1="36" y1="94" x2="39" y2="95" stroke="#5A4232" strokeWidth="1.4" strokeLinecap="round" />
            </g>
          </>
        ) : (
          <>
            <path d="M36 72 Q22 78 21 90 Q24 97 35 94 Q41 86 39 74 Z" fill={vipOutfit ? '#0F172A' : '#8A9BA8'} stroke={vipOutfit ? '#FACC15' : '#5A4232'} strokeWidth="1.8" />
            <g className="panda-fingers-l">
              <ellipse cx="26" cy="92" rx="7.5" ry="6" fill="#CFA078" stroke="#5A4232" strokeWidth="1.7" />
              <line x1="21" y1="91" x2="17" y2="94" stroke="#CFA078" strokeWidth="2.8" strokeLinecap="round" />
              <line x1="24" y1="95" x2="22" y2="99" stroke="#CFA078" strokeWidth="2.8" strokeLinecap="round" />
              <line x1="28" y1="95" x2="28" y2="99" stroke="#CFA078" strokeWidth="2.8" strokeLinecap="round" />
              {vipOutfit && (
                /* Gold VIP Wristwatch / Cuff */
                <rect x="24" y="85" width="9" height="3.2" rx="1.2" fill="#FACC15" stroke="#78350F" strokeWidth="0.9" />
              )}
              {actionMode === 'eat' && (
                <g transform="translate(11, 80)">
                  <ellipse cx="7" cy="7" rx="5.5" ry="7" fill="#65A30D" stroke="#365314" strokeWidth="1.2" />
                  <ellipse cx="7" cy="7" rx="3.4" ry="4.5" fill="#BEF264" />
                  <circle cx="7" cy="8.5" r="2" fill="#78350F" />
                </g>
              )}
            </g>
          </>
        )}
      </g>

      {/* RIGHT ARM + FLEXING FIST / GOLDEN DUMBBELL */}
      <g className="panda-arm-r">
        {isBefore ? (
          <>
            <path d="M85 73 Q98 82 94 94 Q88 98 78 94 Q74 86 81 75 Z" fill={vipOutfit ? '#0F172A' : '#8A9BA8'} stroke={vipOutfit ? '#FACC15' : '#5A4232'} strokeWidth="1.8" />
            <g className="panda-fingers-r">
              <ellipse cx="79" cy="93" rx="7" ry="5.5" fill="#CFA078" stroke="#5A4232" strokeWidth="1.6" />
              <line x1="74" y1="91" x2="71" y2="92" stroke="#5A4232" strokeWidth="1.4" strokeLinecap="round" />
              <line x1="75" y1="95" x2="72" y2="96" stroke="#5A4232" strokeWidth="1.4" strokeLinecap="round" />
            </g>
          </>
        ) : (
          <>
            <path
              d="M84 71 Q99 69 103 61 Q106 55 99 53 Q92 55 91 62 Q87 64 83 66 Z"
              fill={vipOutfit ? '#0F172A' : '#8A9BA8'}
              stroke={vipOutfit ? '#FACC15' : '#5A4232'}
              strokeWidth="1.8"
            />
            <g className="panda-fingers-r">
              <ellipse cx="97" cy="54" rx="7.2" ry="6.2" fill="#CFA078" stroke="#5A4232" strokeWidth="1.7" />
              <path d="M93 52 Q97 50 101 53" stroke="#5A4232" strokeWidth="1.4" fill="none" />
              <line x1="94" y1="55" x2="94" y2="58" stroke="#5A4232" strokeWidth="1.4" strokeLinecap="round" />
              <line x1="98" y1="55" x2="98" y2="58" stroke="#5A4232" strokeWidth="1.4" strokeLinecap="round" />
              {actionMode === 'workout' && (
                <g transform="translate(86, 42)">
                  <rect x="0" y="7" width="22" height="3.8" rx="1.8" fill={vipOutfit ? '#FEF08A' : '#38BDF8'} stroke="#0F172A" strokeWidth="1" />
                  <rect x="-2" y="3" width="5" height="12" rx="2" fill={vipOutfit ? '#FACC15' : '#A3E635'} stroke="#0F172A" strokeWidth="1.2" />
                  <rect x="19" y="3" width="5" height="12" rx="2" fill={vipOutfit ? '#FACC15' : '#A3E635'} stroke="#0F172A" strokeWidth="1.2" />
                </g>
              )}
            </g>
          </>
        )}
      </g>

      {/* ARTICULATED HEAD + EARS + EYES + ROYAL CROWN (WHEN VIP) + MOVING MOUTH */}
      <g className="panda-head">
        {/* Left Ear */}
        <g className="panda-ear-l">
          <circle cx="37" cy="27" r="10.5" fill="#CFA078" stroke="#5A4232" strokeWidth="1.8" />
          <circle cx="38" cy="27.5" r="7" fill="#8A9BA8" />
          <circle cx="38.5" cy="28" r="4.5" fill="#F9A8A8" />
        </g>

        {/* Right Ear */}
        <g className="panda-ear-r">
          <circle cx="85" cy="27" r="10.5" fill="#CFA078" stroke="#5A4232" strokeWidth="1.8" />
          <circle cx="84" cy="27.5" r="7" fill="#8A9BA8" />
          <circle cx="83.5" cy="28" r="4.5" fill="#F9A8A8" />
        </g>

        {/* Head Base + Top Hair Tuft */}
        <path
          d="M32 48 C30 28 46 19 60 20 C61 16 64 15 66 19 C68 16 71 17 70 21 C83 24 91 33 89 48 C88 61 77 68 60 68 C43 68 33 61 32 48 Z"
          fill="#FAF5EB"
          stroke={vipOutfit ? '#92400E' : '#5A4232'}
          strokeWidth="1.9"
        />

        {/* 24K Royal VIP Crown on Head */}
        {vipOutfit && (
          <g transform="translate(38, 1)">
            <path
              d="M4 19 L2 6 L13 13 L22 2 L31 13 L42 6 L40 19 Z"
              fill="url(#vipGoldGrad)"
              stroke="#78350F"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <rect x="4" y="18" width="36" height="4" rx="1.5" fill="#FDE047" stroke="#78350F" strokeWidth="1.2" />
            <circle cx="22" cy="12" r="2.2" fill="#EF4444" stroke="#FEF08A" strokeWidth="0.7" />
            <circle cx="11" cy="14.5" r="1.6" fill="#22C55E" />
            <circle cx="33" cy="14.5" r="1.6" fill="#38BDF8" />
          </g>
        )}

        {/* Eyebrows */}
        <ellipse cx="47" cy="35" rx="4.2" ry="1.8" transform="rotate(-12 47 35)" fill="#8A9BA8" />
        <ellipse cx="73" cy="35" rx="4.2" ry="1.8" transform="rotate(12 73 35)" fill="#8A9BA8" />

        {/* Slate Blue-Grey Eye Patches */}
        <ellipse cx="46" cy="46" rx="8.5" ry="7" transform="rotate(-14 46 46)" fill="#8A9BA8" opacity="0.72" />
        <ellipse cx="74" cy="46" rx="8.5" ry="7" transform="rotate(14 74 46)" fill="#8A9BA8" opacity="0.72" />

        {/* Big Expressive Sparkly Brown Eyes (blinking) */}
        <g className="panda-eye">
          <circle cx="47" cy="46" r="5.6" fill="#3B1D0E" />
          <circle cx="47.5" cy="46.8" r="3.6" fill="#92400E" />
          <circle cx="47" cy="46" r="2.2" fill="#1C0D06" />
          <circle cx="45.2" cy="44" r="1.8" fill="#FFFFFF" />
          <circle cx="49" cy="48.2" r="0.9" fill="#FFFFFF" />

          <circle cx="73" cy="46" r="5.6" fill="#3B1D0E" />
          <circle cx="72.5" cy="46.8" r="3.6" fill="#92400E" />
          <circle cx="73" cy="46" r="2.2" fill="#1C0D06" />
          <circle cx="71.2" cy="44" r="1.8" fill="#FFFFFF" />
          <circle cx="75" cy="48.2" r="0.9" fill="#FFFFFF" />
        </g>

        {/* Rosy Cheeks & Little Star */}
        <ellipse cx="38" cy="54" rx="5.2" ry="2.6" fill="#FDA4AF" opacity="0.65" />
        <ellipse cx="82" cy="54" rx="5.2" ry="2.6" fill="#FDA4AF" opacity="0.65" />
        <polygon
          points="85,52 86,54 88,54 86.5,55.3 87,57 85,56 83,57 83.5,55.3 82,54 84,54"
          fill={vipOutfit ? '#FACC15' : '#CBD5E1'}
          opacity="0.9"
        />

        {/* Cute Brown Nose */}
        <ellipse cx="60" cy="51.5" rx="4.2" ry="2.7" fill="#4A2511" />
        <ellipse cx="59" cy="50.6" rx="1.6" ry="0.8" fill="#A8826C" />

        {/* Articulated Talking / Smiling / Cheering Mouth + Tongue + Fang */}
        <g className="panda-mouth">
          <path d="M51 55 Q56 58 60 54.5 Q64 58 69 55" stroke="#4A2511" strokeWidth="1.9" fill="none" strokeLinecap="round" />
          <path d="M53.5 56.2 Q60 65.5 66.5 56.2 Q60 58 53.5 56.2 Z" fill="#6B1E28" />
          <ellipse cx="60" cy="60.2" rx="4" ry="2.2" fill="#FB7185" />
          <polygon points="63.5,56.8 65,56.5 64.6,58.8" fill="#FFFFFF" />
        </g>
      </g>
    </svg>
  );
};
