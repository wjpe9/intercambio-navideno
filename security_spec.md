# Security Specification — Intercambio Navideño

## 1. Data Invariants
1. No exchange can be listed via collection query (`allow list: if false` on `/exchanges`, `/assignments`, and `/wishlists`).
2. Every participant `Participant` belongs to an existing `Exchange` and cannot change its `id`, `exchangeId`, or `name` after creation.
3. Once a participant sets their 4-digit `pinHash`, another guest cannot overwrite `pinHash` unless the organizer resets `pinHash` back to `""` (or a new PIN is set only when `existing().pinHash == ""`).
4. Assignments (`/assignments/{participantId}`) are strictly immutable once created (`allow update, delete: if false`) and never allow self-pairing (`receiverId != participantId`).
5. Wishlists (`/wishlists/{wishlistKey}`) must always contain either an empty placeholder or 3 valid strings (`<= 160` chars each), with no extra shadow fields.

## 2. Adversarial Payloads Blocked by Rules
1. Listing all exchanges (`list /exchanges`) -> DENIED.
2. Listing all assignments (`list /exchanges/{id}/assignments`) -> DENIED.
3. Listing all private wishlists (`list /exchanges/{id}/wishlists`) -> DENIED.
4. Overwriting an already-claimed participant `pinHash` directly (`existing().pinHash != ""` -> new non-empty `pinHash`) -> DENIED.
5. Creating an assignment where `receiverId == participantId` (self-draw) -> DENIED.
6. Updating an assignment after the draw -> DENIED.
7. Shadow field injection (`isAdmin: true`, `extraField: "x"`) on any write -> DENIED via `hasOnly`.
8. Oversized string (> 80 chars title, > 160 chars wish) -> DENIED.
9. Invalid document ID (`id` > 64 chars or containing spaces/symbols) -> DENIED via `isValidId`.
10. Modifying `adminPinHash` or `createdAt` on an existing exchange -> DENIED.
11. Deleting an exchange, participant, assignment, or wishlist -> DENIED.
12. Submitting client-forged `updatedAt` timestamp -> DENIED via `request.time`.
