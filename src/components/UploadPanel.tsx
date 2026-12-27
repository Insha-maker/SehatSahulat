import { useRef, useState, type DragEvent } from 'react';
import { Camera, FileImage, Loader2, Trash2, Upload } from 'lucide-react';
import { validateUploadFile } from '../utils/medical';

interface UploadPanelProps {
  selectedFileName: string | null;
  selectedFileSize: number | null;
  previewUrl: string | null;
  isAnalyzing: boolean;
  errorMessage: string | null;
  onSelectFile: (file: File) => void;
  onClearFile: () => void;
  onAnalyze: () => void;
  onValidationError: (message: string) => void;
}

function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UploadPanel({
  selectedFileName,
  selectedFileSize,
  previewUrl,
  isAnalyzing,
  errorMessage,
  onSelectFile,
  onClearFile,
  onAnalyze,
  onValidationError,
}: UploadPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleIncomingFile = (file: File | undefined) => {
    if (!file) return;
    const error = validateUploadFile(file);
    if (error) {
      onValidationError(error);
      return;
    }
    onSelectFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    handleIncomingFile(file);
  };

  return (
    <div className="bg-white border border-[#d6e0de] rounded-xl p-6 sm:p-7 flex flex-col justify-between h-full">
      <div>
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4 mb-4">
          <h2 className="text-lg font-semibold text-[#0f2027] whitespace-nowrap">
            Upload document
          </h2>
          <span className="text-xs text-[#4b5f66] whitespace-nowrap">
            JPG, PNG or WebP · Max 8 MB
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-label="Upload prescription or lab report image"
          onChange={(e) => {
            handleIncomingFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          aria-label="Take a photo with your camera"
          onChange={(e) => {
            handleIncomingFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {!previewUrl ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`rounded-lg border border-dashed px-6 py-10 text-center transition-colors ${
              dragging
                ? 'border-[#0f766e] bg-[#e6f4f2]'
                : 'border-[#b9c8c5] bg-[#f5f8f7]'
            }`}
          >
            <div className="mx-auto mb-3 w-11 h-11 rounded-full bg-white border border-[#d6e0de] flex items-center justify-center text-[#0f766e]">
              <FileImage className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-[#0f2027] mb-1">
              Drop a prescription or lab report photo here
            </p>
            <p className="text-xs text-[#4b5f66] mb-5">
              Good daylight and flat framing help catch handwritten details.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#d6e0de] text-sm font-medium text-[#0f2027] hover:bg-[#edf2f1] transition-colors whitespace-nowrap"
              >
                <Upload className="w-4 h-4 text-[#0f766e]" aria-hidden="true" />
                Choose photo
              </button>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#d6e0de] text-sm font-medium text-[#0f2027] hover:bg-[#edf2f1] transition-colors whitespace-nowrap"
              >
                <Camera className="w-4 h-4 text-[#0f766e]" aria-hidden="true" />
                Use camera
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-[#d6e0de] bg-[#f5f8f7] overflow-hidden">
            <div className="relative bg-[#edf2f1] h-60 flex items-center justify-center overflow-hidden">
              <img
                src={previewUrl}
                alt={`Preview of ${selectedFileName || 'uploaded medical document'}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-3 bg-white border-t border-[#d6e0de]">
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#0f2027] truncate">
                  {selectedFileName || 'Selected photo'}
                </p>
                {selectedFileSize ? (
                  <p className="text-xs text-[#4b5f66] tabular-nums">
                    {formatBytes(selectedFileSize)} · Ready to analyze
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={onClearFile}
                disabled={isAnalyzing}
                aria-label="Remove selected photo"
                className="p-2 rounded-lg text-[#4b5f66] hover:text-[#b91c1c] hover:bg-[#fef2f2] transition-colors shrink-0 disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {errorMessage && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-sm text-[#991b1b]"
          >
            {errorMessage}
          </p>
        )}
      </div>

      <div className="mt-6 pt-4 border-t border-[#edf2f1] flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onAnalyze}
          disabled={isAnalyzing}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#0f766e] text-white text-sm font-semibold hover:bg-[#115e59] transition-colors disabled:opacity-70"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              Reading document...
            </>
          ) : (
            'Explain Document'
          )}
        </button>
        <p className="text-xs text-[#4b5f66] text-center">
          Photos are analyzed securely and are never stored in your report history.
        </p>
      </div>
    </div>
  );
}
