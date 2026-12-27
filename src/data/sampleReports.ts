import type { ActiveReport } from '../types/medical';

export interface SampleDocument {
  id: string;
  label: string;
  subtitle: string;
  imageUrl: string;
  report: ActiveReport;
}

export const SAMPLE_DOCUMENTS: SampleDocument[] = [
  {
    id: 'sample_cbc_lab',
    label: 'CBC Lab Report',
    subtitle: '7 lab rows · 3 elevated flags · blurred rows noted',
    imageUrl: '/src/assets/images/sample_lab_report_1798407058710.jpg',
    report: {
      id: 'sample_cbc_lab',
      title: 'Complete Blood Count (CBC) Lab Report',
      documentType: 'Lab Report',
      sourceLabel: 'Sample CBC Lab Report',
      previewUrl: '/src/assets/images/sample_lab_report_1798407058710.jpg',
      isSample: true,
      documentDate: '24 Oct 2023',
      summaryEn:
        'Your core blood counts (Hemoglobin, WBC, and Platelets) are within the listed reference ranges. Three red blood cell size/concentration indices—Hematocrit, MCV, and MCH—appear slightly above the printed reference range on this sheet, which a doctor may evaluate alongside vitamin B12, folate, or hydration levels. Several lower rows on the photograph are blurred and were intentionally left unread.',
      summaryRomanUrdu:
        'Aap ke bunyadi blood counts (Hemoglobin, WBC, aur Platelets) normal range mein hain. Teen red blood cell values—Hematocrit, MCV, aur MCH—report par di gayi range se thori zyada hain. Doctor is ke liye Vitamin B12, folate ya paani ki kami check karne ka mashwara de sakte hain. Tasveer ke neechay wali kuch lines dhundli hain is liye unka andaza nahi lagaya gaya.',
      summaryUrdu:
        'آپ کے بنیادی خون کے ٹیسٹ (ہیموگلوبن، سفید خلیے اور پلیٹ لیٹس) معمول کی حد میں ہیں۔ تاہم ہیماٹوکِرٹ، ایم سی وی اور ایم سی ایچ دی گئی حد سے قدرے زیادہ ہیں۔ ڈاکٹر ان کی وجہ جاننے کے لیے وٹامن بی 12 یا فولیٹ کی سطح چیک کر سکتے ہیں۔ تصویر میں نچلی چند سطریں دھندلی تھیں اس لیے انہیں محفوظ طریقے سے چھوڑ دیا گیا ہے۔',
      questionsForDoctor: [
        'Could the slightly high MCV (100 fL) and MCH (22.7 pg) be linked to vitamin B12 or folate levels?',
        'Notice the unit labels on Hematocrit and MCV look unusual on this printout — should we confirm them with the lab?',
        'Should I repeat this CBC test after adjusting hydration or nutrition, and when?',
      ],
      unclearNotes: [
        'Bottom 5 rows on the lab sheet are out of focus in the photo and were not guessed.',
        'Hematocrit and MCV units printed on the sheet appear atypical — confirm original printout with the laboratory.',
      ],
      labValues: [
        {
          testName: 'Hemoglobin',
          result: '14.1',
          unit: 'g/dL',
          referenceRange: '13.5 – 17.5',
          status: 'NORMAL',
          meaningEn: 'Measures oxygen-carrying protein in red blood cells. Within normal adult range.',
          meaningRoman: 'Khoon mein oxygen le jane wala protein normal hai.',
          meaningUr: 'خون میں آکسیجن لے جانے والا پروٹین نارمل ہے۔',
        },
        {
          testName: 'WBC Count',
          result: '6.8',
          unit: 'x10³/μL',
          referenceRange: '4.0 – 11.0',
          status: 'NORMAL',
          meaningEn: 'White blood cells fight infection. A healthy normal count.',
          meaningRoman: 'Jism ke difai khuliye (infection se larne wale) bilkul theek hain.',
          meaningUr: 'انفیکشن سے لڑنے والے سفید خلیوں کی تعداد نارمل ہے۔',
        },
        {
          testName: 'RBC Count',
          result: '2.5',
          unit: 'x10³/μL',
          referenceRange: '1.0 – 4.0',
          status: 'NORMAL',
          meaningEn: 'Printed inside the sheet reference range, though confirm units directly with your lab.',
          meaningRoman: 'Di gayi range ke andar hai, behtar hai lab se unit ki tasdeeq kar lein.',
          meaningUr: 'رپورٹ کی حد کے اندر ہے، تاہم لیب سے یونٹ کی تصدیق کر لیں۔',
        },
        {
          testName: 'Hematocrit',
          result: '48.6',
          unit: '%',
          referenceRange: '37.5 – 48.5',
          status: 'HIGH',
          meaningEn: 'Borderline elevated above the upper printed threshold (0.1 above 48.5). Mild dehydration is a common reason.',
          meaningRoman: 'Hadd se sirf thora sa zyada (48.5 ke muqablay mein 48.6). Aksar paani ki halki kami se aisa hota hai.',
          meaningUr: 'دی گئی حد سے صرف معمولی سا زیادہ ہے، جو پانی کی ہلکی کمی سے بھی ہو سکتا ہے۔',
        },
        {
          testName: 'MCV',
          result: '100',
          unit: 'fL',
          referenceRange: '60 – 90',
          status: 'HIGH',
          meaningEn: 'Average red blood cell size is larger than the printed range. Commonly checked alongside B12/folate.',
          meaningRoman: 'Surkh khuliyon ka size normal se bara hai. Doctor aksar B12 ya folate check karte hain.',
          meaningUr: 'سرخ خلیوں کا اوسط حجم حد سے بڑا ہے۔ ڈاکٹر وٹامن بی 12 چیک کر سکتے ہیں۔',
        },
        {
          testName: 'MCH',
          result: '22.7',
          unit: 'pg',
          referenceRange: '16 – 21.2',
          status: 'HIGH',
          meaningEn: 'Average hemoglobin per red cell is slightly above the sheet range.',
          meaningRoman: 'Har surkh khuliye mein hemoglobin ki miqdar thori zyada hai.',
          meaningUr: 'ہر سرخ خلیے میں ہیموگلوبن کی مقدار قدرے زیادہ ہے۔',
        },
        {
          testName: 'Platelets',
          result: '210',
          unit: 'x10³/μL',
          referenceRange: '150 – 450',
          status: 'NORMAL',
          meaningEn: 'Healthy clotting cell count, comfortably in the middle of the normal range.',
          meaningRoman: 'Khoon jamne mein madad dene wale platelets bilkul normal hain.',
          meaningUr: 'خون جمنے میں مدد دینے والے پلیٹ لیٹس بالکل نارمل ہیں۔',
        },
      ],
      medicines: [],
      abnormalCount: 3,
      notes: '',
    },
  },
  {
    id: 'sample_sinusitis_rx',
    label: 'Clinic Prescription',
    subtitle: '2 medicines · Acute Sinusitis · TDS + PRN',
    imageUrl: '/src/assets/images/sample_prescription_1798407059811.jpg',
    report: {
      id: 'sample_sinusitis_rx',
      title: 'Acute Sinusitis Prescription — City Health Clinic',
      documentType: 'Prescription',
      sourceLabel: 'Sample Clinic Prescription',
      previewUrl: '/src/assets/images/sample_prescription_1798407059811.jpg',
      isSample: true,
      documentDate: '24 May 2024',
      summaryEn:
        'Prescribed by Dr. Sarah Jenkins for Acute Sinusitis. The plan includes a 14-day course of the antibiotic Amoxicillin 500mg taken three times daily with food, plus Paracetamol 500mg as needed (PRN) for fever or facial pain—do not exceed 8 tablets in 24 hours. Complete the full antibiotic course even if symptoms improve early.',
      summaryRomanUrdu:
        'Yeh nuskha Dr. Sarah Jenkins ne Acute Sinusitis (naak aur sinus ke infection) ke liye likha hai. Is mein Amoxicillin 500mg antibiotic 14 din ke liye din mein teen dafa khane ke saath leni hai, aur Paracetamol 500mg sirf bukhar ya dard hone par leni hai (24 ghanton mein 8 goliyon se zyada nahi). Antibiotic ka course poora karein chahe tabiyat pehle theek ho jaye.',
      summaryUrdu:
        'یہ نسخہ ڈاکٹر سارہ جینکنز نے ایکیوٹ سائنوسائٹس کے لیے تجویز کیا ہے۔ اس میں ایموکسی سلن 500 ملی گرام کیپسول 14 دن تک دن میں تین بار کھانے کے ساتھ لینے ہیں، اور پیراسیٹامول 500 ملی گرام صرف بخار یا درد کی صورت میں لینی ہے (24 گھنٹے میں 8 گولیوں سے زیادہ ہرگز نہ لیں)۔ علامات بہتر ہونے پر بھی اینٹی بایوٹک کا کورس مکمل کریں۔',
      questionsForDoctor: [
        'Should I confirm I have no penicillin allergy before starting Amoxicillin?',
        'If my sinus symptoms are much better after 7 days, should I still finish all 14 days of capsules?',
        'Are saline nasal sprays or steam inhalation safe alongside these medicines?',
      ],
      unclearNotes: [],
      labValues: [],
      medicines: [
        {
          name: 'Amoxicillin 500mg capsules',
          dosage: '1 capsule',
          frequency: 'Three times daily (TDS) for 14 days',
          durationDays: 14,
          instructionsEn: 'Take with food. Space doses evenly across the day and finish the full 14-day course.',
          instructionsRoman: 'Khane ke saath lein. Din mein waqfay se lein aur 14 din ka poora course khatam karein.',
          instructionsUr: 'کھانے کے ساتھ لیں، دن میں مناسب وقفے سے استعمال کریں اور 14 دن کا کورس مکمل کریں۔',
          timesPerDayHours: [8, 14, 20],
          isPrn: false,
        },
        {
          name: 'Paracetamol 500mg tablets',
          dosage: '1–2 tablets',
          frequency: 'Every 4–6 hours as needed (PRN)',
          durationDays: 5,
          instructionsEn: 'Only for fever or pain. Maximum 8 tablets in any 24-hour period. Avoid other paracetamol products.',
          instructionsRoman: 'Sirf bukhar ya dard ke liye. 24 ghante mein 8 goliyon se zyada mat lein.',
          instructionsUr: 'صرف بخار یا درد کے لیے۔ 24 گھنٹے میں زیادہ سے زیادہ 8 گولیاں، دیگر پیراسیٹامول ادویات کے ساتھ ملا کر نہ لیں۔',
          timesPerDayHours: [9, 15, 21],
          isPrn: true,
        },
      ],
      abnormalCount: 0,
      notes: '',
    },
  },
];

export const HERO_EDITORIAL_IMAGE = '/src/assets/images/hero_clinic_editorial_1798407060784.jpg';
