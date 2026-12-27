import type {
  AnalysisResult,
  DocumentType,
  LabFilter,
  LabStatus,
  LabValue,
  LanguageCode,
  MedicineItem,
  ReminderPreferences,
  SavedReportRecord,
} from '../types/medical';

export const BLUEPRINT_LIMITS = {
  TITLE_MAX: 160,
  SOURCE_LABEL_MAX: 120,
  DOCUMENT_DATE_MAX: 64,
  SUMMARY_MAX: 4000,
  NOTES_MAX: 1500,
  DISPLAY_NAME_MAX: 120,
  QUESTION_ITEM_MAX: 400,
  QUESTIONS_MAX: 10,
  UNCLEAR_MAX: 10,
  LABS_MAX: 40,
  MEDS_MAX: 25,
  FIELD_SHORT_MAX: 180,
  FIELD_MED_MAX: 320,
  ID_PATTERN: /^[a-zA-Z0-9_-]{1,128}$/,
} as const;

export const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const DEFAULT_REMINDER_PREFS: ReminderPreferences = {
  morningHour: 9,
  afternoonHour: 14,
  eveningHour: 21,
};

function clampText(value: unknown, maxLen: number, fallback = ''): string {
  const str = typeof value === 'string' ? value.trim() : '';
  if (!str) return fallback;
  return str.length > maxLen ? str.slice(0, maxLen) : str;
}

function normalizeDocumentType(raw: unknown): DocumentType {
  if (raw === 'Lab Report' || raw === 'Prescription' || raw === 'Mixed') {
    return raw;
  }
  const s = typeof raw === 'string' ? raw.toLowerCase() : '';
  if (s.includes('mix') || (s.includes('lab') && s.includes('prescrip'))) return 'Mixed';
  if (s.includes('prescrip')) return 'Prescription';
  return 'Lab Report';
}

function normalizeLabStatus(raw: unknown): LabStatus {
  const s = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  if (s === 'HIGH' || s === 'LOW' || s === 'CRITICAL' || s === 'NORMAL') {
    return s;
  }
  return 'NORMAL';
}

function normalizeHours(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [9];
  const hours = raw
    .map((n) => Number(n))
    .filter((n) => Number.isFinite(n) && n >= 0 && n <= 23)
    .map((n) => Math.floor(n));
  const unique = Array.from(new Set(hours)).slice(0, 6).sort((a, b) => a - b);
  return unique.length > 0 ? unique : [9];
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function normalizeLabValue(raw: unknown): LabValue | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const testName = clampText(obj.testName ?? obj.test_name, BLUEPRINT_LIMITS.FIELD_SHORT_MAX);
  if (!testName) return null;
  const meaningEn = clampText(obj.meaningEn ?? obj.meaning_en, BLUEPRINT_LIMITS.FIELD_MED_MAX, 'Review this value with your doctor.');
  return {
    testName,
    result: clampText(obj.result ?? obj.value, BLUEPRINT_LIMITS.FIELD_SHORT_MAX, 'Not listed'),
    unit: clampText(obj.unit, 40, ''),
    referenceRange: clampText(obj.referenceRange ?? obj.reference_range, 80, 'Ref not shown'),
    status: normalizeLabStatus(obj.status),
    meaningEn,
    meaningRoman: clampText(obj.meaningRoman ?? obj.meaning_roman, BLUEPRINT_LIMITS.FIELD_MED_MAX, meaningEn),
    meaningUr: clampText(obj.meaningUr ?? obj.meaning_ur, BLUEPRINT_LIMITS.FIELD_MED_MAX, meaningEn),
  };
}

export function normalizeMedicine(raw: unknown): MedicineItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const name = clampText(obj.name, BLUEPRINT_LIMITS.FIELD_SHORT_MAX);
  if (!name) return null;
  const instructionsEn = clampText(
    obj.instructionsEn ?? obj.instructions_en ?? obj.instructions,
    BLUEPRINT_LIMITS.FIELD_MED_MAX,
    'Follow the exact label instructions from your pharmacist.'
  );
  return {
    name,
    dosage: clampText(obj.dosage, 120, 'As prescribed'),
    frequency: clampText(obj.frequency, 140, 'Daily as directed'),
    durationDays: clampInt(obj.durationDays ?? obj.duration_days, 1, 365, 5),
    instructionsEn,
    instructionsRoman: clampText(obj.instructionsRoman ?? obj.instructions_roman, BLUEPRINT_LIMITS.FIELD_MED_MAX, instructionsEn),
    instructionsUr: clampText(obj.instructionsUr ?? obj.instructions_ur, BLUEPRINT_LIMITS.FIELD_MED_MAX, instructionsEn),
    timesPerDayHours: normalizeHours(obj.timesPerDayHours ?? obj.times_per_day_hours),
    isPrn: Boolean(obj.isPrn ?? obj.is_prn),
  };
}

