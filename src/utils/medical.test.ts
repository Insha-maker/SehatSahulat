import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCombinedIcs,
  buildMedicineIcs,
  countAbnormalLabs,
  escapeIcsText,
  filterLabValues,
  filterReports,
  formatHourLabel,
  normalizeAnalysisResult,
  resolveDoseHours,
  sanitizeReportForFirestore,
  validateUploadFile,
} from './medical';
import type { MedicineItem, SavedReportRecord } from '../types/medical';

test('normalizeAnalysisResult handles snake_case Gemini output and clamps bounds', () => {
  const result = normalizeAnalysisResult({
    title: 'Sample CBC Panel',
    document_type: 'Lab Report',
    document_date: '24 Oct 2023',
    summary_en: 'Plain English summary.',
    summary_roman_urdu: 'Aasaan Roman Urdu summary.',
    summary_urdu: 'آسان اردو خلاصہ۔',
    questions_for_doctor: ['Q1', ''],
    unclear_notes: ['Blurred bottom rows'],
    lab_values: [
      {
        test_name: 'Hemoglobin',
        value: '14.1',
        unit: 'g/dL',
        reference_range: '13.5-17.5',
        status: 'normal',
        meaning_en: 'Normal red blood cell protein.',
        meaning_roman: 'Khoon mein hemoglobin bilkul theek hai.',
        meaning_ur: 'ہیموگلوبن نارمل ہے۔',
      },
      {
        test_name: 'MCV',
        value: '100',
        unit: 'fL',
        reference_range: '60-90',
        status: 'HIGH',
        meaning_en: 'Red blood cells are larger than usual.',
      },
    ],
    medicines: [],
  });

  assert.equal(result.documentType, 'Lab Report');
  assert.equal(result.labValues.length, 2);
  assert.equal(result.labValues[0].status, 'NORMAL');
  assert.equal(result.labValues[1].status, 'HIGH');
  assert.equal(result.questionsForDoctor.length, 1);
  assert.equal(countAbnormalLabs(result.labValues), 1);
});

test('filterLabValues separates attention and normal rows accurately', () => {
  const normalized = normalizeAnalysisResult({
    lab_values: [
      { test_name: 'A', value: '1', status: 'NORMAL' },
      { test_name: 'B', value: '2', status: 'LOW' },
      { test_name: 'C', value: '3', status: 'CRITICAL' },
    ],
  });
  assert.equal(filterLabValues(normalized.labValues, 'all').length, 3);
  assert.equal(filterLabValues(normalized.labValues, 'attention').length, 2);
  assert.equal(filterLabValues(normalized.labValues, 'normal').length, 1);
});

test('validateUploadFile rejects missing, unsupported, empty, and oversized files', () => {
  assert.ok(validateUploadFile(null));
  assert.ok(validateUploadFile({ type: 'application/pdf', size: 1024 }));
  assert.ok(validateUploadFile({ type: 'image/png', size: 0 }));
  assert.ok(validateUploadFile({ type: 'image/jpeg', size: 9 * 1024 * 1024 }));
  assert.equal(validateUploadFile({ type: 'image/jpeg', size: 250000 }), null);
  assert.equal(validateUploadFile({ type: 'image/webp', size: 250000 }), null);
});

test('escapeIcsText and buildMedicineIcs produce valid RFC 5545 calendar data', () => {
  assert.equal(escapeIcsText('Take 1, after; meal\nwith water'), 'Take 1\\, after\\; meal\\nwith water');

  const med: MedicineItem = {
    name: 'Amoxicillin 500mg',
    dosage: '1 capsule',
    frequency: 'Three times daily',
    durationDays: 14,
    instructionsEn: 'Take with food, finish full course.',
    instructionsRoman: 'Khane ke saath lein.',
    instructionsUr: 'کھانے کے ساتھ لیں۔',
    timesPerDayHours: [8, 14, 20],
    isPrn: false,
  };

  const prefs = { morningHour: 8, afternoonHour: 13, eveningHour: 20 };
  assert.deepEqual(resolveDoseHours(med, prefs), [8, 13, 20]);
  assert.equal(formatHourLabel(0), '12:00 AM');
  assert.equal(formatHourLabel(13), '1:00 PM');

  const ics = buildMedicineIcs(med, prefs, new Date(2026, 11, 27, 10, 0, 0));
  assert.equal(ics.filename, 'amoxicillin_500mg_reminder.ics');
  assert.ok(ics.content.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.content.includes('RRULE:FREQ=DAILY;COUNT=14'));
  assert.ok(ics.content.includes('DTSTART:20261228T080000'));
  assert.ok(ics.content.includes('DTSTART:20261228T130000'));
  assert.ok(ics.content.includes('DTSTART:20261228T200000'));
  assert.ok(ics.content.includes('Take with food\\, finish full course.'));

  const combined = buildCombinedIcs([med, { ...med, name: 'Paracetamol 500mg', timesPerDayHours: [9, 21] }], prefs, 'clinic_plan');
  assert.equal(combined.filename, 'clinic_plan.ics');
  assert.equal(combined.content.match(/BEGIN:VEVENT/g)?.length, 5);
});

