export const REVIEW_MIN_RATING = 1;
export const REVIEW_MAX_RATING = 5;
export const REVIEW_AUTHOR_MIN_LEN = 2;
export const REVIEW_AUTHOR_MAX_LEN = 80;
export const REVIEW_COMMENT_MIN_LEN = 2;
export const REVIEW_COMMENT_MAX_LEN = 400;
export const VALID_REVIEW_ID_REGEX = /^[a-zA-Z0-9_-]{4,128}$/;
export const VALID_PRODUCT_ID_REGEX = /^[a-zA-Z0-9_-]{2,80}$/;

export interface ProductReview {
  reviewId: string;
  productId: string;
  authorUid?: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAtMs: number;
  updatedAtMs: number;
  source: 'cloud' | 'local';
}

export interface ReviewFormInput {
  rating: number;
  authorName: string;
  comment: string;
}

export interface ProductRatingSummary {
  count: number;
  average: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Rất tệ',
  2: 'Chưa hài lòng',
  3: 'Bình thường',
  4: 'Hài lòng',
  5: 'Xuất sắc',
};

export function getRatingLabel(rating: number): string {
  const rounded = Math.round(rating);
  return RATING_LABELS[rounded] ?? 'Chạm sao để đánh giá';
}

export function sanitizeReviewAuthorName(rawName: string, fallbackName = 'Khách hàng'): string {
  const cleaned = rawName.trim() || fallbackName.trim() || 'Khách hàng';
  const padded = cleaned.length < REVIEW_AUTHOR_MIN_LEN ? `${cleaned} KH` : cleaned;
  return padded.slice(0, REVIEW_AUTHOR_MAX_LEN);
}

export function sanitizeReviewComment(rawComment: string): string {
  return rawComment.trim().slice(0, REVIEW_COMMENT_MAX_LEN);
}

export function validateReviewInput(input: ReviewFormInput): Record<string, string> {
  const errors: Record<string, string> = {};

  if (
    !Number.isInteger(input.rating) ||
    input.rating < REVIEW_MIN_RATING ||
    input.rating > REVIEW_MAX_RATING
  ) {
    errors.rating = 'Vui lòng chọn từ 1 đến 5 sao.';
  }

  const trimmedName = input.authorName.trim();
  if (trimmedName.length > 0 && trimmedName.length < REVIEW_AUTHOR_MIN_LEN) {
    errors.authorName = 'Tên hiển thị cần ít nhất 2 ký tự.';
  } else if (trimmedName.length > REVIEW_AUTHOR_MAX_LEN) {
    errors.authorName = `Tên hiển thị tối đa ${REVIEW_AUTHOR_MAX_LEN} ký tự.`;
  }

  const trimmedComment = input.comment.trim();
  if (trimmedComment.length < REVIEW_COMMENT_MIN_LEN) {
    errors.comment = 'Vui lòng nhập nhận xét ngắn (ít nhất 2 ký tự).';
  } else if (trimmedComment.length > REVIEW_COMMENT_MAX_LEN) {
    errors.comment = `Nhận xét tối đa ${REVIEW_COMMENT_MAX_LEN} ký tự.`;
  }

  return errors;
}

export function calculateProductRatingSummary(reviews: ProductReview[]): ProductRatingSummary {
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  if (reviews.length === 0) {
    return {
      count: 0,
      average: 0,
      distribution,
    };
  }

  let sum = 0;
  let validCount = 0;
  for (const review of reviews) {
    const r = Math.round(review.rating);
    if (r >= 1 && r <= 5) {
      distribution[r as 1 | 2 | 3 | 4 | 5] += 1;
      sum += r;
      validCount += 1;
    }
  }

  if (validCount === 0) {
    return {
      count: 0,
      average: 0,
      distribution,
    };
  }

  return {
    count: validCount,
    average: Math.round((sum / validCount) * 10) / 10,
    distribution,
  };
}

export function mergeProductReviews(
  cloudReviews: ProductReview[],
  localReviews: ProductReview[]
): ProductReview[] {
  const byId = new Map<string, ProductReview>();

  for (const local of localReviews) {
    byId.set(local.reviewId, local);
  }
  for (const cloud of cloudReviews) {
    byId.set(cloud.reviewId, cloud);
  }

  return Array.from(byId.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export function formatReviewDate(ms: number): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}
