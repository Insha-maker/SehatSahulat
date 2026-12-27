import { useState } from 'react';
import { CalendarPlus, Check, Clock } from 'lucide-react';
import type {
  ActiveReport,
  MedicineItem,
  ReminderPreferences,
  SavedReportRecord,
} from '../types/medical';
import {
  buildCombinedIcs,
  buildMedicineIcs,
  formatHourLabel,
  resolveDoseHours,
  triggerIcsDownload,
} from '../utils/medical';

interface RemindersViewProps {
  activeReport: ActiveReport | null;
  savedReports: SavedReportRecord[];
  prefs: ReminderPreferences;
  isSignedIn: boolean;
  onChangePrefs: (next: ReminderPreferences) => void;
  onGoToAnalyzer: () => void;
}

interface ReminderEntry {
  key: string;
  sourceTitle: string;
  medicine: MedicineItem;
}

const HOUR_CHOICES = Array.from({ length: 24 }, (_, h) => h);

export function RemindersView({
  activeReport,
  savedReports,
  prefs,
  isSignedIn,
  onChangePrefs,
  onGoToAnalyzer,
}: RemindersViewProps) {
  const [downloadedKey, setDownloadedKey] = useState<string | null>(null);

  // Deduplicate active report + saved history medicines cleanly
  const entries: ReminderEntry[] = [];
  const seen = new Set<string>();

  const pushReportMeds = (sourceTitle: string, meds: MedicineItem[]) => {
    for (const medicine of meds) {
      const signature = `${sourceTitle.toLowerCase()}::${medicine.name.toLowerCase()}`;
      if (seen.has(signature)) continue;
      seen.add(signature);
      entries.push({ key: signature, sourceTitle, medicine });
    }
  };

  if (activeReport && activeReport.medicines.length > 0) {
    pushReportMeds(activeReport.title, activeReport.medicines);
  }
  for (const report of savedReports) {
    if (report.medicines.length > 0) {
      pushReportMeds(report.title, report.medicines);
    }
  }

  const handleDownloadOne = (entry: ReminderEntry) => {
    const { filename, content } = buildMedicineIcs(entry.medicine, prefs);
    triggerIcsDownload(filename, content);
    setDownloadedKey(entry.key);
    window.setTimeout(() => setDownloadedKey(null), 1800);
  };

  const handleDownloadAll = () => {
    if (entries.length === 0) return;
    const { filename, content } = buildCombinedIcs(
      entries.map((e) => e.medicine),
      prefs,
      'sehatsahulat_all_reminders'
    );
    triggerIcsDownload(filename, content);
    setDownloadedKey('all');
    window.setTimeout(() => setDownloadedKey(null), 1800);
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0f2027]">
            Medicine reminders
          </h1>
          <p className="text-sm text-[#4b5f66] mt-1">
            Customize your default daily dose times and export recurring .ics reminders straight to your phone calendar.
          </p>
        </div>

        {entries.length > 0 && (
          <button
            type="button"
            onClick={handleDownloadAll}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0f766e] text-white text-sm font-semibold hover:bg-[#115e59] transition-colors self-start sm:self-auto whitespace-nowrap"
          >
            {downloadedKey === 'all' ? (
              <Check className="w-4 h-4" aria-hidden="true" />
            ) : (
              <CalendarPlus className="w-4 h-4" aria-hidden="true" />
            )}
            {downloadedKey === 'all' ? 'Downloaded schedule' : 'Download all (.ics)'}
          </button>
        )}
      </div>

      {/* Default dose times selector */}
      <div className="bg-white border border-[#d6e0de] rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-4 h-4 text-[#0f766e]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#0f2027]">
            Preferred dose times
          </h2>
          {isSignedIn && (
            <span className="text-xs text-[#4b5f66]">· Synced to your account</span>
          )}
        </div>

        <div className="grid sm:grid-cols-3 gap-4 max-w-2xl">
          {(
            [
              { key: 'morningHour', label: 'Morning dose', value: prefs.morningHour },
              { key: 'afternoonHour', label: 'Afternoon dose', value: prefs.afternoonHour },
              { key: 'eveningHour', label: 'Evening dose', value: prefs.eveningHour },
            ] as const
          ).map((slot) => (
            <div key={slot.key}>
              <label
                htmlFor={slot.key}
                className="block text-xs font-medium text-[#4b5f66] mb-1.5"
              >
                {slot.label}
              </label>
              <select
                id={slot.key}
                value={slot.value}
                onChange={(e) =>
                  onChangePrefs({
                    ...prefs,
                    [slot.key]: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#d6e0de] bg-[#f5f8f7] text-sm font-medium text-[#0f2027] tabular-nums"
              >
                {HOUR_CHOICES.map((h) => (
                  <option key={h} value={h}>
                    {formatHourLabel(h)}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>

      {/* Medicine schedule list */}
      <div className="bg-white border border-[#d6e0de] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#edf2f1] flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#0f2027]">
            Active medicines
          </h2>
          <span className="text-xs text-[#4b5f66] tabular-nums">
            {entries.length} scheduled
          </span>
        </div>

        {entries.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-[#0f2027] mb-1">
              No medicines loaded yet
            </p>
            <p className="text-xs text-[#4b5f66] mb-5 max-w-md mx-auto">
              Upload a prescription photo or open the sample prescription in the Analyzer to generate daily calendar reminders.
            </p>
            <button
              type="button"
              onClick={onGoToAnalyzer}
              className="px-4 py-2 rounded-lg bg-[#0f766e] text-white text-xs font-semibold hover:bg-[#115e59] transition-colors"
            >
              Open Analyzer
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#edf2f1]">
            {entries.map((entry) => {
              const hours = resolveDoseHours(entry.medicine, prefs);
              const isDownloaded = downloadedKey === entry.key;
              return (
                <li
                  key={entry.key}
                  className="px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[#4b5f66] truncate mb-1">
                      From {entry.sourceTitle}
                    </p>
                    <h3 className="text-base font-semibold text-[#0f2027]">
                      {entry.medicine.name}
                    </h3>
                    <p className="text-sm text-[#4b5f66] mt-0.5 tabular-nums">
                      {entry.medicine.dosage} · {entry.medicine.frequency} · {entry.medicine.durationDays}{' '}
                      {entry.medicine.durationDays === 1 ? 'day' : 'days'}
                    </p>
                    <p className="text-xs font-mono text-[#0f766e] mt-1.5 tabular-nums">
                      Daily times: {hours.map(formatHourLabel).join(' · ')}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDownloadOne(entry)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-[#d6e0de] bg-[#f5f8f7] text-xs font-semibold text-[#0f2027] hover:border-[#0f766e] hover:text-[#0f766e] transition-colors whitespace-nowrap shrink-0"
                  >
                    {isDownloaded ? (
                      <Check className="w-3.5 h-3.5 text-[#15803d]" aria-hidden="true" />
                    ) : (
                      <CalendarPlus className="w-3.5 h-3.5 text-[#0f766e]" aria-hidden="true" />
                    )}
                    {isDownloaded ? 'Added .ics' : 'Add reminder'}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
