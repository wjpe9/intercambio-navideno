import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AssignmentDoc,
  ExchangeDoc,
  ParticipantDoc,
  RecentExchangeRef,
  WishlistDoc,
  WishlistVisibility,
} from '../types/exchange';
import {
  generateDerangement,
  generateId,
  hashPin,
  validateExchangeInput,
  validatePinFormat,
  validateThreeWishes,
} from '../utils/exchangeLogic';
import {
  claimDemoPin,
  DEMO_EXCHANGE_ID,
  getDemoAssignment,
  getDemoExchange,
  getDemoParticipants,
  getDemoWishlist,
  resetDemoParticipantPin,
  saveDemoWishes,
  subscribeDemoStore,
  updateDemoExchangeSettings,
} from './demoData';

const RECENT_KEY = 'navidad_recent_exchanges_v1';
const ORGANIZER_ACCESS_KEY = 'navidad_organizer_pins_v1';
const PARTICIPANT_SESSION_KEY = 'navidad_participant_sessions_v1';

export function isDemoExchange(exchangeId: string): boolean {
  return exchangeId === DEMO_EXCHANGE_ID;
}

export function getRecentExchanges(): RecentExchangeRef[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentExchangeRef[];
    return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function saveRecentExchange(ref: RecentExchangeRef): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getRecentExchanges().filter(
      (item) => !(item.id === ref.id && item.role === ref.role),
    );
    const next = [ref, ...current].slice(0, 6);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export function rememberOrganizerAccess(exchangeId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(ORGANIZER_ACCESS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    map[exchangeId] = true;
    window.localStorage.setItem(ORGANIZER_ACCESS_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

export function hasSavedOrganizerAccess(exchangeId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(ORGANIZER_ACCESS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    return Boolean(map[exchangeId]);
  } catch {
    return false;
  }
}

export function saveParticipantRememberedPin(
  exchangeId: string,
  participantId: string,
  pin: string,
): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(PARTICIPANT_SESSION_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[`${exchangeId}:${participantId}`] = pin;
    window.localStorage.setItem(PARTICIPANT_SESSION_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

export function getParticipantRememberedPin(
  exchangeId: string,
  participantId: string,
): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PARTICIPANT_SESSION_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    return map[`${exchangeId}:${participantId}`] || null;
  } catch {
    return null;
  }
}

export function clearParticipantRememberedPin(exchangeId: string, participantId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(PARTICIPANT_SESSION_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    delete map[`${exchangeId}:${participantId}`];
    window.localStorage.setItem(PARTICIPANT_SESSION_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

export interface CreateExchangeParams {
  title: string;
  budget: string;
  eventDate: string;
  location: string;
  wishlistVisibility: WishlistVisibility;
  participantNames: string[];
  adminPin: string;
}

export async function createExchange(params: CreateExchangeParams): Promise<string> {
  const validation = validateExchangeInput({
    title: params.title,
    budget: params.budget,
    eventDate: params.eventDate,
    location: params.location,
    participantNames: params.participantNames,
    adminPin: params.adminPin,
  });

  if (!validation.valid) {
    throw new Error(validation.errors[0]);
  }

  const exchangeId = generateId('nav', 8);
  const adminPinHash = await hashPin(exchangeId, 'admin', params.adminPin);
  const seeds = params.participantNames.map((name, idx) => ({
    id: generateId(`p${idx + 1}`, 6),
    name: name.trim().slice(0, 50),
  }));

  const pairs = generateDerangement(seeds);
  const batch = writeBatch(db);

  const exchangePath = `exchanges/${exchangeId}`;
  const exchangeRef = doc(db, 'exchanges', exchangeId);
  batch.set(exchangeRef, {
    id: exchangeId,
    title: params.title.trim().slice(0, 80),
    budget: params.budget.trim().slice(0, 60),
    eventDate: params.eventDate.trim().slice(0, 60),
    location: params.location.trim().slice(0, 100),
    wishlistVisibility: params.wishlistVisibility,
    adminPinHash,
    participantCount: seeds.length,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  for (const seed of seeds) {
    const pRef = doc(db, 'exchanges', exchangeId, 'participants', seed.id);
    batch.set(pRef, {
      id: seed.id,
      exchangeId,
      name: seed.name,
      pinHash: '',
      hasSubmittedWishes: false,
      hasRevealed: false,
      publicWishes: [],
      updatedAt: serverTimestamp(),
    });
  }

  for (const pair of pairs) {
    const aRef = doc(db, 'exchanges', exchangeId, 'assignments', pair.giverId);
    batch.set(aRef, {
      exchangeId,
      participantId: pair.giverId,
      receiverId: pair.receiverId,
      receiverName: pair.receiverName,
      myWishlistKey: pair.myWishlistKey,
      receiverWishlistKey: pair.receiverWishlistKey,
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, exchangePath);
  }

  rememberOrganizerAccess(exchangeId);
  saveRecentExchange({
    id: exchangeId,
    title: params.title.trim().slice(0, 80),
    role: 'organizer',
    savedAt: Date.now(),
  });

  return exchangeId;
}

export async function fetchExchangeOnce(exchangeId: string): Promise<ExchangeDoc | null> {
  if (isDemoExchange(exchangeId)) {
    return getDemoExchange();
  }
  const path = `exchanges/${exchangeId}`;
  try {
    const snap = await getDoc(doc(db, 'exchanges', exchangeId));
    return snap.exists() ? (snap.data() as ExchangeDoc) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeToExchange(
  exchangeId: string,
  onData: (exchange: ExchangeDoc | null) => void,
  onError: (err: Error) => void,
): () => void {
  if (isDemoExchange(exchangeId)) {
    void getDemoExchange().then(onData).catch(onError);
    return subscribeDemoStore(() => {
      void getDemoExchange().then(onData).catch(onError);
    });
  }

  const path = `exchanges/${exchangeId}`;
  return onSnapshot(
    doc(db, 'exchanges', exchangeId),
    (snapshot) => {
      onData(snapshot.exists() ? (snapshot.data() as ExchangeDoc) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeToParticipants(
  exchangeId: string,
  onData: (participants: ParticipantDoc[]) => void,
  onError: (err: Error) => void,
): () => void {
  if (isDemoExchange(exchangeId)) {
    void getDemoParticipants().then(onData).catch(onError);
    return subscribeDemoStore(() => {
      void getDemoParticipants().then(onData).catch(onError);
    });
  }

  const path = `exchanges/${exchangeId}/participants`;
  const participantsQuery = query(
    collection(db, 'exchanges', exchangeId, 'participants'),
    where('exchangeId', '==', exchangeId),
  );
  return onSnapshot(
    participantsQuery,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as ParticipantDoc);
      items.sort((a, b) => a.name.localeCompare(b.name, 'es'));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function claimParticipantPin(
  exchangeId: string,
  participantId: string,
  pin: string,
): Promise<string> {
  if (!validatePinFormat(pin)) {
    throw new Error('Tu PIN debe tener exactamente 4 dígitos numéricos.');
  }
  const pinHash = await hashPin(exchangeId, participantId, pin);

  if (isDemoExchange(exchangeId)) {
    await claimDemoPin(participantId, pinHash);
    saveParticipantRememberedPin(exchangeId, participantId, pin);
    return pinHash;
  }

  const path = `exchanges/${exchangeId}/participants/${participantId}`;
  try {
    await updateDoc(doc(db, 'exchanges', exchangeId, 'participants', participantId), {
      pinHash,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  saveParticipantRememberedPin(exchangeId, participantId, pin);
  return pinHash;
}

export async function verifyAndLoadAssignment(
  exchangeId: string,
  participant: ParticipantDoc,
  pin: string,
): Promise<AssignmentDoc> {
  if (!validatePinFormat(pin)) {
    throw new Error('Ingresa un PIN válido de 4 dígitos.');
  }
  const candidateHash = await hashPin(exchangeId, participant.id, pin);
  if (candidateHash !== participant.pinHash) {
    throw new Error('PIN incorrecto. Verifica los 4 dígitos o pide al organizador restablecerlo.');
  }

  saveParticipantRememberedPin(exchangeId, participant.id, pin);

  if (isDemoExchange(exchangeId)) {
    const assignment = await getDemoAssignment(participant.id);
    if (!assignment) {
      throw new Error('No se encontró la asignación de este participante.');
    }
    return assignment;
  }

  const path = `exchanges/${exchangeId}/assignments/${participant.id}`;
  try {
    const snap = await getDoc(doc(db, 'exchanges', exchangeId, 'assignments', participant.id));
    if (!snap.exists()) {
      throw new Error('No se encontró la asignación de este participante.');
    }
    return snap.data() as AssignmentDoc;
  } catch (error) {
    if (error instanceof Error && error.message.includes('No se encontró')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeToWishlist(
  exchangeId: string,
  wishlistKey: string,
  onData: (wishlist: WishlistDoc | null) => void,
  onError: (err: Error) => void,
): () => void {
  if (isDemoExchange(exchangeId)) {
    void getDemoWishlist(wishlistKey).then(onData).catch(onError);
    return subscribeDemoStore(() => {
      void getDemoWishlist(wishlistKey).then(onData).catch(onError);
    });
  }

  const path = `exchanges/${exchangeId}/wishlists/${wishlistKey}`;
  return onSnapshot(
    doc(db, 'exchanges', exchangeId, 'wishlists', wishlistKey),
    (snapshot) => {
      onData(snapshot.exists() ? (snapshot.data() as WishlistDoc) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function saveParticipantWishes(
  exchangeId: string,
  participant: ParticipantDoc,
  myWishlistKey: string,
  rawWishes: [string, string, string],
  isPublicBoard: boolean,
): Promise<void> {
  const check = validateThreeWishes(rawWishes);
  if (!check.valid) {
    throw new Error(check.error || 'Completa las 3 opciones de regalo.');
  }

  if (isDemoExchange(exchangeId)) {
    await saveDemoWishes(
      participant.id,
      myWishlistKey,
      participant.name,
      check.sanitized,
      isPublicBoard,
    );
    return;
  }

  const wishlistPath = `exchanges/${exchangeId}/wishlists/${myWishlistKey}`;
  const participantPath = `exchanges/${exchangeId}/participants/${participant.id}`;

  try {
    await setDoc(doc(db, 'exchanges', exchangeId, 'wishlists', myWishlistKey), {
      exchangeId,
      ownerName: participant.name,
      wishes: check.sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, wishlistPath);
  }

  try {
    await updateDoc(doc(db, 'exchanges', exchangeId, 'participants', participant.id), {
      hasSubmittedWishes: true,
      hasRevealed: true,
      publicWishes: isPublicBoard ? check.sanitized : [],
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, participantPath);
  }
}

export async function resetParticipantPinByOrganizer(
  exchangeId: string,
  participantId: string,
): Promise<void> {
  clearParticipantRememberedPin(exchangeId, participantId);

  if (isDemoExchange(exchangeId)) {
    await resetDemoParticipantPin(participantId);
    return;
  }

  const path = `exchanges/${exchangeId}/participants/${participantId}`;
  try {
    await updateDoc(doc(db, 'exchanges', exchangeId, 'participants', participantId), {
      pinHash: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateExchangeSettings(
  exchangeId: string,
  updates: {
    title: string;
    budget: string;
    eventDate: string;
    location: string;
    wishlistVisibility: WishlistVisibility;
  },
): Promise<void> {
  const cleanTitle = updates.title.trim().slice(0, 80);
  if (cleanTitle.length < 2) {
    throw new Error('El nombre del intercambio debe tener al menos 2 caracteres.');
  }

  const payload = {
    title: cleanTitle,
    budget: updates.budget.trim().slice(0, 60),
    eventDate: updates.eventDate.trim().slice(0, 60),
    location: updates.location.trim().slice(0, 100),
    wishlistVisibility: updates.wishlistVisibility,
  };

  if (isDemoExchange(exchangeId)) {
    await updateDemoExchangeSettings(payload);
    return;
  }

  const path = `exchanges/${exchangeId}`;
  try {
    await updateDoc(doc(db, 'exchanges', exchangeId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
