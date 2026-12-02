import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

// One section header for the whole app. The title carries itself: no eyebrow,
// no colored icon box, no badge. The accent rule underneath is the only
// ornament, and it grows once on reveal (static when motion is reduced).
export const SectionHeading: React.FC<{
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}> = ({ title, description, actions, className = '' }) => {
  const reduce = useReducedMotion();

  return (
    <div
      className={`flex flex-col gap-3 md:flex-row md:items-end md:justify-between ${className}`}
    >
      <div className="min-w-0">
        <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-ink text-balance">
          {title}
        </h2>
        <motion.span
          aria-hidden="true"
          className="mt-2 block h-0.5 w-10 origin-left rounded-full bg-accent"
          initial={reduce ? false : { scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        />
        {description && (
          <p className="mt-2.5 max-w-[65ch] text-xs sm:text-sm text-mute">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
};
