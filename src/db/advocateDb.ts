import {
  AdvocateBackupPayload,
  CaseDocumentRecord,
  CaseExpense,
  FeePayment,
  HearingEntry,
  LegalCase,
  ReminderSettings,
} from '../types/legal';
import { addDaysIso, getTodayIso } from '../utils/dateUtils';

const DB_NAME = 'AdvocateDiaryDB';
const DB_VERSION = 1;

const STORES = {
  CASES: 'cases',
  HEARINGS: 'hearings',
  PAYMENTS: 'feePayments',
  EXPENSES: 'expenses',
  DOCUMENTS: 'documents',
  SETTINGS: 'settings',
} as const;

const SEED_FLAG_KEY = 'advocate_diary_seeded_v1';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORES.CASES)) {
        db.createObjectStore(STORES.CASES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.HEARINGS)) {
        const store = db.createObjectStore(STORES.HEARINGS, { keyPath: 'id' });
        store.createIndex('caseId', 'caseId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.PAYMENTS)) {
        const store = db.createObjectStore(STORES.PAYMENTS, { keyPath: 'id' });
        store.createIndex('caseId', 'caseId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.EXPENSES)) {
        const store = db.createObjectStore(STORES.EXPENSES, { keyPath: 'id' });
        store.createIndex('caseId', 'caseId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.DOCUMENTS)) {
        const store = db.createObjectStore(STORES.DOCUMENTS, { keyPath: 'id' });
        store.createIndex('caseId', 'caseId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

async function putInStore<T>(storeName: string, item: T): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteFromStore(storeName: string, id: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteByCaseId(storeName: string, caseId: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const index = store.index('caseId');
    const req = index.getAllKeys(caseId);
    req.onsuccess = () => {
      for (const key of req.result) {
        store.delete(key);
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function createSeedData(): {
  cases: LegalCase[];
  hearings: HearingEntry[];
  feePayments: FeePayment[];
  expenses: CaseExpense[];
} {
  const today = getTodayIso();
  const tomorrow = addDaysIso(today, 1);
  const inThreeDays = addDaysIso(today, 3);
  const inSevenDays = addDaysIso(today, 7);
  const lastMonth = addDaysIso(today, -28);
  const twoWeeksAgo = addDaysIso(today, -14);
  const nowIso = new Date().toISOString();

  const cases: LegalCase[] = [
    {
      id: 'case-1',
      caseTitle: 'State vs. Ramesh Kumar',
      caseNumber: 'CR/418',
      caseYear: '2025',
      cnrNumber: 'DLCT020145922025',
      courtName: 'District & Sessions Court, Tis Hazari',
      courtroomNumber: 'Courtroom 14 (ASJ-03)',
      caseType: 'Criminal',
      applicableActs: 'BNS Sec 318(4), Sec 336(3) · BNSS Sec 173',
      caseStage: 'Cross-Examination',
      clientName: 'Ramesh Kumar',
      clientPhone: '+91 98112 45890',
      opposingParty: 'State (NCT of Delhi)',
      opposingCounsel: 'APP Rajeshwar Sharma',
      filingDate: addDaysIso(today, -190),
      nextHearingDate: today,
      status: 'Active',
      totalAgreedFee: 65000,
      notesStrategy:
        'PW-2 Investigating Officer cross-examination today. Highlight discrepancy in seizure memo timing (18:40 vs. GD entry 17:15) and absence of independent panch witnesses.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'case-2',
      caseTitle: 'M/s Apex Traders vs. Vikram Enterprises',
      caseNumber: 'CC NI/1192',
      caseYear: '2025',
      cnrNumber: 'DLND030082142025',
      courtName: 'Patiala House Courts (NI Act Digital)',
      courtroomNumber: 'Courtroom 07 (JMFC)',
      caseType: 'NI Act Sec 138',
      applicableActs: 'Negotiable Instruments Act Sec 138 & 141',
      caseStage: 'Judgment/Order',
      clientName: 'Suresh Agarwal (Apex Traders)',
      clientPhone: '+91 98710 33214',
      opposingParty: 'Vikram Enterprises & Ors.',
      opposingCounsel: 'Adv. Meenakshi Iyer',
      filingDate: addDaysIso(today, -260),
      nextHearingDate: today,
      status: 'Active',
      totalAgreedFee: 45000,
      notesStrategy:
        'Written arguments & Sec 143A interim compensation compliance already filed. Matter listed for pronouncement of final judgment at 2:00 PM.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'case-3',
      caseTitle: 'Anil Deshmukh vs. Municipal Corporation',
      caseNumber: 'W.P.(C)/2841',
      caseYear: '2026',
      cnrNumber: 'DLHC010034912026',
      courtName: 'High Court of Delhi',
      courtroomNumber: 'Court 22 (Single Bench)',
      caseType: 'Writ',
      applicableActs: 'Constitution of India Art. 226 · DMC Act Sec 343',
      caseStage: 'Arguments',
      clientName: 'Anil Deshmukh',
      clientPhone: '+91 99104 78221',
      opposingParty: 'Municipal Corporation & Chief Engineer',
      opposingCounsel: 'Standing Counsel V. K. Tandon',
      filingDate: addDaysIso(today, -75),
      nextHearingDate: tomorrow,
      status: 'Active',
      totalAgreedFee: 110000,
      notesStrategy:
        'Interim stay on demolition order granted on first hearing. Rejoinder affidavit filed; rely on 2019 sanctioned building plan and natural justice notice defects.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'case-4',
      caseTitle: 'Meera Sharma vs. Horizon Builders Pvt. Ltd.',
      caseNumber: 'CC/164',
      caseYear: '2025',
      cnrNumber: 'DLCD010019282025',
      courtName: 'DCDRC Central District',
      courtroomNumber: 'Bench Hall 02',
      caseType: 'Consumer',
      applicableActs: 'Consumer Protection Act, 2019 Sec 35',
      caseStage: 'Evidence',
      clientName: 'Meera Sharma',
      clientPhone: '+91 98185 62019',
      opposingParty: 'Horizon Builders Pvt. Ltd.',
      opposingCounsel: 'Adv. K. L. Malhotra',
      filingDate: addDaysIso(today, -140),
      nextHearingDate: tomorrow,
      status: 'Active',
      totalAgreedFee: 38000,
      notesStrategy:
        'File complainant evidence by way of affidavit along with RERA delay certificate and bank loan interest statements.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'case-5',
      caseTitle: 'Kavita Verma vs. Rajesh Verma',
      caseNumber: 'HMA/512',
      caseYear: '2025',
      cnrNumber: 'DLSW040061222025',
      courtName: 'Principal Judge, Family Court Dwarka',
      courtroomNumber: 'Room 305',
      caseType: 'Family',
      applicableActs: 'Hindu Marriage Act Sec 13(1)(ia) & Sec 24',
      caseStage: 'Notice',
      clientName: 'Kavita Verma',
      clientPhone: '+91 97172 19405',
      opposingParty: 'Rajesh Verma',
      opposingCounsel: 'Adv. Pradeep Tiwari',
      filingDate: addDaysIso(today, -95),
      nextHearingDate: inThreeDays,
      status: 'Active',
      totalAgreedFee: 50000,
      notesStrategy:
        'Income affidavit in Rajnesh vs. Neha format ready for exchange. Seek interim maintenance under Sec 24 HMA.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'case-6',
      caseTitle: 'S. K. Logistics vs. Metro Freight Insurance',
      caseNumber: 'CS (COMM)/89',
      caseYear: '2024',
      cnrNumber: 'DLCT010198742024',
      courtName: 'Commercial Court, Tis Hazari',
      courtroomNumber: 'Courtroom 09',
      caseType: 'Civil',
      applicableActs: 'Commercial Courts Act Sec 12A · CPC Order XXXVII',
      caseStage: 'Judgment/Order',
      clientName: 'Harpreet Singh (S. K. Logistics)',
      clientPhone: '+91 98101 55432',
      opposingParty: 'Metro Freight Insurance Co.',
      opposingCounsel: 'Adv. Ritu Bhandari',
      filingDate: addDaysIso(today, -320),
      nextHearingDate: inSevenDays,
      status: 'Active',
      totalAgreedFee: 85000,
      notesStrategy:
        'Final arguments concluded. Order reserved on summary decree application under Order XXXVII Rule 3(6).',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const hearings: HearingEntry[] = [
    {
      id: 'hr-101',
      caseId: 'case-1',
      hearingDate: lastMonth,
      stageAtHearing: 'Framing of Charges',
      proceedingSummary:
        'Arguments on charge heard. Formal charges framed under BNS Sec 318(4); accused pleaded not guilty and claimed trial.',
      judgeRemark: 'Summon PW-1 & PW-2 for next date.',
      nextDateAssigned: twoWeeksAgo,
      createdAt: nowIso,
    },
    {
      id: 'hr-102',
      caseId: 'case-1',
      hearingDate: twoWeeksAgo,
      stageAtHearing: 'Evidence',
      proceedingSummary:
        'PW-1 examined in chief and cross-examined. PW-2 absent due to election duty.',
      judgeRemark: 'Last opportunity to prosecution for PW-2.',
      nextDateAssigned: today,
      createdAt: nowIso,
    },
    {
      id: 'hr-201',
      caseId: 'case-2',
      hearingDate: twoWeeksAgo,
      stageAtHearing: 'Arguments',
      proceedingSummary:
        'Final oral arguments concluded by both sides. Case citations under Sec 139 NI Act presumption submitted.',
      judgeRemark: 'Reserved for Judgment/Order.',
      nextDateAssigned: today,
      createdAt: nowIso,
    },
    {
      id: 'hr-301',
      caseId: 'case-3',
      hearingDate: lastMonth,
      stageAtHearing: 'Admission',
      proceedingSummary:
        'Notice issued to Respondent MCD. Interim protection granted against coercive demolition till next date.',
      judgeRemark: 'Counter-affidavit within 3 weeks.',
      nextDateAssigned: tomorrow,
      createdAt: nowIso,
    },
  ];

  const feePayments: FeePayment[] = [
    {
      id: 'pay-1',
      caseId: 'case-1',
      amount: 25000,
      paymentDate: addDaysIso(today, -185),
      mode: 'UPI',
      referenceNote: 'Initial Vakalatnama & Bail Filing',
      createdAt: nowIso,
    },
    {
      id: 'pay-2',
      caseId: 'case-1',
      amount: 15000,
      paymentDate: lastMonth,
      mode: 'NEFT / Bank Transfer',
      referenceNote: 'Trial & Evidence Stage Installment',
      createdAt: nowIso,
    },
    {
      id: 'pay-3',
      caseId: 'case-2',
      amount: 45000,
      paymentDate: twoWeeksAgo,
      mode: 'Cheque',
      referenceNote: 'Full agreed fee cleared prior to final arguments',
      createdAt: nowIso,
    },
    {
      id: 'pay-4',
      caseId: 'case-3',
      amount: 60000,
      paymentDate: addDaysIso(today, -74),
      mode: 'NEFT / Bank Transfer',
      referenceNote: 'High Court Writ Drafting & Admission Appearance',
      createdAt: nowIso,
    },
  ];

  const expenses: CaseExpense[] = [
    {
      id: 'exp-1',
      caseId: 'case-1',
      title: 'Certified Copy of Charge Sheet & FSL Report',
      amount: 1250,
      expenseDate: lastMonth,
      createdAt: nowIso,
    },
    {
      id: 'exp-2',
      caseId: 'case-3',
      title: 'High Court Writ Filing Court Fee & Indexation',
      amount: 3400,
      expenseDate: addDaysIso(today, -75),
      createdAt: nowIso,
    },
  ];

  return { cases, hearings, feePayments, expenses };
}

export async function initializeAndLoadAllData(): Promise<{
  cases: LegalCase[];
  hearings: HearingEntry[];
  feePayments: FeePayment[];
  expenses: CaseExpense[];
  documents: CaseDocumentRecord[];
  reminderSettings: ReminderSettings;
}> {
  let cases = await getAllFromStore<LegalCase>(STORES.CASES);
  const alreadySeeded = localStorage.getItem(SEED_FLAG_KEY) === 'true';

  if (cases.length === 0 && !alreadySeeded) {
    const seed = createSeedData();
    for (const c of seed.cases) await putInStore(STORES.CASES, c);
    for (const h of seed.hearings) await putInStore(STORES.HEARINGS, h);
    for (const p of seed.feePayments) await putInStore(STORES.PAYMENTS, p);
    for (const e of seed.expenses) await putInStore(STORES.EXPENSES, e);
    localStorage.setItem(SEED_FLAG_KEY, 'true');
    cases = seed.cases;
  }

  const [hearings, feePayments, expenses, documents, settingsList] =
    await Promise.all([
      getAllFromStore<HearingEntry>(STORES.HEARINGS),
      getAllFromStore<FeePayment>(STORES.PAYMENTS),
      getAllFromStore<CaseExpense>(STORES.EXPENSES),
      getAllFromStore<CaseDocumentRecord>(STORES.DOCUMENTS),
      getAllFromStore<{ key: string; value: ReminderSettings }>(STORES.SETTINGS),
    ]);

  const reminderEntry = settingsList.find((s) => s.key === 'reminder');
  const reminderSettings: ReminderSettings = reminderEntry?.value ?? {
    enabled: true,
    reminderTime: '19:00',
    lastNotifiedDate: '',
  };

  return {
    cases,
    hearings,
    feePayments,
    expenses,
    documents,
    reminderSettings,
  };
}

export async function saveCaseRecord(legalCase: LegalCase): Promise<void> {
  await putInStore(STORES.CASES, legalCase);
}

export async function deleteCaseCascade(caseId: string): Promise<void> {
  await Promise.all([
    deleteFromStore(STORES.CASES, caseId),
    deleteByCaseId(STORES.HEARINGS, caseId),
    deleteByCaseId(STORES.PAYMENTS, caseId),
    deleteByCaseId(STORES.EXPENSES, caseId),
    deleteByCaseId(STORES.DOCUMENTS, caseId),
  ]);
}

export async function saveHearingRecord(hearing: HearingEntry): Promise<void> {
  await putInStore(STORES.HEARINGS, hearing);
}

export async function saveFeePaymentRecord(payment: FeePayment): Promise<void> {
  await putInStore(STORES.PAYMENTS, payment);
}

export async function deleteFeePaymentRecord(id: string): Promise<void> {
  await deleteFromStore(STORES.PAYMENTS, id);
}

export async function saveExpenseRecord(expense: CaseExpense): Promise<void> {
  await putInStore(STORES.EXPENSES, expense);
}

export async function deleteExpenseRecord(id: string): Promise<void> {
  await deleteFromStore(STORES.EXPENSES, id);
}

export async function saveDocumentRecord(doc: CaseDocumentRecord): Promise<void> {
  await putInStore(STORES.DOCUMENTS, doc);
}

export async function deleteDocumentRecord(id: string): Promise<void> {
  await deleteFromStore(STORES.DOCUMENTS, id);
}

export async function saveReminderSettings(settings: ReminderSettings): Promise<void> {
  await putInStore(STORES.SETTINGS, { key: 'reminder', value: settings });
}

export async function exportFullBackupJson(): Promise<AdvocateBackupPayload> {
  const data = await initializeAndLoadAllData();
  return {
    schemaVersion: 1,
    appName: 'AdvocateDiary',
    exportedAt: new Date().toISOString(),
    ...data,
  };
}

export async function restoreFullBackupJson(
  payload: AdvocateBackupPayload,
  mode: 'replace' | 'merge'
): Promise<void> {
  const db = await openDatabase();
  const storeNames = [
    STORES.CASES,
    STORES.HEARINGS,
    STORES.PAYMENTS,
    STORES.EXPENSES,
    STORES.DOCUMENTS,
  ];

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([...storeNames, STORES.SETTINGS], 'readwrite');
    if (mode === 'replace') {
      for (const name of storeNames) {
        tx.objectStore(name).clear();
      }
    }
    for (const c of payload.cases ?? []) tx.objectStore(STORES.CASES).put(c);
    for (const h of payload.hearings ?? []) tx.objectStore(STORES.HEARINGS).put(h);
    for (const p of payload.feePayments ?? []) tx.objectStore(STORES.PAYMENTS).put(p);
    for (const e of payload.expenses ?? []) tx.objectStore(STORES.EXPENSES).put(e);
    for (const d of payload.documents ?? []) tx.objectStore(STORES.DOCUMENTS).put(d);
    if (payload.reminderSettings) {
      tx.objectStore(STORES.SETTINGS).put({
        key: 'reminder',
        value: payload.reminderSettings,
      });
    }
    tx.oncomplete = () => {
      localStorage.setItem(SEED_FLAG_KEY, 'true');
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function resetToSampleData(): Promise<void> {
  localStorage.removeItem(SEED_FLAG_KEY);
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(
      [
        STORES.CASES,
        STORES.HEARINGS,
        STORES.PAYMENTS,
        STORES.EXPENSES,
        STORES.DOCUMENTS,
      ],
      'readwrite'
    );
    tx.objectStore(STORES.CASES).clear();
    tx.objectStore(STORES.HEARINGS).clear();
    tx.objectStore(STORES.PAYMENTS).clear();
    tx.objectStore(STORES.EXPENSES).clear();
    tx.objectStore(STORES.DOCUMENTS).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  await initializeAndLoadAllData();
}

export async function importEcourtsRecords(
  importedCases: LegalCase[],
  importedHearings: HearingEntry[],
  duplicateStrategy: 'skip' | 'update'
): Promise<{ added: number; updated: number; skipped: number }> {
  const existingCases = await getAllFromStore<LegalCase>(STORES.CASES);
  const existingHearings = await getAllFromStore<HearingEntry>(STORES.HEARINGS);

  const byCnr = new Map<string, LegalCase>();
  const byNoYearCourt = new Map<string, LegalCase>();
  for (const c of existingCases) {
    if (c.cnrNumber.trim()) {
      byCnr.set(c.cnrNumber.trim().toUpperCase(), c);
    }
    if (c.caseNumber.trim() && c.caseYear.trim()) {
      byNoYearCourt.set(
        `${c.caseNumber.trim().toLowerCase()}::${c.caseYear.trim()}::${c.courtName.trim().toLowerCase()}`,
        c
      );
    }
  }

  let added = 0;
  let updated = 0;
  let skipped = 0;
  const resolvedCaseIdMap = new Map<string, string>();

  for (const incoming of importedCases) {
    const cnrKey = incoming.cnrNumber.trim().toUpperCase();
    const noYearCourtKey = `${incoming.caseNumber.trim().toLowerCase()}::${incoming.caseYear.trim()}::${incoming.courtName.trim().toLowerCase()}`;
    const existing = cnrKey
      ? byCnr.get(cnrKey)
      : byNoYearCourt.get(noYearCourtKey);

    if (existing) {
      if (duplicateStrategy === 'skip') {
        skipped++;
        continue;
      }
      const merged: LegalCase = {
        ...existing,
        caseTitle: incoming.caseTitle || existing.caseTitle,
        courtName: incoming.courtName || existing.courtName,
        courtroomNumber: incoming.courtroomNumber || existing.courtroomNumber,
        applicableActs: incoming.applicableActs || existing.applicableActs,
        caseStage: incoming.caseStage,
        nextHearingDate: incoming.nextHearingDate || existing.nextHearingDate,
        status: incoming.status,
        opposingParty: incoming.opposingParty || existing.opposingParty,
        opposingCounsel: incoming.opposingCounsel || existing.opposingCounsel,
        notesStrategy: incoming.notesStrategy || existing.notesStrategy,
        updatedAt: new Date().toISOString(),
      };
      await putInStore(STORES.CASES, merged);
      resolvedCaseIdMap.set(incoming.id, existing.id);
      updated++;
    } else {
      await putInStore(STORES.CASES, incoming);
      if (cnrKey) byCnr.set(cnrKey, incoming);
      byNoYearCourt.set(noYearCourtKey, incoming);
      resolvedCaseIdMap.set(incoming.id, incoming.id);
      added++;
    }
  }

  const existingHearingKeys = new Set(
    existingHearings.map((h) => `${h.caseId}::${h.hearingDate}`)
  );

  for (const hr of importedHearings) {
    const targetCaseId = resolvedCaseIdMap.get(hr.caseId);
    if (!targetCaseId) continue;
    const key = `${targetCaseId}::${hr.hearingDate}`;
    if (existingHearingKeys.has(key)) continue;
    await putInStore(STORES.HEARINGS, {
      ...hr,
      caseId: targetCaseId,
    });
    existingHearingKeys.add(key);
  }

  return { added, updated, skipped };
}
