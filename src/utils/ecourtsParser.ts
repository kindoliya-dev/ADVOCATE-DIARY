import { CaseStage, CaseStatus, CaseType, HearingEntry, LegalCase } from '../types/legal';
import { addDaysIso, getTodayIso } from './dateUtils';

export interface ParsedEcourtsResult {
  cases: LegalCase[];
  hearings: HearingEntry[];
  warnings: string[];
  detectedFormat: 'eCourts JSON/TXT' | 'eCourts CSV' | 'eCourts Text Summary';
}

function normalizeDateIso(raw: unknown): string {
  if (!raw || typeof raw !== 'string') return '';
  const s = raw.trim();
  if (!s || s.toLowerCase() === 'null' || s.toLowerCase() === 'undefined') return '';

  // Already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

  // DD-MM-YYYY or DD/MM/YYYY
  const dmy = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) {
    const [, dd, mm, yyyy] = dmy;
    return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
  }

  // DD-MMM-YYYY or DD MMM YYYY (e.g. 18-Dec-2026 or 18th December 2026)
  const cleaned = s.replace(/(\d+)(st|nd|rd|th)/i, '$1');
  const parsed = new Date(cleaned);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  return '';
}

function inferCaseType(rawType: string, caseNo: string): CaseType {
  const combined = `${rawType} ${caseNo}`.toLowerCase();
  if (combined.includes('138') || combined.includes('ni act')) return 'NI Act Sec 138';
  if (combined.includes('writ') || combined.includes('w.p') || combined.includes('wp(')) return 'Writ';
  if (
    combined.includes('hma') ||
    combined.includes('family') ||
    /\bmat\b/.test(combined) ||
    combined.includes('divorce') ||
    combined.includes('125 crpc')
  ) {
    return 'Family';
  }
  if (
    combined.includes('consumer') ||
    combined.includes('dcdrc') ||
    combined.includes('ncdrc') ||
    combined.includes('cc/')
  ) {
    return 'Consumer';
  }
  if (/\barb\b/.test(combined) || combined.includes('arbitration')) return 'Arbitration';
  if (combined.includes('labour') || combined.includes('labor') || combined.includes('lc/') || combined.includes('id act')) {
    return 'Labour';
  }
  if (
    /\bcr\.?\s/.test(combined) ||
    /\bcri\.?\b/.test(combined) ||
    /\bcr\//.test(combined) ||
    combined.includes('criminal') ||
    combined.includes('session case') ||
    combined.includes('sessions') ||
    combined.includes('bail') ||
    combined.includes('final report') ||
    combined.includes('warrant or summons') ||
    combined.includes('fir') ||
    combined.includes('sc/') ||
    combined.includes('ct case')
  ) {
    return 'Criminal';
  }
  return 'Civil';
}

function inferCaseStage(rawStage: string): CaseStage {
  const s = rawStage.toLowerCase();
  if (s.includes('judgment') || s.includes('pronounce') || s.includes('reserved')) {
    return 'Judgment/Order';
  }
  if (
    s.includes('awaiting order') ||
    s.includes('awaiting record') ||
    s.includes('awaiting report') ||
    s.includes('awaiting service') ||
    s.includes('notice') ||
    s.includes('summon') ||
    s.includes('warrant') ||
    s.includes('appearance') ||
    s.includes('service of') ||
    s.includes('cognizance') ||
    s.includes('committal') ||
    s.includes('compliance') ||
    s.includes('adr') ||
    s.includes('counseling')
  ) {
    return 'Notice';
  }
  if (/\borders?\b/.test(s)) {
    return 'Judgment/Order';
  }
  if (s.includes('charge')) return 'Framing of Charges';
  if (s.includes('cross')) return 'Cross-Examination';
  if (
    s.includes('evidence') ||
    s.includes('313') ||
    /\bpw\b/.test(s) ||
    /\bdw\b/.test(s) ||
    /\bpe\b/.test(s) ||
    /\bde\b/.test(s)
  ) {
    return 'Evidence';
  }
  if (
    s.includes('pleading') ||
    /\bws\b/.test(s) ||
    s.includes('written statement') ||
    s.includes('reply') ||
    s.includes('rejoinder') ||
    s.includes('issues')
  ) {
    return 'Pleadings';
  }
  if (s.includes('argument') || s.includes('hearing')) return 'Arguments';
  return 'Admission';
}

