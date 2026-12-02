import type {
  AssignmentDoc,
  ExchangeDoc,
  ParticipantDoc,
  WishlistDoc,
  WishlistVisibility,
} from '../types/exchange';
import { hashPin } from '../utils/exchangeLogic';

export const DEMO_EXCHANGE_ID = 'demo-navidad-2026';
const DEMO_STORAGE_KEY = 'navidad_demo_exchange_v1';

interface DemoStore {
  exchange: ExchangeDoc;
  participants: ParticipantDoc[];
  assignments: Record<string, AssignmentDoc>;
  wishlists: Record<string, WishlistDoc>;
}

const listeners = new Set<() => void>();

function notifyDemoListeners() {
  listeners.forEach((cb) => cb());
}

async function createInitialDemoStore(): Promise<DemoStore> {
  const adminPinHash = await hashPin(DEMO_EXCHANGE_ID, 'admin', '2026');
  const mateoPinHash = await hashPin(DEMO_EXCHANGE_ID, 'p-mateo', '1111');
  const elenaPinHash = await hashPin(DEMO_EXCHANGE_ID, 'p-elena', '2222');

  const exchange: ExchangeDoc = {
    id: DEMO_EXCHANGE_ID,
    title: 'Posada Familia Mendoza (Ejemplo)',
    budget: '$500 MXN',
    eventDate: '24 de diciembre · 8:00 PM',
    location: 'Casa de los Abuelos',
    wishlistVisibility: 'private',
    adminPinHash,
    participantCount: 4,
  };

  const mateoWishes: [string, string, string] = [
    'Taza térmica para café en color verde o negro',
    'Libro de relatos cortos o novela de misterio',
    'Pantuflas cálidas talla 27 MX',
  ];

  const elenaWishes: [string, string, string] = [
    'Vela aromática de pino o vainilla',
    'Bufanda de tejido suave en tono crema o beige',
    'Caja surtida de tés o infusiones de invierno',
  ];

  const participants: ParticipantDoc[] = [
    {
      id: 'p-sofia',
      exchangeId: DEMO_EXCHANGE_ID,
      name: 'Sofía',
      pinHash: '',
      hasSubmittedWishes: false,
      hasRevealed: false,
      publicWishes: [],
    },
    {
      id: 'p-mateo',
      exchangeId: DEMO_EXCHANGE_ID,
      name: 'Mateo',
      pinHash: mateoPinHash,
      hasSubmittedWishes: true,
      hasRevealed: true,
      publicWishes: [],
    },
    {
      id: 'p-elena',
      exchangeId: DEMO_EXCHANGE_ID,
      name: 'Elena',
      pinHash: elenaPinHash,
      hasSubmittedWishes: true,
      hasRevealed: true,
      publicWishes: [],
    },
    {
      id: 'p-carlos',
      exchangeId: DEMO_EXCHANGE_ID,
      name: 'Carlos',
      pinHash: '',
      hasSubmittedWishes: false,
      hasRevealed: false,
      publicWishes: [],
    },
  ];

  const assignments: Record<string, AssignmentDoc> = {
    'p-sofia': {
      exchangeId: DEMO_EXCHANGE_ID,
      participantId: 'p-sofia',
      receiverId: 'p-mateo',
      receiverName: 'Mateo',
      myWishlistKey: 'demo-wl-sofia',
      receiverWishlistKey: 'demo-wl-mateo',
    },
    'p-mateo': {
      exchangeId: DEMO_EXCHANGE_ID,
      participantId: 'p-mateo',
      receiverId: 'p-elena',
      receiverName: 'Elena',
      myWishlistKey: 'demo-wl-mateo',
      receiverWishlistKey: 'demo-wl-elena',
    },
    'p-elena': {
      exchangeId: DEMO_EXCHANGE_ID,
      participantId: 'p-elena',
      receiverId: 'p-carlos',
      receiverName: 'Carlos',
      myWishlistKey: 'demo-wl-elena',
      receiverWishlistKey: 'demo-wl-carlos',
    },
    'p-carlos': {
      exchangeId: DEMO_EXCHANGE_ID,
      participantId: 'p-carlos',
      receiverId: 'p-sofia',
      receiverName: 'Sofía',
      myWishlistKey: 'demo-wl-carlos',
      receiverWishlistKey: 'demo-wl-sofia',
    },
  };

  const wishlists: Record<string, WishlistDoc> = {
    'demo-wl-mateo': {
      exchangeId: DEMO_EXCHANGE_ID,
      ownerName: 'Mateo',
      wishes: mateoWishes,
    },
    'demo-wl-elena': {
      exchangeId: DEMO_EXCHANGE_ID,
      ownerName: 'Elena',
      wishes: elenaWishes,
    },
  };

  return { exchange, participants, assignments, wishlists };
}

