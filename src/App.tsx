import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ArrowRight } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HistoryView } from './components/HistoryView';
import { RemindersView } from './components/RemindersView';
import { ReportResults } from './components/ReportResults';
import { SafetyGuideView } from './components/SafetyGuideView';
import { UploadPanel } from './components/UploadPanel';
import { SAMPLE_DOCUMENTS, type SampleDocument } from './data/sampleReports';
import {
  auth,
  deleteUserReport,
  ensureUserProfile,
  listUserReports,
  saveUserReport,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
  updateUserPreferences,
  updateUserReportMeta,
} from './lib/firebase';
import type {
  ActiveReport,
  AppSection,
  LanguageCode,
  ReminderPreferences,
  SavedReportRecord,
} from './types/medical';
import {
  countAbnormalLabs,
  DEFAULT_REMINDER_PREFS,
  normalizeAnalysisResult,
} from './utils/medical';

const PREFS_STORAGE_KEY = 'sehatsahulat_reminder_prefs';

function loadLocalPrefs(): ReminderPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_REMINDER_PREFS;
    const parsed = JSON.parse(raw) as Partial<ReminderPreferences>;
    return {
      morningHour:
        typeof parsed.morningHour === 'number' ? parsed.morningHour : DEFAULT_REMINDER_PREFS.morningHour,
      afternoonHour:
        typeof parsed.afternoonHour === 'number' ? parsed.afternoonHour : DEFAULT_REMINDER_PREFS.afternoonHour,
      eveningHour:
        typeof parsed.eveningHour === 'number' ? parsed.eveningHour : DEFAULT_REMINDER_PREFS.eveningHour,
    };
  } catch {
    return DEFAULT_REMINDER_PREFS;
  }
}

function readFileAsBase64(file: File): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve({
        dataUrl: result,
        base64,
        mimeType: file.type || 'image/jpeg',
      });
    };
    reader.readAsDataURL(file);
  });
}