function inferCaseStatus(
  rawStatus: string,
  dateOfDecision = '',
  dispName = ''
): CaseStatus {
  const combined = `${rawStatus} ${dispName}`.toLowerCase();
  if (combined.includes('dismiss') || combined.includes('reject')) return 'Dismissed';
  if (combined.includes('stay')) return 'Stayed';
  if (dateOfDecision) return 'Disposed';
  if (
    combined.includes('dispos') ||
    combined.includes('decided') ||
    combined.includes('closed') ||
    combined.includes('acquitted') ||
    combined.includes('convicted') ||
    combined.includes('settled') ||
    combined.includes('allowed') ||
    combined.includes('granted') ||
    combined.includes('decreed') ||
    combined.includes('committed')
  ) {
    return 'Disposed';
  }
  return 'Active';
}

function pickStr(
  obj: Record<string, unknown>,
  keys: string[],
  ignoreZero = false
): string {
  for (const key of keys) {
    const val = obj[key];
    if (val === undefined || val === null) continue;
    const str = String(val).trim();
    if (!str || str.toLowerCase() === 'null' || str.toLowerCase() === 'undefined') {
      continue;
    }
    if (ignoreZero && str === '0') continue;
    return str;
  }
  return '';
}

function unwrapJsonRecord(el: unknown): Record<string, unknown> | null {
  let current: unknown = el;
  for (let depth = 0; depth < 2; depth++) {
    if (typeof current === 'string') {
      const trimmed = current.trim();
      if (!trimmed.startsWith('{')) return null;
      try {
        current = JSON.parse(trimmed);
      } catch {
        return null;
      }
    } else {
      break;
    }
  }
  if (current && typeof current === 'object' && !Array.isArray(current)) {
    return current as Record<string, unknown>;
  }
  return null;
}

function splitPartyAndAdvocate(raw: string): { party: string; advocate: string } {
  if (!raw) return { party: '', advocate: '' };
  const advMatch = raw.match(/advocate\s*[-:]\s*(.+)$/i);
  if (advMatch) {
    const party = raw.slice(0, advMatch.index).replace(/[-–,\s]+$/, '').trim();
    return { party, advocate: advMatch[1].trim() };
  }
  return { party: raw.trim(), advocate: '' };
}

