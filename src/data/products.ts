export type ProductCategory =
  | 'Áo thun'
  | 'Áo polo'
  | 'Áo sơ mi'
  | 'Áo khoác'
  | 'Áo hoodie'
  | 'Phụ kiện';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  price: number;
  isShirt: boolean;
  image: string;
  alt: string;
  tag: string;
  description: string;
  fabric: string;
  fit: string;
  colors: ProductColor[];
  sizes: string[];
}

export const COWBOY_HAT_GIFT = {
  id: 'gift-mu-cao-boi',
  name: 'Mũ Cao Bồi Nỉ Đai Đầu Bò',
  value: 280000,
  color: 'Đỏ Đô',
  size: 'Free Size (56–59cm)',
  image: '/assets/aistudio/vn-11134207-7r98o-lu8ygqm5phch41_b47ed4f8.jpg',
};

export const PRODUCTS: Product[] = [
  {
    id: 'ao-thun-boxy-quyet-chien',
    name: 'Áo Thun Boxy Quyết Chiến',
    category: 'Áo thun',
    price: 500000,
    isShirt: true,
    image: '/src/assets/images/prod_ao_thun_boxy_1796004033992.jpg',
    alt: 'Áo Thun Boxy Quyết Chiến cotton dày dặn đặt trên nền đá xám',
    tag: 'Bán chạy',
    description:
      'Phom boxy vai trễ đứng dáng, cổ bo dệt dày 2.5cm không bai dão sau nhiều lần giặt.',
    fabric: '100% Cotton Compact 260gsm',
    fit: 'Boxy Oversized nhẹ',
    colors: [
      {name: 'Đen Than', hex: '#1F1F1E'},
      {name: 'Trắng Kem', hex: '#EDEAE2'},
      {name: 'Rêu Đậm', hex: '#34473A'},
    ],
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    id: 'ao-polo-det-kim-tien-anh',
    name: 'Áo Polo Dệt Kim Tiến Anh',
    category: 'Áo polo',
    price: 450000,
    isShirt: true,
    image: '/src/assets/images/prod_ao_polo_det_1796004034119.jpg',
    alt: 'Áo Polo Dệt Kim Tiến Anh màu kem đá gấp gọn gàng trong studio',
    tag: 'Mẫu mới',
    description:
      'Bề mặt dệt gân thoáng khí, cổ bẻ không cúc tạo nét gọn gàng lịch sự cho cả đi làm và dạo phố.',
    fabric: 'Sợi dệt Cotton Viscose thoáng mát',
    fit: 'Regular Fit chuẩn vai',
    colors: [
      {name: 'Kem Đá', hex: '#E3DED3'},
      {name: 'Đen Tuyền', hex: '#181818'},
      {name: 'Xanh Navy', hex: '#22334D'},
    ],
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    id: 'ao-so-mi-oxford-phong-khoang',
    name: 'Áo Sơ Mi Oxford Phóng Khoáng',
    category: 'Áo sơ mi',
    price: 490000,
    isShirt: true,
    image: '/src/assets/images/prod_ao_somi_oxford_1796004034527.jpg',
    alt: 'Áo Sơ Mi Oxford Phóng Khoáng màu xanh rêu trên bàn đá tự nhiên',
    tag: 'Ưa chuộng',
    description:
      'Vải Oxford dệt thoi dày vừa phải, ít nhăn, đường may nẹp đôi chắc chắn cùng túi ngực tiện dụng.',
    fabric: 'Cotton Oxford 190gsm đã xử lý co rút',
    fit: 'Relaxed Fit thoải mái',
    colors: [
      {name: 'Rêu Rừng', hex: '#37422E'},
      {name: 'Trắng Sứ', hex: '#F3F2EE'},
      {name: 'Xanh Khói', hex: '#6F808F'},
    ],
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    id: 'ao-khoac-workwear-canvas',
    name: 'Áo Khoác Workwear Canvas',
    category: 'Áo khoác',
    price: 790000,
    isShirt: true,
    image: '/src/assets/images/prod_ao_khoac_canvas_1796004034882.jpg',
    alt: 'Áo Khoác Workwear Canvas màu xám wash với hàng nút kim loại',
    tag: 'Giới hạn',
    description:
      'Áo khoác overshirt lấy cảm hứng workwear cổ điển, nút bấm kim loại mờ và hai túi hộp trước ngực.',
    fabric: 'Canvas Cotton 380gsm wash mềm',
    fit: 'Boxy Layering dễ phối áo thun',
    colors: [
      {name: 'Xám Wash', hex: '#43464A'},
      {name: 'Nâu Đất', hex: '#5D483A'},
      {name: 'Đen Mờ', hex: '#1C1C1C'},
    ],
    sizes: ['M', 'L', 'XL'],
  },
  {
    id: 'ao-hoodie-ni-nang-signature',
    name: 'Áo Hoodie Nỉ Nặng Quyết Chiến',
    category: 'Áo hoodie',
    price: 650000,
    isShirt: true,
    image: '/src/assets/images/hero_lookbook_studio_1796004032982.jpg',
    alt: 'Người mẫu mặc Áo Hoodie Nỉ Nặng Quyết Chiến màu xám chì cùng mũ cao bồi',
    tag: 'Bộ sưu tập chính',
    description:
      'Mũ trùm 2 lớp đứng phom không xẹp, chất nỉ chân cua dày dặn giữ ấm tốt mà vẫn thoáng.',
    fabric: 'Nỉ French Terry 420gsm',
    fit: 'Oversized Streetwear',
    colors: [
      {name: 'Xám Chì', hex: '#3A3A38'},
      {name: 'Đen Tuyền', hex: '#161616'},
      {name: 'Nâu Cà Phê', hex: '#4A3931'},
    ],
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    id: 'mu-cao-boi-ni-signature',
    name: 'Mũ Cao Bồi Nỉ Đai Đầu Bò',
    category: 'Phụ kiện',
    price: 280000,
    isShirt: false,
    image: '/assets/aistudio/vn-11134207-7r98o-lu8ygqm5phch41_b47ed4f8.jpg',
    alt: 'Mũ Cao Bồi Nỉ màu đỏ đô kèm dây đai da nâu mặt đầu bò kim loại',
    tag: 'Tặng miễn phí khi mua 2 áo',
    description:
      'Mũ cao bồi nỉ ép giữ phom màu đỏ nổi bật kèm đai da nâu đính mặt đầu bò kim loại. Tặng miễn phí khi mua từ 2 áo bất kỳ.',
    fabric: 'Nỉ ép giữ phom & dây đai da đính khóa đầu bò',
    fit: 'Free Size (có dây chỉnh lòng mũ)',
    colors: [
      {name: 'Đỏ Đô', hex: '#C81D2B'},
      {name: 'Đen Tuyền', hex: '#1A1A1A'},
    ],
    sizes: ['Free Size'],
  },
];

export const SIZE_GUIDE = [
  {size: 'S', height: '1m58 – 1m66', weight: '50 – 58 kg', chest: '104 cm'},
  {size: 'M', height: '1m66 – 1m73', weight: '59 – 67 kg', chest: '110 cm'},
  {size: 'L', height: '1m73 – 1m80', weight: '68 – 77 kg', chest: '116 cm'},
  {size: 'XL', height: '1m78 – 1m88', weight: '78 – 90 kg', chest: '122 cm'},
];
