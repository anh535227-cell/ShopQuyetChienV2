import {sendEmailVerification, type User} from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Cloud,
  Gift,
  LogOut,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import {useEffect, useMemo, useState, type FormEvent} from 'react';
import type {CustomerProfile} from '../services/customerService';
import {getUserInitials, normalizeVietnamesePhone, validateProfileUpdateForm} from '../utils/authValidation';
import {formatVND} from '../utils/cartLogic';
import {
  computeOrderStats,
  formatOrderTimestamp,
  ORDER_STATUS_META,
  type ManagedOrder,
  type OrderStatus,
} from '../utils/orderManagement';

interface CustomerAccountViewProps {
  user: User;
  profile: CustomerProfile | null;
  orders: ManagedOrder[];
  ordersLoading: boolean;
  onBackToStore: () => void;
  onSignOut: () => Promise<void>;
  onSaveProfile: (fields: {
    fullName: string;
    phone: string;
    defaultAddress: string;
  }) => Promise<void>;
  onCancelOrder: (orderCode: string) => Promise<void>;
}

const PROGRESS_STEPS: Array<{key: OrderStatus; label: string}> = [
  {key: 'pending', label: 'Chờ xác nhận'},
  {key: 'confirmed', label: 'Đã xác nhận'},
  {key: 'shipping', label: 'Đang giao'},
  {key: 'delivered', label: 'Đã giao'},
];

