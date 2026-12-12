# ZindooFit Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: `users/{userId}` contains `email` and health metrics; ONLY the owner (`request.auth.uid == userId`) or verified Admin (`abdulkurdish862@gmail.com` or `abdulbarekurd@gmail.com` with `email_verified == true`) may read or list `users`.
2. **RBAC & Pro Privilege Separation**: On self-creation of `users/{userId}`, `role` MUST equal `'user'`, `vipStatus` MUST equal `'free'`, `trialRevoked` cannot be set `true`, and `customTheme` cannot be `'gold'`. Non-admins cannot mutate `role`, `vipStatus` (except expiry transition), `vipPlan`, `vipExpiresAtMs`, or `trialRevoked`, and cannot enable `customTheme: 'gold'` or `hideProfileFromOthers: true` without active paid VIP or non-revoked 7-day trial.
3. **Immutable Ownership & Timestamps**: `uid` / `userId` / `createdAt` cannot change after creation; `createdAt == request.time` on create and `updatedAt == request.time` on update.
4. **FIB-Only Payment & Receipt Integrity**: `payment_requests` created by users MUST have `paymentMethod == 'fib'`, valid exact plan pricing (`5000`, `12000`, `35000`), and `status == 'pending'`. `receiptImageData` MUST match safe compressed base64 JPEG/PNG/WebP `<= 220KB`. Once `approved` or `rejected`, non-admins cannot update the request. Only Admin can transition `status` or delete requests.
5. **Safe Media URL Enforcement**: `photoURL` and `authorPhotoURL` reject `javascript:`, `data:text/html`, and `data:image/svg+xml` payloads to mitigate stored XSS.
6. **Leaderboard & Community VIP Integrity**: Non-admins cannot spoof `isVip: true`, `hideProfile: true`, or `authorIsVip: true` unless their verified `users/{uid}` document has active VIP or a non-revoked active trial.

## 2. The Hardened Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Self-Promote Admin**: User creates `users/{uid}` with `role: "admin"`.
2. **Self-Activate VIP / Gold**: User updates `users/{uid}` setting `vipStatus: "active"` or `customTheme: "gold"` without active VIP/trial.
3. **Ghost Field Injection**: User updates `users/{uid}` adding `{ isVerified: true }` or unrevoking `{ trialRevoked: false }`.
4. **Cross-User PII Read**: User A reads `users/{userB}`.
5. **Blanket User List**: User A runs `list` on `users`.
6. **Spoofed Email Unverified**: Unverified token claiming an admin email attempts admin read.
7. **Payment Method / Price Tamper**: User creates `payment_requests/{id}` with `paymentMethod: "fastpay"` or mismatched `amountIqd`.
8. **Payment Terminal Tamper**: User updates an already `'approved'` `payment_requests/{id}`.
9. **XSS Image URI Injection**: User saves `photoURL: "javascript:alert(1)"` or SVG data URI.
10. **Leaderboard / Post VIP Spoof**: Non-VIP user sets `isVip: true` on `leaderboard/{uid}` or `authorIsVip: true` on `community_posts/{id}`.
11. **1MB ID Poisoning**: User writes doc with 1,500-char ID or invalid characters (`foo/../../bar`).
12. **Fake Timestamp Injection**: User creates `payment_requests/{id}` with `createdAt` backdated to 2020 instead of `request.time`.
