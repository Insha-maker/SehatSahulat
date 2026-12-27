import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  ActiveReport,
  LanguageCode,
  ReminderPreferences,
  SavedReportRecord,
  UserProfileRecord,
} from '../types/medical';
import {
  BLUEPRINT_LIMITS,
  DEFAULT_REMINDER_PREFS,
  normalizeAnalysisResult,
  sanitizeReportForFirestore,
} from '../utils/medical';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function toIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function clampDisplayName(user: User): string {
  const base = user.displayName?.trim() || user.email?.split('@')[0] || 'Patient';
  return base.slice(0, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);
}

export async function ensureUserProfile(user: User): Promise<UserProfileRecord> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: user.uid,
        displayName: String(data.displayName || clampDisplayName(user)),
        preferredLanguage: (data.preferredLanguage === 'roman' || data.preferredLanguage === 'ur'
          ? data.preferredLanguage
          : 'en') as LanguageCode,
        morningHour: Number.isInteger(data.morningHour) ? data.morningHour : DEFAULT_REMINDER_PREFS.morningHour,
        afternoonHour: Number.isInteger(data.afternoonHour) ? data.afternoonHour : DEFAULT_REMINDER_PREFS.afternoonHour,
        eveningHour: Number.isInteger(data.eveningHour) ? data.eveningHour : DEFAULT_REMINDER_PREFS.eveningHour,
        createdAtIso: toIso(data.createdAt),
        updatedAtIso: toIso(data.updatedAt),
      };
    }

    const displayName = clampDisplayName(user);
    await setDoc(ref, {
      uid: user.uid,
      displayName,
      preferredLanguage: 'en',
      morningHour: DEFAULT_REMINDER_PREFS.morningHour,
      afternoonHour: DEFAULT_REMINDER_PREFS.afternoonHour,
      eveningHour: DEFAULT_REMINDER_PREFS.eveningHour,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = new Date().toISOString();
    return {
      uid: user.uid,
      displayName,
      preferredLanguage: 'en',
      ...DEFAULT_REMINDER_PREFS,
      createdAtIso: now,
      updatedAtIso: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  user: User,
  updates: { preferredLanguage?: LanguageCode } & Partial<ReminderPreferences>
): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.preferredLanguage) payload.preferredLanguage = updates.preferredLanguage;
    if (typeof updates.morningHour === 'number') {
      payload.morningHour = Math.max(0, Math.min(23, Math.floor(updates.morningHour)));
    }
    if (typeof updates.afternoonHour === 'number') {
      payload.afternoonHour = Math.max(0, Math.min(23, Math.floor(updates.afternoonHour)));
    }
    if (typeof updates.eveningHour === 'number') {
      payload.eveningHour = Math.max(0, Math.min(23, Math.floor(updates.eveningHour)));
    }
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function generateReportId(): string {
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `rep_${stamp}_${rand}`;
}

export async function listUserReports(uid: string): Promise<SavedReportRecord[]> {
  const path = `users/${uid}/reports`;
  try {
    const q = query(
      collection(db, 'users', uid, 'reports'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const data = docSnap.data();
      const normalized = normalizeAnalysisResult(data);
      return {
        ...normalized,
        id: docSnap.id,
        ownerId: String(data.ownerId || uid),
        sourceLabel: String(data.sourceLabel || 'Uploaded document'),
        abnormalCount: typeof data.abnormalCount === 'number' ? data.abnormalCount : normalized.labValues.filter((l) => l.status !== 'NORMAL').length,
        notes: typeof data.notes === 'string' ? data.notes : '',
        createdAtIso: toIso(data.createdAt),
        updatedAtIso: toIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserReport(
  uid: string,
  report: ActiveReport
): Promise<SavedReportRecord> {
  const reportId = generateReportId();
  const path = `users/${uid}/reports/${reportId}`;
  try {
    const sanitized = sanitizeReportForFirestore({
      title: report.title,
      documentType: report.documentType,
      sourceLabel: report.sourceLabel,
      documentDate: report.documentDate,
      summaryEn: report.summaryEn,
      summaryRomanUrdu: report.summaryRomanUrdu,
      summaryUrdu: report.summaryUrdu,
      questionsForDoctor: report.questionsForDoctor,
      unclearNotes: report.unclearNotes,
      labValues: report.labValues,
      medicines: report.medicines,
      notes: report.notes,
    });

    await setDoc(doc(db, 'users', uid, 'reports', reportId), {
      ownerId: uid,
      ...sanitized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const now = new Date().toISOString();
    return {
      ...sanitized,
      id: reportId,
      ownerId: uid,
      createdAtIso: now,
      updatedAtIso: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserReportMeta(
  uid: string,
  reportId: string,
  updates: { title: string; notes: string }
): Promise<void> {
  const path = `users/${uid}/reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'reports', reportId), {
      title: updates.title.trim().slice(0, BLUEPRINT_LIMITS.TITLE_MAX) || 'Medical Report',
      notes: updates.notes.trim().slice(0, BLUEPRINT_LIMITS.NOTES_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserReport(uid: string, reportId: string): Promise<void> {
  const path = `users/${uid}/reports/${reportId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'reports', reportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
