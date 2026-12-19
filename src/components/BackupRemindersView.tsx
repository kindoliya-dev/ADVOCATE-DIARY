import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileUp,
  RefreshCw,
  RotateCcw,
  Upload,
} from 'lucide-react';
import {
  AdvocateBackupPayload,
  LegalCase,
  ReminderSettings,
} from '../types/legal';
import {
  exportFullBackupJson,
  resetToSampleData,
  restoreFullBackupJson,
} from '../db/advocateDb';
import { formatDateShort, getTomorrowIso } from '../utils/dateUtils';

interface BackupRemindersViewProps {
  cases: LegalCase[];
  reminderSettings: ReminderSettings;
  onUpdateReminderSettings: (settings: ReminderSettings) => void;
  onDataReloaded: () => Promise<void>;
  onOpenEcourtsImport: () => void;
  onOpenEcourtsUpdate: () => void;
  externalStatusMessage?: string;
}

export const BackupRemindersView: React.FC<BackupRemindersViewProps> = ({
  cases,
  reminderSettings,
  onUpdateReminderSettings,
  onDataReloaded,
  onOpenEcourtsImport,
  onOpenEcourtsUpdate,
  externalStatusMessage,
}) => {
  const [statusMessage, setStatusMessage] = useState('');
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [previewDigest, setPreviewDigest] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const tomorrowIso = getTomorrowIso();
  const tomorrowCases = cases.filter(
    (c) => c.status === 'Active' && c.nextHearingDate === tomorrowIso
  );

  const handleExportJson = async () => {
    const payload = await exportFullBackupJson();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AdvocateDiary_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage(
      `Exported ${payload.cases.length} cases, ${payload.hearings.length} hearing entries, and ${payload.documents.length} documents to JSON.`
    );
  };

  const handleExportCsv = () => {
    const headers = [
      'Case Title',
      'Case Number',
      'Year',
      'CNR Number',
      'Court Name',
      'Courtroom',
      'Type',
      'Applicable Acts',
      'Stage',
      'Client Name',
      'Client Phone',
      'Opposing Party',
      'Filing Date',
      'Next Hearing Date',
      'Status',
      'Agreed Fee (INR)',
    ];
    const escapeCsv = (val: string | number) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = cases.map((c) =>
      [
        c.caseTitle,
        c.caseNumber,
        c.caseYear,
        c.cnrNumber,
        c.courtName,
        c.courtroomNumber,
        c.caseType,
        c.applicableActs,
        c.caseStage,
        c.clientName,
        c.clientPhone,
        c.opposingParty,
        c.filingDate,
        c.nextHearingDate,
        c.status,
        c.totalAgreedFee,
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csvContent = [headers.map(escapeCsv).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AdvocateDiary_Cases_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage(`Exported ${cases.length} cases to CSV spreadsheet.`);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AdvocateBackupPayload;
      if (!Array.isArray(parsed.cases)) {
        setStatusMessage('Invalid backup file: missing cases array.');
        return;
      }
      await restoreFullBackupJson(parsed, restoreMode);
      await onDataReloaded();
      setStatusMessage(
        `Restored ${parsed.cases.length} cases (${restoreMode} mode) from ${file.name}.`
      );
    } catch {
      setStatusMessage('Failed to parse JSON backup file.');
    }
    e.target.value = '';
  };

  const handleTestReminder = async () => {
    const title = `Tomorrow's Cause List (${tomorrowCases.length} Hearings · ${formatDateShort(tomorrowIso)})`;
    const body =
      tomorrowCases.length === 0
        ? 'No active hearings scheduled for tomorrow.'
        : tomorrowCases
            .map(
              (c) =>
                `${c.caseTitle} (${c.caseNumber}/${c.caseYear}) — ${c.courtName}`
            )
            .join('\n');

    setPreviewDigest(`${title}\n\n${body}`);

    if ('Notification' in window) {
      let permission = Notification.permission;
      if (permission === 'default') {
        permission = await Notification.requestPermission();
      }
      if (permission === 'granted') {
        new Notification(title, { body });
      }
    }
  };

  const handleResetSamples = async () => {
    await resetToSampleData();
    await onDataReloaded();
    setConfirmReset(false);
    setStatusMessage('Sample legal cases restored.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Backup, Restore &amp; Evening Reminders
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          All case briefs, hearing timelines, documents, and fee ledgers live offline on your device
        </p>
      </div>

      {(statusMessage || externalStatusMessage) && (
        <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage || externalStatusMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Backup & Restore Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Database Backup &amp; Export
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Save a complete JSON snapshot (for full restore to local storage or Google Drive) or export a CSV spreadsheet of all cases.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExportJson}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] text-xs font-semibold inline-flex items-center gap-2 hover:bg-[#13284a] dark:hover:bg-amber-400 transition-colors"
            >
              <Download className="w-4 h-4" />
              Export Full JSON Backup
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export Case Register CSV
            </button>
          </div>

          <hr className="border-slate-100 dark:border-slate-800" />

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Restore from JSON Backup
            </h3>
            <div className="flex items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="restoreMode"
                  checked={restoreMode === 'merge'}
                  onChange={() => setRestoreMode('merge')}
                />
                Merge with existing cases
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="restoreMode"
                  checked={restoreMode === 'replace'}
                  onChange={() => setRestoreMode('replace')}
                />
                Replace entire database
              </label>
            </div>

            <label className="min-h-[44px] px-4 py-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 hover:border-amber-500 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors">
              <Upload className="w-4 h-4" />
              Choose .json Backup File to Restore
              <input
                type="file"
                accept="application/json,.json"
                onChange={handleImportJson}
                className="sr-only"
              />
            </label>
          </div>

          <hr className="border-slate-100 dark:border-slate-800" />

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Import Cases from eCourts App Backup
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Import your &ldquo;My Cases&rdquo; backup (.txt, .json, or .csv) exported from the eCourts Services app or paste copied CNR case details with automatic duplicate checking.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onOpenEcourtsUpdate}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] hover:bg-[#13284a] dark:hover:bg-amber-400 text-xs font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Update from eCourts
              </button>
              <button
                type="button"
                onClick={onOpenEcourtsImport}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-xs font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <FileUp className="w-4 h-4" />
                Import from eCourts App Backup
              </button>
            </div>
          </div>
        </div>

        {/* Automated Evening Reminder Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Daily 7:00 PM Cause List Reminder
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Alerts you each evening with a summary of tomorrow&apos;s scheduled hearings (implemented via Android WorkManager in the Kotlin codebase and Web Notifications here).
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-[#07101f] border border-slate-200 dark:border-slate-800">
            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-900 dark:text-white cursor-pointer">
              <input
                type="checkbox"
                checked={reminderSettings.enabled}
                onChange={(e) =>
                  onUpdateReminderSettings({
                    ...reminderSettings,
                    enabled: e.target.checked,
                  })
                }
                className="w-4 h-4 accent-amber-600"
              />
              Enable Evening Reminder
            </label>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Alert Time:
              </span>
              <input
                type="time"
                value={reminderSettings.reminderTime}
                onChange={(e) =>
                  onUpdateReminderSettings({
                    ...reminderSettings,
                    reminderTime: e.target.value,
                  })
                }
                className="h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0c1b33] text-xs font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleTestReminder}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-xs font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Bell className="w-4 h-4" />
              Preview Tomorrow&apos;s 7:00 PM Alert ({tomorrowCases.length})
            </button>

            {confirmReset ? (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetSamples}
                  className="min-h-[44px] px-3.5 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Sample Briefs
              </button>
            )}
          </div>

          {previewDigest && (
            <div className="rounded-xl border border-amber-400/40 bg-amber-50/60 dark:bg-amber-950/20 p-4 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-line font-sans leading-relaxed">
              {previewDigest}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
