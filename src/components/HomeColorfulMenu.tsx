import React from 'react';
import {
  BellRing,
  BookMarked,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  CloudUpload,
  FilePlus2,
  FileText,
  FolderOpen,
  Gavel,
  Settings,
} from 'lucide-react';
import { LegalCase } from '../types/legal';
import {
  formatDateShort,
  getTodayIso,
  getTomorrowIso,
} from '../utils/dateUtils';

interface HomeColorfulMenuProps {
  cases: LegalCase[];
  onDownloadTomorrowPdf: () => void;
  onDownloadTodayPdf: () => void;
  onOpenOrders: () => void;
  onOpenCalendar: () => void;
  onOpenReports: () => void;
  onOpenImportAdd: () => void;
  onOpenBackup: () => void;
  onOpenAlerts: () => void;
  onOpenSettings: () => void;
  onOpenAllCases: () => void;
  onOpenCauseList: (tab?: 'today' | 'tomorrow' | 'overdue') => void;
  onOpenCase: (caseId: string) => void;
}

interface MenuTile {
  id: string;
  title: string;
  subtitle?: string;
  cardClass: string;
  iconClass: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
}

export const HomeColorfulMenu: React.FC<HomeColorfulMenuProps> = ({
  cases,
  onDownloadTomorrowPdf,
  onDownloadTodayPdf,
  onOpenOrders,
  onOpenCalendar,
  onOpenReports,
  onOpenImportAdd,
  onOpenBackup,
  onOpenAlerts,
  onOpenSettings,
  onOpenAllCases,
  onOpenCauseList,
  onOpenCase,
}) => {
  const todayIso = getTodayIso();
  const tomorrowIso = getTomorrowIso();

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

  const tiles: MenuTile[] = [
    {
      id: 'tomorrow-pdf',
      title: "Tomorrow's Cause List (PDF)",
      subtitle: `${tomorrowHearings.length} scheduled`,
      cardClass:
        'bg-[#dbeeff] hover:bg-[#cde4fc] dark:bg-sky-950/65 dark:hover:bg-sky-900/65 border border-sky-200/80 dark:border-sky-800/70',
      iconClass: 'text-[#0b84f3] dark:text-sky-400',
      icon: CalendarClock,
      onClick: onDownloadTomorrowPdf,
    },
    {
      id: 'today-pdf',
      title: 'Today Case Diary (PDF)',
      subtitle: `${todayHearings.length} cases · Daily Diary`,
      cardClass:
        'bg-[#d8f6e3] hover:bg-[#c5efd5] dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 border border-emerald-200/80 dark:border-emerald-800/70',
      iconClass: 'text-[#6d28d9] dark:text-violet-300',
      icon: BookMarked,
      onClick: onDownloadTodayPdf,
    },
    {
      id: 'orders',
      title: 'Orders & Judgements',
      cardClass:
        'bg-[#ffefd1] hover:bg-[#fce3b5] dark:bg-amber-950/60 dark:hover:bg-amber-900/60 border border-amber-200/80 dark:border-amber-800/70',
      iconClass: 'text-[#b45309] dark:text-amber-400',
      icon: Gavel,
      onClick: onOpenOrders,
    },
    {
      id: 'calendar',
      title: 'Calendar',
      cardClass:
        'bg-[#e9dffc] hover:bg-[#ddd0fa] dark:bg-violet-950/60 dark:hover:bg-violet-900/60 border border-violet-200/80 dark:border-violet-800/70',
      iconClass: 'text-[#7c3aed] dark:text-violet-300',
      icon: CalendarDays,
      onClick: onOpenCalendar,
    },
    {
      id: 'reports',
      title: 'Reports In PDF',
      cardClass:
        'bg-[#fde0e6] hover:bg-[#facdd6] dark:bg-rose-950/60 dark:hover:bg-rose-900/60 border border-rose-200/80 dark:border-rose-800/70',
      iconClass: 'text-[#dc2626] dark:text-rose-400',
      icon: FileText,
      onClick: onOpenReports,
    },
    {
      id: 'import-add',
      title: 'Import / Add Cases',
      cardClass:
        'bg-[#ffefd1] hover:bg-[#fce3b5] dark:bg-amber-950/60 dark:hover:bg-amber-900/60 border border-amber-200/80 dark:border-amber-800/70',
      iconClass: 'text-[#0284c7] dark:text-sky-400',
      icon: FilePlus2,
      onClick: onOpenImportAdd,
    },
    {
      id: 'backup',
      title: 'Backup & Sync',
      cardClass:
        'bg-[#dbeeff] hover:bg-[#cde4fc] dark:bg-sky-950/65 dark:hover:bg-sky-900/65 border border-sky-200/80 dark:border-sky-800/70',
      iconClass: 'text-[#0284c7] dark:text-sky-400',
      icon: CloudUpload,
      onClick: onOpenBackup,
    },
    {
      id: 'alerts',
      title: 'Alerts & Notification',
      cardClass:
        'bg-[#fde0e6] hover:bg-[#facdd6] dark:bg-rose-950/60 dark:hover:bg-rose-900/60 border border-rose-200/80 dark:border-rose-800/70',
      iconClass: 'text-[#ef4444] dark:text-rose-400',
      icon: BellRing,
      onClick: onOpenAlerts,
    },
    {
      id: 'settings',
      title: 'Settings',
      cardClass:
        'bg-[#d8f6e3] hover:bg-[#c5efd5] dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 border border-emerald-200/80 dark:border-emerald-800/70',
      iconClass: 'text-[#15803d] dark:text-emerald-400',
      icon: Settings,
      onClick: onOpenSettings,
    },
    {
      id: 'all-cases',
      title: 'My - All Cases',
      subtitle: `${cases.length} total`,
      cardClass:
        'bg-[#e9dffc] hover:bg-[#ddd0fa] dark:bg-violet-950/60 dark:hover:bg-violet-900/60 border border-violet-200/80 dark:border-violet-800/70',
      iconClass: 'text-[#7c3aed] dark:text-violet-300',
      icon: FolderOpen,
      onClick: onOpenAllCases,
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
      {/* Colorful 2-Column Tile Menu (matches reference screenshot) */}
      <div className="lg:col-span-7 grid grid-cols-2 gap-3 sm:gap-4">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={tile.onClick}
              className={`${tile.cardClass} rounded-2xl px-3 sm:px-5 py-4 sm:py-5 min-h-[104px] sm:min-h-[116px] flex items-center gap-2.5 sm:gap-4 text-left shadow-xs active:scale-[0.98] transition-all cursor-pointer`}
            >
              <div className="shrink-0 flex items-center justify-center">
                <Icon
                  className={`w-9 h-9 sm:w-11 sm:h-11 ${tile.iconClass}`}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display text-[13px] sm:text-base font-semibold leading-snug text-slate-900 dark:text-slate-50">
                  {tile.title}
                </div>
                {tile.subtitle && (
                  <div className="text-[11px] sm:text-xs font-medium text-slate-600 dark:text-slate-300 mt-0.5 tabular-nums">
                    {tile.subtitle}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Desktop Right Panel: Quick Cause List Preview (also stacks cleanly below grid on mobile) */}
      <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Quick Cause List Overview
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {formatDateShort(todayIso)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenCauseList('today')}
            className="text-xs font-semibold text-[#0a5cc7] dark:text-sky-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
          >
            View All
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => onOpenCauseList('today')}
            className="rounded-xl bg-[#dbeeff] dark:bg-sky-950/60 p-3 text-left hover:opacity-90 transition-opacity"
          >
            <div className="font-display text-2xl font-bold text-[#0a5cc7] dark:text-sky-300 tabular-nums">
              {todayHearings.length}
            </div>
            <div className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
              Today
            </div>
          </button>
          <button
            type="button"
            onClick={() => onOpenCauseList('tomorrow')}
            className="rounded-xl bg-[#d8f6e3] dark:bg-emerald-950/55 p-3 text-left hover:opacity-90 transition-opacity"
          >
            <div className="font-display text-2xl font-bold text-[#15803d] dark:text-emerald-300 tabular-nums">
              {tomorrowHearings.length}
            </div>
            <div className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
              Tomorrow
            </div>
          </button>
          <button
            type="button"
            onClick={() => onOpenCauseList('overdue')}
            className="rounded-xl bg-[#fde0e6] dark:bg-rose-950/55 p-3 text-left hover:opacity-90 transition-opacity"
          >
            <div className="font-display text-2xl font-bold text-[#dc2626] dark:text-rose-300 tabular-nums">
              {overdueHearings.length}
            </div>
            <div className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
              Pending Date
            </div>
          </button>
        </div>

        {todayHearings.length === 0 ? (
          <div className="rounded-xl bg-slate-50 dark:bg-[#07101f] border border-dashed border-slate-200 dark:border-slate-700 p-5 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              No hearings listed for today
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Tap Cause List to browse tomorrow or any date.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
            {todayHearings.slice(0, 5).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onOpenCase(c.id)}
                className="w-full py-3 text-left hover:bg-slate-50 dark:hover:bg-[#13284a]/60 px-2 rounded-lg transition-colors flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {c.caseNumber}
                    {c.caseYear && !c.caseNumber.includes(c.caseYear)
                      ? `/${c.caseYear}`
                      : ''}
                    {' · '}
                    {c.courtName}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {c.caseTitle}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