function buildCaseFromObject(
  raw: Record<string, unknown>,
  idx: number
): { legalCase: LegalCase; hearings: HearingEntry[] } {
  const today = getTodayIso();
  const nowIso = new Date().toISOString();

  const cnr = pickStr(raw, [
    'cino',
    'cnr',
    'cnr_number',
    'cnrNumber',
    'CNR',
    'CNR Number',
  ]).toUpperCase();

  const petitionerRaw = pickStr(raw, [
    'pet_name',
    'petparty_name',
    'petitioner',
    'petitioner_name',
    'petName',
    'Petitioner',
    'complainant',
    'lpetparty_name',
  ]);
  const respondentRaw = pickStr(raw, [
    'res_name',
    'resparty_name',
    'respondent',
    'respondent_name',
    'resName',
    'Respondent',
    'accused',
    'lresparty_name',
  ]);

  const petParsed = splitPartyAndAdvocate(petitionerRaw);
  const resParsed = splitPartyAndAdvocate(respondentRaw);

  let caseTitle = pickStr(raw, [
    'case_title',
    'caseTitle',
    'title',
    'Title',
    'case_name',
  ]);
  if (!caseTitle) {
    if (petParsed.party && resParsed.party) {
      caseTitle = `${petParsed.party} vs. ${resParsed.party}`;
    } else if (petParsed.party) {
      caseTitle = petParsed.party;
    } else if (cnr) {
      caseTitle = `Case ${cnr}`;
    } else {
      caseTitle = `eCourts Imported Matter #${idx + 1}`;
    }
  }

  let caseNumber =
    pickStr(
      raw,
      ['reg_no', 'caseNumber', 'registration_no', 'case_no', 'Case Number'],
      true
    ) || pickStr(raw, ['fil_no'], true);

  const rawType = pickStr(raw, [
    'type_name',
    'case_type',
    'caseType',
    'Case Type',
    'fil_type_name',
    'ltype_name',
  ]);
  let caseYear =
    pickStr(raw, ['reg_year', 'case_year', 'caseYear', 'Year'], true) ||
    pickStr(raw, ['fil_year'], true);

  // Handle combined format like "CR/418/2025" or "CS 124 of 2024"
  const slashMatch = caseNumber.match(/^(.+?)[/\s]+(\d{4})$/);
  if (slashMatch && !caseYear) {
    caseNumber = slashMatch[1].trim();
    caseYear = slashMatch[2];
  }
  if (rawType && caseNumber && !caseNumber.toLowerCase().includes(rawType.toLowerCase())) {
    caseNumber = `${rawType}/${caseNumber}`;
  }
  if (!caseNumber) {
    caseNumber = cnr ? cnr.slice(-8, -4) || 'EC/01' : `EC/${idx + 1}`;
  }
  if (!caseYear) {
    caseYear = cnr && /^\w{12}\d{4}$/.test(cnr) ? cnr.slice(-4) : String(new Date().getFullYear());
  }

  const baseCourtName =
    pickStr(raw, [
      'court_name',
      'establishment_name',
      'est_name',
      'courtName',
      'establishment',
      'Court Name',
      'court',
      'lestablishment_name',
    ]) || 'District & Sessions Court';
  const districtName = pickStr(raw, ['district_name', 'ldistrict_name']);
  const courtName =
    districtName && !baseCourtName.toLowerCase().includes(districtName.toLowerCase())
      ? `${baseCourtName}, ${districtName}`
      : baseCourtName;

  const courtroomNumber = pickStr(raw, [
    'court_no_desg_name',
    'court_no',
    'courtroom',
    'courtroomNumber',
    'judge_name',
    'desgname',
    'Courtroom',
    'lcourt_no_desg_name',
  ]);

  const rawStage = pickStr(raw, [
    'purpose_name',
    'stage',
    'case_stage',
    'caseStage',
    'Stage',
    'Purpose',
    'lpurpose_name',
  ]);
  const rawStatus = pickStr(raw, ['case_status', 'status', 'Status']);
  const dispName = pickStr(raw, ['disp_name', 'ldisp_name']);
  const dateOfDecision = normalizeDateIso(
    pickStr(raw, ['date_of_decision', 'decision_date', 'dateOfDecision'])
  );

  const filingDate =
    normalizeDateIso(
      pickStr(raw, [
        'date_of_filing',
        'filing_date',
        'filingDate',
        'dt_filing',
        'Filing Date',
      ])
    ) || today;

  const lastHearingDate = normalizeDateIso(
    pickStr(raw, ['date_last_list', 'last_list_date', 'date_last_hearing'])
  );

  const nextHearingDate =
    normalizeDateIso(
      pickStr(raw, [
        'date_next_list',
        'next_date',
        'next_hearing_date',
        'nextHearingDate',
        'Next Hearing Date',
        'next_list_date',
      ])
    ) ||
    dateOfDecision ||
    lastHearingDate ||
    addDaysIso(today, 7);

  const applicableActs = pickStr(raw, [
    'act',
    'acts',
    'under_acts',
    'applicableActs',
    'act_name',
    'Acts',
  ]);

  const clientName =
    pickStr(raw, ['client_name', 'clientName']) ||
    petParsed.party ||
    'Client (eCourts Import)';

  const clientPhone = pickStr(raw, ['client_phone', 'clientPhone', 'mobile']);

  const opposingParty =
    pickStr(raw, ['opposing_party', 'opposingParty']) || resParsed.party;

  const opposingCounsel =
    pickStr(raw, ['res_adv', 'opposing_counsel', 'opposingCounsel']) ||
    resParsed.advocate;

  const baseNote = pickStr(raw, ['note', 'notes', 'remarks', 'notesStrategy']);
  const notesParts: string[] = [];
  if (baseNote) notesParts.push(baseNote);
  if (dispName && !baseNote.toLowerCase().includes(dispName.toLowerCase())) {
    notesParts.push(
      dateOfDecision
        ? `Disposition (${dateOfDecision}): ${dispName}`
        : `Disposition: ${dispName}`
    );
  }

  const caseId = cnr ? `ecourts-${cnr}` : `ecourts-${Date.now()}-${idx}`;
  const status = inferCaseStatus(rawStatus, dateOfDecision, dispName);
  const caseStage = inferCaseStage(rawStage);

  const legalCase: LegalCase = {
    id: caseId,
    caseTitle,
    caseNumber,
    caseYear,
    cnrNumber: cnr,
    courtName,
    courtroomNumber,
    caseType: inferCaseType(rawType, caseNumber),
    applicableActs,
    caseStage,
    clientName,
    clientPhone,
    opposingParty,
    opposingCounsel,
    filingDate,
    nextHearingDate,
    status,
    totalAgreedFee: Number(pickStr(raw, ['agreed_fee', 'totalAgreedFee'])) || 0,
    notesStrategy: notesParts.join('\n'),
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const hearings: HearingEntry[] = [];
  const rawHistory = raw.history ?? raw.hearings ?? raw.proceedings;
  if (Array.isArray(rawHistory)) {
    rawHistory.forEach((item, hIdx) => {
      const hObj = unwrapJsonRecord(item);
      if (!hObj) return;
      const hDate = normalizeDateIso(
        pickStr(hObj, ['hearing_date', 'business_date', 'date', 'hearingDate'])
      );
      if (!hDate) return;
      hearings.push({
        id: `ec-hr-${caseId}-${hIdx}`,
        caseId,
        hearingDate: hDate,
        stageAtHearing: inferCaseStage(
          pickStr(hObj, ['purpose', 'purpose_name', 'stage', 'stageAtHearing']) ||
            legalCase.caseStage
        ),
        proceedingSummary:
          pickStr(hObj, ['business', 'summary', 'proceedingSummary', 'order']) ||
          'Proceeding imported from eCourts backup.',
        judgeRemark: pickStr(hObj, ['judge_remark', 'remark', 'judgeRemark']),
        nextDateAssigned: normalizeDateIso(
          pickStr(hObj, ['next_date', 'nextDateAssigned'])
        ),
        createdAt: nowIso,
      });
    });
  }

  // Synthesize timeline entries from eCourts summary fields when no full history array exists
  if (hearings.length === 0) {
    if (lastHearingDate && lastHearingDate !== dateOfDecision) {
      hearings.push({
        id: `ec-hr-${caseId}-last`,
        caseId,
        hearingDate: lastHearingDate,
        stageAtHearing: caseStage,
        proceedingSummary: rawStage
          ? `Last listed for: ${rawStage}.`
          : 'Last listed hearing imported from eCourts backup.',
        judgeRemark: '',
        nextDateAssigned: nextHearingDate !== lastHearingDate ? nextHearingDate : '',
        createdAt: nowIso,
      });
    }
    if (dateOfDecision) {
      hearings.push({
        id: `ec-hr-${caseId}-decision`,
        caseId,
        hearingDate: dateOfDecision,
        stageAtHearing: 'Judgment/Order',
        proceedingSummary: dispName
          ? `Case decided: ${dispName}.`
          : 'Case marked disposed in eCourts backup.',
        judgeRemark: dispName,
        nextDateAssigned: '',
        createdAt: nowIso,
      });
    }
  }

  return { legalCase, hearings };
}

function parseCsvRows(text: string): Record<string, unknown>[] {
  const lines = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const splitLine = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = splitLine(lines[0]).map((h) => h.trim());
  const rows: Record<string, unknown>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitLine(lines[i]);
    const row: Record<string, unknown> = {};
    headers.forEach((header, idx) => {
      row[header] = cols[idx] ?? '';
    });
    rows.push(row);
  }
  return rows;
}

