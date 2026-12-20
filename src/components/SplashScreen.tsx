import React, { useEffect, useState } from 'react';

interface SplashScreenProps {
  onFinish: () => void;
  greeting?: string;
  durationMs?: number;
}

const SPLASH_LOGO_SRC =
  '/assets/aistudio/_Pngtree_justice_scales_lawyer_logo_scales_5097989_8d2f27fc.png';

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onFinish,
  greeting = 'Welcome Sir',
  durationMs = 3000,
}) => {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const fadeDuration = 350;
    const fadeTimer = window.setTimeout(
      () => setFadingOut(true),
      Math.max(0, durationMs - fadeDuration)
    );
    const doneTimer = window.setTimeout(() => onFinish(), durationMs);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [durationMs, onFinish]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={greeting}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 bg-gradient-to-b from-[#07101f] via-[#0c1b33] to-[#091529] text-white transition-opacity duration-[350ms] ease-out ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center text-center max-w-sm w-full">
        {/* Emblem Frame */}
        <div className="splash-emblem mb-7 w-40 h-40 sm:w-44 sm:h-44 rounded-3xl bg-white p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.45)] ring-2 ring-amber-400/50 flex items-center justify-center">
          <img
            src={SPLASH_LOGO_SRC}
            alt="AdvocateDiary Justice Scales Logo"
            className="w-full h-full object-contain select-none"
          />
        </div>

        {/* App Title */}
        <h1 className="splash-text font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          AdvocateDiary
        </h1>

        {/* Gold Divider */}
        <div className="splash-text my-4 h-0.5 w-16 rounded-full bg-gradient-to-r from-transparent via-amber-400 to-transparent" />

        {/* Greeting Message */}
        <p className="splash-text font-display text-xl sm:text-2xl font-semibold tracking-wide text-amber-300">
          {greeting}
        </p>

        {/* Subtle 3-second progress bar */}
        <div className="mt-9 w-44 h-1 rounded-full bg-white/15 overflow-hidden">
          <div
            className="splash-progress h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300"
            style={{ animationDuration: `${durationMs}ms` }}
          />
        </div>
      </div>
    </div>
  );
};
