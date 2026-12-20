import React, { useEffect, useRef, useState } from 'react';
import { UserRound } from 'lucide-react';

interface NamePromptModalProps {
  initialName: string;
  isFirstTime?: boolean;
  onSave: (name: string) => void;
  onCancel?: () => void;
}

export const NamePromptModal: React.FC<NamePromptModalProps> = ({
  initialName,
  isFirstTime = false,
  onSave,
  onCancel,
}) => {
  const [value, setValue] = useState(initialName);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = value.trim();
    if (!cleaned) {
      setError('Please enter your name to continue.');
      return;
    }
    setError('');
    onSave(cleaned);
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="name-prompt-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0c1b33] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
      >
        <div className="bg-[#0a5cc7] px-6 py-5 text-white flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center shrink-0">
            <UserRound className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2
              id="name-prompt-title"
              className="font-display text-lg font-bold leading-snug"
            >
              May I Know Your Name Please?
            </h2>
            <p className="text-xs text-blue-100 mt-0.5">
              Used for your splash screen greeting and PDF diary header
            </p>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label
              htmlFor="advocate-name-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Your Name
            </label>
            <input
              ref={inputRef}
              id="advocate-name-input"
              type="text"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Kaushlendra Singh Indoliya"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-[#07101f] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0a5cc7]"
            />
            {error && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-1.5">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            {!isFirstTime && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#f47c08] hover:bg-[#dc6e04] text-white text-sm font-semibold shadow-sm transition-colors"
            >
              {isFirstTime ? 'Save & Continue' : 'Save Name'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
