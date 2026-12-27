import { HERO_EDITORIAL_IMAGE } from '../data/sampleReports';

interface SafetyGuideViewProps {
  onGoToAnalyzer: () => void;
}

export function SafetyGuideView({ onGoToAnalyzer }: SafetyGuideViewProps) {
  return (
    <section className="space-y-10">
      <div className="grid lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#0f2027] mb-4">
            How SehatSahulat works safely
          </h1>
          <p className="text-[15px] text-[#4b5f66] leading-relaxed max-w-xl mb-6">
            Medical printouts and handwritten prescriptions are often hard to read after a busy clinic visit. SehatSahulat turns a photograph into plain English, Roman Urdu, and Urdu notes—while always flagging blurred lines instead of guessing.
          </p>
          <div>
            <button
              type="button"
              onClick={onGoToAnalyzer}
              className="px-5 py-2.5 rounded-lg bg-[#0f766e] text-white text-sm font-semibold hover:bg-[#115e59] transition-colors"
            >
              Open Analyzer
            </button>
          </div>
        </div>
        <div className="lg:col-span-5">
          <div className="h-full min-h-[240px] rounded-xl overflow-hidden border border-[#d6e0de] bg-[#edf2f1]">
            <img
              src={HERO_EDITORIAL_IMAGE}
              alt="Clean sunlit consultation table with a folded report and glasses"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* 3-step editorial grid */}
      <div className="grid md:grid-cols-3 gap-6 border-t border-[#d6e0de] pt-8">
        <div>
          <p className="text-xs font-mono text-[#0f766e] mb-2">01. Capture clearly</p>
          <h2 className="text-base font-semibold text-[#0f2027] mb-1.5">
            Flat paper, natural light
          </h2>
          <p className="text-sm text-[#4b5f66] leading-relaxed">
            Place the lab report or prescription pad flat near a window. Avoid harsh flash reflections and make sure reference ranges and dates fit inside the frame.
          </p>
        </div>

        <div>
          <p className="text-xs font-mono text-[#0f766e] mb-2">02. Review &amp; translate</p>
          <h2 className="text-base font-semibold text-[#0f2027] mb-1.5">
            Three languages, honest warnings
          </h2>
          <p className="text-sm text-[#4b5f66] leading-relaxed">
            Switch instantly between English, Roman Urdu, and Urdu script. Any out-of-focus rows or ambiguous handwriting are called out so you can confirm with a pharmacist.
          </p>
        </div>

        <div>
          <p className="text-xs font-mono text-[#0f766e] mb-2">03. Save &amp; act</p>
          <h2 className="text-base font-semibold text-[#0f2027] mb-1.5">
            Private history &amp; offline alarms
          </h2>
          <p className="text-sm text-[#4b5f66] leading-relaxed">
            Save structured text summaries privately to your Google account—original photographs are never stored in Firestore. Export .ics reminders to any calendar app.
          </p>
        </div>
      </div>

      {/* Clinical & privacy note */}
      <div className="bg-white border border-[#d6e0de] rounded-xl p-6 sm:p-8 grid md:grid-cols-2 gap-8">
        <div>
          <h2 className="text-base font-semibold text-[#0f2027] mb-2">
            Medical disclaimer
          </h2>
          <p className="text-sm text-[#4b5f66] leading-relaxed">
            SehatSahulat is an educational assistant and does not provide medical diagnoses, prescribe treatments, or replace licensed doctors and pharmacists. Never start, stop, or adjust medication dosage based solely on an automated summary. If you notice a Critical value or urgent symptoms, seek immediate clinical care.
          </p>
        </div>
        <div>
          <h2 className="text-base font-semibold text-[#0f2027] mb-2">
            Privacy by design
          </h2>
          <p className="text-sm text-[#4b5f66] leading-relaxed">
            Uploaded document photos are processed strictly for the active analysis request and are discarded afterward. When you choose to save a report, only the structured text summary, lab numbers, medicine list, and your personal notes are stored under your private user account.
          </p>
        </div>
      </div>
    </section>
  );
}