function parseEcourtsPlainText(text: string): Record<string, unknown>[] {
  const normalized = text.replace(/\r\n/g, '\n');
  // Split by CNR Number label only when multiple CNR entries are present so header lines above the first CNR stay attached
  const cnrLabelMatches =
    normalized.match(/(?:^|\n)\s*CNR\s*(?:No\.?|Number)?\s*(?:[:\-\t]|\n)/gi) ?? [];
  const blocks =
    cnrLabelMatches.length >= 2
      ? normalized
          .split(/(?=(?:^|\n)\s*CNR\s*(?:No\.?|Number)?\s*(?:[:\-\t]|\n))/i)
          .filter((b) => b.trim().length > 0)
      : [normalized];
  const objects: Record<string, unknown>[] = [];

  for (const block of blocks) {
    const obj: Record<string, unknown> = {};
    const cnrMatch = block.match(/\b([A-Z]{4}[A-Z0-9]{2}\d{10})\b/i);
    if (cnrMatch) obj.cnr_number = cnrMatch[1].toUpperCase();

    const extractField = (labelPattern: string): string => {
      // Matches "Label : Value", "Label - Value", "Label\tValue", or "Label\nValue"
      const sameLine = new RegExp(
        `(?:^|\\n)\\s*(?:${labelPattern})\\s*(?:[:\\-\\t]+|\\s{2,})\\s*([^\\n]+)`,
        'i'
      );
      const m1 = block.match(sameLine);
      if (m1 && m1[1].trim() && !/^(view|history|details)$/i.test(m1[1].trim())) {
        return m1[1].trim();
      }
      const nextLine = new RegExp(
        `(?:^|\\n)\\s*(?:${labelPattern})\\s*\\n\\s*([^\\n]+)`,
        'i'
      );
      const m2 = block.match(nextLine);
      if (m2 && m2[1].trim()) return m2[1].trim();
      return '';
    };

    const regNo = extractField('Registration\\s*Number|Case\\s*(?:No\\.?|Number)');
    if (regNo) obj.reg_no = regNo;

    const caseType = extractField('Case\\s*Type');
    if (caseType) obj.case_type = caseType;

    const filingDate = extractField('Filing\\s*Date');
    if (filingDate) obj.filing_date = filingDate;

    const nextDate = extractField('Next\\s*Hearing\\s*Date');
    if (nextDate) obj.next_hearing_date = nextDate;

    const decisionDate = extractField('Decision\\s*Date|Date\\s*of\\s*Decision');
    if (decisionDate) obj.date_of_decision = decisionDate;

    const dispName = extractField('Nature\\s*of\\s*Disposal|Disposal\\s*Nature');
    if (dispName) obj.disp_name = dispName;

    const stage = extractField('Case\\s*Stage|Stage\\s*of\\s*Case|Purpose');
    if (stage) obj.stage = stage;

    const status = extractField('Case\\s*Status');
    if (status) obj.status = status;

    const court = extractField('Court\\s*Name|Establishment');
    if (court) obj.court_name = court;

    const courtJudge = extractField('Court\\s*Number\\s*and\\s*Judge');
    if (courtJudge) {
      if (!obj.court_name) obj.court_name = courtJudge;
      else obj.court_no_desg_name = courtJudge;
    }

    const pet = extractField('Petitioner(?:\\s*and\\s*Advocate)?');
    if (pet) obj.pet_name = pet;

    const res = extractField('Respondent(?:\\s*and\\s*Advocate)?');
    if (res) obj.res_name = res;

    const acts = extractField('Under\\s*Act\\(s\\)|Acts?\\s*(?:&|and)?\\s*Sections?');
    const sections = extractField('Under\\s*Section\\(s\\)');
    if (acts && sections) obj.under_acts = `${acts} (${sections})`;
    else if (acts) obj.under_acts = acts;
    else if (sections) obj.under_acts = `Sec. ${sections}`;

    // Parse simple tab-separated History of Case Hearing rows when copied from eCourts page
    const history: Array<Record<string, string>> = [];
    const lines = block.split('\n');
    let inHistory = false;
    for (const line of lines) {
      if (/history\s+of\s+case\s+hearing/i.test(line)) {
        inHistory = true;
        continue;
      }
      if (!inHistory) continue;
      if (/^(case\s+transfer|ia\s+status|order\s+details|final\s+orders)/i.test(line.trim())) {
        break;
      }
      const parts = line.split('\t').map((p) => p.trim()).filter(Boolean);
      if (parts.length >= 3) {
        const dates = parts.filter((p) =>
          /^\d{1,2}[-/]\d{1,2}[-/]\d{4}$|^\d{4}-\d{2}-\d{2}$/.test(p)
        );
        if (dates.length > 0) {
          history.push({
            business_date: dates[0],
            next_date: dates[1] ?? '',
            purpose_name: parts[parts.length - 1] ?? '',
            business: parts.slice(1).join(' · '),
          });
        }
      }
    }
    if (history.length > 0) obj.history = history;

    if (Object.keys(obj).length >= 2 || obj.cnr_number) {
      objects.push(obj);
    }
  }

  return objects;
}

