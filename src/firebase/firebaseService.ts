import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { createSeedFamilyDataset } from '../data/seedData';
import type {
  AdultAvailability,
  Family,
  FamilyDataset,
  FamilyEvent,
  FamilyMember,
  GiftItem,
  HouseholdTask,
  MedicalAppointment,
  SantaDrawState,
  ShoppingItem,
  TransportItem,
} from '../types/family';
import { auth, db, isFirebaseConfigured } from './firebaseConfig';

const REMEMBER_ME_KEY = 'nido_remember_me';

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

export interface FamilyAuthSession {
  uid: string;
  email: string;
  familyId: string;
  rememberMe: boolean;
  mode: 'firebase';
}

export const FIRESTORE_COLLECTIONS = {
  families: 'families',
  members: 'members',
  availability: 'availability',
  transports: 'transports',
  events: 'events',
  medicalAppointments: 'medicalAppointments',
  lists: 'lists',
  tasks: 'tasks',
  santaDraws: 'santaDraws',
} as const;

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      clean[key] = value;
    }
  }
  return clean as T;
}

function clampString(val: unknown, maxLen: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  return val.slice(0, maxLen);
}

function sanitizePayload(
  collectionName: string,
  raw: Record<string, unknown>
): Record<string, unknown> {
  const clean = stripUndefined(raw);
  if (typeof clean.name === 'string') {
    clean.name = clampString(clean.name, collectionName === FIRESTORE_COLLECTIONS.members ? 80 : 140);
  }
  if (typeof clean.title === 'string') clean.title = clampString(clean.title, 140);
  if (typeof clean.notes === 'string') clean.notes = clampString(clean.notes, 400);
  if (typeof clean.location === 'string') clean.location = clampString(clean.location, 200);
  if (typeof clean.address === 'string') clean.address = clampString(clean.address, 240);
  if (typeof clean.importantReminder === 'string') {
    clean.importantReminder = clampString(clean.importantReminder, 400);
  }
  if (typeof clean.doctorName === 'string') clean.doctorName = clampString(clean.doctorName, 120);
  if (typeof clean.specialty === 'string') clean.specialty = clampString(clean.specialty, 120);
  if (typeof clean.relation === 'string') clean.relation = clampString(clean.relation, 50);
  if (typeof clean.dueLabel === 'string') clean.dueLabel = clampString(clean.dueLabel, 80);
  if (typeof clean.occasion === 'string') clean.occasion = clampString(clean.occasion, 80);
  if (typeof clean.completedByName === 'string') {
    clean.completedByName = clampString(clean.completedByName, 80);
  }
  if (typeof clean.completedAt === 'string') {
    clean.completedAt = clampString(clean.completedAt, 64);
  }
  return clean;
}

export function getSpanishAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'El correo o la contraseña no son correctos. Revisalos e intentá de nuevo.';
    case 'auth/email-already-in-use':
      return 'Ya existe una cuenta familiar registrada con ese correo.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/invalid-email':
      return 'El formato del correo electrónico no es válido.';
    case 'auth/operation-not-allowed':
      return 'El acceso con correo y contraseña aún no está activado en tu consola de Firebase. Podés entrar con Google o activarlo en Authentication.';
    case 'auth/popup-closed-by-user':
      return 'Cerraste la ventana de Google antes de terminar el ingreso.';
    case 'auth/popup-blocked':
      return 'El navegador bloqueó la ventana de Google. Permití las ventanas emergentes e intentá de nuevo.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos seguidos. Esperá un momento antes de volver a intentar.';
    case 'auth/network-request-failed':
      return 'No hay conexión a internet en este momento. Verificá tu red.';
    default:
      return err instanceof Error && err.message
        ? err.message
        : 'No pudimos iniciar sesión. Verificá los datos.';
  }
}