export function normalizeAnalysisResult(raw: unknown): AnalysisResult {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawLabs = Array.isArray(obj.labValues ?? obj.lab_values) ? (obj.labValues ?? obj.lab_values) as unknown[] : [];
  const rawMeds = Array.isArray(obj.medicines) ? obj.medicines as unknown[] : [];
  const rawQuestions = Array.isArray(obj.questionsForDoctor ?? obj.questions_for_doctor)
    ? (obj.questionsForDoctor ?? obj.questions_for_doctor) as unknown[]
    : [];
  const rawUnclear = Array.isArray(obj.unclearNotes ?? obj.unclear_notes)
    ? (obj.unclearNotes ?? obj.unclear_notes) as unknown[]
    : [];

  const labValues = rawLabs
    .map(normalizeLabValue)
    .filter((item): item is LabValue => item !== null)
    .slice(0, BLUEPRINT_LIMITS.LABS_MAX);

  const medicines = rawMeds
    .map(normalizeMedicine)
    .filter((item): item is MedicineItem => item !== null)
    .slice(0, BLUEPRINT_LIMITS.MEDS_MAX);

  const questionsForDoctor = rawQuestions
    .map((q) => clampText(q, BLUEPRINT_LIMITS.QUESTION_ITEM_MAX))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.QUESTIONS_MAX);

  const unclearNotes = rawUnclear
    .map((u) => clampText(u, BLUEPRINT_LIMITS.QUESTION_ITEM_MAX))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.UNCLEAR_MAX);

  const summaryEn = clampText(
    obj.summaryEn ?? obj.summary_en,
    BLUEPRINT_LIMITS.SUMMARY_MAX,
    'Summary could not be extracted from this image. Please retry with a clearer photo.'
  );

  const documentType = normalizeDocumentType(obj.documentType ?? obj.document_type);
  const fallbackTitle = `${documentType} Summary`;

  return {
    title: clampText(obj.title, BLUEPRINT_LIMITS.TITLE_MAX, fallbackTitle),
    documentType,
    documentDate: clampText(obj.documentDate ?? obj.document_date, BLUEPRINT_LIMITS.DOCUMENT_DATE_MAX, ''),
    summaryEn,
    summaryRomanUrdu: clampText(obj.summaryRomanUrdu ?? obj.summary_roman_urdu, BLUEPRINT_LIMITS.SUMMARY_MAX, summaryEn),
    summaryUrdu: clampText(obj.summaryUrdu ?? obj.summary_urdu, BLUEPRINT_LIMITS.SUMMARY_MAX, summaryEn),
    questionsForDoctor,
    unclearNotes,
    labValues,
    medicines,
  };
}

export function countAbnormalLabs(labs: LabValue[]): number {
  return labs.filter((l) => l.status !== 'NORMAL').length;
}

export function filterLabValues(labs: LabValue[], filter: LabFilter): LabValue[] {
  if (filter === 'attention') {
    return labs.filter((l) => l.status !== 'NORMAL');
  }
  if (filter === 'normal') {
    return labs.filter((l) => l.status === 'NORMAL');
  }
  return labs;
}

export function filterReports(
  reports: SavedReportRecord[],
  search: string,
  docType: DocumentType | 'All'
): SavedReportRecord[] {
  const q = search.trim().toLowerCase();
  return reports.filter((report) => {
    if (docType !== 'All' && report.documentType !== docType) return false;
    if (!q) return true;
    return (
      report.title.toLowerCase().includes(q) ||
      report.sourceLabel.toLowerCase().includes(q) ||
      report.summaryEn.toLowerCase().includes(q) ||
      report.medicines.some((m) => m.name.toLowerCase().includes(q)) ||
      report.labValues.some((l) => l.testName.toLowerCase().includes(q))
    );
  });
}

export function validateUploadFile(file: { type: string; size: number } | null): string | null {
  if (!file) {
    return 'Please select or capture a photo of a prescription or lab report first.';
  }
  if (!ALLOWED_IMAGE_MIMES.includes(file.type as (typeof ALLOWED_IMAGE_MIMES)[number])) {
    return 'Unsupported file format. Please upload a JPG, PNG, or WebP image.';
  }
  if (file.size <= 0) {
    return 'The selected image appears to be empty.';
  }
  if (file.size > 8 * 1024 * 1024) {
    return 'Image exceeds the 8 MB limit. Please upload a smaller photo.';
  }
  return null;
}

export function getSummaryByLanguage(report: AnalysisResult, lang: LanguageCode): string {
  if (lang === 'roman') return report.summaryRomanUrdu || report.summaryEn;
  if (lang === 'ur') return report.summaryUrdu || report.summaryEn;
  return report.summaryEn;
}

export function getLabMeaningByLanguage(lab: LabValue, lang: LanguageCode): string {
  if (lang === 'roman') return lab.meaningRoman || lab.meaningEn;
  if (lang === 'ur') return lab.meaningUr || lab.meaningEn;
  return lab.meaningEn;
}

export function getMedInstructionByLanguage(med: MedicineItem, lang: LanguageCode): string {
  if (lang === 'roman') return med.instructionsRoman || med.instructionsEn;
  if (lang === 'ur') return med.instructionsUr || med.instructionsEn;
  return med.instructionsEn;
}