test('filterReports filters by document type and keyword across medicines and labs', () => {
  const reports: SavedReportRecord[] = [
    {
      id: 'r1',
      ownerId: 'u1',
      title: 'CBC Blood Panel',
      documentType: 'Lab Report',
      sourceLabel: 'cbc.jpg',
      documentDate: '24 Oct 2023',
      summaryEn: 'Mild macrocytosis flagged.',
      summaryRomanUrdu: '',
      summaryUrdu: '',
      questionsForDoctor: [],
      unclearNotes: [],
      labValues: [
        {
          testName: 'Hemoglobin',
          result: '14.1',
          unit: 'g/dL',
          referenceRange: '13.5-17.5',
          status: 'NORMAL',
          meaningEn: 'Normal',
          meaningRoman: 'Normal',
          meaningUr: 'نارمل',
        },
      ],
      medicines: [],
      abnormalCount: 1,
      notes: '',
      createdAtIso: '2026-12-20T00:00:00Z',
      updatedAtIso: '2026-12-20T00:00:00Z',
    },
    {
      id: 'r2',
      ownerId: 'u1',
      title: 'Sinusitis Prescription',
      documentType: 'Prescription',
      sourceLabel: 'rx.jpg',
      documentDate: '24 May 2024',
      summaryEn: 'Antibiotic and fever relief.',
      summaryRomanUrdu: '',
      summaryUrdu: '',
      questionsForDoctor: [],
      unclearNotes: [],
      labValues: [],
      medicines: [
        {
          name: 'Amoxicillin 500mg',
          dosage: '1 capsule',
          frequency: 'TDS',
          durationDays: 14,
          instructionsEn: 'With food',
          instructionsRoman: 'Khane ke baad',
          instructionsUr: 'کھانے کے ساتھ',
          timesPerDayHours: [8, 14, 20],
          isPrn: false,
        },
      ],
      abnormalCount: 0,
      notes: '',
      createdAtIso: '2026-12-21T00:00:00Z',
      updatedAtIso: '2026-12-21T00:00:00Z',
    },
  ];

  assert.equal(filterReports(reports, 'amox', 'All').length, 1);
  assert.equal(filterReports(reports, 'hemoglobin', 'Lab Report').length, 1);
  assert.equal(filterReports(reports, 'hemoglobin', 'Prescription').length, 0);
});

test('sanitizeReportForFirestore enforces blueprint string length limits', () => {
  const payload = sanitizeReportForFirestore({
    title: 'x'.repeat(240),
    documentType: 'Lab Report',
    sourceLabel: 's'.repeat(200),
    documentDate: 'd'.repeat(100),
    summaryEn: 'e'.repeat(4500),
    summaryRomanUrdu: 'r',
    summaryUrdu: 'u',
    questionsForDoctor: Array.from({ length: 15 }, (_, i) => `Q${i}`),
    unclearNotes: [],
    labValues: [],
    medicines: [],
    notes: 'n'.repeat(2000),
  });

  assert.equal(payload.title.length, 160);
  assert.equal(payload.sourceLabel.length, 120);
  assert.equal(payload.documentDate.length, 64);
  assert.equal(payload.summaryEn.length, 4000);
  assert.equal(payload.notes.length, 1500);
  assert.equal(payload.questionsForDoctor.length, 10);
});
