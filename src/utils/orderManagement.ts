export type OrderStatus = 'pending' | 'confirmed' | 'shipping' | 'delivered' | 'cancelled';

export interface OrderLineItem {
  productId: string;
  name: string;
  price: number;
  isShirt: boolean;
  color: string;
  colorHex: string;
  size: string;
  quantity: number;
}

export interface ManagedOrder {
  orderCode: string;
  customerName: string;
  phone: string;
  address: string;
  note: string;
  paymentMethod: 'cod' | 'bank';
  status: OrderStatus;
  adminNote?: string;
  customerUid?: string;
  items: OrderLineItem[];
  shirtCount: number;
  subtotal: number;
  shippingFee: number;
  total: number;
  includesFreeCowboyHat: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  {label: string; badgeClass: string}
> = {
  pending: {
    label: 'Chờ xác nhận',
    badgeClass: 'text-amber-300 bg-amber-500/12 border-amber-500/30',
  },
  confirmed: {
    label: 'Đã xác nhận',
    badgeClass: 'text-sky-300 bg-sky-500/12 border-sky-500/30',
  },
  shipping: {
    label: 'Đang giao hàng',
    badgeClass: 'text-indigo-300 bg-indigo-500/12 border-indigo-500/30',
  },
  delivered: {
    label: 'Đã giao xong',
    badgeClass: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/35',
  },
  cancelled: {
    label: 'Đã hủy',
    badgeClass: 'text-rose-300 bg-rose-500/12 border-rose-500/30',
  },
};

export interface OrderStats {
  totalOrders: number;
  pendingCount: number;
  shippingCount: number;
  cowboyHatGiftCount: number;
  activeRevenue: number;
}

export function computeOrderStats(orders: ManagedOrder[]): OrderStats {
  let pendingCount = 0;
  let shippingCount = 0;
  let cowboyHatGiftCount = 0;
  let activeRevenue = 0;

  for (const order of orders) {
    if (order.status === 'pending') pendingCount += 1;
    if (order.status === 'shipping') shippingCount += 1;
    if (order.status !== 'cancelled') {
      activeRevenue += order.total;
      if (order.includesFreeCowboyHat) {
        cowboyHatGiftCount += 1;
      }
    }
  }

  return {
    totalOrders: orders.length,
    pendingCount,
    shippingCount,
    cowboyHatGiftCount,
    activeRevenue,
  };
}

export function filterManagedOrders(
  orders: ManagedOrder[],
  statusFilter: 'all' | OrderStatus,
  searchQuery: string
): ManagedOrder[] {
  const q = searchQuery.trim().toLowerCase();
  return orders.filter((order) => {
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
    if (!matchesStatus) return false;
    if (!q) return true;
    return (
      order.orderCode.toLowerCase().includes(q) ||
      order.customerName.toLowerCase().includes(q) ||
      order.phone.toLowerCase().includes(q) ||
      order.address.toLowerCase().includes(q)
    );
  });
}

export function formatOrderTimestamp(ms: number): string {
  if (!ms || Number.isNaN(ms)) return 'Vừa xong';
  return new Date(ms).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
