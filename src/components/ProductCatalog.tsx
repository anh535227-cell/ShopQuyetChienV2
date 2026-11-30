import {CheckCircle2, Gift, Search, X} from 'lucide-react';
import {useMemo, useState} from 'react';
import {PRODUCTS, type Product, type ProductCategory} from '../data/products';
import type {CartSummary} from '../utils/cartLogic';
import type {ProductRatingSummary} from '../utils/reviewLogic';
import {ProductCard} from './ProductCard';

const CATEGORIES: Array<'Tất cả' | ProductCategory> = [
  'Tất cả',
  'Áo thun',
  'Áo polo',
  'Áo sơ mi',
  'Áo khoác',
  'Áo hoodie',
  'Phụ kiện',
];

interface ProductCatalogProps {
  cartSummary: CartSummary;
  ratingSummaries: Record<string, ProductRatingSummary>;
  onAddToCart: (product: Product, color: string, colorHex: string, size: string) => void;
  onOpenDetail: (product: Product, selectedColor: string, selectedSize: string) => void;
  onOpenCart: () => void;
}

export function ProductCatalog({
  cartSummary,
  ratingSummaries,
  onAddToCart,
  onOpenDetail,
  onOpenCart,
}: ProductCatalogProps) {
  const [selectedCategory, setSelectedCategory] = useState<'Tất cả' | ProductCategory>('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PRODUCTS.filter((product) => {
      const matchCategory =
        selectedCategory === 'Tất cả' || product.category === selectedCategory;
      const matchQuery =
        q === '' ||
        product.name.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q);
      return matchCategory && matchQuery;
    });
  }, [selectedCategory, searchQuery]);

  return (
    <section id="bo-suu-tap" className="scroll-mt-28 py-12 lg:py-16 bg-[#0B0F0D]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Section Heading + Live Promo Status Strip */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-medium text-[#6EE7B7] uppercase tracking-wider">
              Danh sách sản phẩm · Giáng Sinh 2026
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#EDF2EE] tracking-tight">
              Chọn mẫu áo, màu sắc và size phù hợp
            </h2>
          </div>

          <div
            data-testid="catalog-promo-status"
            className={`px-4 py-3 rounded-xl border flex items-center justify-between gap-4 ${
              cartSummary.promoUnlocked
                ? 'bg-[#173325] border-[#2E6B4D] text-[#EDF2EE]'
                : 'bg-[#121916] border-[#23332A] text-[#A8BAB0]'
            }`}
          >
            <div className="flex items-center gap-3">
              {cartSummary.promoUnlocked ? (
                <CheckCircle2 className="w-5 h-5 text-[#4ADE80] shrink-0" aria-hidden="true" />
              ) : (
                <Gift className="w-5 h-5 text-[#4ADE80] shrink-0" aria-hidden="true" />
              )}
              <div className="text-xs sm:text-sm">
                {cartSummary.promoUnlocked ? (
                  <p className="font-semibold text-[#6EE7B7]">
                    Đã đủ {cartSummary.shirtCount} áo: Tặng 1 Mũ Cao Bồi + Freeship!
                  </p>
                ) : (
                  <p>
                    Đang có <strong className="tabular-nums text-[#EDF2EE]">{cartSummary.shirtCount}/2</strong> áo —
                    Thêm <strong className="tabular-nums text-[#EDF2EE]">{cartSummary.shirtsNeededForPromo}</strong>{' '}
                    áo nữa để nhận Mũ Cao Bồi + Freeship
                  </p>
                )}
              </div>
            </div>
            {cartSummary.totalItemsCount > 0 && (
              <button
                type="button"
                onClick={onOpenCart}
                className="text-xs font-semibold text-[#6EE7B7] hover:underline whitespace-nowrap shrink-0 cursor-pointer px-1.5 py-1 rounded"
              >
                Xem giỏ
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Tabs + Search Input */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-[#23332A]">
          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0"
            role="tablist"
            aria-label="Lọc theo danh mục sản phẩm"
          >
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer border ${
                    active
                      ? 'bg-[#1E5E42] text-white border-[#2D7D59]'
                      : 'bg-transparent text-[#A8BAB0] border-transparent hover:text-[#EDF2EE] hover:bg-[#17211C]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <label htmlFor="product-search" className="sr-only">
              Tìm kiếm sản phẩm
            </label>
            <Search
              className="w-4 h-4 text-[#7F9488] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="product-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm áo thun, polo, sơ mi..."
              className="w-full h-10 pl-9 pr-9 text-sm bg-[#121916] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7F9488] hover:text-[#EDF2EE] cursor-pointer rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 3-Column Product Grid */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                ratingSummary={ratingSummaries[product.id]}
                onAddToCart={onAddToCart}
                onOpenDetail={onOpenDetail}
              />
            ))}
          </div>
        ) : (
          <div className="bg-[#121916] border border-[#23332A] rounded-xl p-10 text-center space-y-3">
            <p className="text-base font-semibold text-[#EDF2EE]">
              Không tìm thấy sản phẩm phù hợp với &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="text-sm text-[#A8BAB0]">
              Bạn hãy thử xóa bộ lọc hoặc tìm với từ khóa khác như Áo thun, Polo, Sơ mi.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Tất cả');
                setSearchQuery('');
              }}
              className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#1E5E42] hover:bg-[#257350] rounded-lg cursor-pointer"
            >
              Hiển thị tất cả sản phẩm
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
