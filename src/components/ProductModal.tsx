import type {User} from 'firebase/auth';
import {
  CheckCircle2,
  Edit3,
  MessageSquare,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState, type FormEvent} from 'react';
import {SIZE_GUIDE, type Product} from '../data/products';
import type {CustomerProfile} from '../services/customerService';
import {formatVND} from '../utils/cartLogic';
import {
  calculateProductRatingSummary,
  formatReviewDate,
  getRatingLabel,
  REVIEW_AUTHOR_MAX_LEN,
  REVIEW_COMMENT_MAX_LEN,
  validateReviewInput,
  type ProductReview,
  type ReviewFormInput,
} from '../utils/reviewLogic';

interface ProductModalProps {
  product: Product | null;
  initialColor: string;
  initialSize: string;
  reviews: ProductReview[];
  currentUser: User | null;
  customerProfile: CustomerProfile | null;
  isAdmin: boolean;
  onClose: () => void;
  onAddToCart: (
    product: Product,
    color: string,
    colorHex: string,
    size: string,
    quantity: number
  ) => void;
  onSubmitReview: (productId: string, input: ReviewFormInput) => Promise<void>;
  onUpdateReview: (review: ProductReview, input: ReviewFormInput) => Promise<void>;
  onDeleteReview: (review: ProductReview) => Promise<void>;
  onOpenAuth: () => void;
}

