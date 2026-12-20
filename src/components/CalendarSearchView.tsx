import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileUp,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { CaseStage, CaseStatus, LegalCase } from '../types/legal';
import { formatDateShort, getTodayIso, toIsoDate } from '../utils/dateUtils';

const ALL_STAGES: CaseStage[] = [
  'Admission',
  'Notice',
  'Pleadings',
  'Framing of Charges',
  'Evidence',
  'Cross-Examination',
  'Arguments',
  'Judgment/Order',
];

interface CalendarSearchViewProps {
  mode: 'cases' | 'calendar';
  cases: LegalCase[];
  initialStageFilter?: CaseStage | 'ALL';
  onOpenCase: (caseId: string) => void;
  onAddCase: () => void;
  onOpenEcourtsImport: () => void;
  onOpenEcourtsUpdate: () => void;
  onDownloadPdfForDate: (dateIso: string) => void;
}

export const CalendarSearchView: React.FC<CalendarSearchViewProps> = ({
  mode,
  cases,
  initialStageFilter = 'ALL',
  onOpenCase,
  onAddCase,
  onOpenEcourtsImport,
  onOpenEcourtsUpdate,
  onDownloadPdfForDate,
}) => {
  const todayIso = getTodayIso();
  const [query, setQuery] = useState('');
  const [courtFilter, setCourtFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<CaseStatus | 'ALL'>('ALL');
  const [stageFilter, setStageFilter] = useState<CaseStage | 'ALL'>(initialStageFilter);

  useEffect(() => {
    setStageFilter(initialStageFilter);
  }, [initialStageFilter]);

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth()); // 0-indexed
  const [selectedDate, setSelectedDate] = useState(todayIso);

  const uniqueCourts = useMemo(() => {
    const set = new Set<string>();
    for (const c of cases) {
      if (c.courtName) set.add(c.courtName);
    }
    return Array.from(set).sort();
  }, [cases]);

  const filteredCases = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases
      .filter((c) => {
        if (courtFilter !== 'ALL' && c.courtName !== courtFilter) return false;
        if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
        if (stageFilter !== 'ALL' && c.caseStage !== stageFilter) return false;
        if (!q) return true;
        return (
          c.caseTitle.toLowerCase().includes(q) ||
          c.caseNumber.toLowerCase().includes(q) ||
          c.cnrNumber.toLowerCase().includes(q) ||
          c.clientName.toLowerCase().includes(q) ||
          c.applicableActs.toLowerCase().includes(q) ||
          c.courtName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.nextHearingDate.localeCompare(b.nextHearingDate));
  }, [cases, query, courtFilter, statusFilter, stageFilter]);

  // Calendar grid generation
  const hearingsByDate = useMemo(() => {
    const map = new Map<string, LegalCase[]>();
    for (const c of cases) {
      if (!c.nextHearingDate) continue;
      const arr = map.get(c.nextHearingDate) ?? [];
      arr.push(c);
      map.set(c.nextHearingDate, arr);
    }
    return map;
  }, [cases]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDay.getDay(); // 0=Sun
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ iso: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ iso: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = toIsoDate(new Date(viewYear, viewMonth, d));
      cells.push({ iso, dayNum: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    'en-IN',
    { month: 'long', year: 'numeric' }
  );

  const selectedDayCases = hearingsByDate.get(selectedDate) ?? [];

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  if (mode === 'calendar') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Hearing Calendar
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Color-coded indicators show dates with scheduled court hearings
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              Today
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              Upcoming
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
              Past / Disposed
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Monthly Grid */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {monthTitle}
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setViewYear(now.getFullYear());
                    setViewMonth(now.getMonth());
                    setSelectedDate(todayIso);
                  }}
                  className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Next month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarDays.map((cell, idx) => {
                if (!cell.iso || !cell.dayNum) {
                  return <div key={`empty-${idx}`} className="h-12 sm:h-14" />;
                }
                const dayCases = hearingsByDate.get(cell.iso) ?? [];
                const isSelected = cell.iso === selectedDate;
                const isToday = cell.iso === todayIso;
                const hasActive = dayCases.some((c) => c.status === 'Active');

                let dotColor = 'bg-slate-400';
                if (isToday && dayCases.length > 0) dotColor = 'bg-rose-500';
                else if (cell.iso > todayIso && hasActive)
                  dotColor = 'bg-amber-500';

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedDate(cell.iso!)}
                    className={`h-12 sm:h-14 rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors ${
                      isSelected
                        ? 'bg-[#0c1b33] text-white border-[#0c1b33] dark:bg-amber-500 dark:text-[#07101f] dark:border-amber-500 font-semibold'
                        : isToday
                        ? 'border-amber-500/60 bg-amber-500/10 text-slate-900 dark:text-white font-semibold'
                        : 'border-slate-100 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <span className="text-xs sm:text-sm tabular-nums">
                      {cell.dayNum}
                    </span>
                    {dayCases.length > 0 && (
                      <div className="flex items-center gap-0.5">
                        {dayCases.slice(0, 3).map((c) => (
                          <span
                            key={c.id}
                            className={`w-1.5 h-1.5 rounded-full ${
                              isSelected ? 'bg-amber-300 dark:bg-[#07101f]' : dotColor
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Date Schedule */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-5 space-y-4 h-fit">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Cause List for Date
                </div>
                <h3 className="text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatDateShort(selectedDate)}
                </h3>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                  {selectedDayCases.length} Matters
                </span>
                <button
                  type="button"
                  onClick={() => onDownloadPdfForDate(selectedDate)}
                  className="min-h-[34px] px-2.5 rounded-lg bg-[#f47c08] hover:bg-[#dc6e04] text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  PDF
                </button>
              </div>
            </div>

            {selectedDayCases.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                No court hearings scheduled on this date.
              </p>
            ) : (
              <div className="space-y-2.5">
                {selectedDayCases.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onOpenCase(c.id)}
                    className="w-full text-left p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-amber-500/60 bg-slate-50/60 dark:bg-[#07101f] transition-colors"
                  >
                    <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      {c.caseNumber}/{c.caseYear} · {c.caseStage}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                      {c.caseTitle}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      {c.courtName}
                      {c.courtroomNumber ? ` · ${c.courtroomNumber}` : ''}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // All Cases + Instant Search & Multi-Filter Mode
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Case Register &amp; Search
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Instant offline search across case titles, CNR numbers, clients, and applicable sections
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={onOpenEcourtsUpdate}
            className="min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0c1b33] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            Update from eCourts
          </button>
          <button
            type="button"
            onClick={onOpenEcourtsImport}
            className="min-h-[44px] px-3.5 py-2 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <FileUp className="w-4 h-4" />
            Import eCourts Backup
          </button>
          <button
            type="button"
            onClick={onAddCase}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#13284a] dark:hover:bg-amber-400 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add New Case
          </button>
        </div>
      </div>

      {/* Search & Filters Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Case Title, CNR, Case No, Client Name, or Act/Section..."
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-slate-400 shrink-0 hidden sm:block" />
            <select
              value={courtFilter}
              onChange={(e) => setCourtFilter(e.target.value)}
              aria-label="Filter by Court Name"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-xs font-medium text-slate-800 dark:text-slate-200"
            >
              <option value="ALL">All Courts ({uniqueCourts.length})</option>
              {uniqueCourts.map((court) => (
                <option key={court} value={court}>
                  {court}
                </option>
              ))}
            </select>
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as CaseStatus | 'ALL')
            }
            aria-label="Filter by Case Status"
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-xs font-medium text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Disposed">Disposed</option>
            <option value="Stayed">Stayed</option>
            <option value="Dismissed">Dismissed</option>
          </select>

          <select
            value={stageFilter}
            onChange={(e) =>
              setStageFilter(e.target.value as CaseStage | 'ALL')
            }
            aria-label="Filter by Case Stage"
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-xs font-medium text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Stages</option>
            {ALL_STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results List */}
      {filteredCases.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-8 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            No matching cases found
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Try clearing one of the filters or search terms.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
          {filteredCases.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onOpenCase(c.id)}
              className="w-full text-left p-4 sm:px-5 hover:bg-slate-50 dark:hover:bg-[#13284a]/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                    {c.caseNumber}/{c.caseYear}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{c.caseType}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-700 dark:text-amber-400 font-medium">
                    {c.caseStage}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{c.status}</span>
                </div>
                <div className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white mt-0.5 truncate">
                  {c.caseTitle}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                  {c.courtName} · Client: {c.clientName}
                </div>
              </div>

              <div className="text-left sm:text-right shrink-0">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Next Hearing
                </div>
                <div className="text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {formatDateShort(c.nextHearingDate)}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
