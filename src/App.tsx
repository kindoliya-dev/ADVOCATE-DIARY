import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Briefcase,
  CalendarDays,
  Code2,
  DatabaseBackup,
  FileText,
  Gavel,
  Home,
  Menu,
  Moon,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Sun,
} from 'lucide-react';
import {
  deleteCaseCascade,
  deleteDocumentRecord,
  deleteExpenseRecord,
  deleteFeePaymentRecord,
  initializeAndLoadAllData,
  saveCaseRecord,
  saveDocumentRecord,
  saveExpenseRecord,
  saveFeePaymentRecord,
  saveHearingRecord,
  saveReminderSettings,
} from './db/advocateDb';
import {
  CaseDocumentRecord,
  CaseExpense,
  CaseStage,
  CaseStatus,
  FeePayment,
  HearingEntry,
  LegalCase,
  ReminderSettings,
} from './types/legal';
import { getTodayIso, getTomorrowIso } from './utils/dateUtils';
import {
  getHeaderGreeting,
  getSplashGreeting,
  getStoredUserName,
  saveStoredUserName,
} from './utils/userProfile';
import { downloadDailyDiaryPdf } from './utils/diaryPdf';
import { HomeColorfulMenu } from './components/HomeColorfulMenu';
import { DashboardCauseList } from './components/DashboardCauseList';
import { CalendarSearchView } from './components/CalendarSearchView';
import { CaseDetailView } from './components/CaseDetailView';
import { AddEditCaseModal } from './components/AddEditCaseModal';
import { QuickUpdateModal } from './components/QuickUpdateModal';
import { BackupRemindersView } from './components/BackupRemindersView';
import { AndroidCodeView } from './components/AndroidCodeView';
import { EcourtsImportModal } from './components/EcourtsImportModal';
import { EcourtsUpdateModal } from './components/EcourtsUpdateModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { SplashScreen } from './components/SplashScreen';
import { NamePromptModal } from './components/NamePromptModal';
import { PdfReportsModal } from './components/PdfReportsModal';
import { ImportAddChoiceModal } from './components/ImportAddChoiceModal';
import { ProfileSettingsModal } from './components/ProfileSettingsModal';

type NavDestination =
  | 'home'
  | 'causelist'
  | 'cases'
  | 'calendar'
  | 'backup'
  | 'android';

const BRAND_LOGO_SRC =
  '/assets/aistudio/_Pngtree_justice_scales_lawyer_logo_scales_5097989_8d2f27fc.png';