function StarDisplay({rating, size = 'sm'}: {rating: number; size?: 'sm' | 'md'}) {
  const iconClass = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';
  const rounded = Math.round(rating);
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${iconClass} ${
            star <= rounded
              ? 'text-amber-400 fill-amber-400'
              : 'text-[#31453A] fill-transparent'
          }`}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export function ProductModal({
  product,
  initialColor,
  initialSize,
  reviews,
  currentUser,
  customerProfile,
  isAdmin,
  onClose,
  onAddToCart,
  onSubmitReview,
  onUpdateReview,
  onDeleteReview,
  onOpenAuth,
}: ProductModalProps) {
  const [selectedColor, setSelectedColor] = useState(initialColor);
  const [selectedSize, setSelectedSize] = useState(initialSize);
  const [quantity, setQuantity] = useState(1);

  // Review composer state
  const defaultDisplayName =
    customerProfile?.fullName ||
    currentUser?.displayName ||
    currentUser?.email?.split('@')[0] ||
    '';
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [authorName, setAuthorName] = useState<string>(defaultDisplayName);
  const [comment, setComment] = useState<string>('');
  const [reviewErrors, setReviewErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Edit existing review state
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState<number>(5);
  const [editAuthorName, setEditAuthorName] = useState<string>('');
  const [editComment, setEditComment] = useState<string>('');
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const reviewsSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (product) {
      setSelectedColor(initialColor || product.colors[0].name);
      setSelectedSize(initialSize || product.sizes[0]);
      setQuantity(1);
      setRating(5);
      setHoverRating(0);
      setAuthorName(defaultDisplayName);
      setComment('');
      setReviewErrors({});
      setSubmitError(null);
      setSubmitSuccess(null);
      setEditingReviewId(null);
      setEditError(null);
    }
  }, [product, initialColor, initialSize, defaultDisplayName]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  const ratingSummary = useMemo(() => calculateProductRatingSummary(reviews), [reviews]);

  if (!product) return null;

  const activeColorObj =
    product.colors.find((c) => c.name === selectedColor) ?? product.colors[0];

  const handleConfirm = () => {
    onAddToCart(
      product,
      activeColorObj.name,
      activeColorObj.hex,
      selectedSize,
      quantity
    );
    onClose();
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const formInput: ReviewFormInput = {
      rating,
      authorName,
      comment,
    };
    const errors = validateReviewInput(formInput);
    if (Object.keys(errors).length > 0) {
      setReviewErrors(errors);
      return;
    }

    setIsSubmittingReview(true);
    setReviewErrors({});
    setSubmitError(null);
    setSubmitSuccess(null);
    try {
      await onSubmitReview(product.id, formInput);
      setComment('');
      setRating(5);
      setSubmitSuccess(
        currentUser
          ? 'Đã gửi đánh giá và đồng bộ lên cửa hàng.'
          : 'Đã gửi đánh giá của bạn cho sản phẩm này.'
      );
    } catch (err) {
      setSubmitError(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Không thể gửi đánh giá lúc này. Vui lòng thử lại.'
      );
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const startEditing = (review: ProductReview) => {
    setEditingReviewId(review.reviewId);
    setEditRating(review.rating);
    setEditAuthorName(review.authorName);
    setEditComment(review.comment);
    setEditError(null);
  };

  const handleSaveEdit = async (review: ProductReview) => {
    const errors = validateReviewInput({
      rating: editRating,
      authorName: editAuthorName,
      comment: editComment,
    });
    if (Object.keys(errors).length > 0) {
      setEditError(Object.values(errors)[0] ?? 'Nội dung chưa hợp lệ.');
      return;
    }

    setIsSavingEdit(true);
    setEditError(null);
    try {
      await onUpdateReview(review, {
        rating: editRating,
        authorName: editAuthorName,
        comment: editComment,
      });
      setEditingReviewId(null);
    } catch {
      setEditError('Không thể cập nhật đánh giá lúc này.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const displayStarValue = hoverRating || rating;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-[3px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#121916] border border-[#263B30] rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
        {/* Top Contiguous Purchase Module (Image Left + Purchase Controls Right) */}
        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Left Image */}
          <div
            className={`aspect-[4/3] md:aspect-auto md:min-h-[420px] ${
              product.id === 'mu-cao-boi-ni-signature' ? 'bg-[#EAECE9]' : 'bg-[#17211C]'
            }`}
          >
            <img
              src={product.image}
              alt={product.alt}
              referrerPolicy="no-referrer"
              className={`w-full h-full ${
                product.id === 'mu-cao-boi-ni-signature' ? 'object-contain p-4' : 'object-cover'
              }`}
            />
          </div>

          {/* Right Purchase Module */}
          <div className="p-6 flex flex-col justify-between gap-5">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-[#6EE7B7] uppercase tracking-wider">
                    {product.category} · {product.tag}
                  </p>
                  <h2
                    id="product-modal-title"
                    className="font-display text-xl sm:text-2xl font-bold text-[#EDF2EE] mt-1"
                  >
                    {product.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng chi tiết sản phẩm"
                  className="p-1.5 text-[#A8BAB0] hover:text-[#EDF2EE] bg-[#17211C] rounded-lg border border-[#263B30] cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 mt-2">
                <p className="tabular-nums font-mono text-xl font-semibold text-[#6EE7B7]">
                  {formatVND(product.price)}
                </p>

                <button
                  type="button"
                  onClick={() =>
                    reviewsSectionRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'})
                  }
                  className="inline-flex items-center gap-1.5 text-xs text-[#A8BAB0] hover:text-[#EDF2EE] cursor-pointer py-1 px-1.5 rounded"
                >
                  <StarDisplay rating={ratingSummary.count > 0 ? ratingSummary.average : 5} />
                  {ratingSummary.count > 0 ? (
                    <span className="tabular-nums">
                      <strong className="text-[#EDF2EE]">{ratingSummary.average.toFixed(1)}</strong>{' '}
                      · {ratingSummary.count} đánh giá
                    </span>
                  ) : (
                    <span>Chưa có đánh giá · Viết đánh giá</span>
                  )}
                </button>
              </div>

              <p className="text-sm text-[#A8BAB0] leading-relaxed mt-3">
                {product.description}
              </p>

              <div className="mt-4 pt-3 border-t border-[#1D2A23] text-xs text-[#A8BAB0] space-y-1">
                <p>
                  <span className="font-semibold text-[#EDF2EE]">Chất liệu:</span> {product.fabric}
                </p>
                <p>
                  <span className="font-semibold text-[#EDF2EE]">Phom dáng:</span> {product.fit}
                </p>
                {product.isShirt && (
                  <p className="text-[#6EE7B7] font-medium pt-1">
                    Áp dụng ưu đãi: Mua từ 2 áo bất kỳ tặng 1 Mũ Cao Bồi + Freeship
                  </p>
                )}
              </div>

              {/* Colors */}
              <div className="mt-5">
                <p className="text-xs font-medium text-[#A8BAB0] mb-2">
                  Màu sắc: <span className="text-[#EDF2EE]">{activeColorObj.name}</span>
                </p>
                <div className="flex items-center gap-2.5">
                  {product.colors.map((c) => {
                    const active = c.name === activeColorObj.name;
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setSelectedColor(c.name)}
                        aria-label={`Chọn màu ${c.name}`}
                        aria-pressed={active}
                        className={`w-7 h-7 rounded-full border cursor-pointer ${
                          active
                            ? 'ring-2 ring-[#4ADE80] ring-offset-2 ring-offset-[#121916] border-[#6EE7B7]'
                            : 'border-[#334B3E]'
                        }`}
                        style={{backgroundColor: c.hex}}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Sizes */}
              <div className="mt-4">
                <p className="text-xs font-medium text-[#A8BAB0] mb-2">Kích thước:</p>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size) => {
                    const active = size === selectedSize;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        aria-pressed={active}
                        className={`min-w-[44px] h-9 px-3 text-xs font-semibold rounded-lg border cursor-pointer ${
                          active
                            ? 'bg-[#1E5E42] text-white border-[#348560]'
                            : 'bg-[#17211C] text-[#A8BAB0] border-[#263B30] hover:border-[#3A6850] hover:text-[#EDF2EE]'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              {product.isShirt && (
                <div className="mt-4 bg-[#0E1411] rounded-lg p-3 border border-[#23332A]">
                  <p className="text-xs font-semibold text-[#EDF2EE] mb-1.5">
                    Gợi ý chọn size nhanh
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] text-[#A8BAB0] tabular-nums">
                    {SIZE_GUIDE.map((row) => (
                      <div key={row.size}>
                        <strong className="text-[#6EE7B7]">Size {row.size}:</strong> {row.height} ·{' '}
                        {row.weight}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Quantity + Submit */}
            <div className="flex items-center gap-3 pt-4 border-t border-[#23332A]">
              <div className="inline-flex items-center bg-[#17211C] border border-[#263B30] rounded-lg h-11">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Giảm số lượng"
                  className="px-3 h-full text-[#A8BAB0] hover:text-[#EDF2EE] hover:bg-[#1E2B24] rounded-l-lg cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-9 text-center text-sm font-semibold text-[#EDF2EE] tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Tăng số lượng"
                  className="px-3 h-full text-[#A8BAB0] hover:text-[#EDF2EE] hover:bg-[#1E2B24] rounded-r-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleConfirm}
                className="flex-1 h-11 px-5 bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] text-white text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                <span>Thêm vào giỏ · {formatVND(product.price * quantity)}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Product Reviews Section */}
        <section
          ref={reviewsSectionRef}
          id="product-modal-reviews"
          data-testid="product-reviews-section"
          aria-labelledby="product-reviews-heading"
          className="border-t border-[#23332A] bg-[#0E1411] p-6 space-y-6"
        >
          {/* Section Header + Rating Distribution */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {/* Summary Metrics */}
            <div className="md:col-span-5 space-y-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#6EE7B7] font-medium">
                  Phản hồi từ khách hàng
                </p>
                <h3
                  id="product-reviews-heading"
                  className="font-display text-lg font-bold text-[#EDF2EE] mt-0.5"
                >
                  Đánh giá sản phẩm
                </h3>
              </div>

              <div className="flex items-baseline gap-3">
                <span
                  data-testid="product-rating-average"
                  className="font-mono tabular-nums text-3xl font-bold text-[#EDF2EE]"
                >
                  {ratingSummary.count > 0 ? ratingSummary.average.toFixed(1) : '0.0'}
                </span>
                <span className="text-sm text-[#7F9488] tabular-nums">/ 5.0</span>
                <div className="pl-2 flex items-center gap-2">
                  <StarDisplay rating={ratingSummary.average} size="md" />
                  <span
                    data-testid="product-rating-count"
                    className="text-xs text-[#A8BAB0] tabular-nums"
                  >
                    ({ratingSummary.count} đánh giá)
                  </span>
                </div>
              </div>

              {/* 5-to-1 Star Breakdown */}
              <div className="space-y-1.5 pt-1">
                {([5, 4, 3, 2, 1] as const).map((star) => {
                  const countForStar = ratingSummary.distribution[star];
                  const pct =
                    ratingSummary.count > 0
                      ? Math.round((countForStar / ratingSummary.count) * 100)
                      : 0;
                  return (
                    <div key={star} className="flex items-center gap-2.5 text-xs">
                      <span className="w-10 text-[#A8BAB0] tabular-nums shrink-0">{star} sao</span>
                      <div className="flex-1 h-2 bg-[#17211C] rounded-full overflow-hidden border border-[#23332A]">
                        <div
                          className="h-full bg-[#228B5A] rounded-full transition-all duration-200"
                          style={{width: `${pct}%`}}
                        />
                      </div>
                      <span className="w-8 text-right text-[#7F9488] tabular-nums shrink-0">
                        {countForStar}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Interactive Review Form */}
            <form
              onSubmit={handleReviewSubmit}
              data-testid="product-review-form"
              className="md:col-span-7 bg-[#121916] border border-[#23332A] rounded-xl p-5 space-y-4"
              noValidate
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[#EDF2EE]">Viết đánh giá của bạn</p>
                {!currentUser && (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="text-xs font-medium text-[#6EE7B7] hover:underline cursor-pointer"
                  >
                    Đăng nhập để gắn tài khoản
                  </button>
                )}
              </div>

              {/* Star Selector */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-medium text-[#A8BAB0]">Chọn mức đánh giá *</span>
                  <span className="text-xs font-medium text-[#6EE7B7]">
                    {getRatingLabel(displayStarValue)} ({displayStarValue}/5 sao)
                  </span>
                </div>
                <div
                  role="radiogroup"
                  aria-label="Chọn số sao đánh giá"
                  className="inline-flex items-center gap-1"
                  onMouseLeave={() => setHoverRating(0)}
                >
                  {[1, 2, 3, 4, 5].map((starValue) => {
                    const active = starValue <= displayStarValue;
                    return (
                      <button
                        key={starValue}
                        type="button"
                        role="radio"
                        aria-checked={rating === starValue}
                        aria-label={`Đánh giá ${starValue} sao`}
                        data-testid={`review-star-${starValue}`}
                        onMouseEnter={() => setHoverRating(starValue)}
                        onClick={() => {
                          setRating(starValue);
                          if (reviewErrors.rating) {
                            setReviewErrors((prev) => ({...prev, rating: ''}));
                          }
                        }}
                        className="min-w-[40px] h-10 inline-flex items-center justify-center rounded-lg bg-[#17211C] border border-[#263B30] hover:border-[#3A6850] cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            active
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-[#435C4E] fill-transparent'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
                {reviewErrors.rating && (
                  <p className="text-xs text-rose-400 mt-1" role="alert">
                    {reviewErrors.rating}
                  </p>
                )}
              </div>

              {/* Author Name + Comment */}
              <div>
                <label
                  htmlFor="review-author-name"
                  className="block text-xs font-medium text-[#A8BAB0] mb-1.5"
                >
                  Tên hiển thị {currentUser ? '' : '(tùy chọn)'}
                </label>
                <input
                  id="review-author-name"
                  type="text"
                  maxLength={REVIEW_AUTHOR_MAX_LEN}
                  value={authorName}
                  onChange={(e) => {
                    setAuthorName(e.target.value);
                    if (reviewErrors.authorName) {
                      setReviewErrors((prev) => ({...prev, authorName: ''}));
                    }
                  }}
                  placeholder="Ví dụ: Nguyễn Tuấn Anh (mặc định: Khách hàng)"
                  className="w-full h-10 px-3 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
                />
                {reviewErrors.authorName && (
                  <p className="text-xs text-rose-400 mt-1" role="alert">
                    {reviewErrors.authorName}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="review-comment"
                    className="block text-xs font-medium text-[#A8BAB0]"
                  >
                    Nhận xét ngắn *
                  </label>
                  <span className="text-[11px] text-[#7F9488] tabular-nums">
                    {comment.trim().length}/{REVIEW_COMMENT_MAX_LEN}
                  </span>
                </div>
                <textarea
                  id="review-comment"
                  rows={2}
                  maxLength={REVIEW_COMMENT_MAX_LEN}
                  value={comment}
                  onChange={(e) => {
                    setComment(e.target.value);
                    if (reviewErrors.comment) {
                      setReviewErrors((prev) => ({...prev, comment: ''}));
                    }
                    if (submitSuccess) setSubmitSuccess(null);
                  }}
                  placeholder="Chia sẻ cảm nhận về chất liệu vải, phom áo hoặc màu sắc..."
                  className="w-full px-3 py-2 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80] resize-none"
                />
                {reviewErrors.comment && (
                  <p className="text-xs text-rose-400 mt-1" role="alert">
                    {reviewErrors.comment}
                  </p>
                )}
              </div>

              {submitError && (
                <p className="text-xs text-rose-400" role="alert">
                  {submitError}
                </p>
              )}

              {submitSuccess && (
                <p
                  role="status"
                  className="text-xs text-[#6EE7B7] inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{submitSuccess}</span>
                </p>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmittingReview}
                  data-testid="submit-review-button"
                  className="py-2 px-5 bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                >
                  {isSubmittingReview ? 'Đang gửi...' : 'Gửi đánh giá'}
                </button>
              </div>
            </form>
          </div>

          {/* Review List */}
          <div className="pt-2 border-t border-[#23332A]">
            {reviews.length === 0 ? (
              <div
                data-testid="reviews-empty-state"
                className="py-6 text-center text-sm text-[#7F9488] flex flex-col items-center gap-2"
              >
                <MessageSquare className="w-5 h-5 text-[#435C4E]" aria-hidden="true" />
                <p>
                  Chưa có đánh giá nào cho sản phẩm này. Hãy chia sẻ cảm nhận đầu tiên của bạn.
                </p>
              </div>
            ) : (
              <ul
                data-testid="product-reviews-list"
                className="divide-y divide-[#1D2A23]"
              >
                {reviews.map((review) => {
                  const isOwnCloud =
                    review.source === 'cloud' &&
                    Boolean(currentUser && review.authorUid === currentUser.uid);
                  const canEdit = isOwnCloud || review.source === 'local';
                  const canDelete = canEdit || (review.source === 'cloud' && isAdmin);
                  const isEditing = editingReviewId === review.reviewId;

                  return (
                    <li
                      key={review.reviewId}
                      data-testid={`review-item-${review.reviewId}`}
                      className="py-4 space-y-2"
                    >
                      {isEditing ? (
                        <div className="bg-[#121916] border border-[#263B30] rounded-xl p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#EDF2EE]">
                              Chỉnh sửa đánh giá
                            </span>
                            <div className="inline-flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <button
                                  key={s}
                                  type="button"
                                  onClick={() => setEditRating(s)}
                                  aria-label={`Chọn ${s} sao`}
                                  className="p-1.5 rounded bg-[#17211C] border border-[#263B30] cursor-pointer"
                                >
                                  <Star
                                    className={`w-4 h-4 ${
                                      s <= editRating
                                        ? 'text-amber-400 fill-amber-400'
                                        : 'text-[#435C4E]'
                                    }`}
                                    aria-hidden="true"
                                  />
                                </button>
                              ))}
                            </div>
                          </div>

                          <input
                            type="text"
                            maxLength={REVIEW_AUTHOR_MAX_LEN}
                            value={editAuthorName}
                            onChange={(e) => setEditAuthorName(e.target.value)}
                            aria-label="Sửa tên hiển thị"
                            className="w-full h-9 px-3 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] focus:outline-none focus:border-[#4ADE80]"
                          />

                          <textarea
                            rows={2}
                            maxLength={REVIEW_COMMENT_MAX_LEN}
                            value={editComment}
                            onChange={(e) => setEditComment(e.target.value)}
                            aria-label="Sửa nhận xét"
                            className="w-full px-3 py-2 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] focus:outline-none focus:border-[#4ADE80] resize-none"
                          />

                          {editError && (
                            <p className="text-xs text-rose-400" role="alert">
                              {editError}
                            </p>
                          )}

                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingReviewId(null)}
                              className="px-3 py-1.5 text-xs font-medium text-[#A8BAB0] hover:text-[#EDF2EE] bg-[#17211C] border border-[#263B30] rounded-lg cursor-pointer"
                            >
                              Hủy
                            </button>
                            <button
                              type="button"
                              disabled={isSavingEdit}
                              onClick={() => void handleSaveEdit(review)}
                              className="px-4 py-1.5 text-xs font-semibold text-white bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] rounded-lg cursor-pointer"
                            >
                              {isSavingEdit ? 'Đang lưu...' : 'Lưu thay đổi'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-semibold text-sm text-[#EDF2EE]">
                                {review.authorName}
                              </span>
                              <span className="text-[#435C4E]" aria-hidden="true">
                                ·
                              </span>
                              <StarDisplay rating={review.rating} />
                              <span className="text-[#435C4E]" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-[#7F9488] tabular-nums">
                                {formatReviewDate(review.createdAtMs)}
                              </span>
                              {review.source === 'cloud' && (
                                <>
                                  <span className="text-[#435C4E]" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="text-[#6EE7B7]">Tài khoản đã xác thực</span>
                                </>
                              )}
                            </div>

                            {(canEdit || canDelete) && (
                              <div className="flex items-center gap-2">
                                {canEdit && (
                                  <button
                                    type="button"
                                    onClick={() => startEditing(review)}
                                    aria-label="Chỉnh sửa đánh giá"
                                    className="inline-flex items-center gap-1 text-xs text-[#A8BAB0] hover:text-[#6EE7B7] px-2 py-1 rounded cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Sửa</span>
                                  </button>
                                )}
                                {canDelete && (
                                  <button
                                    type="button"
                                    onClick={() => void onDeleteReview(review)}
                                    aria-label="Xóa đánh giá"
                                    className="inline-flex items-center gap-1 text-xs text-[#A8BAB0] hover:text-rose-400 px-2 py-1 rounded cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Xóa</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          <p className="text-sm text-[#C7D4CC] leading-relaxed">{review.comment}</p>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
