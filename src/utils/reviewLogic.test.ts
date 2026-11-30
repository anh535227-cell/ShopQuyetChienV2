import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateProductRatingSummary,
  mergeProductReviews,
  REVIEW_COMMENT_MAX_LEN,
  sanitizeReviewAuthorName,
  sanitizeReviewComment,
  validateReviewInput,
  type ProductReview,
} from './reviewLogic.ts';

test('validateReviewInput rejects invalid star ratings and short/overlong comments', () => {
  const invalidRating = validateReviewInput({
    rating: 0,
    authorName: 'Minh Quân',
    comment: 'Áo đẹp lắm',
  });
  assert.ok(invalidRating.rating);

  const floatRating = validateReviewInput({
    rating: 4.5,
    authorName: 'Minh Quân',
    comment: 'Áo đẹp lắm',
  });
  assert.ok(floatRating.rating);

  const shortComment = validateReviewInput({
    rating: 5,
    authorName: 'Minh Quân',
    comment: 'a',
  });
  assert.ok(shortComment.comment);

  const longComment = validateReviewInput({
    rating: 5,
    authorName: 'Minh Quân',
    comment: 'x'.repeat(REVIEW_COMMENT_MAX_LEN + 1),
  });
  assert.ok(longComment.comment);

  const shortName = validateReviewInput({
    rating: 5,
    authorName: 'A',
    comment: 'Vải dày dặn, rất ưng.',
  });
  assert.ok(shortName.authorName);
});

test('validateReviewInput accepts valid rating, optional blank name, and short comment', () => {
  const errs = validateReviewInput({
    rating: 5,
    authorName: '',
    comment: 'Form áo boxy đứng dáng, mặc rất mát.',
  });
  assert.deepEqual(errs, {});
});

test('sanitizeReviewAuthorName and sanitizeReviewComment enforce schema bounds', () => {
  assert.equal(sanitizeReviewAuthorName('   '), 'Khách hàng');
  assert.equal(sanitizeReviewAuthorName('A'), 'A KH');
  assert.equal(sanitizeReviewAuthorName('x'.repeat(120)).length, 80);
  assert.equal(sanitizeReviewComment('  Rất đẹp  '), 'Rất đẹp');
  assert.equal(sanitizeReviewComment('y'.repeat(500)).length, REVIEW_COMMENT_MAX_LEN);
});

test('calculateProductRatingSummary computes distribution and rounded average accurately', () => {
  const empty = calculateProductRatingSummary([]);
  assert.equal(empty.count, 0);
  assert.equal(empty.average, 0);

  const sample: ProductReview[] = [
    {
      reviewId: 'rev_1',
      productId: 'ao-thun-boxy-quyet-chien',
      authorName: 'Tuấn Anh',
      rating: 5,
      comment: 'Đẹp',
      createdAtMs: 1000,
      updatedAtMs: 1000,
      source: 'cloud',
    },
    {
      reviewId: 'rev_2',
      productId: 'ao-thun-boxy-quyet-chien',
      authorName: 'Hoàng Long',
      rating: 4,
      comment: 'Ổn',
      createdAtMs: 2000,
      updatedAtMs: 2000,
      source: 'cloud',
    },
    {
      reviewId: 'rev_3',
      productId: 'ao-thun-boxy-quyet-chien',
      authorName: 'Bảo Ngọc',
      rating: 5,
      comment: 'Ưng ý',
      createdAtMs: 3000,
      updatedAtMs: 3000,
      source: 'local',
    },
  ];

  const summary = calculateProductRatingSummary(sample);
  assert.equal(summary.count, 3);
  assert.equal(summary.average, 4.7);
  assert.equal(summary.distribution[5], 2);
  assert.equal(summary.distribution[4], 1);
  assert.equal(summary.distribution[3], 0);
});

test('mergeProductReviews deduplicates by reviewId prioritizing cloud and sorts newest first', () => {
  const local: ProductReview[] = [
    {
      reviewId: 'rev_1',
      productId: 'p1',
      authorName: 'Local Copy',
      rating: 4,
      comment: 'Cũ',
      createdAtMs: 100,
      updatedAtMs: 100,
      source: 'local',
    },
    {
      reviewId: 'rev_local',
      productId: 'p1',
      authorName: 'Khách',
      rating: 5,
      comment: 'Mới nhất',
      createdAtMs: 500,
      updatedAtMs: 500,
      source: 'local',
    },
  ];
  const cloud: ProductReview[] = [
    {
      reviewId: 'rev_1',
      productId: 'p1',
      authorUid: 'uid1',
      authorName: 'Cloud Updated',
      rating: 5,
      comment: 'Đã sửa',
      createdAtMs: 200,
      updatedAtMs: 250,
      source: 'cloud',
    },
  ];

  const merged = mergeProductReviews(cloud, local);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].reviewId, 'rev_local');
  assert.equal(merged[1].authorName, 'Cloud Updated');
  assert.equal(merged[1].source, 'cloud');
});