export default function App() {
  const [userName, setUserName] = useState<string>(() => getStoredUserName());
  const [showSplash, setShowSplash] = useState(true);
  const [showNamePrompt, setShowNamePrompt] = useState(false);
  const [isFirstTimePrompt, setIsFirstTimePrompt] = useState(false);

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
    if (!getStoredUserName()) {
      setIsFirstTimePrompt(true);
      setShowNamePrompt(true);
    }
  }, []);

  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('advocate_diary_theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return false;
  });

  const [destination, setDestination] = useState<NavDestination>('home');
  const [causeListTab, setCauseListTab] = useState<'today' | 'tomorrow' | 'overdue'>('today');
  const [casesStageFilter, setCasesStageFilter] = useState<CaseStage | 'ALL'>('ALL');
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);

  const [cases, setCases] = useState<LegalCase[]>([]);
  const [hearings, setHearings] = useState<HearingEntry[]>([]);
  const [payments, setPayments] = useState<FeePayment[]>([]);
  const [expenses, setExpenses] = useState<CaseExpense[]>([]);
  const [documents, setDocuments] = useState<CaseDocumentRecord[]>([]);
  const [reminderSettings, setReminderSettings] = useState<ReminderSettings>({
    enabled: true,
    reminderTime: '19:00',
    lastNotifiedDate: '',
  });

  const [showCaseForm, setShowCaseForm] = useState(false);
  const [showEcourtsImport, setShowEcourtsImport] = useState(false);
  const [showEcourtsUpdate, setShowEcourtsUpdate] = useState(false);
  const [showPdfReports, setShowPdfReports] = useState(false);
  const [showImportAddChoice, setShowImportAddChoice] = useState(false);
  const [showProfileSettings, setShowProfileSettings] = useState(false);
  const [ecourtsUpdateTarget, setEcourtsUpdateTarget] =
    useState<LegalCase | null>(null);
  const [ecourtsStatusMessage, setEcourtsStatusMessage] = useState('');
  const [editingCase, setEditingCase] = useState<LegalCase | null>(null);
  const [quickUpdateTarget, setQuickUpdateTarget] = useState<LegalCase | null>(
    null
  );
  const [eveningAlertBanner, setEveningAlertBanner] = useState<string | null>(
    null
  );

  // Sync dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('advocate_diary_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const loadAll = useCallback(async () => {
    const data = await initializeAndLoadAllData();
    setCases(data.cases);
    setHearings(data.hearings);
    setPayments(data.feePayments);
    setExpenses(data.expenses);
    setDocuments(data.documents);
    setReminderSettings(data.reminderSettings);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Automated 7:00 PM reminder check when enabled
  useEffect(() => {
    if (loading || !reminderSettings.enabled) return;
    const todayIso = getTodayIso();
    if (reminderSettings.lastNotifiedDate === todayIso) return;

    const checkReminder = () => {
      const now = new Date();
      const [targetH, targetM] = reminderSettings.reminderTime
        .split(':')
        .map(Number);
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const targetMinutes = (targetH || 19) * 60 + (targetM || 0);

      if (currentMinutes >= targetMinutes) {
        const tomorrowIso = getTomorrowIso();
        const tomorrowList = cases.filter(
          (c) => c.status === 'Active' && c.nextHearingDate === tomorrowIso
        );
        if (tomorrowList.length > 0) {
          setEveningAlertBanner(
            `Evening Cause List Reminder: ${tomorrowList.length} hearing(s) scheduled tomorrow (${tomorrowList
              .slice(0, 2)
              .map((c) => c.caseTitle)
              .join(', ')}${tomorrowList.length > 2 ? ', ...' : ''}).`
          );
          if (
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            new Notification(
              `Tomorrow's Cause List (${tomorrowList.length} Hearings)`,
              {
                body: tomorrowList
                  .map((c) => `${c.caseTitle} — ${c.courtName}`)
                  .join('\n'),
              }
            );
          }
        }
        const updated: ReminderSettings = {
          ...reminderSettings,
          lastNotifiedDate: todayIso,
        };
        setReminderSettings(updated);
        void saveReminderSettings(updated);
      }
    };

    checkReminder();
    const timer = setInterval(checkReminder, 60_000);
    return () => clearInterval(timer);
  }, [loading, reminderSettings, cases]);

  const handleSaveName = (name: string) => {
    const saved = saveStoredUserName(name);
    setUserName(saved);
    setShowNamePrompt(false);
    setIsFirstTimePrompt(false);
  };

  const handleDownloadPdfForDate = useCallback(
    (dateIso: string) => {
      const res = downloadDailyDiaryPdf({
        dateIso,
        cases,
        hearings,
        advocateName: userName,
      });
      setEcourtsStatusMessage(
        `Downloaded ${res.fileName} (${res.count} case${res.count === 1 ? '' : 's'}).`
      );
    },
    [cases, hearings, userName]
  );

  const handleSaveCase = async (record: LegalCase) => {
    await saveCaseRecord(record);
    setCases((prev) => {
      const exists = prev.some((c) => c.id === record.id);
      return exists
        ? prev.map((c) => (c.id === record.id ? record : c))
        : [record, ...prev];
    });
    setShowCaseForm(false);
    setEditingCase(null);
  };

  const handleDeleteCase = async (caseId: string) => {
    await deleteCaseCascade(caseId);
    setCases((prev) => prev.filter((c) => c.id !== caseId));
    setHearings((prev) => prev.filter((h) => h.caseId !== caseId));
    setPayments((prev) => prev.filter((p) => p.caseId !== caseId));
    setExpenses((prev) => prev.filter((e) => e.caseId !== caseId));
    setDocuments((prev) => prev.filter((d) => d.caseId !== caseId));
    setSelectedCaseId(null);
  };

  const handleQuickUpdateSave = async (payload: {
    caseId: string;
    proceedingDate: string;
    newStage: CaseStage;
    proceedingSummary: string;
    judgeRemark: string;
    nextHearingDate: string;
  }) => {
    const target = cases.find((c) => c.id === payload.caseId);
    if (!target) return;

    const newHearing: HearingEntry = {
      id: `hr-${Date.now()}`,
      caseId: target.id,
      hearingDate: payload.proceedingDate,
      stageAtHearing: payload.newStage,
      proceedingSummary: payload.proceedingSummary,
      judgeRemark: payload.judgeRemark,
      nextDateAssigned: payload.nextHearingDate,
      createdAt: new Date().toISOString(),
    };

    const updatedCase: LegalCase = {
      ...target,
      caseStage: payload.newStage,
      nextHearingDate: payload.nextHearingDate,
      updatedAt: new Date().toISOString(),
    };

    await Promise.all([
      saveHearingRecord(newHearing),
      saveCaseRecord(updatedCase),
    ]);

    setHearings((prev) => [newHearing, ...prev]);
    setCases((prev) =>
      prev.map((c) => (c.id === updatedCase.id ? updatedCase : c))
    );
    setQuickUpdateTarget(null);
  };

  const handleUpdateStatus = async (
    legalCase: LegalCase,
    status: CaseStatus
  ) => {
    const updated = {
      ...legalCase,
      status,
      updatedAt: new Date().toISOString(),
    };
    await saveCaseRecord(updated);
    setCases((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const handleUpdateNotes = async (legalCase: LegalCase, notes: string) => {
    const updated = {
      ...legalCase,
      notesStrategy: notes,
      updatedAt: new Date().toISOString(),
    };
    await saveCaseRecord(updated);
    setCases((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const handleAddPayment = async (payment: FeePayment) => {
    await saveFeePaymentRecord(payment);
    setPayments((prev) => [payment, ...prev]);
  };

  const handleDeletePayment = async (id: string) => {
    await deleteFeePaymentRecord(id);
    setPayments((prev) => prev.filter((p) => p.id !== id));
  };

  const handleAddExpense = async (expense: CaseExpense) => {
    await saveExpenseRecord(expense);
    setExpenses((prev) => [expense, ...prev]);
  };

  const handleDeleteExpense = async (id: string) => {
    await deleteExpenseRecord(id);
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  };

  const handleAddDocument = async (doc: CaseDocumentRecord) => {
    await saveDocumentRecord(doc);
    setDocuments((prev) => [doc, ...prev]);
  };

  const handleDeleteDocument = async (id: string) => {
    await deleteDocumentRecord(id);
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  };

  const handleUpdateReminderSettings = async (settings: ReminderSettings) => {
    setReminderSettings(settings);
    await saveReminderSettings(settings);
  };

  const selectedCase = selectedCaseId
    ? cases.find((c) => c.id === selectedCaseId) ?? null
    : null;

  const sidebarItems: Array<{
    id: NavDestination | 'reports';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'home', label: 'Home Menu', icon: Home },
    { id: 'causelist', label: 'Cause List', icon: Gavel },
    { id: 'cases', label: 'My Cases', icon: Briefcase },
    { id: 'calendar', label: 'Calendar', icon: CalendarDays },
    { id: 'reports', label: 'Reports (PDF)', icon: FileText },
    { id: 'backup', label: 'Backup & Sync', icon: DatabaseBackup },
    { id: 'android', label: 'Android Kotlin Code', icon: Code2 },
  ];

  const handleSelectNav = (dest: NavDestination) => {
    setSelectedCaseId(null);
    if (dest === 'cases') setCasesStageFilter('ALL');
    setDestination(dest);
  };

  const tomorrowCount = cases.filter(
    (c) => c.status === 'Active' && c.nextHearingDate === getTomorrowIso()
  ).length;

  return (
    <div className="min-h-screen bg-[#f4f7fb] dark:bg-[#07101f] text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33]">
        <div className="h-16 px-5 flex items-center gap-2.5 bg-[#0a5cc7] dark:bg-[#0c2d5c] text-white">
          <div className="w-9 h-9 rounded-full bg-white p-1 flex items-center justify-center shrink-0 shadow-xs">
            <img
              src={BRAND_LOGO_SRC}
              alt="AdvocateDiary Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
            AdvocateDiary
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.id !== 'reports' && !selectedCase && destination === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'reports') {
                    setShowPdfReports(true);
                  } else {
                    handleSelectNav(item.id);
                  }
                }}
                className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0a5cc7] text-white font-semibold shadow-xs'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-[#13284a]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#13284a] flex items-center justify-between transition-colors"
          >
            <span>{darkMode ? 'Dark Chamber Theme' : 'Light Daylight Theme'}</span>
            {darkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Vibrant Royal Blue Header Bar (matches attached image) */}
        <header className="sticky top-0 z-30 bg-[#0a5cc7] dark:bg-[#0c2d5c] text-white shadow-sm">
          <div className="h-16 px-4 sm:px-6 flex items-center justify-between gap-3">
            {/* Left: Profile menu button */}
            <button
              type="button"
              onClick={() => setShowProfileSettings(true)}
              className="flex flex-col items-center justify-center min-w-[44px] min-h-[44px] px-2 rounded-xl hover:bg-white/15 transition-colors shrink-0"
              aria-label="Open profile and settings"
            >
              <Menu className="w-5 h-5" />
              <span className="text-[10px] font-medium leading-none mt-0.5">
                Profile
              </span>
            </button>

            {/* Center: Brand mark matching reference screenshot */}
            <button
              type="button"
              onClick={() => handleSelectNav('home')}
              className="flex items-center gap-2.5 sm:gap-3 min-w-0"
            >
              <span className="font-display text-sm sm:text-lg font-bold tracking-wide uppercase whitespace-nowrap">
                Advocate
              </span>
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white p-1 ring-2 ring-white/70 shadow-sm flex items-center justify-center shrink-0">
                <img
                  src={BRAND_LOGO_SRC}
                  alt="Justice Scales Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-display text-sm sm:text-lg font-bold tracking-wide uppercase whitespace-nowrap">
                Diary
              </span>
            </button>

            {/* Right: Notification Bell & desktop Add Case */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleSelectNav('backup')}
                className="relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-white/15 transition-colors"
                aria-label="Alerts and notifications"
                title="Alerts & Evening Reminders"
              >
                <Bell className="w-5 h-5" />
                {tomorrowCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#f47c08] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {tomorrowCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingCase(null);
                  setShowCaseForm(true);
                }}
                className="hidden sm:inline-flex min-h-[38px] px-3.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Add Case
              </button>
            </div>
          </div>

          {/* Vibrant Orange Greeting Strip with Sync Button (matches attached image) */}
          <div className="bg-[#f47c08] dark:bg-[#c86206] px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setIsFirstTimePrompt(false);
                setShowNamePrompt(true);
              }}
              className="text-left text-sm sm:text-base font-semibold text-white truncate hover:underline"
              title="Tap to edit your name"
            >
              {getHeaderGreeting(userName)}
            </button>
            <button
              type="button"
              onClick={() => {
                setEcourtsUpdateTarget(null);
                setShowEcourtsUpdate(true);
              }}
              className="min-h-[34px] px-4 py-1 rounded-full bg-white text-[#d96900] hover:bg-amber-50 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync
            </button>
          </div>
        </header>

        {/* Evening 7:00 PM Reminder Banner if triggered */}
        {eveningAlertBanner && (
          <div className="mx-4 sm:mx-6 mt-4 rounded-xl border border-amber-400/50 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
            <span>{eveningAlertBanner}</span>
            <button
              type="button"
              onClick={() => setEveningAlertBanner(null)}
              className="font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* PDF / eCourts feedback banner */}
        {ecourtsStatusMessage && destination !== 'backup' && (
          <div className="mx-4 sm:mx-6 mt-4 rounded-xl border border-emerald-400/50 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-3 flex items-center justify-between gap-3 text-xs text-emerald-900 dark:text-emerald-200">
            <span>{ecourtsStatusMessage}</span>
            <button
              type="button"
              onClick={() => setEcourtsStatusMessage('')}
              className="font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Viewport Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 pb-24 lg:pb-10">
          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse"
                />
              ))}
            </div>
          ) : selectedCase ? (
            <CaseDetailView
              legalCase={selectedCase}
              hearings={hearings}
              payments={payments}
              expenses={expenses}
              documents={documents}
              onBack={() => setSelectedCaseId(null)}
              onEditCase={(c) => {
                setEditingCase(c);
                setShowCaseForm(true);
              }}
              onDeleteCase={handleDeleteCase}
              onUpdateStatus={handleUpdateStatus}
              onUpdateNotes={handleUpdateNotes}
              onOpenQuickUpdate={(c) => setQuickUpdateTarget(c)}
              onOpenEcourtsUpdate={(c) => {
                setEcourtsUpdateTarget(c);
                setShowEcourtsUpdate(true);
              }}
              onAddPayment={handleAddPayment}
              onDeletePayment={handleDeletePayment}
              onAddExpense={handleAddExpense}
              onDeleteExpense={handleDeleteExpense}
              onAddDocument={handleAddDocument}
              onDeleteDocument={handleDeleteDocument}
            />
          ) : destination === 'home' ? (
            <HomeColorfulMenu
              cases={cases}
              onDownloadTomorrowPdf={() =>
                handleDownloadPdfForDate(getTomorrowIso())
              }
              onDownloadTodayPdf={() => handleDownloadPdfForDate(getTodayIso())}
              onOpenOrders={() => {
                setCasesStageFilter('Judgment/Order');
                setDestination('cases');
              }}
              onOpenCalendar={() => setDestination('calendar')}
              onOpenReports={() => setShowPdfReports(true)}
              onOpenImportAdd={() => setShowImportAddChoice(true)}
              onOpenBackup={() => setDestination('backup')}
              onOpenAlerts={() => setDestination('backup')}
              onOpenSettings={() => setShowProfileSettings(true)}
              onOpenAllCases={() => {
                setCasesStageFilter('ALL');
                setDestination('cases');
              }}
              onOpenCauseList={(tab = 'today') => {
                setCauseListTab(tab);
                setDestination('causelist');
              }}
              onOpenCase={(id) => setSelectedCaseId(id)}
            />
          ) : destination === 'causelist' ? (
            <DashboardCauseList
              cases={cases}
              initialTab={causeListTab}
              onOpenCase={(id) => setSelectedCaseId(id)}
              onQuickUpdate={(c) => setQuickUpdateTarget(c)}
              onAddCase={() => {
                setEditingCase(null);
                setShowCaseForm(true);
              }}
              onNavigateCases={() => {
                setCasesStageFilter('ALL');
                setDestination('cases');
              }}
              onOpenEcourtsUpdate={() => {
                setEcourtsUpdateTarget(null);
                setShowEcourtsUpdate(true);
              }}
              onDownloadPdfForDate={handleDownloadPdfForDate}
            />
          ) : destination === 'cases' || destination === 'calendar' ? (
            <CalendarSearchView
              mode={destination}
              cases={cases}
              initialStageFilter={casesStageFilter}
              onOpenCase={(id) => setSelectedCaseId(id)}
              onAddCase={() => {
                setEditingCase(null);
                setShowCaseForm(true);
              }}
              onOpenEcourtsImport={() => setShowEcourtsImport(true)}
              onOpenEcourtsUpdate={() => {
                setEcourtsUpdateTarget(null);
                setShowEcourtsUpdate(true);
              }}
              onDownloadPdfForDate={handleDownloadPdfForDate}
            />
          ) : destination === 'backup' ? (
            <BackupRemindersView
              cases={cases}
              reminderSettings={reminderSettings}
              onUpdateReminderSettings={handleUpdateReminderSettings}
              onDataReloaded={loadAll}
              onOpenEcourtsImport={() => setShowEcourtsImport(true)}
              onOpenEcourtsUpdate={() => {
                setEcourtsUpdateTarget(null);
                setShowEcourtsUpdate(true);
              }}
              externalStatusMessage={ecourtsStatusMessage}
            />
          ) : (
            <AndroidCodeView />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (6 items matching attached screenshot) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white dark:bg-[#0c1b33] border-t border-slate-200 dark:border-slate-800 grid grid-cols-6 items-center shadow-[0_-4px_16px_rgba(15,23,42,0.06)]">
        {[
          {
            id: 'home' as const,
            label: 'Home',
            icon: Home,
            active: !selectedCase && destination === 'home',
            onClick: () => handleSelectNav('home'),
          },
          {
            id: 'calendar' as const,
            label: 'Calendar',
            icon: CalendarDays,
            active: !selectedCase && destination === 'calendar',
            onClick: () => handleSelectNav('calendar'),
          },
          {
            id: 'causelist' as const,
            label: 'Cause List',
            icon: Gavel,
            active: !selectedCase && destination === 'causelist',
            onClick: () => {
              setCauseListTab('today');
              handleSelectNav('causelist');
            },
          },
          {
            id: 'cases' as const,
            label: 'My Cases',
            icon: Briefcase,
            active: !selectedCase && destination === 'cases',
            onClick: () => handleSelectNav('cases'),
          },
          {
            id: 'reports' as const,
            label: 'Reports',
            icon: FileText,
            active: showPdfReports,
            onClick: () => setShowPdfReports(true),
          },
          {
            id: 'more' as const,
            label: 'More',
            icon: MoreHorizontal,
            active:
              showProfileSettings ||
              (!selectedCase &&
                (destination === 'backup' || destination === 'android')),
            onClick: () => setShowProfileSettings(true),
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`relative h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                item.active
                  ? 'text-[#0a5cc7] dark:text-sky-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-tight whitespace-nowrap">
                {item.label}
              </span>
              {item.active && (
                <span className="w-8 h-0.5 rounded-full bg-[#0a5cc7] dark:bg-sky-400 mt-0.5" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      {showCaseForm && (
        <AddEditCaseModal
          existingCase={editingCase}
          onClose={() => {
            setShowCaseForm(false);
            setEditingCase(null);
          }}
          onSave={handleSaveCase}
        />
      )}

      {quickUpdateTarget && (
        <QuickUpdateModal
          legalCase={quickUpdateTarget}
          onClose={() => setQuickUpdateTarget(null)}
          onSave={handleQuickUpdateSave}
        />
      )}

      {showEcourtsImport && (
        <EcourtsImportModal
          existingCases={cases}
          onClose={() => setShowEcourtsImport(false)}
          onImported={async (summary) => {
            await loadAll();
            setEcourtsStatusMessage(summary);
          }}
        />
      )}

      {showEcourtsUpdate && (
        <EcourtsUpdateModal
          existingCases={cases}
          initialCase={ecourtsUpdateTarget}
          onClose={() => {
            setShowEcourtsUpdate(false);
            setEcourtsUpdateTarget(null);
          }}
          onUpdated={async (summary) => {
            await loadAll();
            setEcourtsStatusMessage(summary);
          }}
        />
      )}

      {showPdfReports && (
        <PdfReportsModal
          cases={cases}
          hearings={hearings}
          advocateName={userName}
          onClose={() => setShowPdfReports(false)}
          onDownloaded={(msg) => setEcourtsStatusMessage(msg)}
        />
      )}

      {showImportAddChoice && (
        <ImportAddChoiceModal
          onClose={() => setShowImportAddChoice(false)}
          onAddCase={() => {
            setEditingCase(null);
            setShowCaseForm(true);
          }}
          onImportEcourts={() => setShowEcourtsImport(true)}
          onUpdateEcourts={() => {
            setEcourtsUpdateTarget(null);
            setShowEcourtsUpdate(true);
          }}
        />
      )}

      {showProfileSettings && (
        <ProfileSettingsModal
          userName={userName}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onEditName={() => {
            setIsFirstTimePrompt(false);
            setShowNamePrompt(true);
          }}
          onOpenBackup={() => handleSelectNav('backup')}
          onOpenAndroidCode={() => handleSelectNav('android')}
          onClose={() => setShowProfileSettings(false)}
        />
      )}

      {showNamePrompt && (
        <NamePromptModal
          initialName={userName}
          isFirstTime={isFirstTimePrompt}
          onSave={handleSaveName}
          onCancel={() => {
            setShowNamePrompt(false);
            setIsFirstTimePrompt(false);
          }}
        />
      )}

      <OfflineIndicator />

      {showSplash && (
        <SplashScreen
          greeting={getSplashGreeting(userName)}
          durationMs={3000}
          onFinish={handleSplashFinish}
        />
      )}
    </div>
  );
}