export interface EcourtsFieldChange {
  field: string;
  before: string;
  after: string;
}

export function diffCaseUpdate(
  existing: LegalCase,
  incoming: LegalCase
): EcourtsFieldChange[] {
  const changes: EcourtsFieldChange[] = [];
  const check = (field: string, before: string, after: string) => {
    const b = (before || '').trim();
    const a = (after || '').trim();
    if (a && a !== b) {
      changes.push({ field, before: b || '—', after: a });
    }
  };

  check('Next Hearing Date', existing.nextHearingDate, incoming.nextHearingDate);
  check('Stage', existing.caseStage, incoming.caseStage);
  check('Status', existing.status, incoming.status);
  check('Court', existing.courtName, incoming.courtName);
  check('Courtroom / Judge', existing.courtroomNumber, incoming.courtroomNumber);
  check('Acts / Sections', existing.applicableActs, incoming.applicableActs);
  if (
    incoming.notesStrategy.trim() &&
    incoming.notesStrategy.trim() !== existing.notesStrategy.trim() &&
    !existing.notesStrategy.includes(incoming.notesStrategy.trim())
  ) {
    changes.push({
      field: 'Disposition / Notes',
      before: existing.notesStrategy.trim() || '—',
      after: incoming.notesStrategy.trim(),
    });
  }
  return changes;
}

