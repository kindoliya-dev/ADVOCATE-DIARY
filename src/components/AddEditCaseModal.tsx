import React, { useState } from 'react';
import { MessageSquare, Phone, Save, X } from 'lucide-react';
import { CaseStage, CaseStatus, CaseType, LegalCase } from '../types/legal';
import { addDaysIso, cleanPhoneForWhatsApp, getTodayIso } from '../utils/dateUtils';

const CASE_TYPES: CaseType[] = [
  'Criminal',
  'Civil',
  'NI Act Sec 138',
  'Family',
  'Consumer',
  'Writ',
  'Arbitration',
  'Labour',
];

const CASE_STAGES: CaseStage[] = [
  'Admission',
  'Notice',
  'Pleadings',
  'Framing of Charges',
  'Evidence',
  'Cross-Examination',
  'Arguments',
  'Judgment/Order',
];

const CASE_STATUSES: CaseStatus[] = ['Active', 'Disposed', 'Stayed', 'Dismissed'];

interface AddEditCaseModalProps {
  existingCase?: LegalCase | null;
  onClose: () => void;
  onSave: (legalCase: LegalCase) => void;
}

export const AddEditCaseModal: React.FC<AddEditCaseModalProps> = ({
  existingCase,
  onClose,
  onSave,
}) => {
  const today = getTodayIso();
  const [caseTitle, setCaseTitle] = useState(existingCase?.caseTitle ?? '');
  const [caseNumber, setCaseNumber] = useState(existingCase?.caseNumber ?? '');
  const [caseYear, setCaseYear] = useState(
    existingCase?.caseYear ?? String(new Date().getFullYear())
  );
  const [cnrNumber, setCnrNumber] = useState(existingCase?.cnrNumber ?? '');
  const [courtName, setCourtName] = useState(
    existingCase?.courtName ?? 'District & Sessions Court'
  );
  const [courtroomNumber, setCourtroomNumber] = useState(
    existingCase?.courtroomNumber ?? ''
  );
  const [caseType, setCaseType] = useState<CaseType>(
    existingCase?.caseType ?? 'Criminal'
  );
  const [applicableActs, setApplicableActs] = useState(
    existingCase?.applicableActs ?? ''
  );
  const [caseStage, setCaseStage] = useState<CaseStage>(
    existingCase?.caseStage ?? 'Admission'
  );
  const [status, setStatus] = useState<CaseStatus>(
    existingCase?.status ?? 'Active'
  );
  const [clientName, setClientName] = useState(existingCase?.clientName ?? '');
  const [clientPhone, setClientPhone] = useState(existingCase?.clientPhone ?? '');
  const [opposingParty, setOpposingParty] = useState(
    existingCase?.opposingParty ?? ''
  );
  const [opposingCounsel, setOpposingCounsel] = useState(
    existingCase?.opposingCounsel ?? ''
  );
  const [filingDate, setFilingDate] = useState(
    existingCase?.filingDate ?? today
  );
  const [nextHearingDate, setNextHearingDate] = useState(
    existingCase?.nextHearingDate ?? addDaysIso(today, 7)
  );
  const [totalAgreedFee, setTotalAgreedFee] = useState(
    String(existingCase?.totalAgreedFee ?? 0)
  );
  const [notesStrategy, setNotesStrategy] = useState(
    existingCase?.notesStrategy ?? ''
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nowIso = new Date().toISOString();
    const record: LegalCase = {
      id: existingCase?.id ?? `case-${Date.now()}`,
      caseTitle: caseTitle.trim(),
      caseNumber: caseNumber.trim(),
      caseYear: caseYear.trim(),
      cnrNumber: cnrNumber.trim().toUpperCase(),
      courtName: courtName.trim(),
      courtroomNumber: courtroomNumber.trim(),
      caseType,
      applicableActs: applicableActs.trim(),
      caseStage,
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      opposingParty: opposingParty.trim(),
      opposingCounsel: opposingCounsel.trim(),
      filingDate,
      nextHearingDate,
      status,
      totalAgreedFee: Math.max(0, Number(totalAgreedFee) || 0),
      notesStrategy: notesStrategy.trim(),
      createdAt: existingCase?.createdAt ?? nowIso,
      updatedAt: nowIso,
    };
    onSave(record);
  };

  const whatsappNumber = cleanPhoneForWhatsApp(clientPhone);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-form-title"
    >
      <div className="w-full sm:max-w-3xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0c1b33] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div>
            <h2
              id="case-form-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              {existingCase ? 'Edit Legal Brief' : 'Register New Case'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Saved permanently offline on device storage
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close form"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
          {/* Case Identification */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-amber-700 dark:text-amber-400 tracking-wide">
              Case Identification &amp; Court Details
            </h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Case Title *
              </label>
              <input
                type="text"
                required
                value={caseTitle}
                onChange={(e) => setCaseTitle(e.target.value)}
                placeholder="e.g., State vs. Ramesh Kumar"
                className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Case Number *
                </label>
                <input
                  type="text"
                  required
                  value={caseNumber}
                  onChange={(e) => setCaseNumber(e.target.value)}
                  placeholder="e.g., CR/418"
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Year *
                </label>
                <input
                  type="text"
                  required
                  value={caseYear}
                  onChange={(e) => setCaseYear(e.target.value)}
                  placeholder="2026"
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  CNR Number
                </label>
                <input
                  type="text"
                  value={cnrNumber}
                  onChange={(e) => setCnrNumber(e.target.value)}
                  placeholder="DLCT020145922025"
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm font-mono uppercase text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Court Name *
                </label>
                <input
                  type="text"
                  required
                  value={courtName}
                  onChange={(e) => setCourtName(e.target.value)}
                  placeholder="e.g., District & Sessions Court, Tis Hazari"
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Courtroom / Bench Number
                </label>
                <input
                  type="text"
                  value={courtroomNumber}
                  onChange={(e) => setCourtroomNumber(e.target.value)}
                  placeholder="e.g., Courtroom 14 (ASJ-03)"
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Case Type / Category
                </label>
                <select
                  value={caseType}
                  onChange={(e) => setCaseType(e.target.value as CaseType)}
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {CASE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Current Stage
                </label>
                <select
                  value={caseStage}
                  onChange={(e) => setCaseStage(e.target.value as CaseStage)}
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {CASE_STAGES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Case Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as CaseStatus)}
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {CASE_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Applicable Acts &amp; Sections
              </label>
              <input
                type="text"
                value={applicableActs}
                onChange={(e) => setApplicableActs(e.target.value)}
                placeholder="e.g., BNS Sec 318(4) / IPC 420 · BNSS Sec 173"
                className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Client & Opposing Party */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-amber-700 dark:text-amber-400 tracking-wide">
              Client &amp; Opposing Counsel
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Client Name *
                </label>
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Full name of client"
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Client Phone Number
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="+91 98112 45890"
                    className="flex-1 h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  {clientPhone.trim() && (
                    <>
                      <a
                        href={`tel:${clientPhone.trim()}`}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="Call Client"
                        aria-label="Call Client"
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                      <a
                        href={`https://wa.me/${whatsappNumber}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
                        title="Message on WhatsApp"
                        aria-label="Message on WhatsApp"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </a>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Opposing Party
                </label>
                <input
                  type="text"
                  value={opposingParty}
                  onChange={(e) => setOpposingParty(e.target.value)}
                  placeholder="Respondent / Accused / Defendant"
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Opposing Counsel Name
                </label>
                <input
                  type="text"
                  value={opposingCounsel}
                  onChange={(e) => setOpposingCounsel(e.target.value)}
                  placeholder="Adv. / APP / Standing Counsel"
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>
          </div>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Dates, Fee & Strategy */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-amber-700 dark:text-amber-400 tracking-wide">
              Schedule, Fee &amp; Strategy
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Filing Date
                </label>
                <input
                  type="date"
                  value={filingDate}
                  onChange={(e) => setFilingDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Next Hearing Date *
                </label>
                <input
                  type="date"
                  required
                  value={nextHearingDate}
                  onChange={(e) => setNextHearingDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Total Agreed Fee (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={totalAgreedFee}
                  onChange={(e) => setTotalAgreedFee(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Notes &amp; Litigation Strategy
              </label>
              <textarea
                rows={3}
                value={notesStrategy}
                onChange={(e) => setNotesStrategy(e.target.value)}
                placeholder="Key citations, witness contradictions, interim relief strategy, or documents to carry..."
                className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07101f] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-sm font-medium rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 text-sm font-semibold rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] hover:bg-[#13284a] dark:hover:bg-amber-400 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              {existingCase ? 'Save Changes' : 'Save Case Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
