import React from 'react';
import {
  Code2,
  DatabaseBackup,
  Moon,
  Pencil,
  Sun,
  UserRound,
  X,
} from 'lucide-react';

interface ProfileSettingsModalProps {
  userName: string;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onEditName: () => void;
  onOpenBackup: () => void;
  onOpenAndroidCode: () => void;
  onClose: () => void;
}

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  userName,
  darkMode,
  onToggleDarkMode,
  onEditName,
  onOpenBackup,
  onOpenAndroidCode,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-settings-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0c1b33] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="bg-[#0a5cc7] px-5 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <UserRound className="w-5 h-5" />
            <h2
              id="profile-settings-title"
              className="font-display text-base font-bold"
            >
              Profile &amp; Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg hover:bg-white/15 flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <div className="rounded-xl bg-slate-50 dark:bg-[#07101f] border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Stored Name (Splash &amp; PDF Header)
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
                {userName || 'Not set yet'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEditName();
              }}
              className="min-h-[40px] px-3 rounded-lg bg-[#f47c08] hover:bg-[#dc6e04] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleDarkMode}
            className="w-full min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-[#13284a] flex items-center justify-between text-sm font-medium text-slate-800 dark:text-slate-100 transition-colors"
          >
            <span>{darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
            {darkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBackup();
            }}
            className="w-full min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-[#13284a] flex items-center gap-3 text-sm font-medium text-slate-800 dark:text-slate-100 transition-colors"
          >
            <DatabaseBackup className="w-4 h-4 text-[#0284c7]" />
            Backup, Restore &amp; Evening Reminders
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAndroidCode();
            }}
            className="w-full min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-[#13284a] flex items-center gap-3 text-sm font-medium text-slate-800 dark:text-slate-100 transition-colors"
          >
            <Code2 className="w-4 h-4 text-[#7c3aed]" />
            Android Kotlin Project Code
          </button>
        </div>
      </div>
    </div>
  );
};
