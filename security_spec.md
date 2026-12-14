# Firestore Security Specification (Phase 1 — PortfolioAI Multi-User Foundation)

## 1. Data Invariants
1. **Default Deny**: Any unmatched path or unauthenticated write is denied.
2. **Verified Email Gate**: All authenticated writes to user data, portfolios, projects, skills, education, experience, certifications, and contact messages require `request.auth.token.email_verified == true`.
3. **User Isolation & PII Protection**: `/users/{userId}` contains user email and saved board state; only the owner (`request.auth.uid == userId` with verified email) or bootstrapped admin (`krishnaladva25@gmail.com` with verified email) may read, list, update, or delete it.
4. **No Self-Assigned Admin**: Users creating `/users/{userId}` must provide `role == 'member'` and cannot alter `role`, `uid`, `email`, or `createdAt` on update.
5. **Strict Multi-Tenant Portfolio & Resume Isolation**:
   - `/portfolios/{portfolioId}` (`portfolioId == ownerId`): Publicly readable (`get`/`list`) ONLY when `resource.data.isPublic == true`. Private profiles (`isPublic == false`) are readable strictly by `ownerId == request.auth.uid` or `isAdmin()`.
   - `/projects/{projectId}`, `/skills/{skillId}`, `/education/{educationId}`, `/experience/{experienceId}`, `/certifications/{certificationId}`: Every record binds `ownerId == request.auth.uid` and `portfolioId == request.auth.uid`. Public read/list requires `resource.data.isPublic == true`. Private records are readable only by `ownerId == request.auth.uid` or `isAdmin()`. Creating child records verifies parent portfolio existence and ownership (`exists(...) && get(...).data.ownerId == request.auth.uid`).
6. **Immutability & Timestamps**: `ownerId`, `portfolioId`, `senderUid`, and `createdAt` are immutable once created. `createdAt == request.time` on create; `updatedAt == request.time` on create/update.
7. **Contact Message Provenance & Privacy**: `/contact_messages/{messageId}` preserves sender UID binding, `new -> read -> replied` admin-only status triage, and `portfolio_config/public_profile` stays admin-writable only without PII.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Write**: Create `/portfolios/attacker` or `/projects/p1` without auth.
2. **Ghost/Shadow Field**: Create `/users/{uid}` with `"isAdmin": true` or `/portfolios/{uid}` with `"verifiedBadge": true`.
3. **Privilege Escalation on Create**: Create `/users/{uid}` with `"role": "admin"`.
4. **Privilege Escalation on Update**: Update `/users/{uid}` attempting to change `role`, `email`, `uid`, or `createdAt`.
5. **Unverified Email Spoof**: Signed-in token with `email: "krishnaladva25@gmail.com"` and `email_verified: false` reading `/contact_messages/{id}` or writing `/portfolios/{uid}`.
6. **Cross-User Private Portfolio Read**: User B attempts `get` on `/portfolios/userA` where `isPublic == false`.
7. **Cross-User Project / Skill Forgery**: User B attempts to `create` `/projects/p1` with `ownerId: "userA"` or `portfolioId: "userA"`.
8. **Cross-User Mutation**: User B attempts to `update` or `delete` User A's `/projects/{id}`, `/skills/{id}`, `/education/{id}`, `/experience/{id}`, or `/certifications/{id}`.
9. **Blanket List Scraping**: User B queries `collection(db, 'projects')` or `collection(db, 'portfolios')` without filtering by `isPublic == true` or `ownerId == userB`.
10. **OwnerId Mutation on Update**: User A updates `/projects/{id}` attempting to transfer `ownerId` or `portfolioId` to User B.
11. **Oversized Array / String Poisoning (Denial-of-Wallet)**: Create/update `/projects/{id}` with > 10 tags, non-string tags, or 5,000-char `summary`, or inject malformed document ID `../bad/id`.
12. **Client Timestamp Forgery**: Create or update `/portfolios/{uid}`, `/projects/{id}`, or `/skills/{id}` with a client-supplied past/future timestamp instead of `request.time`.
