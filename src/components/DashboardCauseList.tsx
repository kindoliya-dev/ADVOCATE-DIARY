import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  ChevronRight,
  Download,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { LegalCase } from '../types/legal';
import {
  cleanPhoneForWhatsApp,
  formatDateLong,
  formatDateShort,
  getTodayIso,
  getTomorrowIso,
} from '../utils/dateUtils';

interface DashboardCauseListProps {
  cases: LegalCase[];
  initialTab?: 'today' | 'tomorrow' | 'overdue';
  onOpenCase: (caseId: string) => void;
  onQuickUpdate: (legalCase: LegalCase) => void;
  onAddCase: () => void;
  onNavigateCases: () => void;
  onOpenEcourtsUpdate: () => void;
  onDownloadPdfForDate: (dateIso: string) => void;
}

export const DashboardCauseList: React.FC<DashboardCauseListProps> = ({
  cases,
  initialTab = 'today',
  onOpenCase,
  onQuickUpdate,
  onAddCase,
  onNavigateCases,
  onOpenEcourtsUpdate,
  onDownloadPdfForDate,
}) => {
  const todayIso = getTodayIso();
  const tomorrowIso = getTomorrowIso();
  const [activeTab, setActiveTab] = useState<'today' | 'tomorrow' | 'overdue' | 'custom'>(
    initialTab
  );
  const [customDate, setCustomDate] = useState(todayIso);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const activeCases = cases.filter((c) => c.status === 'Active');
  const todayHearings = activeCases.filter(
    (c) => c.nextHearingDate === todayIso
  );
  const tomorrowHearings = activeCases.filter(
    (c) => c.nextHearingDate === tomorrowIso
  );
  const overdueHearings = activeCases.filter(
    (c) => c.nextHearingDate && c.nextHearingDate < todayIso
  );
  const customHearings = cases.filter((c) => c.nextHearingDate === customDate);
  const pendingJudgments = activeCases.filter(
    (c) => c.caseStage === 'Judgment/Order'
  );

  const displayedList =
    activeTab === 'today'
      ? todayHearings
      : activeTab === 'tomorrow'
      ? tomorrowHearings
      : activeTab === 'custom'
      ? customHearings
      : overdueHearings;

  const pdfDateIso =
    activeTab === 'tomorrow'
      ? tomorrowIso
      : activeTab === 'custom'
      ? customDate
      : todayIso;

  return (
    <div className="space-y-6">
      {/* Header banner */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0a5cc7] dark:text-sky-400">
            {formatDateLong(pdfDateIso)}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            Daily Cause List
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onDownloadPdfForDate(pdfDateIso)}
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#f47c08] hover:bg-[#dc6e04] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF ({activeTab === 'tomorrow' ? 'Tomorrow' : activeTab === 'custom' ? formatDateShort(customDate) : 'Today'})
          </button>
          <button
            type="button"
            onClick={onOpenEcourtsUpdate}
            className="min-h-[40px] px-3.5 py-2 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Update from eCourts
          </button>
          <button
            type="button"
            onClick={onNavigateCases}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-[#0a5cc7] dark:hover:text-sky-400 transition-colors whitespace-nowrap"
          >
            Browse all {cases.length} cases
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4 Summary Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('today')}
          className={`text-left p-4 sm:p-5 rounded-xl border transition-colors ${
            activeTab === 'today'
              ? 'bg-[#0c1b33] text-white border-[#0c1b33] dark:bg-[#13284a] dark:border-amber-500/60'
              : 'bg-white dark:bg-[#0c1b33] text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="text-3xl font-bold font-display tabular-nums">
            {todayHearings.length}
          </div>
          <div
            className={`text-xs font-medium mt-1 ${
              activeTab === 'today'
                ? 'text-amber-300'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Today&apos;s Hearings
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('tomorrow')}
          className={`text-left p-4 sm:p-5 rounded-xl border transition-colors ${
            activeTab === 'tomorrow'
              ? 'bg-[#0c1b33] text-white border-[#0c1b33] dark:bg-[#13284a] dark:border-amber-500/60'
              : 'bg-white dark:bg-[#0c1b33] text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="text-3xl font-bold font-display tabular-nums">
            {tomorrowHearings.length}
          </div>
          <div
            className={`text-xs font-medium mt-1 ${
              activeTab === 'tomorrow'
                ? 'text-amber-300'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Tomorrow&apos;s Hearings
          </div>
        </button>

        <button
          type="button"
          onClick={onNavigateCases}
          className="text-left p-4 sm:p-5 rounded-xl border bg-white dark:bg-[#0c1b33] text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="text-3xl font-bold font-display tabular-nums">
            {activeCases.length}
          </div>
          <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mt-1">
            Total Active Cases
          </div>
        </button>

        <button
          type="button"
          onClick={onNavigateCases}
          className="text-left p-4 sm:p-5 rounded-xl border bg-white dark:bg-[#0c1b33] text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="text-3xl font-bold font-display tabular-nums text-amber-600 dark:text-amber-400">
            {pendingJudgments.length}
          </div>
          <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mt-1">
            Pending Judgments
          </div>
        </button>
      </div>

      {/* Segmented Switch for Today / Tomorrow / Needs Date Update */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-200/75 dark:bg-[#0c1b33] border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'today'
                ? 'bg-white dark:bg-[#13284a] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Today ({todayHearings.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tomorrow')}
            className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'tomorrow'
                ? 'bg-white dark:bg-[#13284a] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Tomorrow ({tomorrowHearings.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('overdue')}
            className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'overdue'
                ? 'bg-white dark:bg-[#13284a] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Awaiting Date Update ({overdueHearings.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="date"
            value={customDate}
            onChange={(e) => {
              if (e.target.value) {
                setCustomDate(e.target.value);
                setActiveTab('custom');
              }
            }}
            aria-label="Pick cause list date"
            className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0c1b33] text-xs font-mono tabular-nums text-slate-800 dark:text-slate-100"
          />
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Tap any brief for full timeline, documents &amp; fee ledger
          </span>
        </div>
      </div>

      {/* Cause List Cards */}
      {displayedList.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-8 sm:p-10 text-center">
          <CalendarClock className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            {activeTab === 'today'
              ? 'No hearings listed for today'
              : activeTab === 'tomorrow'
              ? 'No hearings listed for tomorrow'
              : activeTab === 'custom'
              ? `No hearings listed for ${formatDateShort(customDate)}`
              : 'All past hearings have updated next dates'}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Add a new court brief or check upcoming dates in the monthly hearing calendar.
          </p>
          <button
            type="button"
            onClick={onAddCase}
            className="mt-5 min-h-[44px] px-5 py-2 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#13284a] dark:hover:bg-amber-400 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add New Case
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {displayedList.map((legalCase) => {
            const waNumber = cleanPhoneForWhatsApp(legalCase.clientPhone);
            return (
              <div
                key={legalCase.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-4 sm:p-5 transition-colors hover:border-slate-300 dark:hover:border-slate-700"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div
                    onClick={() => onOpenCase(legalCase.id)}
                    className="min-w-0 flex-1 cursor-pointer group"
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mb-1">
                      <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                        {legalCase.caseNumber}/{legalCase.caseYear}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-amber-700 dark:text-amber-400">
                        {legalCase.caseStage}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{legalCase.caseType}</span>
                      {legalCase.cnrNumber && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{legalCase.cnrNumber}</span>
                        </>
                      )}
                    </div>

                    <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors flex items-center gap-1.5">
                      <span className="truncate">{legalCase.caseTitle}</span>
                      <ChevronRight className="w-4 h-4 shrink-0 opacity-60 group-hover:translate-x-0.5 transition-transform" />
                    </h3>

                    <div className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-medium">{legalCase.courtName}</span>
                      {legalCase.courtroomNumber && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{legalCase.courtroomNumber}</span>
                        </>
                      )}
                    </div>

                    <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>Client: {legalCase.clientName}</span>
                      {legalCase.applicableActs && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-md">
                            {legalCase.applicableActs}
                          </span>
                        </>
                      )}
                      {activeTab === 'overdue' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-rose-600 dark:text-rose-400 font-medium tabular-nums">
                            Listed on {formatDateShort(legalCase.nextHearingDate)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800/80">
                    {legalCase.clientPhone && (
                      <>
                        <a
                          href={`tel:${legalCase.clientPhone}`}
                          className="min-h-[44px] min-w-[44px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 text-xs font-medium transition-colors"
                          title={`Call ${legalCase.clientName}`}
                        >
                          <Phone className="w-4 h-4" />
                          <span className="hidden sm:inline">Call</span>
                        </a>
                        <a
                          href={`https://wa.me/${waNumber}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] min-w-[44px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 inline-flex items-center justify-center gap-1.5 text-xs font-medium transition-colors"
                          title={`WhatsApp ${legalCase.clientName}`}
                        >
                          <MessageSquare className="w-4 h-4" />
                          <span className="hidden sm:inline">WhatsApp</span>
                        </a>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => onQuickUpdate(legalCase)}
                      className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <CalendarClock className="w-4 h-4" />
                      Update Next Date &amp; Order
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
