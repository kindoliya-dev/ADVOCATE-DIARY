import React, { useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  Download,
  Edit3,
  Eye,
  FileText,
  IndianRupee,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CaseDocumentRecord,
  CaseExpense,
  CaseStatus,
  DocumentCategory,
  FeePayment,
  HearingEntry,
  LegalCase,
  PaymentMode,
} from '../types/legal';
import {
  cleanPhoneForWhatsApp,
  formatCurrencyINR,
  formatDateShort,
  formatFileSize,
  getTodayIso,
} from '../utils/dateUtils';

const DOC_CATEGORIES: DocumentCategory[] = [
  'Vakalatnama',
  'FIR / Charge Sheet',
  'Legal Notice',
  'Court Order',
  'Medical Report',
  'Evidence / Other',
];

const PAYMENT_MODES: PaymentMode[] = [
  'UPI',
  'NEFT / Bank Transfer',
  'Cash',
  'Cheque',
];

interface CaseDetailViewProps {
  legalCase: LegalCase;
  hearings: HearingEntry[];
  payments: FeePayment[];
  expenses: CaseExpense[];
  documents: CaseDocumentRecord[];
  onBack: () => void;
  onEditCase: (legalCase: LegalCase) => void;
  onDeleteCase: (caseId: string) => void;
  onUpdateStatus: (legalCase: LegalCase, status: CaseStatus) => void;
  onUpdateNotes: (legalCase: LegalCase, notes: string) => void;
  onOpenQuickUpdate: (legalCase: LegalCase) => void;
  onOpenEcourtsUpdate: (legalCase: LegalCase) => void;
  onAddPayment: (payment: FeePayment) => void;
  onDeletePayment: (id: string) => void;
  onAddExpense: (expense: CaseExpense) => void;
  onDeleteExpense: (id: string) => void;
  onAddDocument: (doc: CaseDocumentRecord) => void;
  onDeleteDocument: (id: string) => void;
}

