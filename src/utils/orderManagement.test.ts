import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeOrderStats,
  filterManagedOrders,
  type ManagedOrder,
} from './orderManagement';

const SAMPLE_ORDERS: ManagedOrder[] = [
  {
    orderCode: 'TAQC-601181',
    customerName: 'Tanh',
    phone: '0963728342',
    address: '725/30/6 Trường Chinh, Phường Tây Thạnh',
    note: '',
    paymentMethod: 'cod',
    status: 'pending',
    items: [
      {
        productId: 'ao-so-mi-oxford-phong-khoang',
        name: 'Áo Sơ Mi Oxford Phóng Khoáng',
        price: 490000,
        isShirt: true,
        color: 'Rêu Rừng',
        colorHex: '#37422E',
        size: 'M',
        quantity: 1,
      },
    ],
    shirtCount: 1,
    subtotal: 490000,
    shippingFee: 30000,
    total: 520000,
    includesFreeCowboyHat: false,
    createdAtMs: 1700000100000,
    updatedAtMs: 1700000100000,
  },
  {
    orderCode: 'TAQC-882019',
    customerName: 'Nguyễn Minh Quân',
    phone: '0912345678',
    address: '128 Cầu Giấy, Hà Nội',
    note: 'Giao chiều',
    paymentMethod: 'bank',
    status: 'shipping',
    items: [
      {
        productId: 'ao-thun-boxy-quyet-chien',
        name: 'Áo Thun Boxy Quyết Chiến',
        price: 320000,
        isShirt: true,
        color: 'Đen Than',
        colorHex: '#1F1F1E',
        size: 'L',
        quantity: 2,
      },
    ],
    shirtCount: 2,
    subtotal: 640000,
    shippingFee: 0,
    total: 640000,
    includesFreeCowboyHat: true,
    createdAtMs: 1700000200000,
    updatedAtMs: 1700000200000,
  },
  {
    orderCode: 'TAQC-100334',
    customerName: 'Lê Hoàng Nam',
    phone: '0987654321',
    address: '45 Nguyễn Huệ, Quận 1, TP.HCM',
    note: '',
    paymentMethod: 'cod',
    status: 'cancelled',
    items: [
      {
        productId: 'ao-polo-det-kim-tien-anh',
        name: 'Áo Polo Dệt Kim Tiến Anh',
        price: 450000,
        isShirt: true,
        color: 'Kem Đá',
        colorHex: '#E3DED3',
        size: 'M',
        quantity: 2,
      },
    ],
    shirtCount: 2,
    subtotal: 900000,
    shippingFee: 0,
    total: 900000,
    includesFreeCowboyHat: true,
    createdAtMs: 1700000000000,
    updatedAtMs: 1700000000000,
  },
];

test('computeOrderStats excludes cancelled orders from active revenue and gift count', () => {
  const stats = computeOrderStats(SAMPLE_ORDERS);
  assert.equal(stats.totalOrders, 3);
  assert.equal(stats.pendingCount, 1);
  assert.equal(stats.shippingCount, 1);
  assert.equal(stats.cowboyHatGiftCount, 1);
  assert.equal(stats.activeRevenue, 520000 + 640000);
});

test('filterManagedOrders filters by status and customer search query', () => {
  const byStatus = filterManagedOrders(SAMPLE_ORDERS, 'pending', '');
  assert.equal(byStatus.length, 1);
  assert.equal(byStatus[0].orderCode, 'TAQC-601181');

  const byPhone = filterManagedOrders(SAMPLE_ORDERS, 'all', '091234');
  assert.equal(byPhone.length, 1);
  assert.equal(byPhone[0].customerName, 'Nguyễn Minh Quân');

  const byAddress = filterManagedOrders(SAMPLE_ORDERS, 'all', 'trường chinh');
  assert.equal(byAddress.length, 1);
  assert.equal(byAddress[0].orderCode, 'TAQC-601181');
});