export function resolveDoseHours(med: MedicineItem, prefs: ReminderPreferences): number[] {
  const count = med.timesPerDayHours.length;
  if (count === 1) return [clampInt(prefs.morningHour, 0, 23, 9)];
  if (count === 2) {
    return [
      clampInt(prefs.morningHour, 0, 23, 9),
      clampInt(prefs.eveningHour, 0, 23, 21),
    ];
  }
  if (count === 3) {
    return [
      clampInt(prefs.morningHour, 0, 23, 9),
      clampInt(prefs.afternoonHour, 0, 23, 14),
      clampInt(prefs.eveningHour, 0, 23, 21),
    ];
  }
  return med.timesPerDayHours.map((h) => clampInt(h, 0, 23, 9));
}

export function formatHourLabel(hour: number): string {
  const h = clampInt(hour, 0, 23, 9);
  const period = h >= 12 ? 'PM' : 'AM';
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${display}:00 ${period}`;
}

export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function formatIcsLocalDateTime(baseDate: Date, hour: number): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${baseDate.getFullYear()}${pad(baseDate.getMonth() + 1)}${pad(baseDate.getDate())}T${pad(hour)}0000`;
}

function sanitizeFileSlug(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return cleaned || 'medicine';
}

export function buildMedicineEvents(
  med: MedicineItem,
  prefs: ReminderPreferences,
  startDate = new Date()
): string[] {
  const hours = resolveDoseHours(med, prefs);
  const firstDay = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + 1);
  const count = clampInt(med.durationDays, 1, 365, 5);
  const slug = sanitizeFileSlug(med.name);
  const desc = escapeIcsText(
    `${med.frequency}. ${med.instructionsEn}${med.isPrn ? ' (Only as needed — PRN)' : ''}`
  );
  const summary = escapeIcsText(`Take ${med.name} (${med.dosage})`);

  return hours.map((hour, idx) => {
    const dtStart = formatIcsLocalDateTime(firstDay, hour);
    const uid = `sehatsahulat-${slug}-${hour}-${idx}@gdgcloud.local`;
    return [
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${formatIcsLocalDateTime(startDate, startDate.getHours())}Z`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${desc}`,
      `DTSTART:${dtStart}`,
      'DURATION:PT15M',
      `RRULE:FREQ=DAILY;COUNT=${count}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${summary}`,
      'TRIGGER:-PT5M',
      'END:VALARM',
      'END:VEVENT',
    ].join('\r\n');
  });
}

export function buildMedicineIcs(
  med: MedicineItem,
  prefs: ReminderPreferences,
  startDate = new Date()
): { filename: string; content: string } {
  const events = buildMedicineEvents(med, prefs, startDate);
  const content = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SehatSahulat//Medicine Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\r\n');

  return {
    filename: `${sanitizeFileSlug(med.name)}_reminder.ics`,
    content,
  };
}

export function buildCombinedIcs(
  meds: MedicineItem[],
  prefs: ReminderPreferences,
  label = 'sehatsahulat_schedule',
  startDate = new Date()
): { filename: string; content: string } {
  const events = meds.flatMap((med) => buildMedicineEvents(med, prefs, startDate));
  const content = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SehatSahulat//Medicine Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\r\n');

  return {
    filename: `${sanitizeFileSlug(label)}.ics`,
    content,
  };
}

export function sanitizeReportForFirestore(report: {
  title: string;
  documentType: DocumentType;
  sourceLabel: string;
  documentDate: string;
  summaryEn: string;
  summaryRomanUrdu: string;
  summaryUrdu: string;
  questionsForDoctor: string[];
  unclearNotes: string[];
  labValues: LabValue[];
  medicines: MedicineItem[];
  notes: string;
}) {
  const normalized = normalizeAnalysisResult(report);
  return {
    title: clampText(normalized.title, BLUEPRINT_LIMITS.TITLE_MAX, `${normalized.documentType} Summary`),
    documentType: normalized.documentType,
    sourceLabel: clampText(report.sourceLabel, BLUEPRINT_LIMITS.SOURCE_LABEL_MAX, 'Uploaded photo'),
    documentDate: clampText(normalized.documentDate, BLUEPRINT_LIMITS.DOCUMENT_DATE_MAX, ''),
    summaryEn: normalized.summaryEn,
    summaryRomanUrdu: normalized.summaryRomanUrdu,
    summaryUrdu: normalized.summaryUrdu,
    questionsForDoctor: normalized.questionsForDoctor,
    unclearNotes: normalized.unclearNotes,
    labValues: normalized.labValues,
    medicines: normalized.medicines,
    abnormalCount: Math.min(countAbnormalLabs(normalized.labValues), BLUEPRINT_LIMITS.LABS_MAX),
    notes: clampText(report.notes, BLUEPRINT_LIMITS.NOTES_MAX, ''),
  };
}

export function triggerIcsDownload(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatReadableDate(iso: string): string {
  if (!iso) return 'Just now';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
