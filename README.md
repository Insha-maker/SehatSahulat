# SehatSahulat

**Prescription & Lab Report Explainer** built for the **DevFest Cloud Islamabad 2026 Buildathon**.

SehatSahulat helps patients and caregivers understand printed lab reports and handwritten doctor prescriptions by turning a photo into a structured breakdown in **English**, **Roman Urdu**, and **Urdu (اردو)**—complete with flagged values, questions to ask a doctor, unreadable-handwriting warnings, recurring `.ics` calendar medicine reminders, and private cloud history backed by Firebase.

---

## Live Links

- **Shared App:** https://ais-pre-ygrtphkklc45hyd2h3ws5f-224005067840.asia-northeast1.run.app
- **Development Preview:** https://ais-dev-ygrtphkklc45hyd2h3ws5f-224005067840.asia-northeast1.run.app

---

## Features

- **Multimodal Document Analyzer (`/api/analyze`)**: Upload a photo or use your phone camera (JPG, PNG, or WebP, max 8 MB). Server-side Gemini (`@google/genai`) extracts structured JSON without exposing API keys in the browser.
- **Trilingual Explanations**: Switch instantly between **English**, **Roman Urdu**, and **Urdu script** (right-to-left typography with `Noto Nastaliq Urdu`).
- **Lab Test Breakdown**: Filter extracted rows by **All**, **Attention** (`LOW`, `HIGH`, `CRITICAL`), or **Normal**, with reference ranges and plain-language meanings.
- **Safety-First Warnings**: Out-of-focus rows or ambiguous handwriting are surfaced in an uncertainty banner instead of guessed, alongside suggested questions to ask your doctor.
- **Built-in Sample Documents**: Try the full workflow immediately without uploading a photo using the included **CBC Lab Report** and **Clinic Prescription** samples.
- **Medicine Reminders (`.ics`)**: Customize your preferred morning, afternoon, and evening dose hours and export individual or combined recurring `.ics` calendar alarms for Google Calendar or Apple Calendar.
- **Private Report History**: Sign in with Google to save structured text summaries, personal notes, and reminder preferences to Firestore. Raw document photos are never stored in the database.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide icons
- **Backend**: Express (`server.ts`) with server-side `@google/genai` (`gemini-helium` via Interactions API)
- **Database & Auth**: Firebase Authentication (Google Sign-In) & Cloud Firestore with owner-scoped security rules
- **Testing & Linting**: Node built-in test runner (`node:test`) via `tsx`, TypeScript (`tsc --noEmit`), and ESLint with `@firebase/eslint-plugin-security-rules`

---

## Project Structure

```text
├── server.ts                  # Express server, Vite dev middleware, /api/health, /api/analyze
├── firebase-blueprint.json    # Firestore entity schema blueprint
├── firestore.rules            # Owner-scoped Firestore security rules
├── security_spec.md           # Security invariants and adversarial test cases
├── eslint.config.js           # ESLint configuration for Firestore rules
├── index.html                 # Entry HTML with metadata and Google Fonts
├── package.json               # Scripts and dependencies
└── src/
    ├── App.tsx                # Root app shell, auth gate, navigation, and workflows
    ├── index.css              # Tailwind v4 theme tokens, RTL Urdu rules, print styles
    ├── data/sampleReports.ts  # Built-in CBC lab report and clinic prescription samples
    ├── lib/firebase.ts        # Firebase Auth/Firestore init, error wrapper, CRUD helpers
    ├── types/medical.ts       # Shared TypeScript interfaces
    ├── utils/
    │   ├── medical.ts         # Normalization, validation, filtering, and .ics generators
    │   └── medical.test.ts    # Unit tests for core medical utilities
    └── components/
        ├── ErrorBoundary.tsx
        ├── Header.tsx
        ├── UploadPanel.tsx
        ├── ReportResults.tsx
        ├── HistoryView.tsx
        ├── RemindersView.tsx
        └── SafetyGuideView.tsx
```

---

## Environment Variables

Copy `.env.example` to `.env` and configure:

| Variable | Description |
| --- | --- |
| `GEMINI_API_KEY` | Required on the server for live `/api/analyze` photo analysis. |
| `APP_URL` | Hosted application URL. |

Firebase client configuration is loaded from `firebase-applet-config.json`.

---

## Local Development & Scripts

```bash
# Install dependencies
npm install

# Run full-stack dev server on port 3000 (Express + Vite middleware)
npm run dev

# Run unit tests for parsing, filtering, validation, and .ics generation
npx --yes tsx --test src/utils/medical.test.ts

# Type-check the project
npm run lint

# Lint Firestore security rules
npx eslint firestore.rules

# Build production frontend bundle
npm run build

# Start production server
npm start
```

---

## API Endpoints

- `GET /api/health` — Returns `{ ok: true, service: "sehatsahulat" }`.
- `POST /api/analyze` — Accepts `{ imageBase64, mimeType, fileName }` (`image/jpeg`, `image/png`, or `image/webp`) and returns structured `{ analysis }` JSON extracted via Gemini with `store: false`.

---

## Privacy & Medical Disclaimer

- **Privacy**: Uploaded images are sent only to `/api/analyze` for the current request and are not saved to Firestore. Saved history documents contain only structured text fields and user notes, strictly scoped to `/users/{userId}/reports/{reportId}` under `firestore.rules`.
- **Medical Disclaimer**: SehatSahulat is an educational assistant and does not provide medical diagnoses, prescribe treatments, or replace licensed doctors or pharmacists. Always confirm lab interpretations and medication changes with a qualified healthcare professional.
- **Security Note**: Review and harden `firestore.rules` before sharing the app broadly in production.