export function CustomerAccountView({
  user,
  profile,
  orders,
  ordersLoading,
  onBackToStore,
  onSignOut,
  onSaveProfile,
  onCancelOrder,
}: CustomerAccountViewProps) {
  const [fullName, setFullName] = useState(profile?.fullName ?? user.displayName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [defaultAddress, setDefaultAddress] = useState(profile?.defaultAddress ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);
  const [sendingVerify, setSendingVerify] = useState(false);

  const [confirmCancelCode, setConfirmCancelCode] = useState<string | null>(null);
  const [cancellingCode, setCancellingCode] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    setFullName(profile?.fullName ?? user.displayName ?? '');
    setPhone(profile?.phone ?? '');
    setDefaultAddress(profile?.defaultAddress ?? '');
  }, [profile, user]);

  const stats = useMemo(() => computeOrderStats(orders), [orders]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateProfileUpdateForm({fullName, phone, defaultAddress});
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSaving(true);
    setSaveMessage(null);
    setSaveError(null);
    try {
      await onSaveProfile({
        fullName: fullName.trim(),
        phone: normalizeVietnamesePhone(phone),
        defaultAddress: defaultAddress.trim(),
      });
      setSaveMessage('Đã đồng bộ thông tin giao hàng mặc định lên Firestore.');
    } catch {
      setSaveError('Không thể cập nhật hồ sơ lúc này. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const handleResendVerification = async () => {
    setSendingVerify(true);
    setVerifyFeedback(null);
    try {
      await sendEmailVerification(user);
      setVerifyFeedback(`Đã gửi email xác thực đến ${user.email}. Vui lòng kiểm tra hộp thư.`);
    } catch {
      setVerifyFeedback('Không thể gửi lại email xác thực lúc này. Vui lòng thử lại sau ít phút.');
    } finally {
      setSendingVerify(false);
    }
  };

  const handleCancelOrder = async (orderCode: string) => {
    setCancellingCode(orderCode);
    setCancelError(null);
    try {
      await onCancelOrder(orderCode);
      setConfirmCancelCode(null);
    } catch {
      setCancelError('Không thể hủy đơn hàng lúc này. Vui lòng thử lại hoặc liên hệ hotline.');
    } finally {
      setCancellingCode(null);
    }
  };

  const displayName = profile?.fullName || user.displayName || user.email || 'Khách hàng';
  const initials = getUserInitials(displayName, user.email);

  return (
    <section
      aria-label="Tài khoản khách hàng"
      className="min-h-[calc(100vh-4rem)] bg-[#0B0F0D] py-8 lg:py-10 text-[#EDF2EE]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#23332A]">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#7F9488]">
              <span>
                Cửa hàng Tiến Anh Quyết Chiến <span aria-hidden="true">/</span> Tài khoản của tôi
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#173325] text-[#6EE7B7] font-medium border border-[#2E6B4D]">
                <Cloud className="w-3 h-3" aria-hidden="true" />
                <span>Đã đồng bộ Firestore</span>
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#EDF2EE] tracking-tight">
              Xin chào, {displayName}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#EDF2EE] bg-[#121916] border border-[#263B30] hover:border-[#3A6850] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Quay lại mua sắm</span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#A8BAB0] bg-[#121916] border border-[#263B30] hover:border-rose-500/50 hover:text-rose-300 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>

        {/* 3-Column Customer Stats Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[#121916] border border-[#23332A] rounded-xl p-4">
            <p className="text-xs text-[#7F9488]">Đơn hàng đã đặt</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#EDF2EE] mt-1">
              {stats.totalOrders}
            </p>
          </div>
          <div className="bg-[#121916] border border-[#23332A] rounded-xl p-4">
            <p className="text-xs text-[#7F9488]">Mũ Cao Bồi quà tặng</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#4ADE80] mt-1">
              {stats.cowboyHatGiftCount}
            </p>
          </div>
          <div className="bg-[#121916] border border-[#23332A] rounded-xl p-4">
            <p className="text-xs text-[#7F9488]">Tổng giá trị đơn hợp lệ</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#6EE7B7] mt-1">
              {formatVND(stats.activeRevenue)}
            </p>
          </div>
        </div>

        {/* 2-Column Account Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Profile & Default Shipping Info */}
          <div className="lg:col-span-5 bg-[#121916] border border-[#23332A] rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-[#23332A]">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full object-cover border border-[#263B30] shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-[#1E5E42] text-white font-bold text-sm flex items-center justify-center shrink-0">
                  {initials}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-base font-bold text-[#EDF2EE]">
                  Thông tin giao hàng mặc định
                </h2>
                <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                  <p className="text-xs text-[#7F9488] truncate">{user.email}</p>
                  {user.emailVerified ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#173325] text-[#6EE7B7] border border-[#2E6B4D]">
                      <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                      <span>Đã xác thực</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/12 text-amber-300 border border-amber-500/30">
                      Chưa xác thực email
                    </span>
                  )}
                </div>
              </div>
            </div>

            {!user.emailVerified && user.email && (
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 space-y-2">
                <p>
                  Email của bạn chưa được xác thực. Hãy kiểm tra hộp thư hoặc bấm gửi lại liên kết
                  xác thực.
                </p>
                <button
                  type="button"
                  disabled={sendingVerify}
                  onClick={handleResendVerification}
                  className="font-semibold text-[#6EE7B7] hover:underline cursor-pointer disabled:opacity-60"
                >
                  {sendingVerify ? 'Đang gửi...' : 'Gửi lại email xác thực'}
                </button>
                {verifyFeedback && <p className="text-[11px] text-[#EDF2EE]">{verifyFeedback}</p>}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="acc-fullname" className="block text-xs font-semibold text-[#EDF2EE] mb-1.5">
                  Họ và tên *
                </label>
                <div className="relative">
                  <UserIcon
                    className="w-4 h-4 text-[#7F9488] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="acc-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (errors.fullName) setErrors((prev) => ({...prev, fullName: ''}));
                    }}
                    className="w-full h-10 pl-9 pr-3 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] focus:outline-none focus:border-[#4ADE80]"
                  />
                </div>
                {errors.fullName && (
                  <p className="text-xs text-rose-400 mt-1" role="alert">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="acc-phone" className="block text-xs font-semibold text-[#EDF2EE] mb-1.5">
                  Số điện thoại nhận hàng
                </label>
                <div className="relative">
                  <Phone
                    className="w-4 h-4 text-[#7F9488] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="acc-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errors.phone) setErrors((prev) => ({...prev, phone: ''}));
                    }}
                    placeholder="Ví dụ: 0988246810"
                    className="w-full h-10 pl-9 pr-3 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
                  />
                </div>
                {errors.phone && (
                  <p className="text-xs text-rose-400 mt-1" role="alert">
                    {errors.phone}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="acc-address" className="block text-xs font-semibold text-[#EDF2EE] mb-1.5">
                  Địa chỉ giao hàng mặc định
                </label>
                <div className="relative">
                  <MapPin
                    className="w-4 h-4 text-[#7F9488] absolute left-3 top-3 pointer-events-none"
                    aria-hidden="true"
                  />
                  <textarea
                    id="acc-address"
                    rows={3}
                    value={defaultAddress}
                    onChange={(e) => {
                      setDefaultAddress(e.target.value);
                      if (errors.defaultAddress) setErrors((prev) => ({...prev, defaultAddress: ''}));
                    }}
                    placeholder="Số nhà, tên đường, phường/xã, quận/huyện..."
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
                  />
                </div>
                {errors.defaultAddress && (
                  <p className="text-xs text-rose-400 mt-1" role="alert">
                    {errors.defaultAddress}
                  </p>
                )}
              </div>

              {saveMessage && (
                <p className="text-xs font-medium text-[#6EE7B7] flex items-center gap-1.5" role="status">
                  <Check className="w-3.5 h-3.5" />
                  <span>{saveMessage}</span>
                </p>
              )}

              {saveError && (
                <p className="text-xs text-rose-400" role="alert">
                  {saveError}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 px-4 bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] disabled:opacity-60 text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                {saving ? 'Đang lưu...' : 'Lưu thông tin mặc định'}
              </button>
            </form>
          </div>

          {/* Right: Customer Order History */}
          <div className="lg:col-span-7 bg-[#121916] border border-[#23332A] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#23332A] bg-[#0E1411] flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#EDF2EE]">
                  Lịch sử đơn hàng của bạn ({orders.length})
                </h2>
                <p className="text-xs text-[#7F9488] mt-0.5">
                  Theo dõi trạng thái xử lý theo thời gian thực từ Cloud Firestore.
                </p>
              </div>
              <ShoppingBag className="w-5 h-5 text-[#4ADE80]" aria-hidden="true" />
            </div>

            {cancelError && (
              <div
                className="px-5 py-3 bg-rose-500/12 border-b border-rose-500/30 text-xs text-rose-300"
                role="alert"
              >
                {cancelError}
              </div>
            )}

            {ordersLoading ? (
              <div className="p-6 space-y-3">
                <div className="h-20 bg-[#17211C] rounded-lg animate-pulse" />
                <div className="h-20 bg-[#17211C] rounded-lg animate-pulse" />
              </div>
            ) : orders.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <div className="w-12 h-12 mx-auto rounded-full bg-[#17211C] border border-[#23332A] flex items-center justify-center text-[#7F9488]">
                  <Package className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-[#EDF2EE]">
                  Bạn chưa đặt đơn hàng nào với tài khoản này
                </p>
                <p className="text-xs text-[#A8BAB0] max-w-sm mx-auto">
                  Hãy chọn 2 áo bất kỳ trong bộ sưu tập để tự động nhận Mũ Cao Bồi và miễn phí vận
                  chuyển toàn quốc.
                </p>
                <button
                  type="button"
                  onClick={onBackToStore}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] rounded-lg cursor-pointer"
                >
                  Khám phá sản phẩm ngay
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#23332A]">
                {orders.map((order) => {
                  const statusMeta = ORDER_STATUS_META[order.status];
                  const activeStepIdx = PROGRESS_STEPS.findIndex((s) => s.key === order.status);
                  return (
                    <div key={order.orderCode} className="p-5 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-bold text-sm text-[#EDF2EE]">
                            #{order.orderCode}
                          </span>
                          <span className="text-xs text-[#7F9488] ml-2">
                            {formatOrderTimestamp(order.createdAtMs)}
                          </span>
                        </div>
                        <span
                          className={`inline-block px-2.5 py-1 text-xs font-medium rounded-md border ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>

                      {/* Order Progress Strip */}
                      {order.status !== 'cancelled' ? (
                        <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                          {PROGRESS_STEPS.map((step, idx) => {
                            const reached = activeStepIdx >= idx;
                            return (
                              <div key={step.key} className="space-y-1">
                                <div
                                  className={`h-1.5 rounded-full ${
                                    reached ? 'bg-[#34D399]' : 'bg-[#1D2A23]'
                                  }`}
                                />
                                <p
                                  className={`text-[11px] truncate ${
                                    reached ? 'text-[#6EE7B7] font-semibold' : 'text-[#7F9488]'
                                  }`}
                                >
                                  {step.label}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-lg px-3 py-2">
                          <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Đơn hàng này đã được hủy.</span>
                        </div>
                      )}

                      <div className="space-y-1.5 text-xs">
                        {order.items.map((item, idx) => (
                          <div key={`${order.orderCode}-${idx}`} className="flex justify-between gap-2">
                            <span className="text-[#EDF2EE]">
                              {item.name} ({item.color} · Size {item.size}) × {item.quantity}
                            </span>
                            <span className="font-mono tabular-nums text-[#A8BAB0]">
                              {formatVND(item.price * item.quantity)}
                            </span>
                          </div>
                        ))}
                        {order.includesFreeCowboyHat && (
                          <div className="flex justify-between gap-2 text-[#6EE7B7] font-medium">
                            <span className="inline-flex items-center gap-1">
                              <Gift className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Quà tặng: Mũ Cao Bồi Nỉ Đai Đầu Bò × 1</span>
                            </span>
                            <span className="font-mono">0₫</span>
                          </div>
                        )}
                      </div>

                      {order.adminNote && (
                        <div className="p-2.5 rounded-lg bg-[#0E1411] border border-[#23332A] text-xs text-[#A8BAB0] flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#4ADE80] shrink-0 mt-0.5" aria-hidden="true" />
                          <span>
                            <strong className="text-[#EDF2EE]">Phản hồi từ shop:</strong> {order.adminNote}
                          </span>
                        </div>
                      )}

                      <div className="pt-2 border-t border-[#1D2A23] flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-[#A8BAB0] truncate max-w-sm">
                          Giao tới: {order.address} ({order.phone})
                        </span>
                        <div className="flex items-center gap-3 ml-auto">
                          {order.status === 'pending' && (
                            confirmCancelCode === order.orderCode ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={cancellingCode === order.orderCode}
                                  onClick={() => handleCancelOrder(order.orderCode)}
                                  className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded cursor-pointer disabled:opacity-60"
                                >
                                  {cancellingCode === order.orderCode ? 'Đang hủy...' : 'Xác nhận hủy'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelCode(null)}
                                  className="px-2 py-1 text-xs text-[#A8BAB0] hover:text-[#EDF2EE] cursor-pointer"
                                >
                                  Giữ đơn
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmCancelCode(order.orderCode)}
                                className="text-xs font-medium text-rose-400 hover:underline cursor-pointer"
                              >
                                Hủy đơn
                              </button>
                            )
                          )}
                          <span className="font-mono tabular-nums font-bold text-sm text-[#6EE7B7]">
                            Tổng: {formatVND(order.total)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
