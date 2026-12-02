import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGroupShareLink,
  buildWhatsAppInviteMessage,
  extractRouteFromSearch,
  generateDerangement,
  hashPin,
  parseParticipantNames,
  validateExchangeInput,
  validatePinFormat,
  validateThreeWishes,
} from './exchangeLogic';

test('parseParticipantNames trims, splits lines/commas, and deduplicates case-insensitively', () => {
  const raw = '  Sofía Pérez \nMateo, sofía pérez, \n  ANA\nana ';
  const result = parseParticipantNames(raw);
  assert.deepEqual(result, ['Sofía Pérez', 'Mateo', 'ANA']);
});

test('validatePinFormat accepts only 4 numeric digits', () => {
  assert.equal(validatePinFormat('0429'), true);
  assert.equal(validatePinFormat('123'), false);
  assert.equal(validatePinFormat('12345'), false);
  assert.equal(validatePinFormat('12a4'), false);
});

test('validateThreeWishes rejects empty wishes and trims valid ones', () => {
  const invalid = validateThreeWishes(['Libro', '   ', 'Café']);
  assert.equal(invalid.valid, false);
  assert.ok(invalid.error);

  const valid = validateThreeWishes(['  Termo acero  ', 'Libro novela', 'Calcetines  ']);
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.sanitized, ['Termo acero', 'Libro novela', 'Calcetines']);
});

test('validateExchangeInput enforces minimum 3 participants and valid 4-digit admin PIN', () => {
  const invalid = validateExchangeInput({
    title: 'A',
    budget: '$500',
    eventDate: '24 dic',
    location: 'Casa',
    participantNames: ['Ana', 'Luis'],
    adminPin: '12',
  });
  assert.equal(invalid.valid, false);
  assert.equal(invalid.errors.length, 3);

  const valid = validateExchangeInput({
    title: 'Posada Familia García',
    budget: '$400 MXN',
    eventDate: '24 de diciembre',
    location: 'Sala de los abuelos',
    participantNames: ['Ana', 'Luis', 'Sofía'],
    adminPin: '2026',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, []);
});

test('generateDerangement produces valid Secret Santa cycle with zero self-assignments', () => {
  const seeds = [
    { id: 'p1', name: 'Ana' },
    { id: 'p2', name: 'Luis' },
    { id: 'p3', name: 'Sofía' },
    { id: 'p4', name: 'Mateo' },
    { id: 'p5', name: 'Elena' },
  ];

  let counter = 0;
  const pairs = generateDerangement(seeds, () => 0.42, () => `wl-key-${++counter}`);

  assert.equal(pairs.length, seeds.length);

  const givers = new Set<string>();
  const receivers = new Set<string>();
  const myKeys = new Map<string, string>();

  for (const pair of pairs) {
    assert.notEqual(pair.giverId, pair.receiverId);
    assert.notEqual(pair.myWishlistKey, pair.receiverWishlistKey);
    givers.add(pair.giverId);
    receivers.add(pair.receiverId);
    myKeys.set(pair.giverId, pair.myWishlistKey);
  }

  assert.equal(givers.size, seeds.length);
  assert.equal(receivers.size, seeds.length);

  for (const pair of pairs) {
    assert.equal(pair.receiverWishlistKey, myKeys.get(pair.receiverId));
  }
});

test('hashPin produces deterministic 64-char SHA-256 hex digest scoped by exchange and participant', async () => {
  const h1 = await hashPin('nav-abc', 'p1', '4321');
  const h2 = await hashPin('nav-abc', 'p1', '4321');
  const h3 = await hashPin('nav-abc', 'p2', '4321');

  assert.equal(h1.length, 64);
  assert.match(h1, /^[a-f0-9]{64}$/);
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
});

test('URL helpers build WhatsApp share link and parse route parameters safely', () => {
  const url = buildGroupShareLink('https://miapp.run.app/', 'nav-2026abc');
  assert.equal(url, 'https://miapp.run.app/?grupo=nav-2026abc');

  const pagesUrl = buildGroupShareLink('https://user.github.io/navidad-app/', 'nav-2026abc');
  assert.equal(pagesUrl, 'https://user.github.io/navidad-app/?grupo=nav-2026abc');

  const msg = buildWhatsAppInviteMessage('Posada Oficina', url, '20 dic', '$300');
  assert.ok(msg.includes('Posada Oficina'));
  assert.ok(msg.includes(url));

  const parsed = extractRouteFromSearch('?grupo=nav-2026abc&admin=1');
  assert.deepEqual(parsed, {
    exchangeId: 'nav-2026abc',
    autostart: false,
    adminMode: true,
  });

  const invalidGroup = extractRouteFromSearch('?grupo=bad%20id!!&autostart=1');
  assert.deepEqual(invalidGroup, {
    exchangeId: null,
    autostart: true,
    adminMode: false,
  });
});
