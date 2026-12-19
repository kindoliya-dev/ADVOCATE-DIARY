import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  FileUp,
  RefreshCw,
  X,
} from 'lucide-react';
import { importEcourtsRecords, saveCaseRecord, saveHearingRecord } from '../db/advocateDb';
import { HearingEntry, LegalCase } from '../types/legal';
import { formatDateShort, getTodayIso } from '../utils/dateUtils';
import {
  diffCaseUpdate,
  EcourtsFieldChange,
  parseEcourtsBackupContent,
  ParsedEcourtsResult,
} from '../utils/ecourtsParser';

interface EcourtsUpdateModalProps {
  existingCases: LegalCase[];
  initialCase?: LegalCase | null;
  onClose: () => void;
  onUpdated: (summaryText: string) => Promise<void>;
}

interface MatchedDiff {
  incoming: LegalCase;
  existing: LegalCase;
  changes: EcourtsFieldChange[];
}

export const EcourtsUpdateModal: React.FC<EcourtsUpdateModalProps> = ({
  existingCases,
  initialCase = null,
  onClose,
  onUpdated,
}) => {
  const [tab, setTab] = useState<'backup' | 'portal'>(
    initialCase ? 'portal' : 'backup'
  );

  // Tab 1: Sync from fresh eCourts backup (.txt/.json/.csv)
  const [fileName, setFileName] = useState('');
  const [parsedBackup, setParsedBackup] = useState<ParsedEcourtsResult | null>(
    null
  );
  const [includeNewCases, setIncludeNewCases] = useState(true);
  const [selectedUpdateIds, setSelectedUpdateIds] = useState<Set<string>>(
    new Set()
  );
  const [applying, setApplying] = useState(false);

  // Tab 2: Single case official portal lookup + paste status update
  const [targetCaseId, setTargetCaseId] = useState<string>(
    initialCase?.id ?? existingCases.find((c) => c.cnrNumber.trim())?.id ?? ''
  );
  const [copiedCnr, setCopiedCnr] = useState(false);
  const [pastedStatus, setPastedStatus] = useState('');
  const [portalParseError, setPortalParseError] = useState('');
  const [portalParsed, setPortalParsed] = useState<ParsedEcourtsResult | null>(
    null
  );

  const existingByCnr = useMemo(() => {
    const map = new Map<string, LegalCase>();
    for (const c of existingCases) {
      if (c.cnrNumber.trim()) {
        map.set(c.cnrNumber.trim().toUpperCase(), c);
      }
    }
    return map;
  }, [existingCases]);

  const existingByNoYearCourt = useMemo(() => {
    const map = new Map<string, LegalCase>();
    for (const c of existingCases) {
      if (c.caseNumber.trim() && c.caseYear.trim()) {
        map.set(
          `${c.caseNumber.trim().toLowerCase()}::${c.caseYear.trim()}::${c.courtName.trim().toLowerCase()}`,
          c
        );
      }
    }
    return map;
  }, [existingCases]);

  const findExistingMatch = (incoming: LegalCase): LegalCase | undefined => {
    const cnr = incoming.cnrNumber.trim().toUpperCase();
    if (cnr) return existingByCnr.get(cnr);
    const key = `${incoming.caseNumber.trim().toLowerCase()}::${incoming.caseYear.trim()}::${incoming.courtName.trim().toLowerCase()}`;
    return existingByNoYearCourt.get(key);
  };

  const backupComparison = useMemo(() => {
    if (!parsedBackup) {
      return { changed: [] as MatchedDiff[], unchangedCount: 0, newCases: [] as LegalCase[] };
    }
    const changed: MatchedDiff[] = [];
    const newCases: LegalCase[] = [];
    let unchangedCount = 0;

    for (const incoming of parsedBackup.cases) {
      const existing = findExistingMatch(incoming);
      if (!existing) {
        newCases.push(incoming);
      } else {
        const changes = diffCaseUpdate(existing, incoming);
        if (changes.length > 0) {
          changed.push({ incoming, existing, changes });
        } else {
          unchangedCount++;
        }
      }
    }
    return { changed, unchangedCount, newCases };
  }, [parsedBackup, existingByCnr, existingByNoYearCourt]);

  const handleBackupFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = parseEcourtsBackupContent(text, file.name);
    setFileName(file.name);
    setParsedBackup(result);

    // Pre-select all changed cases
    const initialSelected = new Set<string>();
    for (const incoming of result.cases) {
      const existing = findExistingMatch(incoming);
      if (existing && diffCaseUpdate(existing, incoming).length > 0) {
        initialSelected.add(incoming.id);
      }
    }
    setSelectedUpdateIds(initialSelected);
    e.target.value = '';
  };

  const toggleUpdateId = (id: string) => {
    setSelectedUpdateIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleApplyBackupUpdates = async () => {
    if (!parsedBackup) return;
    const toUpdate = backupComparison.changed
      .filter((m) => selectedUpdateIds.has(m.incoming.id))
      .map((m) => m.incoming);
    const toAdd = includeNewCases ? backupComparison.newCases : [];
    const combined = [...toUpdate, ...toAdd];
    if (combined.length === 0) return;

    setApplying(true);
    try {
      const chosenIds = new Set(combined.map((c) => c.id));
      const chosenHearings = parsedBackup.hearings.filter((h) =>
        chosenIds.has(h.caseId)
      );
      const stats = await importEcourtsRecords(
        combined,
        chosenHearings,
        'update'
      );
      await onUpdated(
        `Updated from eCourts backup: ${stats.updated} case(s) updated, ${stats.added} new case(s) added.`
      );
      onClose();
    } finally {
      setApplying(false);
    }
  };

  // Single-case portal lookup helpers
  const targetCase = existingCases.find((c) => c.id === targetCaseId) ?? null;

  const handleCopyCnr = async () => {
    if (!targetCase?.cnrNumber) return;
    try {
      await navigator.clipboard.writeText(targetCase.cnrNumber.trim());
      setCopiedCnr(true);
      setTimeout(() => setCopiedCnr(false), 2000);
    } catch {
      // Clipboard may be blocked in restricted iframes
      setCopiedCnr(false);
    }
  };

  const handleParsePortalText = () => {
    setPortalParseError('');
    if (!pastedStatus.trim()) {
      setPortalParseError('Paste the case details copied from eCourts first.');
      return;
    }
    const result = parseEcourtsBackupContent(pastedStatus, 'ecourts_portal.txt');
    if (result.cases.length === 0) {
      setPortalParseError(
        result.warnings[0] ||
          'Could not detect case fields. Copy the Case Details / Status block from the eCourts page and paste it here.'
      );
      setPortalParsed(null);
      return;
    }
    setPortalParsed(result);
  };

  const portalCandidate = portalParsed?.cases[0] ?? null;
  const portalChanges = useMemo(() => {
    if (!targetCase || !portalCandidate) return [] as EcourtsFieldChange[];
    return diffCaseUpdate(targetCase, portalCandidate);
  }, [targetCase, portalCandidate]);

  const handleApplyPortalUpdate = async () => {
    if (!targetCase || !portalCandidate) return;
    setApplying(true);
    try {
      const updatedCase: LegalCase = {
        ...targetCase,
        courtName: portalCandidate.courtName || targetCase.courtName,
        courtroomNumber:
          portalCandidate.courtroomNumber || targetCase.courtroomNumber,
        applicableActs:
          portalCandidate.applicableActs || targetCase.applicableActs,
        caseStage: portalCandidate.caseStage || targetCase.caseStage,
        nextHearingDate:
          portalCandidate.nextHearingDate || targetCase.nextHearingDate,
        status: portalCandidate.status || targetCase.status,
        notesStrategy:
          portalCandidate.notesStrategy &&
          !targetCase.notesStrategy.includes(portalCandidate.notesStrategy)
            ? [targetCase.notesStrategy, portalCandidate.notesStrategy]
                .filter(Boolean)
                .join('\n')
            : targetCase.notesStrategy,
        updatedAt: new Date().toISOString(),
      };

      await saveCaseRecord(updatedCase);

      const newHearings = portalParsed?.hearings ?? [];
      if (newHearings.length > 0) {
        for (const hr of newHearings) {
          await saveHearingRecord({
            ...hr,
            id: `ec-upd-${Date.now()}-${hr.hearingDate}`,
            caseId: targetCase.id,
          });
        }
      } else if (
        portalCandidate.nextHearingDate &&
        portalCandidate.nextHearingDate !== targetCase.nextHearingDate
      ) {
        const entry: HearingEntry = {
          id: `ec-upd-${Date.now()}`,
          caseId: targetCase.id,
          hearingDate: getTodayIso(),
          stageAtHearing: portalCandidate.caseStage,
          proceedingSummary: `Updated from eCourts status (next date: ${formatDateShort(portalCandidate.nextHearingDate)}).`,
          judgeRemark: '',
          nextDateAssigned: portalCandidate.nextHearingDate,
          createdAt: new Date().toISOString(),
        };
        await saveHearingRecord(entry);
      }

      await onUpdated(
        `Updated "${targetCase.caseTitle}" from eCourts status details.`
      );
      onClose();
    } finally {
      setApplying(false);
    }
  };

  const selectedCount =
    backupComparison.changed.filter((m) => selectedUpdateIds.has(m.incoming.id))
      .length + (includeNewCases ? backupComparison.newCases.length : 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ecourts-update-title"
    >
      <div className="w-full sm:max-w-3xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0c1b33] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
              <RefreshCw className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="ecourts-update-title"
                className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white truncate"
              >
                Update from eCourts
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Refresh hearing dates, stages, and dispositions without overwriting notes or fees
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close update dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6 space-y-5">
          {/* Honest server access note */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#07101f] p-3.5 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p>
              India&apos;s official eCourts server (
              <span className="font-mono">services.ecourts.gov.in</span>) does not provide a free public API for silent background sync and requires a live CAPTCHA verification. Update all cases at once via a fresh eCourts app backup, or look up and paste a single case directly from the portal below.
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#07101f] border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setTab('backup')}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'backup'
                  ? 'bg-white dark:bg-[#13284a] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Bulk Sync Backup (.txt / .json)
            </button>
            <button
              type="button"
              onClick={() => setTab('portal')}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'portal'
                  ? 'bg-white dark:bg-[#13284a] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Single Case Portal Lookup
            </button>
          </div>

          {tab === 'backup' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <label className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer hover:bg-[#13284a] dark:hover:bg-amber-400 transition-colors">
                  <FileUp className="w-4 h-4" />
                  {fileName
                    ? `Loaded: ${fileName}`
                    : 'Choose Fresh eCourts Backup (.txt, .json)'}
                  <input
                    type="file"
                    accept=".txt,.json,.csv,application/json,text/plain,text/csv"
                    onChange={handleBackupFileChange}
                    className="sr-only"
                  />
                </label>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Export from eCourts Services app → My Cases → Export
                </span>
              </div>

              {parsedBackup?.warnings.map((w, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-800 dark:text-rose-300"
                >
                  {w}
                </div>
              ))}

              {parsedBackup && parsedBackup.cases.length > 0 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div>
                      <strong className="text-slate-900 dark:text-white">
                        {backupComparison.changed.length} updated
                      </strong>{' '}
                      · {backupComparison.newCases.length} new ·{' '}
                      {backupComparison.unchangedCount} unchanged
                    </div>
                    {backupComparison.newCases.length > 0 && (
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeNewCases}
                          onChange={(e) => setIncludeNewCases(e.target.checked)}
                          className="accent-amber-600"
                        />
                        Also add {backupComparison.newCases.length} new case
                        {backupComparison.newCases.length === 1 ? '' : 's'}
                      </label>
                    )}
                  </div>

                  {backupComparison.changed.length === 0 ? (
                    <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/20 p-4 text-xs text-emerald-800 dark:text-emerald-300">
                      All {backupComparison.unchangedCount} matched cases are already up to date with this eCourts backup.
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
                      {backupComparison.changed.map(({ incoming, existing, changes }) => (
                        <label
                          key={incoming.id}
                          className="flex items-start gap-3 p-3.5 hover:bg-slate-50 dark:hover:bg-[#13284a]/40 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={selectedUpdateIds.has(incoming.id)}
                            onChange={() => toggleUpdateId(incoming.id)}
                            className="mt-1 w-4 h-4 accent-amber-600"
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                              {existing.caseTitle}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                              {existing.cnrNumber || `${existing.caseNumber}/${existing.caseYear}`}
                            </div>
                            <div className="space-y-0.5 pt-0.5">
                              {changes.map((ch) => (
                                <div
                                  key={ch.field}
                                  className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-1.5"
                                >
                                  <span className="font-medium text-slate-700 dark:text-slate-200">
                                    {ch.field}:
                                  </span>
                                  <span className="line-through text-slate-400 dark:text-slate-500">
                                    {ch.field.includes('Date') ? formatDateShort(ch.before) : ch.before}
                                  </span>
                                  <ArrowRight className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                                  <span className="font-semibold text-amber-700 dark:text-amber-300">
                                    {ch.field.includes('Date') ? formatDateShort(ch.after) : ch.after}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Case selector */}
              <div className="space-y-1.5">
                <label
                  htmlFor="ecourts-target-case"
                  className="text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Select case to check on eCourts
                </label>
                <select
                  id="ecourts-target-case"
                  value={targetCaseId}
                  onChange={(e) => {
                    setTargetCaseId(e.target.value);
                    setPortalParsed(null);
                    setPortalParseError('');
                  }}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="">Choose a case...</option>
                  {existingCases.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.caseTitle} {c.cnrNumber ? `(${c.cnrNumber})` : `(${c.caseNumber}/${c.caseYear})`}
                    </option>
                  ))}
                </select>
              </div>

              {targetCase && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#07101f] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        CNR Number
                      </div>
                      <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                        {targetCase.cnrNumber || 'Not saved — add a 16-char CNR in Edit Brief'}
                      </div>
                    </div>
                    {targetCase.cnrNumber && (
                      <button
                        type="button"
                        onClick={handleCopyCnr}
                        className="min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0c1b33] text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
                      >
                        {copiedCnr ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            Copied CNR
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copy CNR
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <a
                      href="https://services.ecourts.gov.in/ecourtindia_v6/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#13284a] dark:hover:bg-amber-400 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open District eCourts Portal
                    </a>
                    <a
                      href="https://hcservices.ecourts.gov.in/hcservices/main.php"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open High Court Portal
                    </a>
                  </div>
                </div>
              )}

              {/* Paste updated case status */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Paste copied Case Status text from eCourts
                  </label>
                  <button
                    type="button"
                    onClick={handleParsePortalText}
                    disabled={!pastedStatus.trim()}
                    className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline disabled:opacity-40"
                  >
                    Preview Changes
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={pastedStatus}
                  onChange={(e) => setPastedStatus(e.target.value)}
                  placeholder={`After solving CAPTCHA on eCourts, copy the case status details and paste here (e.g.\nNext Hearing Date: 15-01-2027\nCase Stage: Arguments\nCase Status: Pending)`}
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07101f] text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {portalParseError && (
                <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-800 dark:text-rose-300">
                  {portalParseError}
                </div>
              )}

              {portalCandidate && targetCase && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#07101f] p-4 space-y-2">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    Detected Changes for {targetCase.caseTitle}
                  </div>
                  {portalChanges.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      No changed fields detected compared with your saved record.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {portalChanges.map((ch) => (
                        <div
                          key={ch.field}
                          className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-1.5"
                        >
                          <span className="font-medium text-slate-700 dark:text-slate-200">
                            {ch.field}:
                          </span>
                          <span className="line-through text-slate-400 dark:text-slate-500">
                            {ch.field.includes('Date') ? formatDateShort(ch.before) : ch.before}
                          </span>
                          <ArrowRight className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                          <span className="font-semibold text-amber-700 dark:text-amber-300">
                            {ch.field.includes('Date') ? formatDateShort(ch.after) : ch.after}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-800 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          {tab === 'backup' ? (
            <button
              type="button"
              disabled={!parsedBackup || selectedCount === 0 || applying}
              onClick={handleApplyBackupUpdates}
              className="min-h-[44px] px-5 py-2 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-40 hover:bg-[#13284a] dark:hover:bg-amber-400 transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              {applying
                ? 'Updating...'
                : `Apply ${selectedCount} Update${selectedCount === 1 ? '' : 's'}`}
            </button>
          ) : (
            <button
              type="button"
              disabled={
                !targetCase ||
                !portalCandidate ||
                applying
              }
              onClick={handleApplyPortalUpdate}
              className="min-h-[44px] px-5 py-2 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-40 hover:bg-[#13284a] dark:hover:bg-amber-400 transition-colors whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              {applying ? 'Saving...' : 'Apply Case Update'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