export const CaseDetailView: React.FC<CaseDetailViewProps> = ({
  legalCase,
  hearings,
  payments,
  expenses,
  documents,
  onBack,
  onEditCase,
  onDeleteCase,
  onUpdateStatus,
  onUpdateNotes,
  onOpenQuickUpdate,
  onOpenEcourtsUpdate,
  onAddPayment,
  onDeletePayment,
  onAddExpense,
  onDeleteExpense,
  onAddDocument,
  onDeleteDocument,
}) => {
  const [activeTab, setActiveTab] = useState<
    'timeline' | 'documents' | 'fees' | 'brief'
  >('timeline');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Notes editing
  const [notesDraft, setNotesDraft] = useState(legalCase.notesStrategy);
  const [notesSavedToast, setNotesSavedToast] = useState(false);

  // Payment form
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(getTodayIso());
  const [payMode, setPayMode] = useState<PaymentMode>('UPI');
  const [payNote, setPayNote] = useState('');

  // Expense form
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(getTodayIso());

  // Document upload
  const [docCategory, setDocCategory] = useState<DocumentCategory>('Court Order');
  const [previewDoc, setPreviewDoc] = useState<CaseDocumentRecord | null>(null);
  const [uploadError, setUploadError] = useState('');

  const caseHearings = [...hearings]
    .filter((h) => h.caseId === legalCase.id)
    .sort((a, b) => b.hearingDate.localeCompare(a.hearingDate));

  const casePayments = [...payments]
    .filter((p) => p.caseId === legalCase.id)
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));

  const caseExpenses = [...expenses]
    .filter((e) => e.caseId === legalCase.id)
    .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate));

  const caseDocs = [...documents]
    .filter((d) => d.caseId === legalCase.id)
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));

  const totalReceived = casePayments.reduce((acc, p) => acc + p.amount, 0);
  const totalExpenses = caseExpenses.reduce((acc, e) => acc + e.amount, 0);
  const balanceDue = Math.max(0, legalCase.totalAgreedFee - totalReceived);
  const waNumber = cleanPhoneForWhatsApp(legalCase.clientPhone);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      setUploadError('Please choose a file under 15 MB for offline storage.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      onAddDocument({
        id: `doc-${Date.now()}`,
        caseId: legalCase.id,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        fileSize: file.size,
        category: docCategory,
        uploadedAt: new Date().toISOString(),
        dataUrl,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(payAmount);
    if (!amt || amt <= 0) return;
    onAddPayment({
      id: `pay-${Date.now()}`,
      caseId: legalCase.id,
      amount: amt,
      paymentDate: payDate,
      mode: payMode,
      referenceNote: payNote.trim() || 'Fee Installment',
      createdAt: new Date().toISOString(),
    });
    setPayAmount('');
    setPayNote('');
  };

  const handleExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!expTitle.trim() || !amt || amt <= 0) return;
    onAddExpense({
      id: `exp-${Date.now()}`,
      caseId: legalCase.id,
      title: expTitle.trim(),
      amount: amt,
      expenseDate: expDate,
      createdAt: new Date().toISOString(),
    });
    setExpTitle('');
    setExpAmount('');
  };

  const handleSaveNotes = () => {
    onUpdateNotes(legalCase, notesDraft);
    setNotesSavedToast(true);
    setTimeout(() => setNotesSavedToast(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3 py-2 -ml-3 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 inline-flex items-center gap-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to List
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenQuickUpdate(legalCase)}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <CalendarClock className="w-4 h-4" />
            Update Next Date &amp; Order
          </button>

          <button
            type="button"
            onClick={() => onOpenEcourtsUpdate(legalCase)}
            className="min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0c1b33] text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            Update from eCourts
          </button>

          <button
            type="button"
            onClick={() => onEditCase(legalCase)}
            className="min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Edit3 className="w-4 h-4" />
            Edit Brief
          </button>

          {confirmDelete ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onDeleteCase(legalCase.id)}
                className="min-h-[44px] px-3.5 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition-colors whitespace-nowrap"
              >
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 inline-flex items-center justify-center transition-colors"
              title="Delete Case"
              aria-label="Delete Case"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Case Header Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                {legalCase.caseNumber}/{legalCase.caseYear}
              </span>
              <span aria-hidden="true">·</span>
              <span>{legalCase.caseType}</span>
              {legalCase.cnrNumber && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">CNR: {legalCase.cnrNumber}</span>
                </>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {legalCase.caseTitle}
            </h1>

            <p className="text-sm text-slate-700 dark:text-slate-300">
              {legalCase.courtName}
              {legalCase.courtroomNumber ? ` · ${legalCase.courtroomNumber}` : ''}
            </p>

            {legalCase.applicableActs && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Acts &amp; Sections: {legalCase.applicableActs}
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <label
                htmlFor="case-status-select"
                className="text-xs text-slate-500 dark:text-slate-400"
              >
                Status:
              </label>
              <select
                id="case-status-select"
                value={legalCase.status}
                onChange={(e) =>
                  onUpdateStatus(legalCase, e.target.value as CaseStatus)
                }
                className="h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07101f] text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="Active">Active</option>
                <option value="Disposed">Disposed</option>
                <option value="Stayed">Stayed</option>
                <option value="Dismissed">Dismissed</option>
              </select>
            </div>

            <div className="text-xs sm:text-right">
              <div className="text-slate-500 dark:text-slate-400">
                Next Hearing Date
              </div>
              <div className="text-base font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400">
                {formatDateShort(legalCase.nextHearingDate)}
              </div>
              <div className="text-slate-600 dark:text-slate-300">
                Stage: {legalCase.caseStage}
              </div>
            </div>
          </div>
        </div>

        {/* Client Quick Contact Row */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              <strong className="font-semibold text-slate-900 dark:text-white">
                Client:
              </strong>{' '}
              {legalCase.clientName}
            </span>
            {legalCase.clientPhone && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {legalCase.clientPhone}
                </span>
              </>
            )}
            {legalCase.opposingCounsel && (
              <>
                <span aria-hidden="true">·</span>
                <span>Opposing Counsel: {legalCase.opposingCounsel}</span>
              </>
            )}
          </div>

          {legalCase.clientPhone && (
            <div className="flex items-center gap-2">
              <a
                href={`tel:${legalCase.clientPhone}`}
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                Call Client
              </a>
              <a
                href={`https://wa.me/${waNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 inline-flex items-center gap-1.5 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                WhatsApp
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/75 dark:bg-[#0c1b33] border border-slate-200 dark:border-slate-800 overflow-x-auto">
        {(
          [
            { id: 'timeline', label: `Hearing Timeline (${caseHearings.length})` },
            { id: 'documents', label: `Documents (${caseDocs.length})` },
            { id: 'fees', label: 'Fees & Expenses' },
            { id: 'brief', label: 'Brief & Strategy' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[40px] px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? 'bg-white dark:bg-[#13284a] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Hearing History Timeline */}
      {activeTab === 'timeline' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Chronological Proceeding Log
              </h2>
              <button
                type="button"
                onClick={() => onOpenQuickUpdate(legalCase)}
                className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#13284a] dark:hover:bg-amber-400 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Log Hearing Entry
              </button>
            </div>

            {caseHearings.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-8 text-center">
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  No past hearing proceedings logged yet
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Use &ldquo;Update Next Date &amp; Order&rdquo; after a court appearance to permanently record proceedings and judge remarks.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {caseHearings.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                          {formatDateShort(entry.hearingDate)}
                        </span>
                        <span aria-hidden="true" className="text-slate-400">
                          ·
                        </span>
                        <span className="font-medium text-amber-700 dark:text-amber-400">
                          {entry.stageAtHearing}
                        </span>
                      </div>
                      {entry.nextDateAssigned && (
                        <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                          Next: {formatDateShort(entry.nextDateAssigned)}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {entry.proceedingSummary}
                    </p>
                    {entry.judgeRemark && (
                      <div className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                        <strong className="font-semibold text-slate-800 dark:text-slate-100">
                          Judge&apos;s Remark / Order:
                        </strong>{' '}
                        {entry.judgeRemark}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Strategy Quick Box */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-5 h-fit space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Advocate&apos;s Notes &amp; Strategy
            </h3>
            <textarea
              rows={8}
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              placeholder="Write argument points, cross-examination questions, or citations..."
              className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-emerald-600 dark:text-emerald-400">
                {notesSavedToast ? 'Saved offline' : ''}
              </span>
              <button
                type="button"
                onClick={handleSaveNotes}
                className="min-h-[40px] px-4 py-1.5 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#13284a] dark:hover:bg-amber-400 transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                Save Notes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Documents & Attachments */}
      {activeTab === 'documents' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
              Attach Case Documents (Offline Storage)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Upload Vakalatnama, FIR, legal notices, medical reports, or court orders (PDF or Image). Files are saved inside your local browser database.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <select
                value={docCategory}
                onChange={(e) =>
                  setDocCategory(e.target.value as DocumentCategory)
                }
                className="h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {DOC_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <label className="min-h-[44px] px-5 py-2 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-[#13284a] dark:hover:bg-amber-400 transition-colors">
                <Upload className="w-4 h-4" />
                Choose PDF or Photo
                <input
                  type="file"
                  accept="application/pdf,image/*"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            </div>
            {uploadError && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-2">
                {uploadError}
              </p>
            )}
          </div>

          {caseDocs.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-8 text-center">
              <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                No documents attached to this brief
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Attach PDFs or photos above so they stay available offline inside the courtroom.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {caseDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-amber-700 dark:text-amber-400">
                      {doc.category}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {doc.fileName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      {formatFileSize(doc.fileSize)} ·{' '}
                      {formatDateShort(doc.uploadedAt.slice(0, 10))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="Preview Document"
                      aria-label="Preview Document"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <a
                      href={doc.dataUrl}
                      download={doc.fileName}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="Download Document"
                      aria-label="Download Document"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onDeleteDocument(doc.id)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                      title="Remove Document"
                      aria-label="Remove Document"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Fees & Expenses Tracker */}
      {activeTab === 'fees' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Total Agreed Fee
              </div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                {formatCurrencyINR(legalCase.totalAgreedFee)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Fees Received
              </div>
              <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
                {formatCurrencyINR(totalReceived)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Court / Misc Expenses
              </div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-700 dark:text-slate-300 mt-1">
                {formatCurrencyINR(totalExpenses)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Remaining Balance Due
              </div>
              <div className="text-xl font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400 mt-1">
                {formatCurrencyINR(balanceDue)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Installments Received */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-5 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Fee Installments Received
              </h3>
              <form
                onSubmit={handlePaymentSubmit}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4 border-b border-slate-100 dark:border-slate-800"
              >
                <input
                  type="number"
                  required
                  min={1}
                  placeholder="Amount (₹)"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07101f] text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
                <input
                  type="date"
                  required
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07101f] text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
                <select
                  value={payMode}
                  onChange={(e) => setPayMode(e.target.value as PaymentMode)}
                  className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100"
                >
                  {PAYMENT_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Note (e.g., Bail Stage)"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 min-h-[42px] px-4 py-2 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#13284a] dark:hover:bg-amber-400 transition-colors"
                >
                  <IndianRupee className="w-3.5 h-3.5" />
                  Record Fee Installment
                </button>
              </form>

              {casePayments.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No fee installments recorded yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {casePayments.map((p) => (
                    <div
                      key={p.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                          {formatCurrencyINR(p.amount)}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {formatDateShort(p.paymentDate)} · {p.mode} ·{' '}
                          {p.referenceNote}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeletePayment(p.id)}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                        aria-label="Delete payment"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Court Fee / Misc Expenses */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-5 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Court Fee &amp; Misc Expenses
              </h3>
              <form
                onSubmit={handleExpenseSubmit}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4 border-b border-slate-100 dark:border-slate-800"
              >
                <input
                  type="text"
                  required
                  placeholder="Expense (e.g., Certified Copy)"
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  className="sm:col-span-2 h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100"
                />
                <input
                  type="number"
                  required
                  min={1}
                  placeholder="Amount (₹)"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07101f] text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
                <input
                  type="date"
                  required
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#07101f] text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 min-h-[42px] px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Expense Entry
                </button>
              </form>

              {caseExpenses.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No court fee or misc expenses logged.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {caseExpenses.map((ex) => (
                    <div
                      key={ex.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                          {ex.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatDateShort(ex.expenseDate)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-semibold font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {formatCurrencyINR(ex.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteExpense(ex.id)}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                          aria-label="Delete expense"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Full Brief & Parties */}
      {activeTab === 'brief' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-6 grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Filing Date
            </div>
            <div className="font-mono tabular-nums font-medium text-slate-900 dark:text-white mt-0.5">
              {formatDateShort(legalCase.filingDate)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Next Hearing Date
            </div>
            <div className="font-mono tabular-nums font-medium text-amber-700 dark:text-amber-400 mt-0.5">
              {formatDateShort(legalCase.nextHearingDate)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Opposing Party
            </div>
            <div className="font-medium text-slate-900 dark:text-white mt-0.5">
              {legalCase.opposingParty || 'Not specified'}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Opposing Counsel
            </div>
            <div className="font-medium text-slate-900 dark:text-white mt-0.5">
              {legalCase.opposingCounsel || 'Not specified'}
            </div>
          </div>
          <div className="sm:col-span-2">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Applicable Acts &amp; Sections
            </div>
            <div className="font-medium text-slate-900 dark:text-white mt-0.5">
              {legalCase.applicableActs || 'None recorded'}
            </div>
          </div>
          <div className="sm:col-span-2">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Strategy Notes
            </div>
            <div className="text-slate-700 dark:text-slate-200 whitespace-pre-wrap mt-1">
              {legalCase.notesStrategy || 'No strategy notes saved.'}
            </div>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#0c1b33] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <div className="min-w-0 pr-4">
                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {previewDoc.fileName}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {previewDoc.category} · {formatFileSize(previewDoc.fileSize)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-4 bg-slate-100 dark:bg-[#07101f] flex items-center justify-center min-h-[320px]">
              {previewDoc.mimeType.startsWith('image/') ? (
                <img
                  src={previewDoc.dataUrl}
                  alt={previewDoc.fileName}
                  className="max-w-full max-h-[70vh] rounded-lg object-contain"
                />
              ) : previewDoc.mimeType === 'application/pdf' ? (
                <iframe
                  src={previewDoc.dataUrl}
                  title={previewDoc.fileName}
                  className="w-full h-[70vh] rounded-lg border border-slate-200 dark:border-slate-800 bg-white"
                />
              ) : (
                <div className="text-center space-y-3">
                  <FileText className="w-10 h-10 text-slate-400 mx-auto" />
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Preview unavailable for this format. Download to open locally.
                  </p>
                  <a
                    href={previewDoc.dataUrl}
                    download={previewDoc.fileName}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] text-xs font-semibold"
                  >
                    <Download className="w-4 h-4" />
                    Download File
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
