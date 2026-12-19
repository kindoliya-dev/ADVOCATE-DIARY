import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  FileUp,
  Scale,
  X,
} from 'lucide-react';
import { importEcourtsRecords } from '../db/advocateDb';
import { LegalCase } from '../types/legal';
import { formatDateShort } from '../utils/dateUtils';
import {
  generateSampleEcourtsBackupText,
  parseEcourtsBackupContent,
  ParsedEcourtsResult,
} from '../utils/ecourtsParser';

interface EcourtsImportModalProps {
  existingCases: LegalCase[];
  onClose: () => void;
  onImported: (summaryText: string) => Promise<void>;
}

export const EcourtsImportModal: React.FC<EcourtsImportModalProps> = ({
  existingCases,
  onClose,
  onImported,
}) => {
  const [rawInput, setRawInput] = useState('');
  const [fileName, setFileName] = useState('');
  const [parsed, setParsed] = useState<ParsedEcourtsResult | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [duplicateStrategy, setDuplicateStrategy] = useState<'skip' | 'update'>(
    'skip'
  );
  const [importing, setImporting] = useState(false);

  const existingCnrs = useMemo(() => {
    const set = new Set<string>();
    for (const c of existingCases) {
      if (c.cnrNumber.trim()) set.add(c.cnrNumber.trim().toUpperCase());
    }
    return set;
  }, [existingCases]);

  const existingCaseKeys = useMemo(() => {
    const set = new Set<string>();
    for (const c of existingCases) {
      if (c.caseNumber.trim() && c.caseYear.trim()) {
        set.add(
          `${c.caseNumber.trim().toLowerCase()}::${c.caseYear.trim()}::${c.courtName.trim().toLowerCase()}`
        );
      }
    }
    return set;
  }, [existingCases]);

  const isDuplicate = (c: LegalCase) => {
    const cnr = c.cnrNumber.trim().toUpperCase();
    if (cnr !== '') return existingCnrs.has(cnr);
    const key = `${c.caseNumber.trim().toLowerCase()}::${c.caseYear.trim()}::${c.courtName.trim().toLowerCase()}`;
    return existingCaseKeys.has(key);
  };

  const runParse = (text: string, name = '') => {
    const result = parseEcourtsBackupContent(text, name);
    setParsed(result);
    setSelectedIds(new Set(result.cases.map((c) => c.id)));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setFileName(file.name);
    setRawInput(text);
    runParse(text, file.name);
    e.target.value = '';
  };

  const handleDownloadSample = () => {
    const sample = generateSampleEcourtsBackupText();
    const blob = new Blob([sample], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'eCourts_MyCases_Backup_Sample.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleConfirmImport = async () => {
    if (!parsed) return;
    const chosenCases = parsed.cases.filter((c) => selectedIds.has(c.id));
    if (chosenCases.length === 0) return;

    setImporting(true);
    try {
      const chosenIds = new Set(chosenCases.map((c) => c.id));
      const chosenHearings = parsed.hearings.filter((h) =>
        chosenIds.has(h.caseId)
      );
      const stats = await importEcourtsRecords(
        chosenCases,
        chosenHearings,
        duplicateStrategy
      );
      await onImported(
        `eCourts import complete: ${stats.added} added, ${stats.updated} updated, ${stats.skipped} skipped.`
      );
      onClose();
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ecourts-import-title"
    >
      <div className="w-full sm:max-w-3xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0c1b33] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Scale className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="ecourts-import-title"
                className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white truncate"
              >
                Import from eCourts App Backup
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Supports eCourts My Cases (.txt / .json), CSV exports, or copied CNR case summaries
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close eCourts import"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6 space-y-5">
          {/* Upload + Sample row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer hover:bg-[#13284a] dark:hover:bg-amber-400 transition-colors">
              <FileUp className="w-4 h-4" />
              {fileName ? `Loaded: ${fileName}` : 'Upload eCourts Backup (.txt, .json, .csv)'}
              <input
                type="file"
                accept=".txt,.json,.csv,application/json,text/plain,text/csv"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              onClick={handleDownloadSample}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download Sample eCourts File
            </button>
          </div>

          {/* Paste fallback */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Or paste eCourts backup JSON / Case Status text
              </label>
              {rawInput.trim() && (
                <button
                  type="button"
                  onClick={() => runParse(rawInput, fileName)}
                  className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline"
                >
                  Parse Pasted Content
                </button>
              )}
            </div>
            <textarea
              rows={4}
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder={`Paste eCourts JSON backup or copied text (e.g.\nCNR Number : DLCT020145922025\nCase Type : CS\nNext Hearing Date : 25-12-2026\nPetitioner : ...)`}
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07101f] text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            {rawInput.trim() && !parsed && (
              <button
                type="button"
                onClick={() => runParse(rawInput, fileName)}
                className="min-h-[40px] px-4 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300 text-xs font-semibold"
              >
                Preview Parsed Cases
              </button>
            )}
          </div>

          {/* Warnings */}
          {parsed?.warnings.map((w, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-3.5 text-xs text-rose-800 dark:text-rose-300 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{w}</span>
            </div>
          ))}

          {/* Parsed Preview List */}
          {parsed && parsed.cases.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="space-y-1">
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    <strong className="font-semibold text-slate-900 dark:text-white">
                      {parsed.cases.length} cases detected
                    </strong>{' '}
                    ({parsed.cases.filter((c) => c.status === 'Active' || c.status === 'Stayed').length} active,{' '}
                    {parsed.cases.filter((c) => c.status === 'Disposed' || c.status === 'Dismissed').length} disposed) ·{' '}
                    {parsed.detectedFormat} · {parsed.hearings.length} hearing history entries
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setSelectedIds(new Set(parsed.cases.map((c) => c.id)))}
                      className="font-medium text-amber-700 dark:text-amber-400 hover:underline"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIds(
                          new Set(
                            parsed.cases
                              .filter((c) => c.status === 'Active' || c.status === 'Stayed')
                              .map((c) => c.id)
                          )
                        )
                      }
                      className="font-medium text-slate-700 dark:text-slate-300 hover:underline"
                    >
                      Active Only
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIds(new Set())}
                      className="font-medium text-slate-500 dark:text-slate-400 hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="ecourtsDupStrategy"
                      checked={duplicateStrategy === 'skip'}
                      onChange={() => setDuplicateStrategy('skip')}
                    />
                    Skip existing CNRs
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="ecourtsDupStrategy"
                      checked={duplicateStrategy === 'update'}
                      onChange={() => setDuplicateStrategy('update')}
                    />
                    Update existing
                  </label>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
                {parsed.cases.map((c) => {
                  const dup = isDuplicate(c);
                  const checked = selectedIds.has(c.id);
                  return (
                    <label
                      key={c.id}
                      className="flex items-start gap-3 p-3.5 hover:bg-slate-50 dark:hover:bg-[#13284a]/40 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelect(c.id)}
                        className="mt-1 w-4 h-4 accent-amber-600"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                            {c.caseNumber}/{c.caseYear}
                          </span>
                          {c.cnrNumber && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{c.cnrNumber}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              dup
                                ? 'text-amber-700 dark:text-amber-400 font-semibold'
                                : 'text-emerald-700 dark:text-emerald-400 font-semibold'
                            }
                          >
                            {dup ? 'Existing Match' : 'New Case'}
                          </span>
                          {c.status !== 'Active' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-slate-600 dark:text-slate-300">
                                {c.status}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                          {c.caseTitle}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                          {c.courtName} · Stage: {c.caseStage} · {c.status === 'Active' || c.status === 'Stayed' ? 'Next' : 'Decided'}:{' '}
                          <span className="font-mono tabular-nums">
                            {formatDateShort(c.nextHearingDate)}
                          </span>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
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
          <button
            type="button"
            disabled={!parsed || selectedIds.size === 0 || importing}
            onClick={handleConfirmImport}
            className="min-h-[44px] px-5 py-2 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-40 hover:bg-[#13284a] dark:hover:bg-amber-400 transition-colors whitespace-nowrap"
          >
            <Check className="w-4 h-4" />
            {importing
              ? 'Importing...'
              : `Import ${selectedIds.size} Selected Case${selectedIds.size === 1 ? '' : 's'}`}
          </button>
        </div>
      </div>
    </div>
  );
};
