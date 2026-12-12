import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';

interface AnimatedImageProps {
  src: string;
  alt: string;
  className?: string;
  aspectClassName?: string;
  fallbackTitle?: string;
  priority?: boolean;
}

export const AnimatedImage: React.FC<AnimatedImageProps> = ({
  src,
  alt,
  className = '',
  aspectClassName = 'aspect-video',
  fallbackTitle,
  priority = false,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`relative overflow-hidden rounded-xl bg-gradient-to-br from-slate-900 via-emerald-950/50 to-slate-950 border border-white/10 flex flex-col items-center justify-center p-4 text-center ${aspectClassName} ${className}`}
      >
        <Sparkles className="w-7 h-7 text-lime-400 mb-2" aria-hidden="true" />
        <span className="text-sm font-semibold text-slate-200">{fallbackTitle || alt}</span>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ scale: 1.015 }}
      className={`relative overflow-hidden ${aspectClassName} ${className}`}
    >
      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-500 ease-out"
      />
    </motion.div>
  );
};
