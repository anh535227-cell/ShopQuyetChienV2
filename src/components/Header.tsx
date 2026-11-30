import {
  ChevronDown,
  ClipboardList,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  ShieldCheck,
  ShoppingBag,
  TreePine,
  User as UserIcon,
  X,
} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {getUserInitials} from '../utils/authValidation';

interface HeaderProps {
  cartCount: number;
  activeView: 'store' | 'orders' | 'account' | 'forum';
  isSignedIn: boolean;
  isAdmin: boolean;
  customerName: string | null;
  customerEmail: string | null;
  userPhotoUrl: string | null;
  customerOrdersCount: number;
  onOpenCart: () => void;
  onNavigateStore: (hash?: string) => void;
  onOpenOrders: () => void;
  onOpenForum: () => void;
  onOpenAuth: (tab?: 'login' | 'register') => void;
  onOpenAccount: () => void;
  onSignOut: () => Promise<void>;
  showPromoBanner: boolean;
  onDismissPromoBanner: () => void;
}

export function Header({
  cartCount,
  activeView,
  isSignedIn,
  isAdmin,
  customerName,
  customerEmail,
  userPhotoUrl,
  customerOrdersCount,
  onOpenCart,
  onNavigateStore,
  onOpenOrders,
  onOpenForum,
  onOpenAuth,
  onOpenAccount,
  onSignOut,
  showPromoBanner,
  onDismissPromoBanner,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [accountMenuOpen]);

  const handleAnchorClick = (hash: string) => {
    setMobileMenuOpen(false);
    onNavigateStore(hash);
  };

  const handleOpenOrders = () => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    onOpenOrders();
  };

  const handleOpenForum = () => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    onOpenForum();
  };

  const handleOpenAccount = () => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    onOpenAccount();
  };

  const handleSignOutClick = async () => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    await onSignOut();
  };

  const initials = getUserInitials(customerName, customerEmail);

  return (
    <div className="sticky top-0 z-30 bg-[#0B0F0D]/92 backdrop-blur-md border-b border-[#23332A]">
      {showPromoBanner && (
        <div className="bg-[#143D2C] border-b border-[#255A43] text-[#E6F4EC] text-xs sm:text-sm h-9 px-10 flex items-center justify-center relative">
          <div className="flex items-center justify-center gap-2 min-w-0 max-w-full">
            <TreePine className="w-3.5 h-3.5 text-[#6EE7B7] shrink-0 hidden sm:inline" aria-hidden="true" />
            <p className="truncate font-medium tracking-wide">
              Mùa Giáng Sinh: Mua 2 áo tặng 1 Mũ Cao Bồi Đỏ Đô + Freeship toàn quốc
            </p>
          </div>
          <button
            type="button"
            onClick={onDismissPromoBanner}
            aria-label="Đóng thông báo ưu đãi"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#C5DFD0] hover:text-white focus-visible:outline-2 focus-visible:outline-[#4ADE80] rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <header className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 md:gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          onClick={() => onNavigateStore('#top')}
          className="font-display text-base sm:text-xl font-bold tracking-tight text-[#EDF2EE] hover:text-[#6EE7B7] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#4ADE80] rounded"
        >
          Tiến Anh Quyết Chiến
        </a>

        {/* Zone 2: 5 single-line Navigation Links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-medium text-[#A8BAB0]"
        >
          <a
            href="#bo-suu-tap"
            onClick={() => handleAnchorClick('#bo-suu-tap')}
            className="hover:text-[#EDF2EE] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded px-1 py-0.5"
          >
            Bộ sưu tập
          </a>
          <a
            href="#uu-dai-2-ao"
            onClick={() => handleAnchorClick('#uu-dai-2-ao')}
            className="hover:text-[#EDF2EE] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded px-1 py-0.5"
          >
            Ưu đãi 2 Áo
          </a>
          <button
            type="button"
            data-testid="nav-forum-button"
            onClick={handleOpenForum}
            className={`hover:text-[#EDF2EE] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer rounded px-1.5 py-0.5 ${
              activeView === 'forum' ? 'text-[#6EE7B7] font-semibold underline' : ''
            }`}
          >
            Diễn đàn
          </button>
          <a
            href="#lien-he"
            onClick={() => handleAnchorClick('#lien-he')}
            className="hover:text-[#EDF2EE] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded px-1 py-0.5"
          >
            Liên hệ
          </a>
          <button
            type="button"
            onClick={handleOpenOrders}
            className={`hover:text-[#EDF2EE] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer rounded px-1.5 py-0.5 ${
              activeView === 'orders' ? 'text-[#6EE7B7] font-semibold underline' : ''
            }`}
          >
            Quản lý đơn
          </button>
        </nav>

        {/* Zone 3: Login / Account Menu + Cart + Mobile menu trigger */}
        <div className="flex items-center gap-2 shrink-0">
          {!isSignedIn ? (
            <button
              type="button"
              data-testid="header-login-button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAuth('login');
              }}
              aria-label="Đăng nhập hoặc đăng ký tài khoản"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-medium bg-[#121916] border border-[#263B30] hover:border-[#3A6850] text-[#EDF2EE] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserIcon className="w-4 h-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
              <span className="hidden sm:inline">Đăng nhập</span>
            </button>
          ) : (
            <div className="relative" ref={accountMenuRef}>
              <button
                type="button"
                data-testid="header-account-button"
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                aria-label={`Menu tài khoản ${customerName ?? 'khách hàng'}`}
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 pl-1.5 pr-2 sm:pr-2.5 py-1.5 text-xs sm:text-sm font-medium border rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'account' || accountMenuOpen
                    ? 'bg-[#1A3327] border-[#387556] text-[#6EE7B7]'
                    : 'bg-[#121916] border-[#263B30] text-[#EDF2EE] hover:border-[#3A6850]'
                }`}
              >
                {userPhotoUrl ? (
                  <img
                    src={userPhotoUrl}
                    alt={customerName ?? 'Ảnh đại diện'}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover border border-[#2C4738] shrink-0"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-[#1E5E42] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    {initials}
                  </span>
                )}
                <span className="hidden sm:inline max-w-[115px] truncate">
                  {customerName || 'Tài khoản'}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#7F9488] transition-transform ${
                    accountMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  aria-label="Tùy chọn tài khoản"
                  className="absolute right-0 mt-2 w-64 bg-[#121916] border border-[#263B30] rounded-xl shadow-2xl overflow-hidden z-40"
                >
                  <div className="px-4 py-3 bg-[#0E1411] border-b border-[#23332A] space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#EDF2EE] truncate">
                        {customerName || 'Khách hàng'}
                      </p>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded shrink-0 ${
                          isAdmin
                            ? 'bg-[#1E5E42] text-[#EDF2EE]'
                            : 'bg-[#1C2822] text-[#A8BAB0]'
                        }`}
                      >
                        {isAdmin ? 'Chủ shop' : 'Thành viên'}
                      </span>
                    </div>
                    {customerEmail && (
                      <p className="text-xs text-[#7F9488] truncate">{customerEmail}</p>
                    )}
                  </div>

                  <div className="py-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleOpenAccount}
                      className="w-full px-4 py-2.5 text-left text-sm text-[#EDF2EE] hover:bg-[#17211C] flex items-center gap-2.5 cursor-pointer"
                    >
                      <UserIcon className="w-4 h-4 text-[#7F9488] shrink-0" aria-hidden="true" />
                      <span>Tài khoản &amp; Sổ địa chỉ</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleOpenAccount}
                      className="w-full px-4 py-2.5 text-left text-sm text-[#EDF2EE] hover:bg-[#17211C] flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Package className="w-4 h-4 text-[#7F9488] shrink-0" aria-hidden="true" />
                        <span>Đơn hàng của tôi</span>
                      </span>
                      <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#1A2620] text-[#A8BAB0]">
                        {customerOrdersCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleOpenForum}
                      className="w-full px-4 py-2.5 text-left text-sm text-[#EDF2EE] hover:bg-[#17211C] flex items-center gap-2.5 cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />
                      <span>Diễn đàn chat tổng</span>
                    </button>

                    {isAdmin ? (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleOpenOrders}
                        className="w-full px-4 py-2.5 text-left text-sm text-[#6EE7B7] font-medium hover:bg-[#1A3327]/60 flex items-center gap-2.5 cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Quản lý đơn hàng (Shop)</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleOpenOrders}
                        className="w-full px-4 py-2.5 text-left text-sm text-[#A8BAB0] hover:bg-[#17211C] hover:text-[#EDF2EE] flex items-center gap-2.5 cursor-pointer"
                      >
                        <ClipboardList className="w-4 h-4 text-[#7F9488] shrink-0" aria-hidden="true" />
                        <span>Quản lý đơn hàng</span>
                      </button>
                    )}
                  </div>

                  <div className="border-t border-[#23332A] py-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOutClick}
                      className="w-full px-4 py-2.5 text-left text-sm text-rose-400 hover:bg-rose-500/10 flex items-center gap-2.5 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Mở giỏ hàng, hiện có ${cartCount} sản phẩm`}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] rounded-lg whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4ADE80]"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>Giỏ hàng</span>
            <span
              data-testid="header-cart-count"
              className="tabular-nums font-mono text-xs bg-black/25 px-1.5 py-0.5 rounded"
            >
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden p-2 text-[#A8BAB0] hover:text-[#EDF2EE] bg-[#121916] rounded-lg border border-[#263B30] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <nav
          aria-label="Điều hướng di động"
          className="md:hidden border-t border-[#23332A] bg-[#0E1411] px-4 py-3 flex flex-col gap-2 text-sm font-medium text-[#A8BAB0]"
        >
          <a
            href="#bo-suu-tap"
            onClick={() => handleAnchorClick('#bo-suu-tap')}
            className="py-2 border-b border-[#23332A]/70 hover:text-[#EDF2EE]"
          >
            Bộ sưu tập
          </a>
          <a
            href="#uu-dai-2-ao"
            onClick={() => handleAnchorClick('#uu-dai-2-ao')}
            className="py-2 border-b border-[#23332A]/70 hover:text-[#EDF2EE]"
          >
            Ưu đãi 2 Áo
          </a>
          <a
            href="#bang-size"
            onClick={() => handleAnchorClick('#bang-size')}
            className="py-2 border-b border-[#23332A]/70 hover:text-[#EDF2EE]"
          >
            Bảng size
          </a>
          <a
            href="#lien-he"
            onClick={() => handleAnchorClick('#lien-he')}
            className="py-2 border-b border-[#23332A]/70 hover:text-[#EDF2EE]"
          >
            Liên hệ
          </a>
          <button
            type="button"
            data-testid="mobile-nav-forum-button"
            onClick={handleOpenForum}
            className="py-2 border-b border-[#23332A]/70 text-left font-medium text-[#6EE7B7]"
          >
            Diễn đàn chat tổng
          </button>
          {isSignedIn ? (
            <>
              <button
                type="button"
                onClick={handleOpenAccount}
                className="py-2 border-b border-[#23332A]/70 text-left font-medium text-[#EDF2EE] flex items-center justify-between"
              >
                <span>Tài khoản ({customerName || 'Khách hàng'})</span>
                <span className="font-mono text-xs text-[#7F9488]">
                  {customerOrdersCount} đơn
                </span>
              </button>
              <button
                type="button"
                onClick={handleOpenOrders}
                className="py-2 border-b border-[#23332A]/70 text-left font-semibold text-[#6EE7B7]"
              >
                Quản lý đơn hàng
              </button>
              <button
                type="button"
                onClick={handleSignOutClick}
                className="py-2 text-left font-medium text-rose-400"
              >
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth('login');
                }}
                className="py-2 border-b border-[#23332A]/70 text-left font-medium text-[#EDF2EE]"
              >
                Đăng nhập / Đăng ký
              </button>
              <button
                type="button"
                onClick={handleOpenOrders}
                className="py-2 text-left font-semibold text-[#6EE7B7]"
              >
                Quản lý đơn hàng
              </button>
            </>
          )}
        </nav>
      )}
    </div>
  );
}
