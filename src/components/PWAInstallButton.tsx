import React, { useState } from 'react';
import { Check, Copy, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled) {
    return null;
  }

  const appUrl =
    typeof window !== 'undefined' ? window.location.origin : '';

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  const handleCopyUrl = async () => {
    if (!appUrl) return;
    await navigator.clipboard.writeText(appUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'min-h-[40px] px-3 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0'
            : 'w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 text-xs font-semibold flex items-center justify-between transition-colors'
        }
      >
        <span className="inline-flex items-center gap-2">
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>{compact ? 'Install App' : 'Install on Phone'}</span>
        </span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0c1b33] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-amber-400 dark:text-[#07101f] flex items-center justify-center">
                  <Smartphone className="w-4 h-4" />
                </div>
                <h2
                  id="pwa-install-title"
                  className="text-base font-semibold text-slate-900 dark:text-white"
                >
                  Install AdvocateDiary on Phone
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close install guide"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm text-slate-700 dark:text-slate-300">
              {isIOS ? (
                <div className="space-y-2">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    On iPhone / iPad (Safari):
                  </p>
                  <ol className="list-decimal list-inside space-y-1.5 text-xs leading-relaxed">
                    <li>Open this app link in Safari on your iPhone.</li>
                    <li>
                      Tap the <strong>Share</strong> icon in the bottom toolbar.
                    </li>
                    <li>
                      Scroll down and tap <strong>Add to Home Screen</strong>.
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    On Android (Chrome / Edge):
                  </p>
                  <ol className="list-decimal list-inside space-y-1.5 text-xs leading-relaxed">
                    <li>
                      Open the app link directly in <strong>Chrome</strong> on your phone (not inside an embedded preview frame).
                    </li>
                    <li>
                      Tap the <strong>Install App</strong> banner or open the <strong>⋮ Menu</strong> and select <strong>Install app</strong> / <strong>Add to Home screen</strong>.
                    </li>
                    <li>
                      AdvocateDiary installs onto your home screen and works offline using local device storage.
                    </li>
                  </ol>
                </div>
              )}

              {appUrl && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#07101f] border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Open this link on your phone browser:
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 text-xs font-mono text-slate-900 dark:text-slate-100 truncate">
                      {appUrl}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {copiedUrl ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy Link
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Looking for a native Play Store / APK build? Export the full Kotlin + Jetpack Compose + Room source files from the <strong>Android Kotlin Code</strong> tab and build in Android Studio.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] px-3.5 py-2 text-xs font-semibold shadow-lg border border-amber-500/30">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Saved cases active locally</span>
    </div>
  );
};
