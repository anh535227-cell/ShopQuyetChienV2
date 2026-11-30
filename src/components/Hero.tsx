import {ArrowRight, Gift, RefreshCw, ShieldCheck, Snowflake, TreePine, Truck} from 'lucide-react';
import {useState} from 'react';

export function Hero() {
  const [imgError, setImgError] = useState(false);

  return (
    <section
      id="top"
      className="relative border-b border-[#23332A] bg-[#0B0F0D] overflow-hidden"
    >
      {/* Subtle soothing pine-green atmospheric vignette at top */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(30,94,66,0.22),transparent_70%)]"
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-8 py-2">
            <div className="space-y-5">
              <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#6EE7B7] tracking-wide">
                <TreePine className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />
                <span>Bộ sưu tập Giáng Sinh · Shop Tiến Anh Quyết Chiến</span>
              </p>

              <h1
                className="font-display text-[#EDF2EE] font-bold tracking-tight leading-[1.08]"
                style={{
                  fontSize: 'clamp(2.1rem, 4vw, 3.4rem)',
                  textWrap: 'balance',
                }}
              >
                Thời trang nam chuẩn phom, đón Giáng Sinh cùng quà tặng mũ cao bồi
              </h1>

              <p className="text-base sm:text-lg text-[#A8BAB0] leading-relaxed max-w-xl">
                Thiết kế tối giản với chất liệu cotton compact 260gsm, vải Oxford và nỉ French Terry
                dày dặn cho mùa đông. Đặt từ 2 áo bất kỳ để tự động nhận ngay 01 Mũ Cao Bồi Nỉ Da
                Lộn trị giá 280.000₫ cùng miễn phí vận chuyển toàn quốc.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#bo-suu-tap"
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] rounded-lg whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4ADE80]"
              >
                <span>Khám phá bộ sưu tập</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href="#uu-dai-2-ao"
                className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold text-[#EDF2EE] bg-[#121916] border border-[#263B30] hover:border-[#3A6850] rounded-lg whitespace-nowrap shrink-0"
              >
                <Snowflake className="w-4 h-4 text-[#6EE7B7]" aria-hidden="true" />
                <span>Xem thể lệ tặng mũ</span>
              </a>
            </div>
          </div>

          {/* Right Lookbook Visual */}
          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[300px] sm:min-h-[380px] rounded-xl overflow-hidden bg-[#121916] border border-[#23332A]">
              {!imgError ? (
                <img
                  src="/src/assets/images/hero_lookbook_studio_1796004032982.jpg"
                  alt="Lookbook Shop Tiến Anh Quyết Chiến với Áo Hoodie Nỉ Nặng và Mũ Cao Bồi Nỉ"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full lg:h-full object-cover object-center brightness-[0.94]"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#121916] to-[#1A2821] text-[#EDF2EE]">
                  <span className="font-display text-xl font-bold">Tiến Anh Quyết Chiến</span>
                  <span className="text-sm text-[#A8BAB0] mt-1">
                    Hoodie Nỉ Nặng & Mũ Cao Bồi Signature
                  </span>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-[#070A08]/95 via-[#0B0F0D]/65 to-transparent text-[#EDF2EE]">
                <p className="text-xs text-[#6EE7B7]">Lookbook Giáng Sinh & Thu Đông · Phối đồ chuẩn phom</p>
                <p className="text-sm sm:text-base font-semibold mt-0.5">
                  Áo Hoodie Quyết Chiến + Quà tặng Mũ Cao Bồi Nỉ Da Lộn
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-item Promise Strip */}
        <div className="mt-10 pt-8 border-t border-[#23332A] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-start gap-3">
            <Gift className="w-5 h-5 text-[#4ADE80] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#EDF2EE]">Mua 2 áo tặng 1 mũ cao bồi</p>
              <p className="text-xs text-[#A8BAB0] mt-0.5">Tự động thêm vào giỏ, trị giá 280.000₫</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Truck className="w-5 h-5 text-[#4ADE80] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#EDF2EE]">Freeship đơn từ 2 áo</p>
              <p className="text-xs text-[#A8BAB0] mt-0.5">Miễn phí giao nhanh toàn quốc 2–4 ngày</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#4ADE80] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#EDF2EE]">Kiểm tra hàng trước khi trả</p>
              <p className="text-xs text-[#A8BAB0] mt-0.5">Hỗ trợ thanh toán COD tiện lợi</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <RefreshCw className="w-5 h-5 text-[#4ADE80] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#EDF2EE]">Đổi size miễn phí 14 ngày</p>
              <p className="text-xs text-[#A8BAB0] mt-0.5">Hỗ trợ đổi nhanh nếu mặc chưa vừa</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
