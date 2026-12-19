import React, { useState } from 'react';
import { Calendar, Check, X } from 'lucide-react';
import { CaseStage, LegalCase } from '../types/legal';
import { addDaysIso, formatDateShort, getTodayIso } from '../utils/dateUtils';

const STAGES: CaseStage[] = [
  'Admission',
  'Notice',
  'Pleadings',
  'Framing of Charges',
  'Evidence',
  'Cross-Examination',
  'Arguments',
  'Judgment/Order',
];

interface QuickUpdateModalProps {
  legalCase: LegalCase;
  onClose: () => void;
  onSave: (payload: {
    caseId: string;
    proceedingDate: string;
    newStage: CaseStage;
    proceedingSummary: string;
    judgeRemark: string;
    nextHearingDate: string;
  }) => void;
}

export const QuickUpdateModal: React.FC<QuickUpdateModalProps> = ({
  legalCase,
  onClose,
  onSave,
}) => {
  const today = getTodayIso();
  const [proceedingDate, setProceedingDate] = useState(
    legalCase.nextHearingDate || today
  );
  const [newStage, setNewStage] = useState<CaseStage>(legalCase.caseStage);
  const [nextHearingDate, setNextHearingDate] = useState(
    addDaysIso(today, 14)
  );
  const [proceedingSummary, setProceedingSummary] = useState('');
  const [judgeRemark, setJudgeRemark] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      caseId: legalCase.id,
      proceedingDate,
      newStage,
      proceedingSummary:
        proceedingSummary.trim() ||
        `Matter taken up at ${newStage} stage and adjourned.`,
      judgeRemark: judgeRemark.trim(),
      nextHearingDate,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-update-title"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0c1b33] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0 pr-3">
            <h2
              id="quick-update-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate"
            >
              Update Next Date & Order
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {legalCase.caseTitle} · {legalCase.caseNumber}/{legalCase.caseYear}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Hearing Date Logged
              </label>
              <input
                type="date"
                value={proceedingDate}
                onChange={(e) => setProceedingDate(e.target.value)}
                required
                className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Next Hearing Date
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={nextHearingDate}
                  onChange={(e) => setNextHearingDate(e.target.value)}
                  required
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div className="flex items-center gap-2 mt-1.5">
                {[7, 14, 30].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setNextHearingDate(addDaysIso(today, days))}
                    className="px-2 py-1 text-xs font-medium rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-amber-500/15 hover:text-amber-700 dark:hover:text-amber-400 transition-colors"
                  >
                    +{days}d
                  </button>
                ))}
                <span className="text-xs text-slate-500 dark:text-slate-400 ml-auto tabular-nums">
                  {formatDateShort(nextHearingDate)}
                </span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Updated Case Stage
            </label>
            <select
              value={newStage}
              onChange={(e) => setNewStage(e.target.value as CaseStage)}
              className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Proceeding Summary
            </label>
            <textarea
              rows={3}
              value={proceedingSummary}
              onChange={(e) => setProceedingSummary(e.target.value)}
              placeholder="e.g., PW-2 examined in chief; cross-examination deferred at request of defence."
              className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Judge&apos;s Remark / Order
            </label>
            <input
              type="text"
              value={judgeRemark}
              onChange={(e) => setJudgeRemark(e.target.value)}
              placeholder="e.g., Last opportunity for filing reply; costs ₹1,000"
              className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-sm font-medium rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 text-sm font-semibold rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] hover:bg-[#13284a] dark:hover:bg-amber-400 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              Save Proceeding &amp; Date
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
