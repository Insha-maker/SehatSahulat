import { useState } from 'react';
import { ArrowRight, FileText, Search, Trash2 } from 'lucide-react';
import type { DocumentType, SavedReportRecord } from '../types/medical';
import { filterReports, formatReadableDate } from '../utils/medical';

interface HistoryViewProps {
  isSignedIn: boolean;
  authBusy: boolean;
  isLoading: boolean;
  reports: SavedReportRecord[];
  errorMessage: string | null;
  onSignIn: () => void;
  onOpenReport: (report: SavedReportRecord) => void;
  onDeleteReport: (reportId: string) => Promise<void>;
  onGoToAnalyzer: () => void;
}

const DOC_FILTERS: (DocumentType | 'All')[] = ['All', 'Lab Report', 'Prescription', 'Mixed'];

export function HistoryView({
  isSignedIn,
  authBusy,
  isLoading,
  reports,
  errorMessage,
  onSignIn,
  onOpenReport,
  onDeleteReport,
  onGoToAnalyzer,
}: HistoryViewProps) {
  const [search, setSearch] = useState('');
  const [docType, setDocType] = useState<DocumentType | 'All'>('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const visibleReports = filterReports(reports, search, docType);

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteReport(id);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  if (!isSignedIn) {
    return (
      <section className="max-w-3xl mx-auto py-8">
        <div className="bg-white border border-[#d6e0de] rounded-xl p-8 sm:p-10 text-center">
          <div className="mx-auto mb-4 w-12 h-12 rounded-full bg-[#e6f4f2] text-[#0f766e] flex items-center justify-center">
            <FileText className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-semibold text-[#0f2027] mb-2">
            Your private report history
          </h1>
          <p className="text-sm text-[#4b5f66] max-w-md mx-auto leading-relaxed mb-7">
            Sign in with Google to save structured prescription and lab summaries privately to your account. Original photos are never stored in your history.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="px-5 py-2.5 rounded-lg bg-[#0f766e] text-white text-sm font-semibold hover:bg-[#115e59] transition-colors disabled:opacity-60"
            >
              {authBusy ? 'Signing in...' : 'Sign in with Google'}
            </button>
            <button
              type="button"
              onClick={onGoToAnalyzer}
              className="px-5 py-2.5 rounded-lg border border-[#d6e0de] bg-white text-sm font-medium text-[#0f2027] hover:bg-[#f5f8f7] transition-colors"
            >
              Try sample reports
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0f2027]">
            Saved history
          </h1>
          <p className="text-sm text-[#4b5f66] mt-1 tabular-nums">
            {reports.length} saved {reports.length === 1 ? 'document' : 'documents'} in your private account
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToAnalyzer}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0f766e] text-white text-sm font-medium hover:bg-[#115e59] transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          Analyze new document
        </button>
      </div>

      {/* Filters & search */}
      <div className="bg-white border border-[#d6e0de] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#edf2f1] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <label htmlFor="history-search" className="sr-only">
              Search saved reports
            </label>
            <Search
              className="w-4 h-4 text-[#4b5f66] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="history-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, test, or medicine..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#d6e0de] bg-[#f5f8f7] text-sm text-[#0f2027] focus:bg-white transition-colors"
            />
          </div>

          <div
            role="tablist"
            aria-label="Filter saved documents by type"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#edf2f1]"
          >
            {DOC_FILTERS.map((type) => (
              <button
                key={type}
                role="tab"
                type="button"
                aria-selected={docType === type}
                onClick={() => setDocType(type)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  docType === type
                    ? 'bg-white text-[#0f2027]'
                    : 'text-[#4b5f66] hover:text-[#0f2027]'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {errorMessage && (
          <p
            role="alert"
            className="mx-5 my-4 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#991b1b]"
          >
            {errorMessage}
          </p>
        )}

        {isLoading ? (
          <div className="divide-y divide-[#edf2f1]" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="px-6 py-5 animate-pulse flex justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-[#edf2f1] rounded w-1/3" />
                  <div className="h-3 bg-[#edf2f1] rounded w-1/2" />
                </div>
                <div className="h-8 w-20 bg-[#edf2f1] rounded-lg" />
              </div>
            ))}
          </div>
        ) : visibleReports.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-[#0f2027] mb-1">
              {reports.length === 0
                ? 'No saved reports yet'
                : 'No documents match your filter'}
            </p>
            <p className="text-xs text-[#4b5f66] mb-5">
              {reports.length === 0
                ? 'Analyze a prescription or lab report and click “Save to history” to keep it handy for clinic visits.'
                : 'Try clearing the search query or switching to All document types.'}
            </p>
            {reports.length === 0 && (
              <button
                type="button"
                onClick={onGoToAnalyzer}
                className="px-4 py-2 rounded-lg bg-[#0f766e] text-white text-xs font-semibold hover:bg-[#115e59] transition-colors"
              >
                Open Analyzer
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-[#edf2f1]">
            {visibleReports.map((report) => {
              const isConfirming = confirmDeleteId === report.id;
              const isDeleting = deletingId === report.id;
              return (
                <li
                  key={report.id}
                  className="px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#f9fbfb] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4b5f66] mb-1">
                      <span className="font-medium text-[#0f766e]">
                        {report.documentType}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {report.documentDate || formatReadableDate(report.createdAtIso)}
                      </span>
                      {report.labValues.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {report.labValues.length} labs
                          </span>
                        </>
                      )}
                      {report.abnormalCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#b45309] font-medium tabular-nums">
                            {report.abnormalCount} flagged
                          </span>
                        </>
                      )}
                      {report.medicines.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {report.medicines.length} {report.medicines.length === 1 ? 'medicine' : 'medicines'}
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="text-base font-semibold text-[#0f2027] truncate">
                      {report.title}
                    </h2>
                    <p className="text-sm text-[#4b5f66] mt-1 line-clamp-1">
                      {report.summaryEn}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenReport(report)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#d6e0de] bg-white text-xs font-semibold text-[#0f2027] hover:border-[#0f766e] hover:text-[#0f766e] transition-colors whitespace-nowrap"
                    >
                      Open
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    {isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleConfirmDelete(report.id)}
                          disabled={isDeleting}
                          className="px-3 py-2 rounded-lg bg-[#b91c1c] text-white text-xs font-semibold hover:bg-[#991b1b] transition-colors whitespace-nowrap disabled:opacity-60"
                        >
                          {isDeleting ? 'Deleting...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-2 rounded-lg text-xs font-medium text-[#4b5f66] hover:text-[#0f2027]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(report.id)}
                        aria-label={`Delete '${report.title}'`}
                        className="p-2 rounded-lg text-[#4b5f66] hover:text-[#b91c1c] hover:bg-[#fef2f2] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