export function parseEcourtsBackupContent(
  rawText: string,
  fileName = ''
): ParsedEcourtsResult {
  const trimmed = rawText.replace(/^\uFEFF/, '').trim();
  const warnings: string[] = [];

  if (!trimmed) {
    return {
      cases: [],
      hearings: [],
      warnings: ['The selected eCourts backup file or text is empty.'],
      detectedFormat: 'eCourts JSON/TXT',
    };
  }

  // 1. Try JSON (eCourts .txt/.json exports are often JSON arrays of double-encoded JSON strings, or wrapped objects)
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const items: Record<string, unknown>[] = [];
      let skippedMalformed = 0;

      const collectFromArray = (arr: unknown[]) => {
        for (const entry of arr) {
          const unwrapped = unwrapJsonRecord(entry);
          if (unwrapped) {
            items.push(unwrapped);
          } else {
            skippedMalformed++;
          }
        }
      };

      if (Array.isArray(parsed)) {
        collectFromArray(parsed);
      } else if (parsed && typeof parsed === 'object') {
        const obj = parsed as Record<string, unknown>;
        const candidateArray =
          obj.cases ?? obj.myCases ?? obj.my_cases ?? obj.data ?? obj.caseList ?? obj.records;
        if (Array.isArray(candidateArray)) {
          collectFromArray(candidateArray);
        } else {
          // Maybe a map keyed by CNR number { "DLCT020145922025": { ... } or "{...}" }
          const values: Record<string, unknown>[] = [];
          for (const [k, v] of Object.entries(obj)) {
            const unwrapped = unwrapJsonRecord(v);
            if (!unwrapped) continue;
            values.push({
              ...(/^[A-Z]{4}[A-Z0-9]{2}\d{10}$/i.test(k) ? { cnr_number: k } : {}),
              ...unwrapped,
            });
          }
          if (values.length > 0) {
            items.push(...values);
          } else {
            items.push(obj);
          }
        }
      }

      const cases: LegalCase[] = [];
      const hearings: HearingEntry[] = [];
      const seenIds = new Set<string>();
      items.forEach((item, idx) => {
        const built = buildCaseFromObject(item, idx);
        if (seenIds.has(built.legalCase.id)) {
          const uniqueId = `${built.legalCase.id}-${idx}`;
          built.legalCase.id = uniqueId;
          built.hearings = built.hearings.map((h) => ({
            ...h,
            id: `${h.id}-${idx}`,
            caseId: uniqueId,
          }));
        }
        seenIds.add(built.legalCase.id);
        cases.push(built.legalCase);
        hearings.push(...built.hearings);
      });

      if (skippedMalformed > 0 && cases.length > 0) {
        warnings.push(
          `Skipped ${skippedMalformed} non-case or malformed entr${skippedMalformed === 1 ? 'y' : 'ies'} in the backup file.`
        );
      }

      if (cases.length === 0) {
        warnings.push('No case entries were found inside the JSON structure.');
      }

      return {
        cases,
        hearings,
        warnings,
        detectedFormat: 'eCourts JSON/TXT',
      };
    } catch {
      // Fall through to CSV / text parser if .txt wasn't JSON
    }
  }

  // 2. Try CSV (only if .csv extension OR header row itself contains commas)
  const firstLine = trimmed.split(/\r?\n/, 1)[0] ?? '';
  if (
    fileName.toLowerCase().endsWith('.csv') ||
    (firstLine.includes(',') && trimmed.split(/\r?\n/).length >= 2 && /cnr|case|petitioner|court/i.test(firstLine))
  ) {
    const csvRows = parseCsvRows(trimmed);
    if (csvRows.length > 0) {
      const cases: LegalCase[] = [];
      const hearings: HearingEntry[] = [];
      csvRows.forEach((row, idx) => {
        const built = buildCaseFromObject(row, idx);
        cases.push(built.legalCase);
        hearings.push(...built.hearings);
      });
      return {
        cases,
        hearings,
        warnings,
        detectedFormat: 'eCourts CSV',
      };
    }
  }

  // 3. Try eCourts copied text / summary
  const textObjects = parseEcourtsPlainText(trimmed);
  if (textObjects.length > 0) {
    const cases: LegalCase[] = [];
    const hearings: HearingEntry[] = [];
    textObjects.forEach((obj, idx) => {
      const built = buildCaseFromObject(obj, idx);
      cases.push(built.legalCase);
      hearings.push(...built.hearings);
    });
    return {
      cases,
      hearings,
      warnings,
      detectedFormat: 'eCourts Text Summary',
    };
  }

  return {
    cases: [],
    hearings: [],
    warnings: [
      'Could not recognize an eCourts JSON, .txt backup, CSV, or Case Status text format. Download the sample eCourts backup file to check the supported structure.',
    ],
    detectedFormat: 'eCourts JSON/TXT',
  };
}

