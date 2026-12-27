import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_IMAGE_BASE64_CHARS = 12 * 1024 * 1024; // ~9 MB raw binary
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const ANALYSIS_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Short patient-friendly title for the report or prescription.' },
    documentType: { type: 'string', enum: ['Lab Report', 'Prescription', 'Mixed'] },
    documentDate: { type: 'string', description: 'Date printed or written on the document, or empty string if missing.' },
    summaryEn: { type: 'string', description: 'Empathetic, plain English 2-4 sentence explanation.' },
    summaryRomanUrdu: { type: 'string', description: 'Natural Pakistani Roman Urdu 2-4 sentence explanation.' },
    summaryUrdu: { type: 'string', description: 'Simple, clear Urdu script 2-4 sentence explanation.' },
    questionsForDoctor: {
      type: 'array',
      items: { type: 'string' },
      description: '2-4 specific, helpful questions to ask the prescribing doctor.',
    },
    unclearNotes: {
      type: 'array',
      items: { type: 'string' },
      description: 'Explicit notes about any blurred, cropped, or illegible handwriting lines. Empty array if everything is readable.',
    },
    labValues: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          testName: { type: 'string' },
          result: { type: 'string' },
          unit: { type: 'string' },
          referenceRange: { type: 'string' },
          status: { type: 'string', enum: ['NORMAL', 'HIGH', 'LOW', 'CRITICAL'] },
          meaningEn: { type: 'string' },
          meaningRoman: { type: 'string' },
          meaningUr: { type: 'string' },
        },
        required: ['testName', 'result', 'unit', 'referenceRange', 'status', 'meaningEn', 'meaningRoman', 'meaningUr'],
      },
    },
    medicines: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          dosage: { type: 'string' },
          frequency: { type: 'string' },
          durationDays: { type: 'integer' },
          instructionsEn: { type: 'string' },
          instructionsRoman: { type: 'string' },
          instructionsUr: { type: 'string' },
          timesPerDayHours: {
            type: 'array',
            items: { type: 'integer' },
          },
          isPrn: { type: 'boolean' },
        },
        required: [
          'name',
          'dosage',
          'frequency',
          'durationDays',
          'instructionsEn',
          'instructionsRoman',
          'instructionsUr',
          'timesPerDayHours',
          'isPrn',
        ],
      },
    },
  },
  required: [
    'title',
    'documentType',
    'documentDate',
    'summaryEn',
    'summaryRomanUrdu',
    'summaryUrdu',
    'questionsForDoctor',
    'unclearNotes',
    'labValues',
    'medicines',
  ],
} as const;

const SYSTEM_INSTRUCTION = [
  'You are SehatSahulat, a careful, empathetic medical document explainer designed for patients in Pakistan.',
  'Extract structured facts accurately from the uploaded prescription or lab report photograph.',
  'Safety rules:',
  '1. Never invent diagnoses, lab values, or medication names that are not clearly visible.',
  '2. If handwriting is messy, cropped, or blurred, write "[Unclear - confirm with pharmacist]" or list the row in unclearNotes instead of guessing.',
  '3. Compare each visible lab result against the printed reference range on the sheet to assign NORMAL, HIGH, LOW, or CRITICAL.',
  '4. Write natural Pakistani Roman Urdu (easy everyday phrasing) and clear, respectful Urdu script.',
  '5. Do not prescribe changes to medication; advise confirming with a qualified doctor or pharmacist.',
].join('\n');

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'sehatsahulat' });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Document analysis service is not configured yet. Please check Settings > Secrets for GEMINI_API_KEY.',
      });
      return;
    }

    const body = req.body as { imageBase64?: unknown; mimeType?: unknown; fileName?: unknown };
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
    const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';

    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      res.status(400).json({ error: 'Unsupported image type. Please upload a JPG, PNG, or WebP photo.' });
      return;
    }
    if (!imageBase64 || imageBase64.length < 32) {
      res.status(400).json({ error: 'Please upload a valid image of a prescription or lab report.' });
      return;
    }
    if (imageBase64.length > MAX_IMAGE_BASE64_CHARS) {
      res.status(413).json({ error: 'Image is too large. Please upload a photo under 8 MB.' });
      return;
    }

    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    if (!/^[A-Za-z0-9+/=\s]+$/.test(cleanBase64)) {
      res.status(400).json({ error: 'Invalid image payload format.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: SYSTEM_INSTRUCTION,
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: cleanBase64.replace(/\s+/g, ''),
          },
          {
            type: 'text',
            text: 'Analyze this medical document (prescription, lab report, or mixed). Return strictly the structured JSON matching the schema with plain English, natural Roman Urdu, and simple Urdu script summaries, lab values, medicines, unclearNotes, and questionsForDoctor.',
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ANALYSIS_RESPONSE_SCHEMA,
        },
        generation_config: {
          thinking_level: 'medium',
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'The analyzer returned an empty response. Please try a clearer image.' });
        return;
      }

      const cleanedJson = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(cleanedJson);
      res.json({ analysis: parsed });
    } catch (error) {
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj.status === 'number' && errObj.status >= 400 && errObj.status < 600 ? errObj.status : 502;
      const msg = errObj.message || 'Unable to analyze this document right now.';
      console.error('Gemini /api/analyze error:', msg);
      res.status(status).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    const srcAssets = path.resolve(__dirname, 'src/assets');
    if (fs.existsSync(srcAssets) && !fs.existsSync(path.join(distDir, 'src/assets'))) {
      app.use('/src/assets', express.static(srcAssets));
    }
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SehatSahulat server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SehatSahulat server:', err);
  process.exit(1);
});
