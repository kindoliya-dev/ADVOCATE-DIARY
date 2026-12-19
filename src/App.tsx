import React, { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  CalendarDays,
  Code2,
  DatabaseBackup,
  Gavel,
  Moon,
  Plus,
  Scale,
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

type NavDestination = 'dashboard' | 'cases' | 'calendar' | 'backup' | 'android';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('advocate_diary_theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  const [destination, setDestination] = useState<NavDestination>('dashboard');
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

  const navItems: Array<{
    id: NavDestination;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'dashboard',
      label: 'Daily Cause List',
      shortLabel: 'Cause List',
      icon: Gavel,
    },
    {
      id: 'cases',
      label: 'All Cases & Search',
      shortLabel: 'Cases',
      icon: Briefcase,
    },
    {
      id: 'calendar',
      label: 'Hearing Calendar',
      shortLabel: 'Calendar',
      icon: CalendarDays,
    },
    {
      id: 'backup',
      label: 'Backup & Reminders',
      shortLabel: 'Backup',
      icon: DatabaseBackup,
    },
    {
      id: 'android',
      label: 'Android Kotlin Code',
      shortLabel: 'Kotlin',
      icon: Code2,
    },
  ];

  const handleSelectNav = (dest: NavDestination) => {
    setSelectedCaseId(null);
    setDestination(dest);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#07101f] text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33]">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-amber-400 dark:text-[#07101f] flex items-center justify-center shrink-0">
            <Scale className="w-4 h-4" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            AdvocateDiary
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = !selectedCase && destination === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0c1b33] text-white dark:bg-amber-500 dark:text-[#07101f] font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#13284a]'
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
        {/* Top Bar (Desktop & Mobile) */}
        <header className="sticky top-0 z-30 h-14 sm:h-16 px-4 sm:px-6 bg-white/90 dark:bg-[#0c1b33]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="lg:hidden w-7 h-7 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-amber-400 dark:text-[#07101f] flex items-center justify-center shrink-0">
              <Scale className="w-3.5 h-3.5" />
            </div>
            <span className="lg:hidden font-display text-base font-bold text-slate-900 dark:text-white whitespace-nowrap shrink-0">
              AdvocateDiary
            </span>
            <span className="hidden lg:inline text-sm font-medium text-slate-500 dark:text-slate-400 truncate">
              {selectedCase
                ? `Cases / ${selectedCase.caseTitle}`
                : navItems.find((i) => i.id === destination)?.label}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="lg:hidden">
              <PWAInstallButton compact />
            </div>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle dark mode"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingCase(null);
                setShowCaseForm(true);
              }}
              className="hidden sm:inline-flex min-h-[40px] px-4 py-2 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] text-xs font-semibold items-center gap-1.5 hover:bg-[#13284a] dark:hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add New Case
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

        {/* eCourts update feedback banner */}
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
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-10">
          {loading ? (
            <div className="space-y-4">
              <div className="h-8 w-48 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse"
                  />
                ))}
              </div>
              <div className="h-36 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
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
          ) : destination === 'dashboard' ? (
            <DashboardCauseList
              cases={cases}
              onOpenCase={(id) => setSelectedCaseId(id)}
              onQuickUpdate={(c) => setQuickUpdateTarget(c)}
              onAddCase={() => {
                setEditingCase(null);
                setShowCaseForm(true);
              }}
              onNavigateCases={() => setDestination('cases')}
              onOpenEcourtsUpdate={() => {
                setEcourtsUpdateTarget(null);
                setShowEcourtsUpdate(true);
              }}
            />
          ) : destination === 'cases' || destination === 'calendar' ? (
            <CalendarSearchView
              mode={destination}
              cases={cases}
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

      {/* Mobile Floating Action Button (FAB) */}
      {!selectedCase && (
        <button
          type="button"
          onClick={() => {
            setEditingCase(null);
            setShowCaseForm(true);
          }}
          className="sm:hidden fixed right-4 bottom-20 z-30 w-14 h-14 rounded-2xl bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] shadow-lg flex items-center justify-center active:scale-95 transition-transform"
          aria-label="Add New Case"
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#0c1b33]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = !selectedCase && destination === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNav(item.id)}
              className={`h-full flex flex-col items-center justify-center gap-1 transition-colors ${
                active
                  ? 'text-amber-700 dark:text-amber-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] tracking-tight whitespace-nowrap">
                {item.shortLabel}
              </span>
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

      <OfflineIndicator />
    </div>
  );
}