export function generateSampleEcourtsBackupText(): string {
  const today = getTodayIso();
  const nextWeek = addDaysIso(today, 5);
  const inTenDays = addDaysIso(today, 10);

  return JSON.stringify(
    {
      source: 'eCourts Services App Backup',
      exported_on: today,
      myCases: [
        {
          cino: 'MHNS010048292025',
          case_type: 'CS',
          reg_no: '412',
          reg_year: '2025',
          pet_name: 'Prakash Kulkarni',
          res_name: 'Suhas Deshpande & Ors.',
          pet_adv: 'Adv. K. Sindoliya',
          res_adv: 'Adv. S. M. Joshi',
          court_name: 'Civil Judge Senior Division, Nashik',
          court_no: 'Court Hall 04',
          purpose_name: 'Written Statement & Issues',
          date_of_filing: '14-03-2025',
          date_next_list: nextWeek,
          under_acts: 'Specific Relief Act Sec 34 · CPC Order VII Rule 11',
          case_status: 'Pending',
          history: [
            {
              business_date: '2025-11-12',
              purpose_name: 'Notice',
              business: 'Defendant appeared through counsel; time sought for Written Statement.',
              next_date: nextWeek,
            },
          ],
        },
        {
          cino: 'DLND030091422025',
          case_type: 'CC NI ACT',
          reg_no: '2085',
          reg_year: '2025',
          pet_name: 'Narmada Auto Components Pvt. Ltd.',
          res_name: 'Kiran Mobility Solutions',
          res_adv: 'Adv. Pankaj Verma',
          court_name: 'JMFC (NI Act Digital Court), Patiala House',
          court_no: 'Digital Court 03',
          purpose_name: 'Cross-Examination of CW-1',
          date_of_filing: '02-05-2025',
          date_next_list: inTenDays,
          under_acts: 'Negotiable Instruments Act Sec 138 & 141',
          case_status: 'Pending',
        },
      ],
    },
    null,
    2
  );
}
