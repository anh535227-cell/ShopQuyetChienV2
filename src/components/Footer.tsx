import {TreePine} from 'lucide-react';

export function Footer() {
  return (
    <footer
      id="lien-he"
      className="scroll-mt-28 bg-[#080B09] border-t border-[#23332A] text-[#A8BAB0] py-12"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="space-y-3">
          <p className="font-display text-lg font-bold text-[#EDF2EE] inline-flex items-center gap-2">
            <TreePine className="w-4 h-4 text-[#4ADE80]" aria-hidden="true" />
            <span>Tiến Anh Quyết Chiến</span>
          </p>
          <p className="text-sm text-[#7F9488] leading-relaxed">
            Cửa hàng thời trang nam chuẩn phom, tập trung chất liệu cotton compact, Oxford và nỉ
            French Terry bền bỉ cho mùa Giáng Sinh và mặc hằng ngày.
          </p>
        </div>

        <div className="space-y-2 text-sm">
          <p className="font-semibold text-[#EDF2EE]">Thông tin cửa hàng</p>
          <p className="text-[#A8BAB0]">Địa chỉ: 128 Cầu Giấy, Quận Cầu Giấy, Hà Nội</p>
          <p className="text-[#A8BAB0] tabular-nums">Hotline đặt hàng: 0988 246 810</p>
          <p className="text-[#A8BAB0]">Giờ mở cửa: 08:30 – 21:30 hằng ngày</p>
        </div>

        <div className="space-y-2 text-sm">
          <p className="font-semibold text-[#EDF2EE]">Chính sách khách hàng</p>
          <ul className="space-y-1.5 text-[#A8BAB0]">
            <li>Mua 2 áo bất kỳ tặng 1 Mũ Cao Bồi + Freeship</li>
            <li>Kiểm tra hàng trước khi thanh toán (COD)</li>
            <li>Đổi size miễn phí trong vòng 14 ngày</li>
          </ul>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-10 pt-6 border-t border-[#1D2A23] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#7F9488]">
        <p>© 2026 Shop Tiến Anh Quyết Chiến.</p>
        <p>Chúc mừng Giáng Sinh · Giao hàng toàn quốc.</p>
      </div>
    </footer>
  );
}
