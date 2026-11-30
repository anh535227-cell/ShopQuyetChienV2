import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addItemToCart,
  calculateCartSummary,
  formatVND,
  getChatConsultantReply,
  removeCartItem,
  STANDARD_SHIPPING_FEE,
  updateCartItemQuantity,
  validateOrderForm,
} from './cartLogic';

test('formatVND formats Vietnamese Dong amounts cleanly', () => {
  assert.equal(formatVND(320000), '320.000₫');
  assert.equal(formatVND(0), '0₫');
});

test('empty cart has zero shipping and promo locked', () => {
  const summary = calculateCartSummary([]);
  assert.equal(summary.totalItemsCount, 0);
  assert.equal(summary.shirtCount, 0);
  assert.equal(summary.shippingFee, 0);
  assert.equal(summary.promoUnlocked, false);
  assert.equal(summary.shirtsNeededForPromo, 2);
  assert.equal(summary.freeCowboyHatCount, 0);
});

test('1 shirt in cart charges standard shipping and needs 1 more shirt for promo', () => {
  const cart = addItemToCart([], {
    productId: 'ao-thun-boxy-quyet-chien',
    name: 'Áo Thun Boxy Quyết Chiến',
    price: 320000,
    isShirt: true,
    color: 'Đen Than',
    colorHex: '#1F1F1E',
    size: 'M',
    image: '/img1.jpg',
  });
  const summary = calculateCartSummary(cart);
  assert.equal(summary.shirtCount, 1);
  assert.equal(summary.subtotal, 320000);
  assert.equal(summary.shippingFee, STANDARD_SHIPPING_FEE);
  assert.equal(summary.total, 350000);
  assert.equal(summary.promoUnlocked, false);
  assert.equal(summary.shirtsNeededForPromo, 1);
  assert.equal(summary.freeCowboyHatCount, 0);
});

test('2 different shirts unlock free cowboy hat and freeship', () => {
  let cart = addItemToCart([], {
    productId: 'ao-thun-boxy-quyet-chien',
    name: 'Áo Thun Boxy Quyết Chiến',
    price: 320000,
    isShirt: true,
    color: 'Đen Than',
    colorHex: '#1F1F1E',
    size: 'M',
    image: '/img1.jpg',
  });
  cart = addItemToCart(cart, {
    productId: 'ao-polo-det-kim-tien-anh',
    name: 'Áo Polo Dệt Kim Tiến Anh',
    price: 450000,
    isShirt: true,
    color: 'Kem Đá',
    colorHex: '#E3DED3',
    size: 'L',
    image: '/img2.jpg',
  });
  const summary = calculateCartSummary(cart);
  assert.equal(summary.shirtCount, 2);
  assert.equal(summary.subtotal, 770000);
  assert.equal(summary.shippingFee, 0);
  assert.equal(summary.total, 770000);
  assert.equal(summary.promoUnlocked, true);
  assert.equal(summary.shirtsNeededForPromo, 0);
  assert.equal(summary.freeCowboyHatCount, 1);
});

test('accessory alone does not unlock 2-shirt promo, while incrementing shirt quantity to 2 does', () => {
  let cart = addItemToCart([], {
    productId: 'mu-cao-boi-ni-signature',
    name: 'Mũ Cao Bồi Nỉ Da Lộn Signature',
    price: 280000,
    isShirt: false,
    color: 'Nâu Espresso',
    colorHex: '#3D2B24',
    size: 'Free Size',
    image: '/hat.jpg',
  });
  cart = addItemToCart(cart, {
    productId: 'ao-thun-boxy-quyet-chien',
    name: 'Áo Thun Boxy Quyết Chiến',
    price: 320000,
    isShirt: true,
    color: 'Đen Than',
    colorHex: '#1F1F1E',
    size: 'L',
    image: '/img1.jpg',
  });

  let summary = calculateCartSummary(cart);
  assert.equal(summary.shirtCount, 1);
  assert.equal(summary.promoUnlocked, false);
  assert.equal(summary.shippingFee, STANDARD_SHIPPING_FEE);

  const shirtKey = cart[1].key;
  cart = updateCartItemQuantity(cart, shirtKey, 1);
  summary = calculateCartSummary(cart);
  assert.equal(summary.shirtCount, 2);
  assert.equal(summary.promoUnlocked, true);
  assert.equal(summary.freeCowboyHatCount, 1);
  assert.equal(summary.shippingFee, 0);

  cart = removeCartItem(cart, shirtKey);
  summary = calculateCartSummary(cart);
  assert.equal(summary.shirtCount, 0);
  assert.equal(summary.promoUnlocked, false);
});

test('validateOrderForm rejects invalid inputs and accepts valid Vietnamese order info', () => {
  const invalidErrors = validateOrderForm({
    fullName: 'A',
    phone: '12345',
    address: 'HN',
    note: '',
    paymentMethod: 'cod',
  });
  assert.ok(invalidErrors.fullName);
  assert.ok(invalidErrors.phone);
  assert.ok(invalidErrors.address);

  const validErrors = validateOrderForm({
    fullName: 'Nguyễn Tiến Anh',
    phone: '0912345678',
    address: '128 Phố Huế, Hai Bà Trưng, Hà Nội',
    note: 'Giao giờ hành chính',
    paymentMethod: 'cod',
  });
  assert.deepEqual(validErrors, {});
});

test('chat consultant computes size advice and promo status accurately', () => {
  const emptySummary = calculateCartSummary([]);
  const sizeReply = getChatConsultantReply('Mình cao 1m75 nặng 70kg mặc size nào?', emptySummary);
  assert.match(sizeReply, /size L/i);

  const promoReply = getChatConsultantReply('Shop có ưu đãi mũ cao bồi gì không?', emptySummary);
  assert.match(promoReply, /2 áo/i);
  assert.match(promoReply, /Mũ Cao Bồi/i);
});

test('mergeCartItems merges cloud and local carts by key cleanly without duplicates', async () => {
  const {mergeCartItems} = await import('./cartLogic');
  const cloud = addItemToCart([], {
    productId: 'ao-thun-boxy-quyet-chien',
    name: 'Áo Thun Boxy Quyết Chiến',
    price: 320000,
    isShirt: true,
    color: 'Đen Than',
    colorHex: '#1F1F1E',
    size: 'M',
    image: '/img1.jpg',
  });
  let local = addItemToCart([], {
    productId: 'ao-thun-boxy-quyet-chien',
    name: 'Áo Thun Boxy Quyết Chiến',
    price: 320000,
    isShirt: true,
    color: 'Đen Than',
    colorHex: '#1F1F1E',
    size: 'M',
    image: '/img1.jpg',
  });
  local = addItemToCart(local, {
    productId: 'ao-polo-det-kim-tien-anh',
    name: 'Áo Polo Dệt Kim Tiến Anh',
    price: 450000,
    isShirt: true,
    color: 'Kem Đá',
    colorHex: '#E3DED3',
    size: 'L',
    image: '/img2.jpg',
  });
  const merged = mergeCartItems(cloud, local);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].quantity, 2);
  assert.equal(merged[1].quantity, 1);
});
