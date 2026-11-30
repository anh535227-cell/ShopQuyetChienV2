import {Gift, Ruler, TreePine, Truck} from 'lucide-react';
import {useState} from 'react';
import {COWBOY_HAT_GIFT, SIZE_GUIDE} from '../data/products';
import {formatVND} from '../utils/cartLogic';

export function PromoSection() {
  const [hatImgError, setHatImgError] = useState(false);

  return (
    <section
      id="uu-dai-2-ao"
      className="scroll-mt-28 py-12 lg:py-16 bg-[#0E1411] border-y border-[#23332A]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
        {/* Promo Gift Feature */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5">
            <div className="h-full min-h-[260px] rounded-xl overflow-hidden bg-[#EAECE9] border border-[#23332A]">
              {!hatImgError ? (
                <img
                  src={COWBOY_HAT_GIFT.image}
                  alt={`${COWBOY_HAT_GIFT.name} quà tặng khi mua 2 áo tại Shop Tiến Anh Quyết Chiến`}
                  referrerPolicy="no-referrer"
                  onError={() => setHatImgError(true)}
                  className="w-full h-full object-contain bg-[#EAECE9] p-3"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#121916] text-[#EDF2EE]">
                  <Gift className="w-8 h-8 mb-2 text-[#4ADE80]" />
                  <span className="font-semibold">{COWBOY_HAT_GIFT.name}</span>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <div className="space-y-3">
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6EE7B7] uppercase tracking-wider">
                <TreePine className="w-3.5 h-3.5 text-[#4ADE80]" aria-hidden="true" />
                <span>Ưu đãi mùa Giáng Sinh tự động</span>
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#EDF2EE] tracking-tight">
                Mua 2 áo bất kỳ — Tặng ngay 1 Mũ Cao Bồi + Freeship
              </h2>
              <p className="text-sm sm:text-base text-[#A8BAB0] leading-relaxed">
                Không cần nhập mã giảm giá. Chỉ cần chọn từ 2 sản phẩm áo trở lên trong giỏ hàng
                (có thể phối tự do áo thun, polo, sơ mi, hoodie hoặc áo khoác), hệ thống sẽ tự động
                cộng quà tặng Giáng Sinh và miễn toàn bộ phí vận chuyển.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-[#121916] border border-[#23332A] space-y-1.5">
                <p className="text-xs font-mono font-semibold text-[#4ADE80]">01</p>
                <p className="text-sm font-semibold text-[#EDF2EE]">Chọn từ 2 áo bất kỳ</p>
                <p className="text-xs text-[#A8BAB0]">Tùy chọn màu sắc và size theo ý muốn.</p>
              </div>
              <div className="p-4 rounded-xl bg-[#121916] border border-[#23332A] space-y-1.5">
                <p className="text-xs font-mono font-semibold text-[#4ADE80]">02</p>
                <p className="text-sm font-semibold text-[#EDF2EE]">Nhận Mũ Cao Bồi 0₫</p>
                <p className="text-xs text-[#A8BAB0]">
                  Quà tặng trị giá {formatVND(COWBOY_HAT_GIFT.value)} tự động hiện trong giỏ.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#121916] border border-[#23332A] space-y-1.5">
                <p className="text-xs font-mono font-semibold text-[#4ADE80]">03</p>
                <p className="text-sm font-semibold text-[#EDF2EE]">Freeship toàn quốc</p>
                <p className="text-xs text-[#A8BAB0]">Tiết kiệm ngay 30.000₫ phí giao hàng.</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs sm:text-sm text-[#A8BAB0] pt-1">
              <span className="inline-flex items-center gap-2">
                <Gift className="w-4 h-4 text-[#4ADE80]" aria-hidden="true" />
                Quà tặng: {COWBOY_HAT_GIFT.name} ({COWBOY_HAT_GIFT.size})
              </span>
              <span className="inline-flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#4ADE80]" aria-hidden="true" />
                Áp dụng toàn quốc
              </span>
            </div>
          </div>
        </div>

        {/* Size Guide Table */}
        <div id="bang-size" className="scroll-mt-28 pt-10 border-t border-[#23332A]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-medium text-[#7F9488] uppercase tracking-wider">
                Thông số tham khảo
              </p>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#EDF2EE] mt-1 flex items-center gap-2">
                <Ruler className="w-5 h-5 text-[#4ADE80]" aria-hidden="true" />
                <span>Bảng chọn size chuẩn Shop Tiến Anh Quyết Chiến</span>
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#A8BAB0]">
              Cần tư vấn kỹ hơn? Bấm nút chat góc phải để nhắn chiều cao và cân nặng cho shop.
            </p>
          </div>

          <div className="overflow-x-auto border border-[#23332A] rounded-xl bg-[#121916]">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#17211C] border-b border-[#23332A] text-[#A8BAB0] text-xs uppercase tracking-wider">
                  <th className="py-3.5 px-5 font-semibold">Size</th>
                  <th className="py-3.5 px-5 font-semibold">Chiều cao gợi ý</th>
                  <th className="py-3.5 px-5 font-semibold">Cân nặng gợi ý</th>
                  <th className="py-3.5 px-5 font-semibold">Vòng ngực áo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1D2A23] tabular-nums">
                {SIZE_GUIDE.map((row) => (
                  <tr key={row.size} className="hover:bg-[#17211C]/70">
                    <td className="py-3.5 px-5 font-mono font-semibold text-[#6EE7B7]">
                      {row.size}
                    </td>
                    <td className="py-3.5 px-5 text-[#EDF2EE]">{row.height}</td>
                    <td className="py-3.5 px-5 text-[#EDF2EE]">{row.weight}</td>
                    <td className="py-3.5 px-5 font-mono text-[#A8BAB0]">{row.chest}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
