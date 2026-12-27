export type LanguageCode = 'en' | 'roman' | 'ur';

export type DocumentType = 'Lab Report' | 'Prescription' | 'Mixed';

export type LabStatus = 'NORMAL' | 'HIGH' | 'LOW' | 'CRITICAL';

export type LabFilter = 'all' | 'attention' | 'normal';

export type AppSection = 'analyzer' | 'history' | 'reminders' | 'guide';

export interface LabValue {
  testName: string;
  result: string;
  unit: string;
  referenceRange: string;
  status: LabStatus;
  meaningEn: string;
  meaningRoman: string;
  meaningUr: string;
}

export interface MedicineItem {
  name: string;
  dosage: string;
  frequency: string;
  durationDays: number;
  instructionsEn: string;
  instructionsRoman: string;
  instructionsUr: string;
  timesPerDayHours: number[];
  isPrn: boolean;
}

export interface AnalysisResult {
  title: string;
  documentType: DocumentType;
  documentDate: string;
  summaryEn: string;
  summaryRomanUrdu: string;
  summaryUrdu: string;
  questionsForDoctor: string[];
  unclearNotes: string[];
  labValues: LabValue[];
  medicines: MedicineItem[];
}

export interface ActiveReport extends AnalysisResult {
  id?: string;
  sourceLabel: string;
  previewUrl?: string | null;
  isSample?: boolean;
  savedAt?: string;
  notes: string;
  abnormalCount: number;
}

export interface SavedReportRecord extends AnalysisResult {
  id: string;
  ownerId: string;
  sourceLabel: string;
  abnormalCount: number;
  notes: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface ReminderPreferences {
  morningHour: number;
  afternoonHour: number;
  eveningHour: number;
}

export interface UserProfileRecord extends ReminderPreferences {
  uid: string;
  displayName: string;
  preferredLanguage: LanguageCode;
  createdAtIso: string;
  updatedAtIso: string;
}
