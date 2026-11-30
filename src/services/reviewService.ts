import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {db, handleFirestoreError, OperationType} from '../firebase';
import {
  REVIEW_MAX_RATING,
  REVIEW_MIN_RATING,
  sanitizeReviewAuthorName,
  sanitizeReviewComment,
  VALID_PRODUCT_ID_REGEX,
  type ProductReview,
} from '../utils/reviewLogic';

const LOCAL_REVIEWS_KEY = 'taqc_local_reviews_v1';

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (typeof val === 'number') return val;
  return Date.now();
}

export function generateReviewId(productId: string): string {
  const safeSlug = productId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'prod';
  const rand = Math.random().toString(36).slice(2, 8);
  return `rev_${safeSlug}_${Date.now()}_${rand}`.slice(0, 128);
}

export function loadLocalReviews(): ProductReview[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_REVIEWS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 100).map((item) => ({
      reviewId: String(item.reviewId ?? ''),
      productId: String(item.productId ?? ''),
      authorUid: typeof item.authorUid === 'string' ? item.authorUid : undefined,
      authorName: sanitizeReviewAuthorName(String(item.authorName ?? '')),
      rating: Math.max(1, Math.min(5, Math.round(Number(item.rating ?? 5)))),
      comment: sanitizeReviewComment(String(item.comment ?? '')),
      createdAtMs: Number(item.createdAtMs ?? Date.now()),
      updatedAtMs: Number(item.updatedAtMs ?? Date.now()),
      source: 'local' as const,
    }));
  } catch {
    return [];
  }
}

export function saveLocalReview(review: ProductReview): ProductReview[] {
  const existing = loadLocalReviews().filter((r) => r.reviewId !== review.reviewId);
  const next = [review, ...existing].slice(0, 100);
  try {
    window.localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function updateLocalReview(
  reviewId: string,
  fields: {authorName: string; rating: number; comment: string}
): ProductReview[] {
  const next = loadLocalReviews().map((r) =>
    r.reviewId === reviewId
      ? {
          ...r,
          authorName: sanitizeReviewAuthorName(fields.authorName),
          rating: Math.max(REVIEW_MIN_RATING, Math.min(REVIEW_MAX_RATING, Math.round(fields.rating))),
          comment: sanitizeReviewComment(fields.comment),
          updatedAtMs: Date.now(),
        }
      : r
  );
  try {
    window.localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function deleteLocalReview(reviewId: string): ProductReview[] {
  const next = loadLocalReviews().filter((r) => r.reviewId !== reviewId);
  try {
    window.localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function subscribeAllReviews(
  onData: (reviews: ProductReview[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, 'reviews'),
    where('rating', '>=', REVIEW_MIN_RATING),
    where('rating', '<=', REVIEW_MAX_RATING),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const reviews: ProductReview[] = snapshot.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            reviewId: String(d.reviewId ?? docSnap.id),
            productId: String(d.productId ?? ''),
            authorUid: typeof d.authorUid === 'string' ? d.authorUid : undefined,
            authorName: String(d.authorName ?? 'Khách hàng'),
            rating: Math.max(1, Math.min(5, Math.round(Number(d.rating ?? 5)))),
            comment: String(d.comment ?? ''),
            createdAtMs: timestampToMs(d.createdAt),
            updatedAtMs: timestampToMs(d.updatedAt),
            source: 'cloud' as const,
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(reviews);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'reviews');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createCloudReview(params: {
  productId: string;
  authorUid: string;
  authorName: string;
  rating: number;
  comment: string;
}): Promise<ProductReview> {
  if (!VALID_PRODUCT_ID_REGEX.test(params.productId)) {
    throw new Error('Mã sản phẩm không hợp lệ.');
  }

  const reviewId = generateReviewId(params.productId);
  const safeAuthorName = sanitizeReviewAuthorName(params.authorName);
  const safeRating = Math.max(
    REVIEW_MIN_RATING,
    Math.min(REVIEW_MAX_RATING, Math.round(params.rating))
  );
  const safeComment = sanitizeReviewComment(params.comment);
  const path = `reviews/${reviewId}`;

  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      reviewId,
      productId: params.productId,
      authorUid: params.authorUid,
      authorName: safeAuthorName,
      rating: safeRating,
      comment: safeComment,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  const now = Date.now();
  return {
    reviewId,
    productId: params.productId,
    authorUid: params.authorUid,
    authorName: safeAuthorName,
    rating: safeRating,
    comment: safeComment,
    createdAtMs: now,
    updatedAtMs: now,
    source: 'cloud',
  };
}

export async function updateCloudReview(params: {
  reviewId: string;
  authorName: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const path = `reviews/${params.reviewId}`;
  const safeAuthorName = sanitizeReviewAuthorName(params.authorName);
  const safeRating = Math.max(
    REVIEW_MIN_RATING,
    Math.min(REVIEW_MAX_RATING, Math.round(params.rating))
  );
  const safeComment = sanitizeReviewComment(params.comment);

  try {
    await updateDoc(doc(db, 'reviews', params.reviewId), {
      authorName: safeAuthorName,
      rating: safeRating,
      comment: safeComment,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudReview(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