export function getRememberMePreference(): boolean {
  try {
    const val = window.localStorage.getItem(REMEMBER_ME_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

function setRememberMePreference(rememberMe: boolean): void {
  try {
    window.localStorage.setItem(REMEMBER_ME_KEY, String(rememberMe));
  } catch {
    // Ignorar
  }
}

export async function signInWithGoogle(
  rememberMe: boolean
): Promise<FamilyAuthSession> {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase no está configurado.');
  }
  setRememberMePreference(rememberMe);
  try {
    await setPersistence(
      auth,
      rememberMe ? browserLocalPersistence : browserSessionPersistence
    );
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    return {
      uid: cred.user.uid,
      email: cred.user.email || '',
      familyId: cred.user.uid,
      rememberMe,
      mode: 'firebase',
    };
  } catch (err) {
    throw new Error(getSpanishAuthError(err));
  }
}

export async function signInFamily(
  email: string,
  password: string,
  rememberMe: boolean
): Promise<FamilyAuthSession> {
  const normalizedEmail = email.trim();
  setRememberMePreference(rememberMe);

  try {
    await setPersistence(
      auth,
      rememberMe ? browserLocalPersistence : browserSessionPersistence
    );
    const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
    return {
      uid: cred.user.uid,
      email: cred.user.email || normalizedEmail,
      familyId: cred.user.uid,
      rememberMe,
      mode: 'firebase',
    };
  } catch (err) {
    throw new Error(getSpanishAuthError(err));
  }
}

export async function registerFamilyAccount(
  familyName: string,
  email: string,
  password: string,
  rememberMe: boolean
): Promise<FamilyAuthSession> {
  const normalizedEmail = email.trim();
  const cleanName = familyName.trim() || 'Nuestra Familia';
  setRememberMePreference(rememberMe);

  try {
    await setPersistence(
      auth,
      rememberMe ? browserLocalPersistence : browserSessionPersistence
    );
    const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
    const familyId = cred.user.uid;
    const seed = createSeedFamilyDataset(familyId, normalizedEmail);
    seed.family.name = cleanName;
    await seedFirestoreFamily(familyId, seed);
    return {
      uid: cred.user.uid,
      email: normalizedEmail,
      familyId,
      rememberMe,
      mode: 'firebase',
    };
  } catch (err) {
    throw new Error(getSpanishAuthError(err));
  }
}

export async function signOutFamily(): Promise<void> {
  await signOut(auth);
}

export function subscribeToAuth(
  callback: (session: FamilyAuthSession | null) => void
): () => void {
  return onAuthStateChanged(auth, (user) => {
    if (user) {
      callback({
        uid: user.uid,
        email: user.email || '',
        familyId: user.uid,
        rememberMe: getRememberMePreference(),
        mode: 'firebase',
      });
    } else {
      callback(null);
    }
  });
}

async function seedFirestoreFamily(
  familyId: string,
  seed: FamilyDataset
): Promise<void> {
  const batch = writeBatch(db);

  batch.set(
    doc(db, FIRESTORE_COLLECTIONS.families, familyId),
    sanitizePayload(FIRESTORE_COLLECTIONS.families, { ...seed.family })
  );
  seed.members.forEach((m) =>
    batch.set(
      doc(db, FIRESTORE_COLLECTIONS.members, m.id),
      sanitizePayload(FIRESTORE_COLLECTIONS.members, { ...m, familyId })
    )
  );
  seed.availability.forEach((a) =>
    batch.set(
      doc(db, FIRESTORE_COLLECTIONS.availability, a.id),
      sanitizePayload(FIRESTORE_COLLECTIONS.availability, { ...a, familyId })
    )
  );
  seed.transports.forEach((t) =>
    batch.set(
      doc(db, FIRESTORE_COLLECTIONS.transports, t.id),
      sanitizePayload(FIRESTORE_COLLECTIONS.transports, { ...t, familyId })
    )
  );
  seed.events.forEach((e) =>
    batch.set(
      doc(db, FIRESTORE_COLLECTIONS.events, e.id),
      sanitizePayload(FIRESTORE_COLLECTIONS.events, { ...e, familyId })
    )
  );
  seed.medicalAppointments.forEach((med) =>
    batch.set(
      doc(db, FIRESTORE_COLLECTIONS.medicalAppointments, med.id),
      sanitizePayload(FIRESTORE_COLLECTIONS.medicalAppointments, { ...med, familyId })
    )
  );
  seed.shoppingList.forEach((item) =>
    batch.set(
      doc(db, FIRESTORE_COLLECTIONS.lists, item.id),
      sanitizePayload(FIRESTORE_COLLECTIONS.lists, {
        ...item,
        familyId,
        listType: 'shopping',
      })
    )
  );
  seed.giftList.forEach((gift) =>
    batch.set(
      doc(db, FIRESTORE_COLLECTIONS.lists, gift.id),
      sanitizePayload(FIRESTORE_COLLECTIONS.lists, {
        ...gift,
        familyId,
        listType: 'gift',
      })
    )
  );
  seed.tasks.forEach((task) =>
    batch.set(
      doc(db, FIRESTORE_COLLECTIONS.tasks, task.id),
      sanitizePayload(FIRESTORE_COLLECTIONS.tasks, { ...task, familyId })
    )
  );

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `families/${familyId}`);
  }
}

