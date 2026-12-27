import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  BookmarkPlus,
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import type {
  ActiveReport,
  LabFilter,
  LabStatus,
  LanguageCode,
  ReminderPreferences,
} from '../types/medical';
import {
  buildCombinedIcs,
  buildMedicineIcs,
  filterLabValues,
  formatHourLabel,
  getLabMeaningByLanguage,
  getMedInstructionByLanguage,
  getSummaryByLanguage,
  resolveDoseHours,
  triggerIcsDownload,
} from '../utils/medical';

interface ReportResultsProps {
  report: ActiveReport;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  reminderPrefs: ReminderPreferences;
  isSignedIn: boolean;
  isSaved: boolean;
  isSaving: boolean;
  onSaveToHistory: () => void;
  onUpdateSavedMeta?: (reportId: string, title: string, notes: string) => Promise<void>;
  onRequireSignIn: () => void;
}

const LANGUAGE_OPTIONS: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'roman', label: 'Roman Urdu' },
  { code: 'ur', label: 'اردو' },
];

const LAB_STATUS_STYLE: Record<
  LabStatus,
  { label: string; textClass: string; Icon: typeof CheckCircle2 }
> = {
  NORMAL: {
    label: 'Normal',
    textClass: 'text-[#15803d]',
    Icon: CheckCircle2,
  },
  HIGH: {
    label: 'High',
    textClass: 'text-[#b45309]',
    Icon: AlertTriangle,
  },
  LOW: {
    label: 'Low',
    textClass: 'text-[#b45309]',
    Icon: AlertTriangle,
  },
  CRITICAL: {
    label: 'Critical',
    textClass: 'text-[#b91c1c]',
    Icon: ShieldAlert,
  },
};

