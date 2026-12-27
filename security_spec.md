# SehatSahulat Security Specification

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read, created, or updated by the authenticated, email-verified user whose `request.auth.uid == userId`.
2. A `MedicalReport` document at `/users/{userId}/reports/{reportId}` belongs strictly to `userId` and must store `ownerId == request.auth.uid`.
3. `ownerId`, `uid`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
4. All document IDs (`userId`, `reportId`) match `^[a-zA-Z0-9_\-]+$` and are at most 128 characters.
5. No raw base64 images or shadow/unknown keys are allowed inside Firestore documents.
6. Collection `list` queries on `/users/{userId}/reports` enforce `resource.data.ownerId == request.auth.uid && isOwner(userId)` rule-side.
7. `/users` collection cannot be listed across users (PII / medical isolation).
8. Every string has an explicit `.size()` bound and every list has a bounded maximum size (`questionsForDoctor <= 10`, `unclearNotes <= 10`, `labValues <= 40`, `medicines <= 25`).

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read** of `/users/alice/reports/rep_1` -> Denied (no auth).
2. **Cross-user read** by `bob` of `/users/alice/reports/rep_1` -> Denied (`!isOwner('alice')`).
3. **Cross-user list** by `bob` on `/users/alice/reports` -> Denied (`resource.data.ownerId != request.auth.uid`).
4. **Unverified email write** by `alice` (`email_verified: false`) creating `/users/alice/reports/rep_1` -> Denied.
5. **Identity spoofing** by `alice` creating `/users/alice/reports/rep_1` with `ownerId: "bob"` -> Denied.
6. **Shadow field injection** on create adding `isAdmin: true` or `verified: true` -> Denied (`hasOnly`).
7. **ID poisoning** creating `/users/alice/reports/bad$id/extra` or a 200-char ID -> Denied (`isValidId`).
8. **Invalid timestamp** on create with client `createdAt: "2020-01-01"` instead of `request.time` -> Denied.
9. **Immutable field hijack** on update changing `ownerId` or `createdAt` -> Denied (`affectedKeys().hasOnly` + immutability check).
10. **Oversized string / DoW attack** putting 10,000 chars into `summaryEn` or `notes` -> Denied (`.size()` limit).
11. **Oversized array attack** putting 100 entries in `labValues` or `medicines` -> Denied (`size() <= 40` / `<= 25`).
12. **Blanket user directory enumeration** listing `/users` -> Denied (no `allow list` on `/users`).
