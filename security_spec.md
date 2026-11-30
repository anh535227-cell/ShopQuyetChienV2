# Security Spec — Shop Tiến Anh Quyết Chiến (Orders & Customer Accounts)

## 1. Data Invariants
1. **PII Protection**:
   - Customer orders (`/orders/{orderId}`) contain PII (`customerName`, `phone`, `address`). `get` and `list` are restricted to verified admins (`isAdmin()`) OR the authenticated customer who owns that order (`resource.data.customerUid == request.auth.uid`). Unauthenticated users cannot read or list orders, and customers cannot read orders belonging to other users.
   - Customer profiles (`/customers/{userId}`) contain PII (`email`, `phone`, `defaultAddress`). `get` is restricted to `isOwner(userId) || isAdmin()`. `list` is restricted strictly to `isAdmin()`.
   - Customer carts (`/carts/{userId}`) are strictly private to `isOwner(userId)` (`list` disabled, `items.size() <= 30`).
2. **Initial State Integrity**: Every newly created order MUST start with `status == 'pending'`, `createdAt == request.time`, and `updatedAt == request.time`. If `customerUid` is attached, it MUST match `request.auth.uid`.
3. **Promo Integrity**: `includesFreeCowboyHat` MUST equal `shirtCount >= 2`, and `total` MUST equal `subtotal + shippingFee`.
4. **Privilege Escalation Prevention**: Customer profile documents cannot include `role` or `isAdmin` fields (`keys().hasOnly(...)`). Customers cannot modify order prices/items/adminNote; customers may ONLY self-cancel their own `pending` order (`pending -> cancelled`).
5. **Email Verification Guard**: Bootstrapped admin email check (`anh535227@gmail.com`) strictly mandates `request.auth.token.email_verified == true`.
6. **Product Reviews Integrity (`/reviews/{reviewId}`)**:
   - Reviews contain ZERO PII (`reviewId`, `productId`, `authorUid`, `authorName`, `rating`, `comment`, `createdAt`, `updatedAt`).
   - Creating/updating a cloud review requires authentication (`isSignedIn()`) and strict ownership (`authorUid == request.auth.uid`), integer `rating` in `[1, 5]`, `comment` length `2..400`, `authorName` length `2..80`, and server timestamps (`request.time`).
   - Immutable fields (`reviewId`, `productId`, `authorUid`, `createdAt`) cannot be modified on update. Only the review author (`authorUid == request.auth.uid`) can update/delete their review, and verified admins (`isAdmin()`) can delete inappropriate reviews.
7. **Community Forum Integrity (`/forum_messages/{messageId}` & `/forum_bans/{userId}`)**:
   - Messages contain ZERO PII (`messageId`, `authorUid`, `authorName`, `isOwner`, `content`, `createdAt`).
   - Creating a message strictly requires authentication (`isSignedIn()`), `authorUid == request.auth.uid`, `!exists(/forum_bans/$(request.auth.uid))`, `isOwner == false || isAdmin()`, `content` length `1..500`, and `createdAt == request.time`.
   - Messages are immutable (`allow update: if false`). Only the verified shop owner (`isAdmin()`) or message author can delete messages.
   - Only `isAdmin()` can create, update, list, or delete `/forum_bans/{userId}`; a user may only `get` their own ban status (`/forum_bans/$(request.auth.uid)`).

## 2. Dirty Dozen Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated `list` on `/orders` -> Denied.
2. Signed-in customer `list` on `/orders` without `where('customerUid', '==', uid)` -> Denied by `resource.data.customerUid == request.auth.uid`.
3. Signed-in customer `get` on another user's order -> Denied.
4. Customer `create` on `/orders` spoofing `customerUid` of another user -> Denied (`data.customerUid == request.auth.uid`).
5. Customer `create` on `/customers/{otherUid}` -> Denied (`isOwner(userId)`).
6. Customer `create` on `/customers/{myUid}` with ghost RBAC field `{ ..., role: 'admin' }` -> Denied by `keys().hasOnly(...)`.
7. Signed-in non-admin `list` on `/customers` -> Denied (`isAdmin()`).
8. Order creation with pre-completed status `{ ..., status: 'delivered' }` -> Denied (`status == 'pending'`).
9. Order creation claiming free cowboy hat with only 1 shirt -> Denied.
10. Customer attempting to update their own order from `pending` to `delivered` or modifying `total` -> Denied (`incoming().status == 'cancelled'`).
11. Admin email spoof with `email_verified: false` -> Denied by `email_verified == true`.
12. Customer attempting to read/write `/carts/{otherUid}` or push >30 cart items -> Denied (`isOwner(userId)` + `items.size() <= 30`).
13. Unauthenticated `create` on `/reviews/{reviewId}` -> Denied (`isSignedIn()`).
14. Signed-in user creating a review spoofing `authorUid` of another user -> Denied (`data.authorUid == request.auth.uid`).
15. Signed-in user submitting `rating: 6` or `rating: 4.5` or `comment` > 400 chars or ghost field `verifiedPurchase: true` -> Denied (`isValidReviewCreate`).
16. Non-author signed-in user updating or deleting another user's review -> Denied (`existing().authorUid == request.auth.uid` / `isAdmin()`).
17. Unauthenticated `create` on `/forum_messages/{messageId}` -> Denied (`isSignedIn()`).
18. Banned user (`exists(/forum_bans/$(uid))`) attempting to create a message in `/forum_messages` -> Denied (`!isForumBanned`).
19. Regular signed-in customer sending `{ ..., isOwner: true }` or spoofing `authorUid` -> Denied.
20. Non-admin customer attempting to write/list `/forum_bans` or delete another user's message -> Denied (`isAdmin()`).