export async function ensureFamilyInitialized(
  familyId: string,
  email: string
): Promise<void> {
  const familyPath = `${FIRESTORE_COLLECTIONS.families}/${familyId}`;
  let familyExists = false;

  try {
    const familySnap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.families, familyId));
    familyExists = familySnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, familyPath);
  }

  let membersEmpty = true;
  try {
    const membersQ = query(
      collection(db, FIRESTORE_COLLECTIONS.members),
      where('familyId', '==', familyId)
    );
    const membersSnap = await getDocs(membersQ);
    membersEmpty = membersSnap.empty;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, FIRESTORE_COLLECTIONS.members);
  }

  if (!familyExists && membersEmpty) {
    const seed = createSeedFamilyDataset(familyId, email);
    const displayName = auth.currentUser?.displayName;
    if (displayName) {
      seed.family.name = `Familia de ${displayName}`;
    }
    await seedFirestoreFamily(familyId, seed);
  }
}

export interface RemoteFamilyChange {
  collectionName: string;
  docId: string;
  changeType: 'added' | 'modified';
  data: Record<string, unknown>;
}

export function subscribeToFamilyDataset(
  familyId: string,
  email: string,
  onUpdate: (data: FamilyDataset) => void,
  onReady?: () => void,
  onError?: (err: Error) => void,
  onRemoteChange?: (change: RemoteFamilyChange) => void
): () => void {
  const state: FamilyDataset = {
    family: {
      id: familyId,
      name: 'Mi Familia',
      email,
      createdAt: new Date().toISOString(),
    },
    members: [],
    availability: [],
    transports: [],
    events: [],
    medicalAppointments: [],
    shoppingList: [],
    giftList: [],
    tasks: [],
    santaDraw: null,
  };

  const settledSources = new Set<string>();
  const TOTAL_SOURCES = 9;

  const emit = (sourceKey: string) => {
    settledSources.add(sourceKey);
    onUpdate({
      family: { ...state.family },
      members: [...state.members],
      availability: [...state.availability],
      transports: [...state.transports],
      events: [...state.events],
      medicalAppointments: [...state.medicalAppointments],
      shoppingList: [...state.shoppingList],
      giftList: [...state.giftList],
      tasks: [...state.tasks],
      santaDraw: state.santaDraw
        ? { ...state.santaDraw, candidateIds: [...state.santaDraw.candidateIds] }
        : null,
    });
    if (settledSources.size >= TOTAL_SOURCES) {
      onReady?.();
    }
  };

  const unsubscribers: Array<() => void> = [];

  unsubscribers.push(
    onSnapshot(
      doc(db, FIRESTORE_COLLECTIONS.families, familyId),
      (docSnap) => {
        if (docSnap.exists()) {
          state.family = docSnap.data() as Family;
        }
        emit('families');
      },
      (err) => {
        onReady?.();
        onError?.(err);
        handleFirestoreError(
          err,
          OperationType.GET,
          `${FIRESTORE_COLLECTIONS.families}/${familyId}`
        );
      }
    )
  );

  let isInitialSantaSnapshot = true;
  unsubscribers.push(
    onSnapshot(
      doc(db, FIRESTORE_COLLECTIONS.santaDraws, familyId),
      (docSnap) => {
        const nextDraw = docSnap.exists()
          ? ({ ...(docSnap.data() as object), id: docSnap.id } as SantaDrawState)
          : null;
        const prevDrawnAt = state.santaDraw?.drawnAt ?? null;
        state.santaDraw = nextDraw;

        if (isInitialSantaSnapshot) {
          isInitialSantaSnapshot = false;
        } else if (
          onRemoteChange &&
          nextDraw &&
          nextDraw.winnerId &&
          nextDraw.drawnAt &&
          nextDraw.drawnAt !== prevDrawnAt &&
          !docSnap.metadata.hasPendingWrites
        ) {
          onRemoteChange({
            collectionName: FIRESTORE_COLLECTIONS.santaDraws,
            docId: docSnap.id,
            changeType: 'modified',
            data: { ...nextDraw },
          });
        }
        emit('santaDraws');
      },
      (err) => {
        onReady?.();
        onError?.(err);
        handleFirestoreError(
          err,
          OperationType.GET,
          `${FIRESTORE_COLLECTIONS.santaDraws}/${familyId}`
        );
      }
    )
  );

  const watchCollection = <T>(
    colName: string,
    assign: (docs: T[]) => void
  ) => {
    const q = query(collection(db, colName), where('familyId', '==', familyId));
    let isInitialSnapshot = true;
    return onSnapshot(
      q,
      (snap) => {
        assign(snap.docs.map((d) => ({ ...(d.data() as object), id: d.id } as T)));
        if (isInitialSnapshot) {
          isInitialSnapshot = false;
        } else if (onRemoteChange && !snap.metadata.hasPendingWrites) {
          for (const change of snap.docChanges()) {
            if (
              (change.type === 'added' || change.type === 'modified') &&
              !change.doc.metadata.hasPendingWrites
            ) {
              onRemoteChange({
                collectionName: colName,
                docId: change.doc.id,
                changeType: change.type,
                data: { ...(change.doc.data() as object), id: change.doc.id },
              });
            }
          }
        }
        emit(colName);
      },
      (err) => {
        onReady?.();
        onError?.(err);
        handleFirestoreError(err, OperationType.LIST, colName);
      }
    );
  };

  unsubscribers.push(
    watchCollection<FamilyMember>(FIRESTORE_COLLECTIONS.members, (items) => {
      state.members = items.sort((a, b) => a.id.localeCompare(b.id));
    }),
    watchCollection<AdultAvailability>(
      FIRESTORE_COLLECTIONS.availability,
      (items) => {
        state.availability = items;
      }
    ),
    watchCollection<TransportItem>(FIRESTORE_COLLECTIONS.transports, (items) => {
      state.transports = items;
    }),
    watchCollection<FamilyEvent>(FIRESTORE_COLLECTIONS.events, (items) => {
      state.events = items;
    }),
    watchCollection<MedicalAppointment>(
      FIRESTORE_COLLECTIONS.medicalAppointments,
      (items) => {
        state.medicalAppointments = items;
      }
    ),
    watchCollection<Record<string, unknown>>(FIRESTORE_COLLECTIONS.lists, (items) => {
      state.shoppingList = items
        .filter((i) => i.listType === 'shopping')
        .map((i) => i as unknown as ShoppingItem);
      state.giftList = items
        .filter((i) => i.listType === 'gift')
        .map((i) => i as unknown as GiftItem);
    }),
    watchCollection<HouseholdTask>(FIRESTORE_COLLECTIONS.tasks, (items) => {
      state.tasks = items;
    })
  );

  return () => {
    unsubscribers.forEach((u) => u());
  };
}

