import {
  ArrowLeft,
  Check,
  Cloud,
  Gift,
  LogIn,
  LogOut,
  Package,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import type {User} from 'firebase/auth';
import {COWBOY_HAT_GIFT} from '../data/products';
import {BOOTSTRAPPED_ADMIN_EMAIL} from '../services/orderService';
import {formatVND} from '../utils/cartLogic';
import {
  computeOrderStats,
  filterManagedOrders,
  formatOrderTimestamp,
  ORDER_STATUS_META,
  type ManagedOrder,
  type OrderStatus,
} from '../utils/orderManagement';

interface OrderManagementViewProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  ordersLoading: boolean;
  ordersError: string | null;
  cloudOrders: ManagedOrder[];
  localOrders: ManagedOrder[];
  onBackToStore: () => void;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdateOrder: (
    orderCode: string,
    status: OrderStatus,
    adminNote: string,
    source: 'cloud' | 'local'
  ) => Promise<void>;
  onDeleteOrder: (orderCode: string, source: 'cloud' | 'local') => Promise<void>;
}

const STATUS_TABS: Array<{value: 'all' | OrderStatus; label: string}> = [
  {value: 'all', label: 'Tất cả'},
  {value: 'pending', label: 'Chờ xác nhận'},
  {value: 'confirmed', label: 'Đã xác nhận'},
  {value: 'shipping', label: 'Đang giao hàng'},
  {value: 'delivered', label: 'Đã giao xong'},
  {value: 'cancelled', label: 'Đã hủy'},
];

