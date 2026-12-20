import React from 'react';
import { FileUp, Plus, RefreshCw, X } from 'lucide-react';

interface ImportAddChoiceModalProps {
  onClose: () => void;
  onAddCase: () => void;
  onImportEcourts: () => void;
  onUpdateEcourts: () => void;
}

export const ImportAddChoiceModal: React.FC<ImportAddChoiceModalProps> = ({
  onClose,
  onAddCase,
  onImportEcourts,
  onUpdateEcourts,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-add-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0c1b33] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="bg-[#0a5cc7] px-5 py-4 text-white flex items-center justify-between">
          <h2 id="import-add-title" className="font-display text-base font-bold">
            Import / Add Cases
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg hover:bg-white/15 flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onAddCase();
            }}
            className="w-full p-4 rounded-xl bg-[#ffefd1] hover:bg-[#fce3b5] dark:bg-amber-950/55 dark:hover:bg-amber-900/55 border border-amber-200 dark:border-amber-800 flex items-center gap-3.5 text-left transition-colors"
          >
            <Plus className="w-6 h-6 text-[#b45309] dark:text-amber-400 shrink-0" />
            <div>
              <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Add New Case Manually
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Enter case number, parties, court, and hearing date
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onImportEcourts();
            }}
            className="w-full p-4 rounded-xl bg-[#dbeeff] hover:bg-[#cde4fc] dark:bg-sky-950/60 dark:hover:bg-sky-900/60 border border-sky-200 dark:border-sky-800 flex items-center gap-3.5 text-left transition-colors"
          >
            <FileUp className="w-6 h-6 text-[#0284c7] dark:text-sky-400 shrink-0" />
            <div>
              <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Import eCourts App Backup
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Upload .txt, .json, or .csv from eCourts Services app
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onUpdateEcourts();
            }}
            className="w-full p-4 rounded-xl bg-[#d8f6e3] hover:bg-[#c5efd5] dark:bg-emerald-950/55 dark:hover:bg-emerald-900/55 border border-emerald-200 dark:border-emerald-800 flex items-center gap-3.5 text-left transition-colors"
          >
            <RefreshCw className="w-6 h-6 text-[#15803d] dark:text-emerald-400 shrink-0" />
            <div>
              <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Update from eCourts Server
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Sync dates and stages from backup or portal copy-paste
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