export function ReportResults({
  report,
  language,
  onLanguageChange,
  reminderPrefs,
  isSignedIn,
  isSaved,
  isSaving,
  onSaveToHistory,
  onUpdateSavedMeta,
  onRequireSignIn,
}: ReportResultsProps) {
  const [labFilter, setLabFilter] = useState<LabFilter>('all');
  const [showPhoto, setShowPhoto] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloadedKey, setDownloadedKey] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState(report.notes || '');
  const [titleDraft, setTitleDraft] = useState(report.title || '');
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesSavedFlag, setNotesSavedFlag] = useState(false);

  useEffect(() => {
    setNotesDraft(report.notes || '');
    setTitleDraft(report.title || '');
    setLabFilter('all');
    setNotesSavedFlag(false);
  }, [report.id, report.title, report.notes]);

  const summary = getSummaryByLanguage(report, language);
  const filteredLabs = filterLabValues(report.labValues, labFilter);
  const attentionCount = report.labValues.filter((l) => l.status !== 'NORMAL').length;
  const normalCount = report.labValues.length - attentionCount;

  const handleCopySummary = async () => {
    const text = [
      `${report.title} (${report.documentType})`,
      report.documentDate ? `Date: ${report.documentDate}` : '',
      '',
      summary,
      '',
      report.questionsForDoctor.length
        ? `Questions for doctor:\n${report.questionsForDoctor.map((q, i) => `${i + 1}. ${q}`).join('\n')}`
        : '',
      '',
      'Educational summary only — confirm with your doctor or pharmacist.',
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadSingleMed = (idx: number) => {
    const med = report.medicines[idx];
    if (!med) return;
    const { filename, content } = buildMedicineIcs(med, reminderPrefs);
    triggerIcsDownload(filename, content);
    setDownloadedKey(`med-${idx}`);
    window.setTimeout(() => setDownloadedKey(null), 1800);
  };

  const handleDownloadAllMeds = () => {
    if (report.medicines.length === 0) return;
    const { filename, content } = buildCombinedIcs(
      report.medicines,
      reminderPrefs,
      report.title || 'sehatsahulat_schedule'
    );
    triggerIcsDownload(filename, content);
    setDownloadedKey('all');
    window.setTimeout(() => setDownloadedKey(null), 1800);
  };

  const handleSaveNotes = async () => {
    if (!report.id || !isSaved || !onUpdateSavedMeta) return;
    setSavingNotes(true);
    try {
      await onUpdateSavedMeta(report.id, titleDraft.trim() || report.title, notesDraft);
      setNotesSavedFlag(true);
      window.setTimeout(() => setNotesSavedFlag(false), 2000);
    } finally {
      setSavingNotes(false);
    }
  };

  return (
    <section
      aria-label="Document explanation results"
      className="bg-white border border-[#d6e0de] rounded-xl overflow-hidden"
    >
      {/* Results top header */}
      <div className="px-6 sm:px-8 py-6 border-b border-[#edf2f1] flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#4b5f66] mb-2">
            <span className="text-[#0f766e]">{report.documentType}</span>
            {report.documentDate && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{report.documentDate}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{report.sourceLabel}</span>
            {attentionCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#b45309] tabular-nums">
                  {attentionCount} {attentionCount === 1 ? 'value' : 'values'} to review
                </span>
              </>
            )}
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#0f2027]">
            {report.title}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          {report.previewUrl && (
            <button
              type="button"
              onClick={() => setShowPhoto((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#d6e0de] bg-white text-xs font-medium text-[#0f2027] hover:bg-[#f5f8f7] transition-colors whitespace-nowrap"
            >
              {showPhoto ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showPhoto ? 'Hide photo' : 'View photo'}
            </button>
          )}
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#d6e0de] bg-white text-xs font-medium text-[#0f2027] hover:bg-[#f5f8f7] transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#15803d]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#d6e0de] bg-white text-xs font-medium text-[#0f2027] hover:bg-[#f5f8f7] transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
          {isSaved ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#e6f4f2] text-xs font-semibold text-[#0f766e] whitespace-nowrap">
              <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Saved
            </span>
          ) : (
            <button
              type="button"
              onClick={isSignedIn ? onSaveToHistory : onRequireSignIn}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0f766e] text-white text-xs font-semibold hover:bg-[#115e59] transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
              {isSaving ? 'Saving...' : isSignedIn ? 'Save to history' : 'Sign in to save'}
            </button>
          )}
        </div>
      </div>

      {/* Main body */}
      <div className={`grid ${showPhoto && report.previewUrl ? 'lg:grid-cols-12' : 'grid-cols-1'}`}>
        {showPhoto && report.previewUrl && (
          <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#edf2f1] bg-[#f5f8f7] p-6">
            <p className="text-xs font-medium text-[#4b5f66] mb-3">
              Original uploaded document
            </p>
            <div className="rounded-lg border border-[#d6e0de] bg-white overflow-hidden">
              <img
                src={report.previewUrl}
                alt={`Original image for ${report.title}`}
                referrerPolicy="no-referrer"
                className="w-full h-auto object-contain max-h-[540px]"
              />
            </div>
          </aside>
        )}

        <div className={`${showPhoto && report.previewUrl ? 'lg:col-span-8' : ''} divide-y divide-[#edf2f1]`}>
          {/* Summary & Language Switcher */}
          <div className="px-6 sm:px-8 py-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <h3 className="text-base font-semibold text-[#0f2027]">
                Plain-language summary
              </h3>

              <div
                role="tablist"
                aria-label="Explanation language"
                className="inline-flex items-center p-1 rounded-lg bg-[#edf2f1] gap-1"
              >
                {LANGUAGE_OPTIONS.map((opt) => {
                  const active = language === opt.code;
                  return (
                    <button
                      key={opt.code}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      onClick={() => onLanguageChange(opt.code)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white text-[#0f2027]'
                          : 'text-[#4b5f66] hover:text-[#0f2027]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <p
              className={`text-[#1f3138] leading-relaxed max-w-[72ch] ${
                language === 'ur' ? 'urdu-text max-w-none' : 'text-[15px]'
              }`}
            >
              {summary}
            </p>

            {/* Unclear handwriting / blurred rows alert */}
            {report.unclearNotes.length > 0 && (
              <div className="mt-5 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-4 py-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#92400e] mb-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Unreadable or uncertain details — verify with your lab or pharmacist</span>
                </div>
                <ul className="space-y-1 text-sm text-[#78350f] list-disc list-inside">
                  {report.unclearNotes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Questions to ask your doctor */}
            {report.questionsForDoctor.length > 0 && (
              <div className="mt-6">
                <h4 className="text-sm font-semibold text-[#0f2027] mb-2.5">
                  Questions to ask your doctor
                </h4>
                <ol className="space-y-2 text-sm text-[#4b5f66] list-decimal list-inside">
                  {report.questionsForDoctor.map((question, idx) => (
                    <li key={idx} className="leading-relaxed">
                      <span className="text-[#0f2027]">{question}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>

          {/* Lab Values Table */}
          {report.labValues.length > 0 && (
            <div className="px-6 sm:px-8 py-6">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-base font-semibold text-[#0f2027]">
                    Lab test breakdown
                  </h3>
                  <p className="text-xs text-[#4b5f66] tabular-nums mt-0.5">
                    {report.labValues.length} tests extracted · {attentionCount} flagged · {normalCount} normal
                  </p>
                </div>

                <div className="inline-flex items-center p-1 rounded-lg bg-[#edf2f1] gap-1 no-print">
                  {(
                    [
                      { id: 'all', label: `All (${report.labValues.length})` },
                      { id: 'attention', label: `Attention (${attentionCount})` },
                      { id: 'normal', label: `Normal (${normalCount})` },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLabFilter(opt.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                        labFilter === opt.id
                          ? 'bg-white text-[#0f2027]'
                          : 'text-[#4b5f66] hover:text-[#0f2027]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredLabs.length === 0 ? (
                <p className="text-sm text-[#4b5f66] py-6">
                  No lab rows match this filter.
                </p>
              ) : (
                <div className="overflow-x-auto -mx-2 px-2">
                  <table className="w-full text-left border-collapse min-w-[640px]">
                    <thead>
                      <tr className="border-b border-[#d6e0de] text-xs font-semibold text-[#4b5f66]">
                        <th className="py-2.5 pr-4">Test</th>
                        <th className="py-2.5 px-3 text-right">Result</th>
                        <th className="py-2.5 px-3">Reference</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th
                          className={`py-2.5 pl-3 ${
                            language === 'ur' ? 'text-right font-urdu text-sm font-semibold' : ''
                          }`}
                        >
                          {language === 'ur' ? 'مطلب' : 'Meaning'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#edf2f1] text-sm">
                      {filteredLabs.map((lab, idx) => {
                        const style = LAB_STATUS_STYLE[lab.status];
                        const StatusIcon = style.Icon;
                        const meaning = getLabMeaningByLanguage(lab, language);
                        return (
                          <tr
                            key={`${lab.testName}-${idx}`}
                            className="hover:bg-[#f9fbfb] transition-colors align-top"
                          >
                            <td className="py-3.5 pr-4 font-medium text-[#0f2027] whitespace-nowrap">
                              {lab.testName}
                            </td>
                            <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#0f2027] whitespace-nowrap">
                              {lab.result}
                              {lab.unit ? (
                                <span className="text-xs text-[#4b5f66] ml-1">
                                  {lab.unit}
                                </span>
                              ) : null}
                            </td>
                            <td className="py-3.5 px-3 font-mono text-xs tabular-nums text-[#4b5f66] whitespace-nowrap">
                              {lab.referenceRange}
                            </td>
                            <td className="py-3.5 px-3 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 text-xs font-semibold ${style.textClass}`}
                              >
                                <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                {style.label}
                              </span>
                            </td>
                            <td
                              className={`py-3.5 pl-3 text-[#4b5f66] leading-relaxed ${
                                language === 'ur' ? 'urdu-text text-sm' : 'text-sm'
                              }`}
                            >
                              {meaning}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Medicines & ICS Reminders */}
          {report.medicines.length > 0 && (
            <div className="px-6 sm:px-8 py-6">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-base font-semibold text-[#0f2027]">
                    Medicines &amp; calendar reminders
                  </h3>
                  <p className="text-xs text-[#4b5f66] mt-0.5 tabular-nums">
                    {report.medicines.length}{' '}
                    {report.medicines.length === 1 ? 'medicine' : 'medicines'} · Downloads standard .ics alarms for Google or Apple Calendar
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadAllMeds}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#0f766e] text-xs font-semibold text-[#0f766e] hover:bg-[#e6f4f2] transition-colors whitespace-nowrap no-print"
                >
                  {downloadedKey === 'all' ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {downloadedKey === 'all' ? 'Schedule downloaded' : 'Download all (.ics)'}
                </button>
              </div>

              <div className="divide-y divide-[#edf2f1] border-t border-b border-[#edf2f1]">
                {report.medicines.map((med, idx) => {
                  const hours = resolveDoseHours(med, reminderPrefs);
                  const instruction = getMedInstructionByLanguage(med, language);
                  const isDownloaded = downloadedKey === `med-${idx}`;
                  return (
                    <div
                      key={`${med.name}-${idx}`}
                      className="py-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <h4 className="text-sm font-semibold text-[#0f2027]">
                            {med.name}
                          </h4>
                          <span className="text-xs text-[#4b5f66] font-mono tabular-nums">
                            {med.dosage}
                          </span>
                          {med.isPrn && (
                            <span className="text-xs font-medium text-[#b45309]">
                              · As needed (PRN)
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#4b5f66] mt-1 tabular-nums">
                          {med.frequency} · {med.durationDays} {med.durationDays === 1 ? 'day' : 'days'} ·{' '}
                          {hours.map(formatHourLabel).join(', ')}
                        </p>
                        <p
                          className={`mt-2 text-[#1f3138] ${
                            language === 'ur' ? 'urdu-text text-sm' : 'text-sm leading-relaxed'
                          }`}
                        >
                          {instruction}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDownloadSingleMed(idx)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#f5f8f7] border border-[#d6e0de] text-xs font-semibold text-[#0f2027] hover:border-[#0f766e] hover:text-[#0f766e] transition-colors whitespace-nowrap shrink-0 no-print"
                      >
                        {isDownloaded ? (
                          <Check className="w-3.5 h-3.5 text-[#15803d]" aria-hidden="true" />
                        ) : (
                          <CalendarPlus className="w-3.5 h-3.5 text-[#0f766e]" aria-hidden="true" />
                        )}
                        {isDownloaded ? 'Added .ics' : 'Add reminder'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Personal Notes (editable for saved reports) */}
          {isSaved && report.id && onUpdateSavedMeta && (
            <div className="px-6 sm:px-8 py-6 bg-[#f9fbfb] no-print">
              <div className="flex items-center justify-between gap-4 mb-3">
                <h3 className="text-sm font-semibold text-[#0f2027]">
                  Personal notes
                </h3>
                {notesSavedFlag && (
                  <span className="text-xs font-medium text-[#15803d]">
                    Notes updated
                  </span>
                )}
              </div>
              <div className="grid gap-3 max-w-2xl">
                <div>
                  <label
                    htmlFor="saved-report-title"
                    className="block text-xs font-medium text-[#4b5f66] mb-1"
                  >
                    Report title
                  </label>
                  <input
                    id="saved-report-title"
                    type="text"
                    maxLength={160}
                    value={titleDraft}
                    onChange={(e) => setTitleDraft(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#d6e0de] bg-white text-sm text-[#0f2027]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="saved-report-notes"
                    className="block text-xs font-medium text-[#4b5f66] mb-1"
                  >
                    Doctor visit notes or symptoms
                  </label>
                  <textarea
                    id="saved-report-notes"
                    rows={3}
                    maxLength={1500}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    placeholder="e.g., Follow up with Dr. Ahmed next Tuesday with B12 lab result."
                    className="w-full px-3 py-2 rounded-lg border border-[#d6e0de] bg-white text-sm text-[#0f2027]"
                  />
                </div>
                <div>
                  <button
                    type="button"
                    onClick={handleSaveNotes}
                    disabled={savingNotes}
                    className="px-4 py-2 rounded-lg bg-[#0f766e] text-white text-xs font-semibold hover:bg-[#115e59] transition-colors disabled:opacity-60"
                  >
                    {savingNotes ? 'Saving...' : 'Update notes'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