async function loadDemoStore(): Promise<DemoStore> {
  if (typeof window !== 'undefined') {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      try {
        return JSON.parse(raw) as DemoStore;
      } catch {
        // Re-seed if corrupted
      }
    }
  }
  const fresh = await createInitialDemoStore();
  saveDemoStore(fresh);
  return fresh;
}

function saveDemoStore(store: DemoStore) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(store));
  }
  notifyDemoListeners();
}

export async function resetDemoStore(): Promise<void> {
  const fresh = await createInitialDemoStore();
  saveDemoStore(fresh);
}

export function subscribeDemoStore(callback: () => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

export async function getDemoExchange(): Promise<ExchangeDoc> {
  const store = await loadDemoStore();
  return store.exchange;
}

export async function getDemoParticipants(): Promise<ParticipantDoc[]> {
  const store = await loadDemoStore();
  return store.participants;
}

export async function getDemoAssignment(participantId: string): Promise<AssignmentDoc | null> {
  const store = await loadDemoStore();
  return store.assignments[participantId] || null;
}

export async function getDemoWishlist(wishlistKey: string): Promise<WishlistDoc | null> {
  const store = await loadDemoStore();
  return store.wishlists[wishlistKey] || null;
}

export async function claimDemoPin(participantId: string, pinHash: string): Promise<void> {
  const store = await loadDemoStore();
  store.participants = store.participants.map((p) =>
    p.id === participantId ? { ...p, pinHash } : p,
  );
  saveDemoStore(store);
}

export async function saveDemoWishes(
  participantId: string,
  myWishlistKey: string,
  ownerName: string,
  wishes: [string, string, string],
  isPublic: boolean,
): Promise<void> {
  const store = await loadDemoStore();
  store.wishlists[myWishlistKey] = {
    exchangeId: DEMO_EXCHANGE_ID,
    ownerName,
    wishes,
  };
  store.participants = store.participants.map((p) =>
    p.id === participantId
      ? {
          ...p,
          hasSubmittedWishes: true,
          hasRevealed: true,
          publicWishes: isPublic ? wishes : [],
        }
      : p,
  );
  saveDemoStore(store);
}

export async function resetDemoParticipantPin(participantId: string): Promise<void> {
  const store = await loadDemoStore();
  store.participants = store.participants.map((p) =>
    p.id === participantId ? { ...p, pinHash: '' } : p,
  );
  saveDemoStore(store);
}

export async function updateDemoExchangeSettings(updates: {
  title: string;
  budget: string;
  eventDate: string;
  location: string;
  wishlistVisibility: WishlistVisibility;
}): Promise<void> {
  const store = await loadDemoStore();
  store.exchange = {
    ...store.exchange,
    ...updates,
  };
  if (updates.wishlistVisibility === 'public') {
    store.participants = store.participants.map((p) => {
      const assignment = store.assignments[p.id];
      const wl = assignment ? store.wishlists[assignment.myWishlistKey] : undefined;
      return {
        ...p,
        publicWishes: wl ? wl.wishes : p.publicWishes,
      };
    });
  } else {
    store.participants = store.participants.map((p) => ({
      ...p,
      publicWishes: [],
    }));
  }
  saveDemoStore(store);
}