export function OrderManagementView({
  user,
  authReady,
  isAdmin,
  ordersLoading,
  ordersError,
  cloudOrders,
  localOrders,
  onBackToStore,
  onSignInGoogle,
  onSignOut,
  onUpdateOrder,
  onDeleteOrder,
}: OrderManagementViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrderCode, setSelectedOrderCode] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<OrderStatus>('pending');
  const [editAdminNote, setEditAdminNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteCode, setConfirmDeleteCode] = useState<string | null>(null);
  const [authActionError, setAuthActionError] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const activeSource: 'cloud' | 'local' = isAdmin ? 'cloud' : 'local';
  const activeOrders = activeSource === 'cloud' ? cloudOrders : localOrders;

  const stats = useMemo(() => computeOrderStats(activeOrders), [activeOrders]);
  const filteredOrders = useMemo(
    () => filterManagedOrders(activeOrders, statusFilter, searchQuery),
    [activeOrders, statusFilter, searchQuery]
  );

  const selectedOrder = useMemo(
    () => activeOrders.find((o) => o.orderCode === selectedOrderCode) ?? null,
    [activeOrders, selectedOrderCode]
  );

  const handleSelectOrder = (order: ManagedOrder) => {
    setSelectedOrderCode(order.orderCode);
    setEditStatus(order.status);
    setEditAdminNote(order.adminNote ?? '');
    setConfirmDeleteCode(null);
    setActionFeedback(null);
  };

  const handleSaveChanges = async () => {
    if (!selectedOrder) return;
    setSaving(true);
    setActionFeedback(null);
    try {
      await onUpdateOrder(selectedOrder.orderCode, editStatus, editAdminNote, activeSource);
      setActionFeedback('Đã cập nhật trạng thái đơn hàng.');
    } catch {
      setActionFeedback('Không thể cập nhật đơn hàng. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async (orderCode: string) => {
    setSaving(true);
    try {
      await onDeleteOrder(orderCode, activeSource);
      setConfirmDeleteCode(null);
      if (selectedOrderCode === orderCode) {
        setSelectedOrderCode(null);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthActionError(null);
    try {
      await onSignInGoogle();
    } catch {
      setAuthActionError(
        'Không thể mở cửa sổ đăng nhập Google. Vui lòng kiểm tra trình duyệt cho phép popup.'
      );
    }
  };

  return (
    <section
      aria-label="Quản lý đơn hàng"
      className="min-h-[calc(100vh-4rem)] bg-[#0B0F0D] py-8 lg:py-10 text-[#EDF2EE]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Top Breadcrumb & Admin Session Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#23332A]">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#7F9488]">
              <span>
                Cửa hàng Tiến Anh Quyết Chiến <span aria-hidden="true">/</span> Quản lý đơn hàng
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium border ${
                  isAdmin
                    ? 'bg-[#173325] text-[#6EE7B7] border-[#2E6B4D]'
                    : 'bg-[#17211C] text-[#A8BAB0] border-[#263B30]'
                }`}
              >
                <Cloud className="w-3 h-3" aria-hidden="true" />
                <span>
                  {isAdmin ? 'Cloud Firestore đang đồng bộ' : 'Chế độ trình duyệt cục bộ'}
                </span>
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#EDF2EE] tracking-tight">
              Danh sách khách đặt &amp; Quản lý đơn hàng
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#EDF2EE] bg-[#121916] border border-[#263B30] hover:border-[#3A6850] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Quay lại cửa hàng</span>
            </button>

            {authReady && !user && (
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>Đăng nhập chủ shop (Google)</span>
              </button>
            )}

            {user && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#A8BAB0] hidden sm:inline">
                  {user.email}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#A8BAB0] bg-[#121916] border border-[#263B30] hover:border-rose-500/50 hover:text-rose-300 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Cloud Admin Auth Gate Notice */}
        {!isAdmin && (
          <div className="bg-[#121916] border border-[#23332A] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#4ADE80] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1 text-sm">
                {!user ? (
                  <>
                    <p className="font-semibold text-[#EDF2EE]">
                      Đang hiển thị đơn hàng đặt trên trình duyệt này
                    </p>
                    <p className="text-[#A8BAB0] text-xs sm:text-sm">
                      Để xem toàn bộ đơn hàng của tất cả khách hàng từ mọi thiết bị trên hệ thống
                      Cloud Firestore, chủ shop vui lòng đăng nhập bằng tài khoản Google (
                      <span className="font-mono text-[#6EE7B7]">{BOOTSTRAPPED_ADMIN_EMAIL}</span>).
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold text-[#EDF2EE]">
                      Tài khoản {user.email} chưa được cấp quyền chủ shop
                    </p>
                    <p className="text-[#A8BAB0] text-xs sm:text-sm">
                      Vì bảo mật thông tin khách hàng (SĐT &amp; địa chỉ), chỉ tài khoản quản trị{' '}
                      <span className="font-mono text-[#6EE7B7]">{BOOTSTRAPPED_ADMIN_EMAIL}</span> mới xem được
                      danh sách đơn hàng Cloud. Hiện bạn vẫn xem được các đơn vừa đặt trên thiết bị
                      này.
                    </p>
                  </>
                )}
                {authActionError && (
                  <p className="text-xs text-rose-400 pt-1" role="alert">
                    {authActionError}
                  </p>
                )}
              </div>
            </div>

            {!user && (
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="px-4 py-2.5 text-sm font-semibold text-white bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                Đăng nhập Google ngay
              </button>
            )}
          </div>
        )}

        {ordersError && (
          <div
            className="p-4 rounded-xl bg-rose-500/12 border border-rose-500/30 text-sm text-rose-300"
            role="alert"
          >
            Không thể tải dữ liệu đơn hàng từ Firestore: {ordersError}
          </div>
        )}

        {/* 4-Column KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#121916] border border-[#23332A] rounded-xl p-4">
            <p className="text-xs text-[#7F9488]">Tổng số đơn hàng</p>
            <p
              data-testid="kpi-total-orders"
              className="font-mono tabular-nums text-2xl font-bold text-[#EDF2EE] mt-1"
            >
              {stats.totalOrders}
            </p>
          </div>
          <div className="bg-[#121916] border border-[#23332A] rounded-xl p-4">
            <p className="text-xs text-[#7F9488]">Chờ xác nhận</p>
            <p
              data-testid="kpi-pending-orders"
              className="font-mono tabular-nums text-2xl font-bold text-amber-300 mt-1"
            >
              {stats.pendingCount}
            </p>
          </div>
          <div className="bg-[#121916] border border-[#23332A] rounded-xl p-4">
            <p className="text-xs text-[#7F9488]">Đơn tặng Mũ Cao Bồi</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#4ADE80] mt-1">
              {stats.cowboyHatGiftCount}
            </p>
          </div>
          <div className="bg-[#121916] border border-[#23332A] rounded-xl p-4">
            <p className="text-xs text-[#7F9488]">Doanh thu đơn hợp lệ</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#6EE7B7] mt-1">
              {formatVND(stats.activeRevenue)}
            </p>
          </div>
        </div>

        {/* Status Filter Tabs & Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="tablist"
            aria-label="Lọc đơn hàng theo trạng thái"
          >
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.value)}
                  className={`px-3 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 border cursor-pointer ${
                    active
                      ? 'bg-[#1E5E42] text-white border-[#2D7D59]'
                      : 'bg-[#121916] border-[#23332A] text-[#A8BAB0] hover:text-[#EDF2EE] hover:border-[#3A6850]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-80 shrink-0">
            <label htmlFor="order-search" className="sr-only">
              Tìm kiếm đơn hàng
            </label>
            <Search
              className="w-4 h-4 text-[#7F9488] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="order-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm mã đơn, tên khách, SĐT, địa chỉ..."
              className="w-full h-10 pl-9 pr-8 text-sm bg-[#121916] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa từ khóa tìm đơn"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7F9488] hover:text-[#EDF2EE] cursor-pointer rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Main Content Grid: Orders Table + Detail Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className={`${selectedOrder ? 'lg:col-span-7' : 'lg:col-span-12'} bg-[#121916] border border-[#23332A] rounded-xl overflow-hidden`}>
            {ordersLoading && isAdmin ? (
              <div className="p-8 space-y-3">
                <div className="h-10 bg-[#17211C] rounded animate-pulse" />
                <div className="h-10 bg-[#17211C] rounded animate-pulse" />
                <div className="h-10 bg-[#17211C] rounded animate-pulse" />
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <div className="w-12 h-12 mx-auto rounded-full bg-[#17211C] border border-[#23332A] flex items-center justify-center text-[#7F9488]">
                  <Package className="w-6 h-6" />
                </div>
                <p className="text-base font-semibold text-[#EDF2EE]">
                  {activeOrders.length === 0
                    ? 'Chưa có đơn hàng nào được ghi nhận'
                    : 'Không có đơn hàng khớp bộ lọc hiện tại'}
                </p>
                <p className="text-sm text-[#A8BAB0] max-w-md mx-auto">
                  {activeOrders.length === 0
                    ? 'Khi khách đặt hàng từ giỏ hàng, thông tin người nhận, sản phẩm và quà tặng mũ cao bồi sẽ xuất hiện ngay tại đây.'
                    : 'Bạn hãy thử chuyển sang tab Tất cả hoặc xóa từ khóa tìm kiếm.'}
                </p>
                {activeOrders.length === 0 ? (
                  <button
                    type="button"
                    onClick={onBackToStore}
                    className="px-4 py-2 text-sm font-semibold text-white bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] rounded-lg cursor-pointer"
                  >
                    Về trang sản phẩm đặt thử đơn
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('all');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 text-sm font-semibold text-white bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] rounded-lg cursor-pointer"
                  >
                    Xóa bộ lọc
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Mobile Card List */}
                <div className="md:hidden divide-y divide-[#23332A]">
                  {filteredOrders.map((order) => {
                    const statusMeta = ORDER_STATUS_META[order.status];
                    const isSelected = order.orderCode === selectedOrderCode;
                    return (
                      <div
                        key={`mobile-${order.orderCode}`}
                        className={`p-4 space-y-3 ${
                          isSelected ? 'bg-[#173325]/60' : 'bg-[#121916]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-mono font-semibold text-sm text-[#EDF2EE]">
                              #{order.orderCode}
                            </p>
                            <p className="text-[11px] text-[#7F9488] mt-0.5">
                              {formatOrderTimestamp(order.createdAtMs)}
                            </p>
                          </div>
                          <span
                            className={`inline-block px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>

                        <div className="text-xs space-y-0.5">
                          <p className="font-semibold text-sm text-[#EDF2EE]">
                            {order.customerName}{' '}
                            <span className="font-mono font-normal text-[#A8BAB0]">
                              · {order.phone}
                            </span>
                          </p>
                          <p className="text-[#A8BAB0]">{order.address}</p>
                        </div>

                        <div className="text-xs space-y-1">
                          <p className="text-[#EDF2EE] font-medium">
                            {order.items
                              .map((i) => `${i.name} (${i.size} ×${i.quantity})`)
                              .join(', ')}
                          </p>
                          {order.includesFreeCowboyHat && (
                            <p className="text-[11px] text-[#6EE7B7] font-medium inline-flex items-center gap-1">
                              <Gift className="w-3 h-3" aria-hidden="true" />
                              <span>Tặng Mũ Cao Bồi + Freeship</span>
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-1">
                          <div>
                            <span className="font-mono tabular-nums font-bold text-sm text-[#6EE7B7]">
                              {formatVND(order.total)}
                            </span>
                            <span className="text-[11px] text-[#7F9488] ml-1.5">
                              · {order.paymentMethod === 'cod' ? 'COD' : 'Chuyển khoản'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSelectOrder(order)}
                            aria-label={`Quản lý đơn hàng ${order.orderCode}`}
                            className="px-3.5 py-1.5 text-xs font-semibold text-[#EDF2EE] bg-[#17211C] hover:bg-[#1E5E42] border border-[#263B30] hover:border-[#348560] rounded-lg cursor-pointer whitespace-nowrap"
                          >
                            Quản lý
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#17211C] border-b border-[#23332A] text-xs text-[#A8BAB0] uppercase tracking-wider">
                        <th className="py-3 px-4 font-semibold whitespace-nowrap">Mã đơn</th>
                        <th className="py-3 px-4 font-semibold whitespace-nowrap">Khách hàng</th>
                        {!selectedOrder && (
                          <th className="py-3 px-4 font-semibold whitespace-nowrap">Sản phẩm</th>
                        )}
                        <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">
                          Tổng tiền
                        </th>
                        <th className="py-3 px-4 font-semibold whitespace-nowrap">Trạng thái</th>
                        <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">
                          Chi tiết
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1D2A23]">
                      {filteredOrders.map((order) => {
                        const statusMeta = ORDER_STATUS_META[order.status];
                        const isSelected = order.orderCode === selectedOrderCode;
                        return (
                          <tr
                            key={order.orderCode}
                            data-testid={`order-row-${order.orderCode}`}
                            className={`transition-colors ${
                              isSelected ? 'bg-[#173325]/60' : 'hover:bg-[#17211C]/70'
                            }`}
                          >
                            <td className="py-3.5 px-4 align-top">
                              <p className="font-mono font-semibold text-[#EDF2EE] whitespace-nowrap">
                                #{order.orderCode}
                              </p>
                              <p className="text-[11px] text-[#7F9488] mt-0.5 whitespace-nowrap">
                                {formatOrderTimestamp(order.createdAtMs)}
                              </p>
                            </td>

                            <td className="py-3.5 px-4 align-top">
                              <p className="font-semibold text-[#EDF2EE]">{order.customerName}</p>
                              <p className="text-xs font-mono tabular-nums text-[#A8BAB0]">
                                {order.phone}
                              </p>
                              <p className="text-xs text-[#7F9488] line-clamp-1 mt-0.5 max-w-[220px]">
                                {order.address}
                              </p>
                            </td>

                            {!selectedOrder && (
                              <td className="py-3.5 px-4 align-top min-w-[180px]">
                                <p className="text-xs text-[#EDF2EE] font-medium">
                                  {order.items
                                    .map((i) => `${i.name} (${i.size} ×${i.quantity})`)
                                    .join(', ')}
                                </p>
                                {order.includesFreeCowboyHat && (
                                  <p className="text-[11px] text-[#6EE7B7] font-medium mt-0.5 inline-flex items-center gap-1">
                                    <Gift className="w-3 h-3" aria-hidden="true" />
                                    <span>Tặng Mũ Cao Bồi + Freeship</span>
                                  </p>
                                )}
                              </td>
                            )}

                            <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                              <p className="font-mono tabular-nums font-semibold text-[#6EE7B7]">
                                {formatVND(order.total)}
                              </p>
                              <p className="text-[11px] text-[#7F9488]">
                                {order.paymentMethod === 'cod' ? 'COD' : 'Chuyển khoản'}
                              </p>
                            </td>

                            <td className="py-3.5 px-4 align-top whitespace-nowrap">
                              <span
                                className={`inline-block px-2.5 py-1 text-xs font-medium rounded-md border ${statusMeta.badgeClass}`}
                              >
                                {statusMeta.label}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleSelectOrder(order)}
                                aria-label={`Quản lý đơn hàng ${order.orderCode}`}
                                className="px-3 py-1.5 text-xs font-semibold text-[#EDF2EE] bg-[#17211C] hover:bg-[#1E5E42] border border-[#263B30] hover:border-[#348560] rounded-lg cursor-pointer"
                              >
                                Quản lý
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          {/* Right Inspector Panel when an order is selected */}
          {selectedOrder && (
            <aside
              data-testid="order-detail-inspector"
              className="lg:col-span-5 bg-[#121916] border border-[#23332A] rounded-xl p-5 space-y-5"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#23332A]">
                <div>
                  <p className="text-xs text-[#7F9488]">Chi tiết đơn hàng</p>
                  <h2 className="font-display text-lg font-bold text-[#EDF2EE] font-mono">
                    #{selectedOrder.orderCode}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrderCode(null)}
                  aria-label="Đóng chi tiết đơn hàng"
                  className="p-1.5 text-[#A8BAB0] hover:text-[#EDF2EE] bg-[#17211C] border border-[#263B30] rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Customer Info */}
              <div className="space-y-1.5 text-sm">
                <p className="text-xs font-semibold text-[#7F9488] uppercase tracking-wider">
                  Thông tin người đặt
                </p>
                <p className="font-semibold text-[#EDF2EE]">{selectedOrder.customerName}</p>
                <p className="font-mono tabular-nums text-[#A8BAB0]">{selectedOrder.phone}</p>
                <p className="text-[#A8BAB0]">{selectedOrder.address}</p>
                {selectedOrder.note && (
                  <p className="text-xs text-[#A8BAB0] pt-1">
                    <strong className="text-[#EDF2EE]">Ghi chú khách:</strong> {selectedOrder.note}
                  </p>
                )}
              </div>

              {/* Items List */}
              <div className="space-y-2 pt-3 border-t border-[#23332A]">
                <p className="text-xs font-semibold text-[#7F9488] uppercase tracking-wider">
                  Sản phẩm đã đặt
                </p>
                <div className="space-y-2 text-sm">
                  {selectedOrder.items.map((item, idx) => (
                    <div key={`${item.productId}-${idx}`} className="flex justify-between gap-2">
                      <div>
                        <p className="font-medium text-[#EDF2EE]">
                          {item.name} × {item.quantity}
                        </p>
                        <p className="text-xs text-[#7F9488]">
                          Màu: {item.color} · Size: {item.size}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums font-medium text-[#EDF2EE]">
                        {formatVND(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                  {selectedOrder.includesFreeCowboyHat && (
                    <div className="flex justify-between gap-2 text-xs text-[#6EE7B7] font-medium pt-1">
                      <span>Quà tặng: {COWBOY_HAT_GIFT.name} × 1</span>
                      <span className="font-mono">0₫</span>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[#23332A] space-y-1 text-xs">
                  <div className="flex justify-between text-[#A8BAB0]">
                    <span>Phí vận chuyển:</span>
                    <span className="font-mono">
                      {selectedOrder.shippingFee === 0
                        ? 'Miễn phí (0₫)'
                        : formatVND(selectedOrder.shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-[#EDF2EE]">
                    <span>Tổng cộng:</span>
                    <span className="font-mono tabular-nums text-[#6EE7B7]">
                      {formatVND(selectedOrder.total)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Management Controls */}
              <div className="space-y-3 pt-3 border-t border-[#23332A]">
                <div>
                  <label
                    htmlFor="admin-status-select"
                    className="block text-xs font-semibold text-[#EDF2EE] mb-1.5"
                  >
                    Cập nhật trạng thái đơn
                  </label>
                  <select
                    id="admin-status-select"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                    className="w-full h-10 px-3 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] focus:outline-none focus:border-[#4ADE80]"
                  >
                    <option value="pending">Chờ xác nhận</option>
                    <option value="confirmed">Đã xác nhận</option>
                    <option value="shipping">Đang giao hàng</option>
                    <option value="delivered">Đã giao xong</option>
                    <option value="cancelled">Đã hủy</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="admin-internal-note"
                    className="block text-xs font-semibold text-[#EDF2EE] mb-1.5"
                  >
                    Ghi chú nội bộ shop
                  </label>
                  <textarea
                    id="admin-internal-note"
                    rows={2}
                    value={editAdminNote}
                    onChange={(e) => setEditAdminNote(e.target.value)}
                    placeholder="Ví dụ: Đã gọi xác nhận, mã vận đơn GHTK..."
                    className="w-full p-2.5 text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
                  />
                </div>

                {actionFeedback && (
                  <p className="text-xs font-medium text-[#6EE7B7] flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    <span>{actionFeedback}</span>
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveChanges}
                    className="flex-1 py-2.5 px-4 text-sm font-semibold text-white bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] disabled:opacity-60 rounded-lg cursor-pointer"
                  >
                    {saving ? 'Đang lưu...' : 'Lưu trạng thái'}
                  </button>

                  {confirmDeleteCode === selectedOrder.orderCode ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleConfirmDelete(selectedOrder.orderCode)}
                      className="py-2.5 px-3 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
                    >
                      Xác nhận xóa
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteCode(selectedOrder.orderCode)}
                      aria-label={`Xóa đơn ${selectedOrder.orderCode}`}
                      className="p-2.5 text-[#A8BAB0] hover:text-rose-400 bg-[#17211C] border border-[#263B30] rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </section>
  );
}
