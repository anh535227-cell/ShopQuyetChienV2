import {Check, Eye, Plus, Shirt, Star} from 'lucide-react';
import {useState} from 'react';
import type {Product} from '../data/products';
import {formatVND} from '../utils/cartLogic';
import type {ProductRatingSummary} from '../utils/reviewLogic';

interface ProductCardProps {
  product: Product;
  ratingSummary?: ProductRatingSummary;
  onAddToCart: (product: Product, color: string, colorHex: string, size: string) => void;
  onOpenDetail: (product: Product, selectedColor: string, selectedSize: string) => void;
}

export function ProductCard({
  product,
  ratingSummary,
  onAddToCart,
  onOpenDetail,
}: ProductCardProps) {
  const [selectedColorIndex, setSelectedColorIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState(product.sizes[1] ?? product.sizes[0]);
  const [justAdded, setJustAdded] = useState(false);
  const [imgError, setImgError] = useState(false);

  const activeColor = product.colors[selectedColorIndex] ?? product.colors[0];

  const handleAdd = () => {
    onAddToCart(product, activeColor.name, activeColor.hex, selectedSize);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article
      data-testid={`product-card-${product.id}`}
      className="group bg-[#121916] border border-[#23332A] hover:border-[#2F5943] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
    >
      {/* 4:3 Uniform Image Surface */}
      <div className="relative aspect-[4/3] bg-[#17211C] overflow-hidden">
        {!imgError ? (
          <img
            src={product.image}
            alt={product.alt}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={`w-full h-full transition-transform duration-300 group-hover:scale-[1.03] ${
              product.id === 'mu-cao-boi-ni-signature'
                ? 'object-contain bg-[#EAECE9] p-2'
                : 'object-cover object-center brightness-[0.94]'
            }`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#121916] to-[#1A2620] text-[#A8BAB0]">
            <Shirt className="w-8 h-8 mb-2 text-[#6EE7B7]" aria-hidden="true" />
            <span className="text-sm font-medium">{product.name}</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => onOpenDetail(product, activeColor.name, selectedSize)}
          aria-label={`Xem chi tiết ${product.name}`}
          className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0B0F0D]/88 text-[#EDF2EE] border border-[#2C4738] rounded-lg hover:bg-[#1E5E42] hover:border-[#3A7D5C] hover:text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
        >
          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Chi tiết</span>
        </button>
      </div>

      {/* Product Body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          {/* Unboxed metadata (zero pill discipline) */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#7F9488]">
            <span className="uppercase tracking-wider font-medium text-[#6EE7B7]">
              {product.category}
            </span>
            <span aria-hidden="true">·</span>
            <span>{product.tag}</span>
            {ratingSummary && ratingSummary.count > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#EDF2EE] tabular-nums">
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" aria-hidden="true" />
                  <span>{ratingSummary.average.toFixed(1)}</span>
                  <span className="text-[#7F9488]">({ratingSummary.count})</span>
                </span>
              </>
            )}
          </div>

          <div className="flex items-start justify-between gap-3 min-h-[3.25rem]">
            <h3 className="font-display text-base sm:text-lg font-semibold text-[#EDF2EE] leading-snug">
              {product.name}
            </h3>
            <span className="tabular-nums font-mono text-sm sm:text-base font-semibold text-[#6EE7B7] shrink-0 pt-0.5">
              {formatVND(product.price)}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-[#A8BAB0] line-clamp-2">{product.description}</p>
        </div>

        {/* Color & Size Selectors */}
        <div className="space-y-3 pt-3 border-t border-[#1D2A23]">
          {/* Color Picker */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#A8BAB0]">
              Màu: <strong className="font-medium text-[#EDF2EE]">{activeColor.name}</strong>
            </span>
            <div className="flex items-center gap-2" role="group" aria-label={`Chọn màu cho ${product.name}`}>
              {product.colors.map((color, idx) => {
                const isSelected = idx === selectedColorIndex;
                return (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => setSelectedColorIndex(idx)}
                    aria-label={`Chọn màu ${color.name} cho ${product.name}`}
                    aria-pressed={isSelected}
                    title={color.name}
                    className={`w-6 h-6 rounded-full border cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4ADE80] ${
                      isSelected
                        ? 'ring-2 ring-[#4ADE80] ring-offset-2 ring-offset-[#121916] border-[#6EE7B7] scale-105'
                        : 'border-[#334B3E] hover:scale-105'
                    }`}
                    style={{backgroundColor: color.hex}}
                  />
                );
              })}
            </div>
          </div>

          {/* Size Picker */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#A8BAB0] shrink-0">Size:</span>
            <div className="flex flex-wrap items-center justify-end gap-1.5" role="group" aria-label={`Chọn size cho ${product.name}`}>
              {product.sizes.map((size) => {
                const isSelected = size === selectedSize;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    aria-label={`Chọn size ${size} cho ${product.name}`}
                    aria-pressed={isSelected}
                    className={`min-w-[34px] h-8 px-2.5 text-xs font-medium rounded-md border whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4ADE80] ${
                      isSelected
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

          {/* Add to Cart Button */}
          <button
            type="button"
            onClick={handleAdd}
            className={`w-full py-2.5 px-4 text-sm font-semibold rounded-lg border inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4ADE80] ${
              justAdded
                ? 'bg-[#228B5A] text-white border-[#4ADE80]'
                : 'bg-[#193A2B] text-[#EDF2EE] border-[#2C5D45] hover:bg-[#1E5E42] hover:border-[#3A7D5C] hover:text-white'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Đã thêm vào giỏ</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Thêm vào giỏ</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
