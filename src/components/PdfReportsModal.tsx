import React, { useMemo, useState } from 'react';
import { CalendarDays, Download, FileText, X } from 'lucide-react';
import { HearingEntry, LegalCase } from '../types/legal';
import {
  formatDateLong,
  getTodayIso,
  getTomorrowIso,
} from '../utils/dateUtils';
import {
  downloadDailyDiaryPdf,
  getDailyCasesForDate,
} from '../utils/diaryPdf';

interface PdfReportsModalProps {
  cases: LegalCase[];
  hearings: HearingEntry[];
  advocateName: string;
  onClose: () => void;
  onDownloaded: (message: string) => void;
}

export const PdfReportsModal: React.FC<PdfReportsModalProps> = ({
  cases,
  hearings,
  advocateName,
  onClose,
  onDownloaded,
}) => {
  const todayIso = getTodayIso();
  const tomorrowIso = getTomorrowIso();
  const [selectedDate, setSelectedDate] = useState(todayIso);

  const dayCases = useMemo(
    () => getDailyCasesForDate(selectedDate, cases),
    [selectedDate, cases]
  );

  const groupedCourtCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of dayCases) {
      const k = c.courtName || 'Court';
      map.set(k, (map.get(k) ?? 0) + 1);
    }
    return Array.from(map.entries());
  }, [dayCases]);

  const handleDownload = () => {
    const result = downloadDailyDiaryPdf({
      dateIso: selectedDate,
      cases,
      hearings,
      advocateName,
    });
    onDownloaded(
      `Downloaded ${result.fileName} (${result.count} case${result.count === 1 ? '' : 's'}).`
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-reports-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0c1b33] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="bg-[#0a5cc7] px-5 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5" />
            <h2 id="pdf-reports-title" className="font-display text-base font-bold">
              Download Daily Court Diary (PDF)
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

        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Generates a printable court diary PDF grouped by court establishment and designation, headed with{' '}
            <span className="font-semibold text-slate-900 dark:text-white">
              {advocateName.trim() || 'Advocate'} - My Court Diary
            </span>
            .
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedDate(todayIso)}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold border transition-colors ${
                selectedDate === todayIso
                  ? 'bg-[#0a5cc7] text-white border-[#0a5cc7]'
                  : 'bg-slate-50 dark:bg-[#07101f] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(tomorrowIso)}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold border transition-colors ${
                selectedDate === tomorrowIso
                  ? 'bg-[#0a5cc7] text-white border-[#0a5cc7]'
                  : 'bg-slate-50 dark:bg-[#07101f] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              Tomorrow
            </button>
          </div>

          <div>
            <label
              htmlFor="diary-pdf-date"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Select Hearing Date
            </label>
            <div className="relative">
              <CalendarDays className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="diary-pdf-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-[#07101f] text-sm text-slate-900 dark:text-white font-mono tabular-nums"
              />
            </div>
          </div>

          {/* Preview Box mimicking the orange/blue PDF layout */}
          <div className="rounded-xl border border-slate-300 dark:border-slate-700 overflow-hidden text-xs">
            <div className="bg-[#f5a623] text-slate-950 font-bold text-center py-2 px-3">
              {advocateName.trim() || 'Advocate'} - My Court Diary -{' '}
              {formatDateLong(selectedDate)}
            </div>
            <div className="p-3 bg-slate-50 dark:bg-[#07101f] space-y-1.5">
              <div className="flex items-center justify-between text-slate-700 dark:text-slate-200">
                <span className="font-semibold">Total cases on this date</span>
                <span className="font-mono font-bold tabular-nums">
                  {dayCases.length}
                </span>
              </div>
              {groupedCourtCount.length > 0 ? (
                <div className="pt-1 border-t border-slate-200 dark:border-slate-700 space-y-1">
                  {groupedCourtCount.map(([court, cnt]) => (
                    <div
                      key={court}
                      className="flex items-center justify-between text-slate-600 dark:text-slate-300"
                    >
                      <span className="truncate pr-2">{court}</span>
                      <span className="font-mono tabular-nums shrink-0">
                        {cnt}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500 dark:text-slate-400">
                  No cases scheduled for this date. PDF will still download with a clean empty diary table.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="min-h-[44px] px-5 rounded-xl bg-[#f47c08] hover:bg-[#dc6e04] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              Download PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
