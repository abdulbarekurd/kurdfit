import React from 'react';
import { APP_MEDIA } from '../assets/media';

interface KurdFitLogoBadgeProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  withTitle?: boolean;
  subtitleKu?: string;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<KurdFitLogoBadgeProps['size']>, string> = {
  xs: 'w-7 h-7 rounded-lg p-0.5',
  sm: 'w-9 h-9 rounded-xl p-0.5',
  md: 'w-11 h-11 rounded-xl p-1',
  lg: 'w-14 h-14 rounded-2xl p-1',
  xl: 'w-24 h-24 rounded-3xl p-1.5',
};

export const KurdFitLogoBadge: React.FC<KurdFitLogoBadgeProps> = ({
  size = 'md',
  withTitle = false,
  subtitleKu,
  className = '',
}) => {
  const badge = (
    <div
      className={`bg-white border border-slate-200/90 shadow-md flex items-center justify-center shrink-0 overflow-hidden ${SIZE_CLASSES[size]} ${
        withTitle ? '' : className
      }`}
    >
      <img
        src={APP_MEDIA.kurdfitLogo}
        alt="کوردفیت — KurdFit"
        className="w-full h-full object-contain"
        referrerPolicy="no-referrer"
      />
    </div>
  );

  if (!withTitle) return badge;

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      {badge}
      <div className="leading-tight">
        <div className="text-sm sm:text-base font-extrabold tracking-tight text-white">کوردفیت</div>
        {subtitleKu && <div className="text-[11px] text-slate-400">{subtitleKu}</div>}
      </div>
    </div>
  );
};
