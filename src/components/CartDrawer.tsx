import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Gift,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  User as UserIcon,
  X,
} from 'lucide-react';
import {useEffect, useState, type FormEvent} from 'react';
import type {User} from 'firebase/auth';
import {COWBOY_HAT_GIFT} from '../data/products';
import type {CustomerProfile} from '../services/customerService';
import {
  formatVND,
  validateOrderForm,
  type CartItem,
  type CartSummary,
  type OrderFormInput,
  type OrderReceipt,
} from '../utils/cartLogic';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  summary: CartSummary;
  customerUser: User | null;
  customerProfile: CustomerProfile | null;
  onClose: () => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onPersistOrder: (
    orderCode: string,
    customer: OrderFormInput,
    items: CartItem[],
    summary: CartSummary
  ) => Promise<void>;
  onOpenOrderManager: () => void;
  onOpenCustomerAuth: (tab?: 'login' | 'register') => void;
  onOpenCustomerAccount: () => void;
}

type DrawerStep = 'cart' | 'checkout' | 'success';

const INITIAL_FORM: OrderFormInput = {
  fullName: '',
  phone: '',
  address: '',
  note: '',
  paymentMethod: 'cod',
};

export function CartDrawer({
  isOpen,
  items,
  summary,
  customerUser,
  customerProfile,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onPersistOrder,
  onOpenOrderManager,
  onOpenCustomerAuth,
  onOpenCustomerAccount,
}: CartDrawerProps) {
  const [step, setStep] = useState<DrawerStep>('cart');
  const [form, setForm] = useState<OrderFormInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);

  useEffect(() => {
    if (step !== 'checkout' || !customerUser) return;
    setForm((prev) => ({
      ...prev,
      fullName:
        prev.fullName || customerProfile?.fullName || customerUser.displayName || '',
      phone: prev.phone || customerProfile?.phone || '',
      address: prev.address || customerProfile?.defaultAddress || '',
    }));
  }, [step, customerUser, customerProfile]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (step === 'success') {
      setStep('cart');
      setReceipt(null);
    }
    setSubmitError(null);
    onClose();
  };

  const handleSubmitOrder = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validateOrderForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const orderCode = `TAQC-${String(Math.floor(100000 + Math.random() * 900000))}`;
    const snapshotItems = [...items];
    const snapshotSummary = {...summary};
    const snapshotCustomer = {...form};

    setSubmitting(true);
    setSubmitError(null);
    try {
      await onPersistOrder(orderCode, snapshotCustomer, snapshotItems, snapshotSummary);

      const newReceipt: OrderReceipt = {
        orderCode,
        createdAt: new Date().toLocaleString('vi-VN'),
        customer: snapshotCustomer,
        items: snapshotItems,
        summary: snapshotSummary,
        includesFreeCowboyHat: snapshotSummary.promoUnlocked,
      };

      setReceipt(newReceipt);
      setErrors({});
      setForm(INITIAL_FORM);
      onClearCart();
      setStep('success');
    } catch {
      setSubmitError(
        'Không thể lưu đơn hàng lên hệ thống lúc này. Vui lòng kiểm tra kết nối và thử lại.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const promoProgressPercent = Math.min(100, (summary.shirtCount / 2) * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Giỏ hàng và đặt hàng"
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-[3px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="bg-[#121916] w-full max-w-md h-full flex flex-col border-l border-[#23332A] shadow-2xl text-[#EDF2EE]">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-[#23332A] bg-[#0E1411] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                aria-label="Quay lại giỏ hàng"
                className="p-1.5 rounded-lg text-[#A8BAB0] hover:text-[#EDF2EE] hover:bg-[#17211C] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-display text-lg font-bold text-[#EDF2EE]">
              {step === 'cart' && `Giỏ hàng (${summary.totalItemsCount})`}
              {step === 'checkout' && 'Thông tin đặt hàng'}
              {step === 'success' && 'Đặt hàng thành công'}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Đóng giỏ hàng"
            className="p-1.5 text-[#A8BAB0] hover:text-[#EDF2EE] bg-[#17211C] rounded-lg border border-[#263B30] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {step === 'cart' && (
            <>
              {/* Live Promo Progress Box */}
              <div
                data-testid="cart-promo-box"
                className={`p-4 rounded-xl border ${
                  summary.promoUnlocked
                    ? 'bg-[#173325] border-[#2E6B4D]'
                    : 'bg-[#0E1411] border-[#23332A]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {summary.promoUnlocked ? (
                    <CheckCircle2 className="w-5 h-5 text-[#4ADE80] shrink-0 mt-0.5" />
                  ) : (
                    <Gift className="w-5 h-5 text-[#4ADE80] shrink-0 mt-0.5" />
                  )}
                  <div className="text-xs sm:text-sm space-y-1 flex-1">
                    {summary.promoUnlocked ? (
                      <p className="font-semibold text-[#6EE7B7]">
                        Đã mở khóa ưu đãi: Tặng 1 Mũ Cao Bồi + Freeship!
                      </p>
                    ) : (
                      <p className="text-[#A8BAB0]">
                        Mua thêm{' '}
                        <strong className="text-[#EDF2EE] tabular-nums">
                          {summary.shirtsNeededForPromo} áo
                        </strong>{' '}
                        nữa để được tặng <strong className="text-[#EDF2EE]">1 Mũ Cao Bồi</strong> +{' '}
                        <strong className="text-[#EDF2EE]">Freeship</strong>.
                      </p>
                    )}
                    <div className="w-full h-1.5 bg-[#1E2B24] rounded-full overflow-hidden mt-2">
                      <div
                        className="h-full bg-[#34D399] transition-all duration-300"
                        style={{width: `${promoProgressPercent}%`}}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {items.length === 0 ? (
                <div className="py-12 text-center space-y-4">
                  <div className="w-12 h-12 mx-auto rounded-full bg-[#17211C] border border-[#23332A] flex items-center justify-center text-[#7F9488]">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-base font-semibold text-[#EDF2EE]">
                      Giỏ hàng của bạn đang trống
                    </p>
                    <p className="text-sm text-[#A8BAB0]">
                      Hãy chọn 2 áo bất kỳ để nhận ngay Mũ Cao Bồi và Freeship nhé.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] rounded-lg cursor-pointer"
                  >
                    Tiếp tục chọn áo
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.key}
                      data-testid={`cart-item-${item.productId}`}
                      className="flex gap-3.5 pb-4 border-b border-[#23332A]"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className={`w-20 h-20 rounded-lg border border-[#263B30] shrink-0 ${
                          item.productId === 'mu-cao-boi-ni-signature'
                            ? 'object-contain bg-[#EAECE9] p-1'
                            : 'object-cover bg-[#17211C]'
                        }`}
                      />
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#EDF2EE] truncate">
                              {item.name}
                            </p>
                            <p className="text-xs text-[#A8BAB0] mt-0.5 inline-flex items-center gap-1.5">
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-[#3A5948] inline-block shrink-0"
                                style={{backgroundColor: item.colorHex}}
                                aria-hidden="true"
                              />
                              <span>
                                Màu: {item.color} · Size: {item.size}
                              </span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.key)}
                            aria-label={`Xóa ${item.name} màu ${item.color} size ${item.size}`}
                            className="p-1 text-[#7F9488] hover:text-rose-400 cursor-pointer rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2 mt-2">
                          <div className="inline-flex items-center bg-[#17211C] border border-[#263B30] rounded-lg h-8">
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.key, -1)}
                              aria-label={`Giảm số lượng ${item.name}`}
                              className="px-2 h-full text-[#A8BAB0] hover:text-[#EDF2EE] hover:bg-[#1E2B24] rounded-l-lg cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center text-xs font-semibold tabular-nums text-[#EDF2EE]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.key, 1)}
                              aria-label={`Tăng số lượng ${item.name}`}
                              className="px-2 h-full text-[#A8BAB0] hover:text-[#EDF2EE] hover:bg-[#1E2B24] rounded-r-lg cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="tabular-nums font-mono text-sm font-semibold text-[#6EE7B7]">
                            {formatVND(item.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Automatic Free Cowboy Hat Gift Item */}
                  {summary.promoUnlocked && (
                    <div
                      data-testid="cart-free-gift-row"
                      className="flex gap-3.5 p-3 rounded-xl bg-[#173325]/60 border border-[#2E6B4D]"
                    >
                      <img
                        src={COWBOY_HAT_GIFT.image}
                        alt={COWBOY_HAT_GIFT.name}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-lg object-contain bg-[#EAECE9] p-1 border border-[#2E6B4D] shrink-0"
                      />
                      <div className="flex-1 min-w-0 flex flex-col justify-center">
                        <p className="text-xs font-semibold text-[#6EE7B7]">
                          Quà tặng kèm đơn từ 2 áo
                        </p>
                        <p className="text-sm font-semibold text-[#EDF2EE] truncate">
                          {COWBOY_HAT_GIFT.name}
                        </p>
                        <div className="flex items-center justify-between text-xs mt-1">
                          <span className="text-[#A8BAB0]">SL: 1 · {COWBOY_HAT_GIFT.size}</span>
                          <span className="font-mono font-semibold text-[#4ADE80]">
                            Miễn phí (0₫)
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="checkout-form" onSubmit={handleSubmitOrder} className="space-y-4" noValidate>
              {customerUser ? (
                <div className="p-3 rounded-xl bg-[#173325] border border-[#2E6B4D] text-xs flex items-center gap-2.5">
                  <UserIcon className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />
                  <p className="text-[#EDF2EE]">
                    Đang đặt với tài khoản{' '}
                    <strong>
                      {customerProfile?.fullName || customerUser.displayName || customerUser.email}
                    </strong>{' '}
                    — tự động lưu lịch sử đơn.
                  </p>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-[#0E1411] border border-[#23332A] text-xs flex items-center justify-between gap-2">
                  <span className="text-[#A8BAB0]">Có tài khoản để lưu đơn &amp; điền nhanh?</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenCustomerAuth('login')}
                      className="font-semibold text-[#6EE7B7] hover:underline cursor-pointer"
                    >
                      Đăng nhập
                    </button>
                    <span className="text-[#2E4237]">|</span>
                    <button
                      type="button"
                      onClick={() => onOpenCustomerAuth('register')}
                      className="font-semibold text-[#EDF2EE] hover:underline cursor-pointer"
                    >
                      Đăng ký
                    </button>
                  </div>
                </div>
              )}

              {submitError && (
                <p
                  className="text-xs text-rose-300 bg-rose-500/12 border border-rose-500/30 rounded-lg p-3"
                  role="alert"
                >
                  {submitError}
                </p>
              )}

              <div>
                <label htmlFor="order-fullname" className="block text-xs font-semibold text-[#EDF2EE] mb-1.5">
                  Họ và tên người nhận *
                </label>
                <input
                  id="order-fullname"
                  type="text"
                  value={form.fullName}
                  onChange={(e) => {
                    setForm((prev) => ({...prev, fullName: e.target.value}));
                    if (errors.fullName) setErrors((prev) => ({...prev, fullName: ''}));
                  }}
                  placeholder="Ví dụ: Nguyễn Tiến Anh"
                  className="w-full h-10 px-3 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
                />
                {errors.fullName && (
                  <p className="text-xs text-rose-400 mt-1" role="alert">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="order-phone" className="block text-xs font-semibold text-[#EDF2EE] mb-1.5">
                  Số điện thoại liên hệ *
                </label>
                <input
                  id="order-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => {
                    setForm((prev) => ({...prev, phone: e.target.value}));
                    if (errors.phone) setErrors((prev) => ({...prev, phone: ''}));
                  }}
                  placeholder="Ví dụ: 0988246810"
                  className="w-full h-10 px-3 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
                />
                {errors.phone && (
                  <p className="text-xs text-rose-400 mt-1" role="alert">
                    {errors.phone}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="order-address" className="block text-xs font-semibold text-[#EDF2EE] mb-1.5">
                  Địa chỉ giao hàng *
                </label>
                <textarea
                  id="order-address"
                  rows={2}
                  value={form.address}
                  onChange={(e) => {
                    setForm((prev) => ({...prev, address: e.target.value}));
                    if (errors.address) setErrors((prev) => ({...prev, address: ''}));
                  }}
                  placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố"
                  className="w-full p-3 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
                />
                {errors.address && (
                  <p className="text-xs text-rose-400 mt-1" role="alert">
                    {errors.address}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="order-note" className="block text-xs font-semibold text-[#EDF2EE] mb-1.5">
                  Ghi chú đơn hàng (tùy chọn)
                </label>
                <input
                  id="order-note"
                  type="text"
                  value={form.note}
                  onChange={(e) => setForm((prev) => ({...prev, note: e.target.value}))}
                  placeholder="Giao giờ hành chính, gọi trước khi giao..."
                  className="w-full h-10 px-3 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
                />
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-xs font-semibold text-[#EDF2EE]">Phương thức thanh toán</p>
                <label className="flex items-center gap-2.5 p-3 bg-[#0E1411] border border-[#263B30] rounded-lg cursor-pointer hover:border-[#3A6850]">
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={form.paymentMethod === 'cod'}
                    onChange={() => setForm((prev) => ({...prev, paymentMethod: 'cod'}))}
                    className="accent-[#34D399]"
                  />
                  <span className="text-sm text-[#EDF2EE]">
                    Thanh toán khi nhận hàng (COD — được kiểm tra hàng)
                  </span>
                </label>
                <label className="flex items-center gap-2.5 p-3 bg-[#0E1411] border border-[#263B30] rounded-lg cursor-pointer hover:border-[#3A6850]">
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={form.paymentMethod === 'bank'}
                    onChange={() => setForm((prev) => ({...prev, paymentMethod: 'bank'}))}
                    className="accent-[#34D399]"
                  />
                  <span className="text-sm text-[#EDF2EE]">Chuyển khoản ngân hàng</span>
                </label>
              </div>
            </form>
          )}

          {step === 'success' && receipt && (
            <div data-testid="order-confirmation" className="space-y-5 py-2">
              <div className="p-4 rounded-xl bg-[#173325] border border-[#2E6B4D] space-y-2">
                <div className="flex items-center gap-2 text-[#6EE7B7] font-semibold">
                  <CheckCircle2 className="w-5 h-5 text-[#4ADE80]" />
                  <span>Đơn hàng #{receipt.orderCode} đã được tiếp nhận</span>
                </div>
                <p className="text-xs text-[#C7D9CE]">
                  Cảm ơn {receipt.customer.fullName}! Shop Tiến Anh Quyết Chiến sẽ gọi xác nhận qua số{' '}
                  <strong className="tabular-nums text-[#EDF2EE]">{receipt.customer.phone}</strong> trong ít phút.
                </p>
              </div>

              <div className="bg-[#0E1411] border border-[#23332A] rounded-xl p-4 space-y-3 text-xs sm:text-sm">
                <p className="font-semibold text-[#EDF2EE]">Chi tiết đơn hàng</p>
                <div className="space-y-2 divide-y divide-[#23332A]">
                  {receipt.items.map((item) => (
                    <div key={item.key} className="pt-2 first:pt-0 flex justify-between gap-2">
                      <div>
                        <p className="font-medium text-[#EDF2EE]">
                          {item.name} × {item.quantity}
                        </p>
                        <p className="text-xs text-[#7F9488]">
                          {item.color} · Size {item.size}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums font-medium text-[#EDF2EE]">
                        {formatVND(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                  {receipt.includesFreeCowboyHat && (
                    <div className="pt-2 flex justify-between gap-2 text-[#6EE7B7] font-medium">
                      <span>Quà tặng: {COWBOY_HAT_GIFT.name} × 1</span>
                      <span className="font-mono">0₫</span>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#23332A] space-y-1 text-xs">
                  <div className="flex justify-between text-[#A8BAB0]">
                    <span>Vận chuyển:</span>
                    <span className="font-mono">
                      {receipt.summary.shippingFee === 0
                        ? 'Miễn phí (0₫)'
                        : formatVND(receipt.summary.shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-[#EDF2EE] pt-1">
                    <span>Tổng thanh toán:</span>
                    <span className="font-mono tabular-nums text-[#6EE7B7]">
                      {formatVND(receipt.summary.total)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-xs text-[#A8BAB0] space-y-1">
                <p>
                  <strong className="text-[#EDF2EE]">Giao tới:</strong> {receipt.customer.address}
                </p>
                <p>
                  <strong className="text-[#EDF2EE]">Hình thức:</strong>{' '}
                  {receipt.customer.paymentMethod === 'cod'
                    ? 'Thanh toán khi nhận hàng (COD)'
                    : 'Chuyển khoản ngân hàng'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        {step !== 'success' && items.length > 0 && (
          <div className="p-5 border-t border-[#23332A] bg-[#0E1411] space-y-3 shrink-0">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#A8BAB0]">
                <span>Tạm tính ({summary.totalItemsCount} sản phẩm)</span>
                <span className="font-mono tabular-nums text-[#EDF2EE]">{formatVND(summary.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#A8BAB0]">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Phí giao hàng</span>
                </span>
                <span
                  className={`font-mono tabular-nums ${
                    summary.shippingFee === 0 ? 'text-[#4ADE80] font-semibold' : 'text-[#EDF2EE]'
                  }`}
                >
                  {summary.shippingFee === 0 ? 'Miễn phí' : formatVND(summary.shippingFee)}
                </span>
              </div>
              {summary.promoUnlocked && (
                <div className="flex justify-between text-[#6EE7B7] text-xs font-medium">
                  <span>Quà tặng kèm</span>
                  <span>1 Mũ Cao Bồi (0₫)</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-[#EDF2EE] pt-2 border-t border-[#23332A]">
                <span>Tổng cộng</span>
                <span data-testid="cart-total-price" className="font-mono tabular-nums text-[#6EE7B7]">
                  {formatVND(summary.total)}
                </span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                key="go-checkout-btn"
                type="button"
                onClick={() => {
                  setErrors({});
                  setSubmitError(null);
                  setStep('checkout');
                }}
                className="w-full py-3 px-4 bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                Tiến hành đặt hàng
              </button>
            ) : (
              <button
                key="submit-order-btn"
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="w-full py-3 px-4 bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] disabled:opacity-60 text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                {submitting ? 'Đang gửi đơn hàng...' : 'Xác nhận đặt hàng'}
              </button>
            )}
          </div>
        )}

        {step === 'success' && (
          <div className="p-5 border-t border-[#23332A] bg-[#0E1411] space-y-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                handleClose();
                if (customerUser) {
                  onOpenCustomerAccount();
                } else {
                  onOpenOrderManager();
                }
              }}
              className="w-full py-2.5 px-4 bg-[#17211C] border border-[#263B30] hover:border-[#3A6850] text-[#EDF2EE] text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <ClipboardList className="w-4 h-4 text-[#4ADE80]" aria-hidden="true" />
              <span>
                {customerUser ? 'Xem đơn hàng trong tài khoản' : 'Xem & quản lý đơn hàng'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="w-full py-3 px-4 bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Tiếp tục mua sắm
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
