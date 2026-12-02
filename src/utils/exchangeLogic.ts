export interface ExchangeParticipantSeed {
  id: string;
  name: string;
}

export interface DrawPair {
  giverId: string;
  giverName: string;
  receiverId: string;
  receiverName: string;
  myWishlistKey: string;
  receiverWishlistKey: string;
}

export interface ExchangeValidationInput {
  title: string;
  budget: string;
  eventDate: string;
  location: string;
  participantNames: string[];
  adminPin: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function generateId(prefix: string, randomBytesLength = 10): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = new Uint8Array(randomBytesLength);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < randomBytesLength; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let token = '';
  for (let i = 0; i < bytes.length; i++) {
    token += alphabet[bytes[i] % alphabet.length];
  }
  return `${prefix}-${token}`;
}

export function parseParticipantNames(rawInput: string): string[] {
  const lines = rawInput
    .split(/[\n,]+/)
    .map((item) => item.trim().replace(/\s+/g, ' '))
    .filter((item) => item.length > 0);

  const seen = new Set<string>();
  const unique: string[] = [];

  for (const name of lines) {
    const truncated = name.slice(0, 50);
    const key = truncated.toLocaleLowerCase('es');
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(truncated);
    }
  }
  return unique;
}

export function validatePinFormat(pin: string): boolean {
  return /^\d{4}$/.test(pin.trim());
}

export function validateThreeWishes(wishes: [string, string, string]): {
  valid: boolean;
  sanitized: [string, string, string];
  error?: string;
} {
  const sanitized: [string, string, string] = [
    wishes[0].trim().slice(0, 160),
    wishes[1].trim().slice(0, 160),
    wishes[2].trim().slice(0, 160),
  ];

  if (sanitized.some((item) => item.length === 0)) {
    return {
      valid: false,
      sanitized,
      error: 'Debes escribir las 3 opciones de regalo para continuar.',
    };
  }

  return { valid: true, sanitized };
}

export function validateExchangeInput(input: ExchangeValidationInput): ValidationResult {
  const errors: string[] = [];
  const title = input.title.trim();
  const budget = input.budget.trim();
  const eventDate = input.eventDate.trim();
  const location = input.location.trim();

  if (title.length < 2 || title.length > 80) {
    errors.push('El nombre del intercambio debe tener entre 2 y 80 caracteres.');
  }
  if (budget.length > 60) {
    errors.push('El presupuesto no puede superar 60 caracteres.');
  }
  if (eventDate.length > 60) {
    errors.push('La fecha no puede superar 60 caracteres.');
  }
  if (location.length > 100) {
    errors.push('El lugar no puede superar 100 caracteres.');
  }
  if (input.participantNames.length < 3) {
    errors.push('Agrega al menos 3 participantes distintos para poder hacer el sorteo.');
  }
  if (input.participantNames.length > 60) {
    errors.push('El máximo permitido por grupo es de 60 participantes.');
  }
  if (!validatePinFormat(input.adminPin)) {
    errors.push('El PIN de organizador debe ser de exactamente 4 dígitos numéricos.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Generates a valid single-cycle Secret Santa derangement where:
 * - No participant draws themselves
 * - Every participant gives exactly once and receives exactly once
 * - For n >= 3, there are no 2-person mutual swaps
 */
export function generateDerangement(
  participants: ExchangeParticipantSeed[],
  rng: () => number = Math.random,
  keyGenerator: () => string = () => generateId('wl', 16),
): DrawPair[] {
  if (participants.length < 3) {
    throw new Error('Se requieren al menos 3 participantes para realizar el sorteo.');
  }

  const shuffled = [...participants];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }

  const wishlistKeyByParticipant = new Map<string, string>();
  for (const p of shuffled) {
    wishlistKeyByParticipant.set(p.id, keyGenerator());
  }

  const pairs: DrawPair[] = [];
  for (let i = 0; i < shuffled.length; i++) {
    const giver = shuffled[i];
    const receiver = shuffled[(i + 1) % shuffled.length];
    const myWishlistKey = wishlistKeyByParticipant.get(giver.id)!;
    const receiverWishlistKey = wishlistKeyByParticipant.get(receiver.id)!;

    pairs.push({
      giverId: giver.id,
      giverName: giver.name,
      receiverId: receiver.id,
      receiverName: receiver.name,
      myWishlistKey,
      receiverWishlistKey,
    });
  }

  return pairs;
}

export async function hashPin(exchangeId: string, scopeId: string, pin: string): Promise<string> {
  const normalizedPin = pin.trim();
  const payload = `${exchangeId}:${scopeId}:${normalizedPin}`;
  const encoded = new TextEncoder().encode(payload);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function buildGroupShareLink(baseUrl: string, exchangeId: string): string {
  const cleanBase = baseUrl.split('?')[0].split('#')[0].replace(/\/+$/, '');
  return `${cleanBase}/?grupo=${encodeURIComponent(exchangeId)}`;
}

export function buildWhatsAppInviteMessage(
  title: string,
  shareUrl: string,
  eventDate?: string,
  budget?: string,
): string {
  const details: string[] = [];
  if (eventDate?.trim()) {
    details.push(`Fecha: ${eventDate.trim()}`);
  }
  if (budget?.trim()) {
    details.push(`Presupuesto sugerido: ${budget.trim()}`);
  }
  const detailBlock = details.length > 0 ? `\n${details.join(' · ')}` : '';
  return `¡Hola! Ya está listo nuestro intercambio navideño "${title}".${detailBlock}\n\nEntra desde tu celular a este enlace, elige tu nombre, crea tu propio PIN secreto de 4 dígitos y escribe tus 3 opciones de regalo para descubrir a quién te tocó:\n${shareUrl}`;
}

export function extractRouteFromSearch(search: string): {
  exchangeId: string | null;
  autostart: boolean;
  adminMode: boolean;
} {
  const params = new URLSearchParams(search);
  const rawGroup = params.get('grupo')?.trim() || null;
  const sanitizedGroup = rawGroup && /^[a-zA-Z0-9_-]{4,64}$/.test(rawGroup) ? rawGroup : null;
  const autostart = params.get('autostart') === '1';
  const adminMode = params.get('admin') === '1';
  return {
    exchangeId: sanitizedGroup,
    autostart,
    adminMode,
  };
}
