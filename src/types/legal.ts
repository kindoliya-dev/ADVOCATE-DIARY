export type CaseType =
  | 'Criminal'
  | 'Civil'
  | 'NI Act Sec 138'
  | 'Family'
  | 'Consumer'
  | 'Writ'
  | 'Arbitration'
  | 'Labour';

export type CaseStage =
  | 'Admission'
  | 'Notice'
  | 'Pleadings'
  | 'Framing of Charges'
  | 'Evidence'
  | 'Cross-Examination'
  | 'Arguments'
  | 'Judgment/Order';

export type CaseStatus = 'Active' | 'Disposed' | 'Stayed' | 'Dismissed';

export type PaymentMode = 'UPI' | 'Cash' | 'NEFT / Bank Transfer' | 'Cheque';

export type DocumentCategory =
  | 'Vakalatnama'
  | 'FIR / Charge Sheet'
  | 'Legal Notice'
  | 'Court Order'
  | 'Medical Report'
  | 'Evidence / Other';

export interface LegalCase {
  id: string;
  caseTitle: string;
  caseNumber: string;
  caseYear: string;
  cnrNumber: string;
  courtName: string;
  courtroomNumber: string;
  caseType: CaseType;
  applicableActs: string;
  caseStage: CaseStage;
  clientName: string;
  clientPhone: string;
  opposingParty: string;
  opposingCounsel: string;
  filingDate: string; // YYYY-MM-DD
  nextHearingDate: string; // YYYY-MM-DD
  status: CaseStatus;
  totalAgreedFee: number;
  notesStrategy: string;
  createdAt: string;
  updatedAt: string;
}

export interface HearingEntry {
  id: string;
  caseId: string;
  hearingDate: string; // YYYY-MM-DD
  stageAtHearing: CaseStage;
  proceedingSummary: string;
  judgeRemark: string;
  nextDateAssigned: string; // YYYY-MM-DD or ''
  createdAt: string;
}

export interface FeePayment {
  id: string;
  caseId: string;
  amount: number;
  paymentDate: string; // YYYY-MM-DD
  mode: PaymentMode;
  referenceNote: string;
  createdAt: string;
}

export interface CaseExpense {
  id: string;
  caseId: string;
  title: string;
  amount: number;
  expenseDate: string; // YYYY-MM-DD
  createdAt: string;
}

export interface CaseDocumentMeta {
  id: string;
  caseId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  category: DocumentCategory;
  uploadedAt: string;
}

export interface CaseDocumentRecord extends CaseDocumentMeta {
  dataUrl: string;
}

export interface ReminderSettings {
  enabled: boolean;
  reminderTime: string; // HH:mm e.g. "19:00"
  lastNotifiedDate: string; // YYYY-MM-DD
}

export interface AdvocateBackupPayload {
  schemaVersion: number;
  appName: string;
  exportedAt: string;
  cases: LegalCase[];
  hearings: HearingEntry[];
  feePayments: FeePayment[];
  expenses: CaseExpense[];
  documents: CaseDocumentRecord[];
  reminderSettings: ReminderSettings;
}
