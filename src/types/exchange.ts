export type WishlistVisibility = 'private' | 'public';

export interface ExchangeDoc {
  id: string;
  title: string;
  budget: string;
  eventDate: string;
  location: string;
  wishlistVisibility: WishlistVisibility;
  adminPinHash: string;
  participantCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ParticipantDoc {
  id: string;
  exchangeId: string;
  name: string;
  pinHash: string;
  hasSubmittedWishes: boolean;
  hasRevealed: boolean;
  publicWishes: string[];
  updatedAt?: unknown;
}

export interface AssignmentDoc {
  exchangeId: string;
  participantId: string;
  receiverId: string;
  receiverName: string;
  myWishlistKey: string;
  receiverWishlistKey: string;
}

export interface WishlistDoc {
  exchangeId: string;
  ownerName: string;
  wishes: [string, string, string];
  updatedAt?: unknown;
}

export interface RecentExchangeRef {
  id: string;
  title: string;
  role: 'organizer' | 'participant';
  participantName?: string;
  savedAt: number;
}