function SehatSahulatApp() {
  const [activeSection, setActiveSection] = useState<AppSection>('analyzer');
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [reminderPrefs, setReminderPrefs] = useState<ReminderPreferences>(loadLocalPrefs);

  // Auth & Firestore state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [savedReports, setSavedReports] = useState<SavedReportRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // Upload & analysis state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<ActiveReport | null>(null);
  const [isSavingReport, setIsSavingReport] = useState(false);
  const [savedReportIds, setSavedReportIds] = useState<Set<string>>(new Set());
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const resultsRef = useRef<HTMLDivElement>(null);

  const flashBanner = useCallback((message: string) => {
    setBannerMessage(message);
    window.setTimeout(() => setBannerMessage(null), 3200);
  }, []);

  useEffect(() => {
    testFirestoreConnection();
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setSavedReports([]);
        setHistoryError(null);
        return;
      }

      setHistoryLoading(true);
      setHistoryError(null);
      try {
        const profile = await ensureUserProfile(nextUser);
        setLanguage(profile.preferredLanguage);
        setReminderPrefs({
          morningHour: profile.morningHour,
          afternoonHour: profile.afternoonHour,
          eveningHour: profile.eveningHour,
        });
        const list = await listUserReports(nextUser.uid);
        setSavedReports(list);
        setSavedReportIds(new Set(list.map((r) => r.id)));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to load saved history.';
        setHistoryError(msg.startsWith('{') ? 'Unable to load saved reports right now. Please try again.' : msg);
      } finally {
        setHistoryLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const handleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      flashBanner('Signed in — your saved history is ready.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        flashBanner('Could not complete Google Sign-In. Please try again.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutUser();
      setSavedReportIds(new Set());
      flashBanner('Signed out.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSelectFile = async (file: File) => {
    setUploadError(null);
    setSelectedFile(file);
    try {
      const { dataUrl } = await readFileAsBase64(file);
      setPreviewUrl(dataUrl);
    } catch {
      setUploadError('Could not preview this image. Please try another photo.');
    }
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setUploadError(null);
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setUploadError('Please select or capture a photo of a prescription or lab report first.');
      return;
    }

    setUploadError(null);
    setIsAnalyzing(true);
    try {
      const { base64, mimeType, dataUrl } = await readFileAsBase64(selectedFile);
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          fileName: selectedFile.name,
        }),
      });

      const payload = (await response.json()) as { analysis?: unknown; error?: string };
      if (!response.ok || !payload.analysis) {
        throw new Error(payload.error || 'Could not analyze this document.');
      }

      const normalized = normalizeAnalysisResult(payload.analysis);
      setActiveReport({
        ...normalized,
        sourceLabel: selectedFile.name,
        previewUrl: dataUrl,
        isSample: false,
        notes: '',
        abnormalCount: countAbnormalLabs(normalized.labValues),
      });
      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to analyze this document.';
      setUploadError(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLoadSample = (sample: SampleDocument) => {
    setUploadError(null);
    setActiveReport({ ...sample.report });
    window.setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleLanguageChange = (nextLang: LanguageCode) => {
    setLanguage(nextLang);
    if (user && authReady) {
      void updateUserPreferences(user, { preferredLanguage: nextLang }).catch(() => {
        // Non-blocking preference sync
      });
    }
  };

  const handlePrefsChange = (nextPrefs: ReminderPreferences) => {
    setReminderPrefs(nextPrefs);
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(nextPrefs));
    } catch {
      // Ignore storage errors
    }
    if (user && authReady) {
      void updateUserPreferences(user, nextPrefs).catch(() => {
        // Non-blocking preference sync
      });
    }
  };

  const handleSaveToHistory = async () => {
    if (!user || !activeReport) return;
    setIsSavingReport(true);
    try {
      const saved = await saveUserReport(user.uid, activeReport);
      setSavedReports((prev) => [saved, ...prev]);
      setSavedReportIds((prev) => {
        const next = new Set(prev);
        next.add(saved.id);
        return next;
      });
      setActiveReport((prev) =>
        prev ? { ...prev, id: saved.id, isSample: false, savedAt: saved.createdAtIso } : prev
      );
      flashBanner('Report saved to your history.');
    } catch {
      flashBanner('Could not save this report right now. Please try again.');
    } finally {
      setIsSavingReport(false);
    }
  };

  const handleUpdateSavedMeta = async (reportId: string, title: string, notes: string) => {
    if (!user) return;
    await updateUserReportMeta(user.uid, reportId, { title, notes });
    setSavedReports((prev) =>
      prev.map((item) =>
        item.id === reportId
          ? { ...item, title, notes, updatedAtIso: new Date().toISOString() }
          : item
      )
    );
    setActiveReport((prev) => (prev && prev.id === reportId ? { ...prev, title, notes } : prev));
  };

  const handleDeleteSavedReport = async (reportId: string) => {
    if (!user) return;
    await deleteUserReport(user.uid, reportId);
    setSavedReports((prev) => prev.filter((r) => r.id !== reportId));
    setSavedReportIds((prev) => {
      const next = new Set(prev);
      next.delete(reportId);
      return next;
    });
    if (activeReport?.id === reportId) {
      setActiveReport((prev) => (prev ? { ...prev, id: undefined } : prev));
    }
    flashBanner('Report deleted from history.');
  };

  const handleOpenSavedReport = (record: SavedReportRecord) => {
    setActiveReport({
      id: record.id,
      title: record.title,
      documentType: record.documentType,
      documentDate: record.documentDate,
      sourceLabel: record.sourceLabel,
      summaryEn: record.summaryEn,
      summaryRomanUrdu: record.summaryRomanUrdu,
      summaryUrdu: record.summaryUrdu,
      questionsForDoctor: record.questionsForDoctor,
      unclearNotes: record.unclearNotes,
      labValues: record.labValues,
      medicines: record.medicines,
      notes: record.notes,
      abnormalCount: record.abnormalCount,
      savedAt: record.createdAtIso,
      isSample: false,
      previewUrl: null,
    });
    setActiveSection('analyzer');
    window.setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const isActiveSaved = Boolean(activeReport?.id && savedReportIds.has(activeReport.id));

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f8f7] text-[#0f2027]">
      <Header
        activeSection={activeSection}
        onNavigate={setActiveSection}
        user={user}
        authBusy={authBusy}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      {bannerMessage && (
        <div
          role="status"
          className="bg-[#e6f4f2] border-b border-[#b7ddd8] px-4 py-2 text-center text-xs font-medium text-[#0f514c]"
        >
          {bannerMessage}
        </div>
      )}

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        {activeSection === 'analyzer' && (
          <>
            {/* Hero 2-column split */}
            <section className="grid lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between py-1">
                <div>
                  <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.1] text-[#0f2027] mb-5">
                    Understand any prescription or lab report in seconds
                  </h1>
                  <p className="text-[16px] text-[#4b5f66] leading-relaxed max-w-lg mb-7">
                    Upload a clinic slip or blood test sheet for a clear breakdown in English, Roman Urdu, and Urdu—complete with flagged values, doctor questions, and calendar medicine reminders.
                  </p>
                </div>

                {/* Try sample documents */}
                <div className="space-y-3 pt-4 border-t border-[#d6e0de]">
                  <p className="text-xs font-semibold text-[#4b5f66]">
                    Try with a sample document
                  </p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {SAMPLE_DOCUMENTS.map((sample) => {
                      const isSelected = activeReport?.id === sample.id && activeReport.isSample;
                      return (
                        <button
                          key={sample.id}
                          type="button"
                          onClick={() => handleLoadSample(sample)}
                          className={`group text-left rounded-xl border p-3 transition-colors flex items-center gap-3 ${
                            isSelected
                              ? 'border-[#0f766e] bg-[#e6f4f2]'
                              : 'border-[#d6e0de] bg-white hover:border-[#0f766e]'
                          }`}
                        >
                          <img
                            src={sample.imageUrl}
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            className="w-12 h-16 rounded-md object-cover border border-[#d6e0de] shrink-0 bg-[#edf2f1]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-[#0f2027] truncate flex items-center gap-1">
                              <span className="truncate">{sample.label}</span>
                              <ArrowRight
                                className="w-3.5 h-3.5 text-[#0f766e] shrink-0 opacity-70 group-hover:translate-x-0.5 transition-transform"
                                aria-hidden="true"
                              />
                            </p>
                            <p className="text-xs text-[#4b5f66] mt-0.5 line-clamp-2">
                              {sample.subtitle}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <UploadPanel
                  selectedFileName={selectedFile?.name || null}
                  selectedFileSize={selectedFile?.size || null}
                  previewUrl={previewUrl}
                  isAnalyzing={isAnalyzing}
                  errorMessage={uploadError}
                  onSelectFile={handleSelectFile}
                  onClearFile={handleClearFile}
                  onAnalyze={handleAnalyze}
                  onValidationError={(msg) => setUploadError(msg)}
                />
              </div>
            </section>

            {/* Quiet medical disclaimer bar */}
            <div className="rounded-lg border border-[#d6e0de] bg-white px-4 py-3 text-xs text-[#4b5f66] leading-relaxed">
              <strong className="font-semibold text-[#0f2027]">Medical disclaimer:</strong>{' '}
              Educational summaries only — not a medical diagnosis. Always confirm lab values and medicines with a licensed doctor or pharmacist.
            </div>

            {/* Loading skeleton while analyzing */}
            {isAnalyzing && (
              <section
                aria-busy="true"
                aria-label="Analyzing document"
                className="bg-white border border-[#d6e0de] rounded-xl p-8 space-y-5 animate-pulse"
              >
                <div className="h-4 w-36 bg-[#edf2f1] rounded" />
                <div className="h-7 w-2/3 bg-[#edf2f1] rounded" />
                <div className="space-y-2.5 pt-2">
                  <div className="h-4 w-full bg-[#edf2f1] rounded" />
                  <div className="h-4 w-11/12 bg-[#edf2f1] rounded" />
                  <div className="h-4 w-4/5 bg-[#edf2f1] rounded" />
                </div>
              </section>
            )}

            {/* Results workspace */}
            <div ref={resultsRef} className="scroll-mt-24">
              {activeReport && !isAnalyzing && (
                <ReportResults
                  report={activeReport}
                  language={language}
                  onLanguageChange={handleLanguageChange}
                  reminderPrefs={reminderPrefs}
                  isSignedIn={Boolean(user)}
                  isSaved={isActiveSaved}
                  isSaving={isSavingReport}
                  onSaveToHistory={handleSaveToHistory}
                  onUpdateSavedMeta={handleUpdateSavedMeta}
                  onRequireSignIn={handleSignIn}
                />
              )}
            </div>
          </>
        )}

        {activeSection === 'history' && (
          <HistoryView
            isSignedIn={Boolean(user)}
            authBusy={authBusy}
            isLoading={historyLoading}
            reports={savedReports}
            errorMessage={historyError}
            onSignIn={handleSignIn}
            onOpenReport={handleOpenSavedReport}
            onDeleteReport={handleDeleteSavedReport}
            onGoToAnalyzer={() => setActiveSection('analyzer')}
          />
        )}

        {activeSection === 'reminders' && (
          <RemindersView
            activeReport={activeReport}
            savedReports={savedReports}
            prefs={reminderPrefs}
            isSignedIn={Boolean(user)}
            onChangePrefs={handlePrefsChange}
            onGoToAnalyzer={() => setActiveSection('analyzer')}
          />
        )}

        {activeSection === 'guide' && (
          <SafetyGuideView onGoToAnalyzer={() => setActiveSection('analyzer')} />
        )}
      </main>

      <footer className="border-t border-[#d6e0de] bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#4b5f66]">
          <p>SehatSahulat · Educational medical document companion</p>
          <p>Built for DevFest Cloud Islamabad 2026 Buildathon</p>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SehatSahulatApp />
    </ErrorBoundary>
  );
}