export async function saveEntity<T extends { id: string }>(
  collectionName: string,
  entity: T,
  extraFields?: Record<string, unknown>
): Promise<void> {
  const path = `${collectionName}/${entity.id}`;
  const payload = sanitizePayload(collectionName, {
    ...entity,
    ...extraFields,
  } as Record<string, unknown>);

  try {
    await setDoc(doc(db, collectionName, entity.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeEntity(
  collectionName: string,
  id: string
): Promise<void> {
  const path = `${collectionName}/${id}`;
  try {
    await deleteDoc(doc(db, collectionName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleSantaCandidate(
  familyId: string,
  memberId: string,
  updatedById?: string
): Promise<{ joined: boolean; locked: boolean }> {
  const drawRef = doc(db, FIRESTORE_COLLECTIONS.santaDraws, familyId);
  const path = `${FIRESTORE_COLLECTIONS.santaDraws}/${familyId}`;
  const currentYear = new Date().getFullYear();

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(drawRef);
      const existingData = snap.exists()
        ? (snap.data() as SantaDrawState)
        : null;

      const existingSpinCount =
        typeof existingData?.spinCount === 'number' ? existingData.spinCount : 0;

      if (existingData?.winnerId || existingSpinCount > 0) {
        return {
          joined: existingData?.candidateIds.includes(memberId) ?? false,
          locked: true,
        };
      }

      const currentIds = Array.isArray(existingData?.candidateIds)
        ? existingData.candidateIds
        : [];
      const alreadyJoined = currentIds.includes(memberId);
      const nextIds = alreadyJoined
        ? currentIds.filter((id) => id !== memberId)
        : [...currentIds, memberId].slice(0, 30);

      const payload = sanitizePayload(FIRESTORE_COLLECTIONS.santaDraws, {
        id: familyId,
        familyId,
        year: existingData?.year || currentYear,
        candidateIds: nextIds,
        winnerId: null,
        drawnAt: null,
        spinCount: 0,
        updatedById: updatedById ?? memberId,
      });

      tx.set(drawRef, payload);
      return { joined: !alreadyJoined, locked: false };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSantaWinner(
  familyId: string,
  candidateIds: string[],
  winnerId: string,
  updatedById?: string
): Promise<{ saved: boolean; spinCount: number }> {
  const drawRef = doc(db, FIRESTORE_COLLECTIONS.santaDraws, familyId);
  const path = `${FIRESTORE_COLLECTIONS.santaDraws}/${familyId}`;
  const currentYear = new Date().getFullYear();

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(drawRef);
      const existingData = snap.exists()
        ? (snap.data() as SantaDrawState)
        : null;

      const currentSpinCount =
        typeof existingData?.spinCount === 'number'
          ? existingData.spinCount
          : existingData?.winnerId
          ? 1
          : 0;

      if (currentSpinCount >= 2) {
        return { saved: false, spinCount: currentSpinCount };
      }

      const nextSpinCount = currentSpinCount + 1;
      const payload = sanitizePayload(FIRESTORE_COLLECTIONS.santaDraws, {
        id: familyId,
        familyId,
        year: existingData?.year || currentYear,
        candidateIds: candidateIds.slice(0, 30),
        winnerId,
        drawnAt: new Date().toISOString(),
        spinCount: nextSpinCount,
        updatedById: updatedById ?? winnerId,
      });

      tx.set(drawRef, payload);
      return { saved: true, spinCount: nextSpinCount };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resetSantaDraw(
  familyId: string,
  candidateIds: string[],
  updatedById?: string
): Promise<void> {
  const drawRef = doc(db, FIRESTORE_COLLECTIONS.santaDraws, familyId);
  const path = `${FIRESTORE_COLLECTIONS.santaDraws}/${familyId}`;
  const currentYear = new Date().getFullYear();

  const payload = sanitizePayload(FIRESTORE_COLLECTIONS.santaDraws, {
    id: familyId,
    familyId,
    year: currentYear,
    candidateIds: candidateIds.slice(0, 30),
    winnerId: null,
    drawnAt: null,
    spinCount: 0,
    updatedById: updatedById ?? null,
  });

  try {
    await setDoc(drawRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
