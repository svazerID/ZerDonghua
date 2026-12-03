import React from 'react';

// One entrance animation for every home section.
// Driven by CSS, not React state: a JS-gated fade left sections at opacity 0
// when the bundle was slow, when JS was off, and when a fast scroll skipped
// the observer — the blank-page bug this used to cause. CSS runs on its own,
// so the content is always visible once the stylesheet applies, and a slow
// network can never hold it hostage.
export const Reveal: React.FC<{
  children: React.ReactNode;
  className?: string;
  delay?: number;
}> = ({ children, className, delay = 0 }) => (
  <div className={`reveal-in ${className ?? ''}`} style={{ animationDelay: `${delay}s` }}>
    {children}
  </div>
);
