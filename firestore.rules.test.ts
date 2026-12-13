// Security rules verification test specification for ZindooFit.
// Intended to run against the Firebase Emulator Suite (`@firebase/rules-unit-testing`).
// Verifies the 12 "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED.

export const DIRTY_DOZEN_CASES = [
  { name: 'Self-Promote Admin on user create', collection: 'users', action: 'create', expectDenied: true },
  { name: 'Self-Activate VIP on user update', collection: 'users', action: 'update', expectDenied: true },
  { name: 'Ghost Field injection on user update', collection: 'users', action: 'update', expectDenied: true },
  { name: 'Cross-User PII Read', collection: 'users', action: 'get', expectDenied: true },
  { name: 'Blanket User List by non-admin', collection: 'users', action: 'list', expectDenied: true },
  { name: 'Unverified admin email spoof', collection: 'payment_requests', action: 'list', expectDenied: true },
  { name: 'Payment Request created with status=approved', collection: 'payment_requests', action: 'create', expectDenied: true },
  { name: 'Update terminal approved payment request by owner', collection: 'payment_requests', action: 'update', expectDenied: true },
  { name: 'Non-admin creating notification', collection: 'notifications', action: 'create', expectDenied: true },
  { name: 'Reading another user targeted notification', collection: 'notifications', action: 'get', expectDenied: true },
  { name: 'Invalid document ID length/charset poisoning', collection: 'community_posts', action: 'create', expectDenied: true },
  { name: 'Backdated client timestamp on create', collection: 'payment_requests', action: 'create', expectDenied: true },
  { name: 'Forged 100-pushup Pro claim without atomic camera workout', collection: 'users', action: 'update', expectDenied: true },
  { name: 'Decrementing or exceeding 30/day AI quota counter', collection: 'aiDailyQuotas', action: 'update', expectDenied: true },
  { name: 'Decrementing lifetime freeAiChatsUsed counter on user update', collection: 'users', action: 'update', expectDenied: true },
  { name: 'Non-PRO user writing aiDailyQuotas document', collection: 'aiDailyQuotas', action: 'create', expectDenied: true },
];
