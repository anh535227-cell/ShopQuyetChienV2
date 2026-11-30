export interface CartItem {
  key: string;
  productId: string;
  name: string;
  price: number;
  isShirt: boolean;
  color: string;
  colorHex: string;
  size: string;
  image: string;
  quantity: number;
}

export interface CartSummary {
  totalItemsCount: number;
  shirtCount: number;
  subtotal: number;
  shippingFee: number;
  total: number;
  promoUnlocked: boolean;
  shirtsNeededForPromo: number;
  freeCowboyHatCount: number;
  standardShippingFee: number;
}

export interface OrderFormInput {
  fullName: string;
  phone: string;
  address: string;
  note: string;
  paymentMethod: 'cod' | 'bank';
}

export interface OrderReceipt {
  orderCode: string;
  createdAt: string;
  customer: OrderFormInput;
  items: CartItem[];
  summary: CartSummary;
  includesFreeCowboyHat: boolean;
}

export const STANDARD_SHIPPING_FEE = 30000;
export const PROMO_SHIRT_THRESHOLD = 2;

export function formatVND(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(amount))}₫`;
}

export function makeCartKey(productId: string, color: string, size: string): string {
  return `${productId}__${color}__${size}`;
}

export function addItemToCart(
  items: CartItem[],
  item: Omit<CartItem, 'key' | 'quantity'>,
  quantity = 1
): CartItem[] {
  const safeQty = Math.max(1, Math.floor(quantity));
  const key = makeCartKey(item.productId, item.color, item.size);
  const existing = items.find((entry) => entry.key === key);
  if (existing) {
    return items.map((entry) =>
      entry.key === key ? {...entry, quantity: entry.quantity + safeQty} : entry
    );
  }
  return [...items, {...item, key, quantity: safeQty}];
}

export function updateCartItemQuantity(
  items: CartItem[],
  key: string,
  delta: number
): CartItem[] {
  return items
    .map((item) => {
      if (item.key !== key) return item;
      return {...item, quantity: item.quantity + delta};
    })
    .filter((item) => item.quantity > 0);
}

export function removeCartItem(items: CartItem[], key: string): CartItem[] {
  return items.filter((item) => item.key !== key);
}

export function mergeCartItems(primary: CartItem[], secondary: CartItem[]): CartItem[] {
  const merged = new Map<string, CartItem>();
  for (const item of [...primary, ...secondary]) {
    const key = item.key || makeCartKey(item.productId, item.color, item.size);
    const existing = merged.get(key);
    if (existing) {
      merged.set(key, {
        ...existing,
        quantity: Math.min(99, existing.quantity + Math.max(1, Math.floor(item.quantity))),
      });
    } else {
      merged.set(key, {
        ...item,
        key,
        quantity: Math.max(1, Math.min(99, Math.floor(item.quantity))),
      });
    }
  }
  return Array.from(merged.values()).slice(0, 30);
}

export function calculateCartSummary(items: CartItem[]): CartSummary {
  const totalItemsCount = items.reduce((acc, item) => acc + item.quantity, 0);
  const shirtCount = items.reduce(
    (acc, item) => (item.isShirt ? acc + item.quantity : acc),
    0
  );
  const subtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const promoUnlocked = shirtCount >= PROMO_SHIRT_THRESHOLD;
  const shirtsNeededForPromo = Math.max(0, PROMO_SHIRT_THRESHOLD - shirtCount);
  const freeCowboyHatCount = promoUnlocked ? 1 : 0;
  const shippingFee =
    items.length === 0 || promoUnlocked ? 0 : STANDARD_SHIPPING_FEE;
  const total = subtotal + shippingFee;

  return {
    totalItemsCount,
    shirtCount,
    subtotal,
    shippingFee,
    total,
    promoUnlocked,
    shirtsNeededForPromo,
    freeCowboyHatCount,
    standardShippingFee: STANDARD_SHIPPING_FEE,
  };
}

export function validateOrderForm(input: OrderFormInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const trimmedName = input.fullName.trim();
  const normalizedPhone = input.phone.replace(/[\s.-]/g, '');
  const trimmedAddress = input.address.trim();

  if (trimmedName.length < 2) {
    errors.fullName = 'Vui lòng nhập họ tên đầy đủ (tối thiểu 2 ký tự).';
  }

  if (!/^0\d{9,10}$/.test(normalizedPhone)) {
    errors.phone = 'Số điện thoại không hợp lệ (cần 10–11 số, bắt đầu bằng 0).';
  }

  if (trimmedAddress.length < 8) {
    errors.address = 'Vui lòng nhập địa chỉ nhận hàng cụ thể (số nhà, đường, quận/huyện).';
  }

  return errors;
}

export function recommendSizeFromMetrics(heightCm?: number, weightKg?: number): string {
  if (!heightCm && !weightKg) {
    return 'Bạn cho shop xin chiều cao (cm) và cân nặng (kg) để shop tư vấn chuẩn size nhất nhé!';
  }
  const w = weightKg ?? 65;
  const h = heightCm ?? 170;

  let size = 'M';
  if (w >= 78 || h >= 181) {
    size = 'XL';
  } else if (w >= 68 || h >= 174) {
    size = 'L';
  } else if (w >= 59 || h >= 166) {
    size = 'M';
  } else {
    size = 'S';
  }

  return `Với thông số khoảng ${heightCm ? `${heightCm}cm` : ''}${heightCm && weightKg ? ' / ' : ''}${weightKg ? `${weightKg}kg` : ''}, bạn mặc vừa đẹp nhất là size ${size}. Nếu bạn thích mặc rộng kiểu streetwear hơn một chút có thể cân nhắc nhích lên 1 size.`;
}

export function getChatConsultantReply(
  rawMessage: string,
  cartSummary: CartSummary
): string {
  const msg = rawMessage.toLowerCase().trim();

  // Check height / weight pattern like 1m72, 172cm, 65kg
  const heightMetersMatch = msg.match(/1m\s?(\d{2})/);
  const heightCmMatch = msg.match(/(\d{3})\s?cm/);
  const weightMatch = msg.match(/(\d{2,3})\s?kg/);

  if (heightMetersMatch || heightCmMatch || weightMatch) {
    const heightCm = heightMetersMatch
      ? 100 + Number(heightMetersMatch[1])
      : heightCmMatch
        ? Number(heightCmMatch[1])
        : undefined;
    const weightKg = weightMatch ? Number(weightMatch[1]) : undefined;
    const sizeAdvice = recommendSizeFromMetrics(heightCm, weightKg);
    const promoNote = cartSummary.promoUnlocked
      ? 'Hiện giỏ hàng của bạn đã đủ 2 áo nên được tặng kèm 1 Mũ Cao Bồi + Freeship rồi ạ!'
      : 'Mách nhỏ: bạn chọn từ 2 áo bất kỳ sẽ được tặng ngay 1 Mũ Cao Bồi Nỉ Da Lộn (trị giá 280.000₫) + Freeship toàn quốc luôn nhé.';
    return `${sizeAdvice}\n\n${promoNote}`;
  }

  if (
    msg.includes('size') ||
    msg.includes('cỡ') ||
    msg.includes('chiều cao') ||
    msg.includes('cân nặng')
  ) {
    return 'Bảng size áo tại Shop Tiến Anh Quyết Chiến:\n• Size S: 1m58–1m66 (50–58kg)\n• Size M: 1m66–1m73 (59–67kg)\n• Size L: 1m73–1m80 (68–77kg)\n• Size XL: 1m78–1m88 (78–90kg)\nBạn nhắn chiều cao và cân nặng của mình để shop chốt size chuẩn nhé!';
  }

  if (
    msg.includes('mũ') ||
    msg.includes('cao bồi') ||
    msg.includes('quà') ||
    msg.includes('tặng') ||
    msg.includes('2 áo') ||
    msg.includes('ưu đãi') ||
    msg.includes('khuyến mãi')
  ) {
    if (cartSummary.promoUnlocked) {
      return `Tin vui! Giỏ hàng của bạn hiện đang có ${cartSummary.shirtCount} áo nên đã tự động mở khóa 01 Mũ Cao Bồi Nỉ Da Lộn (0₫) và Miễn phí vận chuyển toàn quốc rồi ạ.`;
    }
    if (cartSummary.shirtCount === 1) {
      return 'Hiện giỏ hàng của bạn đã có 1 áo. Bạn chỉ cần thêm 1 áo bất kỳ nữa (áo thun, polo, sơ mi, hoodie hoặc áo khoác) là hệ thống tự động tặng kèm 1 Mũ Cao Bồi trị giá 280.000₫ và Freeship ngay!';
    }
    return 'Chương trình đặc biệt tại Shop Tiến Anh Quyết Chiến: Khi bạn đặt từ 2 áo bất kỳ trong cùng đơn hàng (có thể phối khác mẫu, khác màu, khác size), giỏ hàng tự động tặng kèm 01 Mũ Cao Bồi Nỉ Da Lộn trị giá 280.000₫ + Miễn phí vận chuyển toàn quốc.';
  }

  if (
    msg.includes('ship') ||
    msg.includes('giao') ||
    msg.includes('vận chuyển') ||
    msg.includes('đổi') ||
    msg.includes('trả') ||
    msg.includes('cod')
  ) {
    return 'Phí giao hàng tiêu chuẩn là 30.000₫ (nhận hàng từ 2–4 ngày toàn quốc). Riêng đơn từ 2 áo trở lên được Freeship 100% + tặng Mũ Cao Bồi. Shop hỗ trợ kiểm tra hàng trước khi thanh toán (COD) và đổi size miễn phí trong 14 ngày nếu còn nguyên tem mác.';
  }

  if (
    msg.includes('màu') ||
    msg.includes('chất') ||
    msg.includes('vải') ||
    msg.includes('áo')
  ) {
    return 'Các mẫu áo nổi bật của shop gồm Áo Thun Boxy Cotton 260gsm (500.000₫), Áo Polo Dệt Kim (450.000₫), Áo Sơ Mi Oxford (490.000₫), Áo Hoodie Nỉ Nặng (650.000₫) và Áo Khoác Workwear Canvas (790.000₫). Bạn có thể chọn màu & size trực tiếp ngay trên từng thẻ sản phẩm ạ!';
  }

  return 'Chào bạn! Mình là tư vấn viên của Shop Tiến Anh Quyết Chiến. Bạn cần mình hỗ trợ chọn size theo chiều cao/cân nặng, phối màu áo hay kiểm tra ưu đãi Mua 2 áo tặng 1 mũ cao bồi + Freeship ạ?';
}
