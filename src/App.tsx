import {onAuthStateChanged, signInWithPopup, signOut, type User} from 'firebase/auth';
import {useEffect, useMemo, useRef, useState} from 'react';
import {CartDrawer} from './components/CartDrawer';
import {ChristmasAtmosphere} from './components/ChristmasAtmosphere';
import {CustomerAccountView} from './components/CustomerAccountView';
import {CustomerAuthModal} from './components/CustomerAuthModal';
import {ErrorBoundary} from './components/ErrorBoundary';
import {FloatingChatbox} from './components/FloatingChatbox';
import {Footer} from './components/Footer';
import {ForumView} from './components/ForumView';
import {Header} from './components/Header';
import {Hero} from './components/Hero';
import {OrderManagementView} from './components/OrderManagementView';
import {ProductCatalog} from './components/ProductCatalog';
import {ProductModal} from './components/ProductModal';
import {PromoSection} from './components/PromoSection';
import type {Product} from './data/products';
import {auth, googleProvider} from './firebase';
import {
  cancelCustomerPendingOrder,
  getCustomerCloudCart,
  getCustomerProfile,
  loadLocalCart,
  saveCustomerCloudCart,
  saveLocalCart,
  subscribeCustomerOrders,
  updateCustomerProfileFields,
  upsertCustomerProfileOnAuth,
  type CustomerProfile,
} from './services/customerService';
import {
  checkIsAdminUser,
  createOrderRecord,
  deleteLocalOrder,
  deleteOrderInFirestore,
  loadLocalOrders,
  subscribeAllOrders,
  updateLocalOrder,
  updateOrderStatusInFirestore,
} from './services/orderService';
import {
  banUserFromForum,
  deleteForumMessage,
  sendForumMessage,
  subscribeAllForumBans,
  subscribeForumMessages,
  subscribeUserForumBanStatus,
  unbanUserFromForum,
} from './services/forumService';
import {
  createCloudReview,
  deleteCloudReview,
  deleteLocalReview,
  generateReviewId,
  loadLocalReviews,
  saveLocalReview,
  subscribeAllReviews,
  updateCloudReview,
  updateLocalReview,
} from './services/reviewService';
import {
  addItemToCart,
  calculateCartSummary,
  mergeCartItems,
  removeCartItem,
  updateCartItemQuantity,
  type CartItem,
  type CartSummary,
  type OrderFormInput,
} from './utils/cartLogic';
import type {ManagedOrder, OrderStatus} from './utils/orderManagement';
import type {ForumBanRecord, ForumMessage} from './utils/profanityFilter';
import {
  calculateProductRatingSummary,
  mergeProductReviews,
  sanitizeReviewAuthorName,
  sanitizeReviewComment,
  type ProductRatingSummary,
  type ProductReview,
  type ReviewFormInput,
} from './utils/reviewLogic';

function StorefrontApp() {
  const [activeView, setActiveView] = useState<'store' | 'orders' | 'account' | 'forum'>('store');
  const [cartItems, setCartItems] = useState<CartItem[]>(() => loadLocalCart());
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [showPromoBanner, setShowPromoBanner] = useState(true);
  const [detailState, setDetailState] = useState<{
    product: Product | null;
    color: string;
    size: string;
  }>({
    product: null,
    color: '',
    size: '',
  });

  // Customer & Admin Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authModalState, setAuthModalState] = useState<{
    open: boolean;
    tab: 'login' | 'register';
  }>({open: false, tab: 'login'});
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);
  const [customerOrders, setCustomerOrders] = useState<ManagedOrder[]>([]);
  const [customerOrdersLoading, setCustomerOrdersLoading] = useState(false);

  // Admin Order Management state
  const [cloudOrders, setCloudOrders] = useState<ManagedOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [localOrders, setLocalOrders] = useState<ManagedOrder[]>(() => loadLocalOrders());

  // Product Reviews state
  const [cloudReviews, setCloudReviews] = useState<ProductReview[]>([]);
  const [localReviews, setLocalReviews] = useState<ProductReview[]>(() => loadLocalReviews());

  // Community Forum state
  const [forumMessages, setForumMessages] = useState<ForumMessage[]>([]);
  const [forumLoading, setForumLoading] = useState(false);
  const [forumError, setForumError] = useState<string | null>(null);
  const [userForumBan, setUserForumBan] = useState<ForumBanRecord | null>(null);
  const [allForumBans, setAllForumBans] = useState<ForumBanRecord[]>([]);

  // Prevent overwriting cloud cart before initial auth cart merge completes
  const cloudCartHydratedUidRef = useRef<string | null>(null);
  const cartItemsRef = useRef<CartItem[]>(cartItems);
  cartItemsRef.current = cartItems;

  useEffect(() => {
    saveLocalCart(cartItems);
    if (user && cloudCartHydratedUidRef.current === user.uid) {
      void saveCustomerCloudCart(user.uid, cartItems).catch(() => {
        // Non-fatal offline/transient sync failure; localStorage retains cart
      });
    }
  }, [cartItems, user]);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const adminOk = await checkIsAdminUser(currentUser);
        setIsAdmin(adminOk);

        try {
          let profile = await getCustomerProfile(currentUser.uid);
          if (!profile) {
            profile = await upsertCustomerProfileOnAuth({
              uid: currentUser.uid,
              fullName: currentUser.displayName ?? '',
              email: currentUser.email ?? '',
            });
          }
          setCustomerProfile(profile);
        } catch {
          // Non-fatal if profile read/create fails transiently
        }

        try {
          const cloudCart = await getCustomerCloudCart(currentUser.uid);
          const merged = mergeCartItems(cloudCart, cartItemsRef.current);
          cloudCartHydratedUidRef.current = currentUser.uid;
          setCartItems(merged);
          if (merged.length > 0 && cloudCart.length !== merged.length) {
            void saveCustomerCloudCart(currentUser.uid, merged).catch(() => {});
          }
        } catch {
          cloudCartHydratedUidRef.current = currentUser.uid;
        }
      } else {
        cloudCartHydratedUidRef.current = null;
        setIsAdmin(false);
        setCloudOrders([]);
        setCustomerProfile(null);
        setCustomerOrders([]);
      }
      setAuthReady(true);
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!authReady || !isAdmin) return;
    setOrdersLoading(true);
    setOrdersError(null);
    const unsubscribeOrders = subscribeAllOrders(
      (orders) => {
        setCloudOrders(orders);
        setOrdersLoading(false);
      },
      (err) => {
        setOrdersError(err.message);
        setOrdersLoading(false);
      }
    );
    return () => unsubscribeOrders();
  }, [authReady, isAdmin]);

  useEffect(() => {
    if (!authReady || !user) return;
    setCustomerOrdersLoading(true);
    const unsubscribeCustomer = subscribeCustomerOrders(
      user.uid,
      (orders) => {
        setCustomerOrders(orders);
        setCustomerOrdersLoading(false);
      },
      () => {
        setCustomerOrdersLoading(false);
      }
    );
    return () => unsubscribeCustomer();
  }, [authReady, user]);

  useEffect(() => {
    if (!authReady) return;
    const unsubscribeReviews = subscribeAllReviews(
      (reviews) => {
        setCloudReviews(reviews);
      },
      () => {
        // Keep existing reviews on transient read error
      }
    );
    return () => unsubscribeReviews();
  }, [authReady]);

  useEffect(() => {
    if (!authReady) return;
    setForumLoading(true);
    setForumError(null);
    const unsubscribeForum = subscribeForumMessages(
      (msgs) => {
        setForumMessages(msgs);
        setForumLoading(false);
      },
      () => {
        setForumError('Không thể tải tin nhắn diễn đàn lúc này.');
        setForumLoading(false);
      }
    );
    return () => unsubscribeForum();
  }, [authReady]);

  useEffect(() => {
    if (!authReady || !user) {
      setUserForumBan(null);
      return;
    }
    const unsubscribeBan = subscribeUserForumBanStatus(
      user.uid,
      (ban) => setUserForumBan(ban),
      () => {}
    );
    return () => unsubscribeBan();
  }, [authReady, user]);

  useEffect(() => {
    if (!authReady || !isAdmin) {
      setAllForumBans([]);
      return;
    }
    const unsubscribeBans = subscribeAllForumBans(
      (bans) => setAllForumBans(bans),
      () => {}
    );
    return () => unsubscribeBans();
  }, [authReady, isAdmin]);

  const allReviews = useMemo(
    () => mergeProductReviews(cloudReviews, localReviews),
    [cloudReviews, localReviews]
  );

  const ratingSummaries = useMemo(() => {
    const grouped: Record<string, ProductReview[]> = {};
    for (const rev of allReviews) {
      if (!grouped[rev.productId]) grouped[rev.productId] = [];
      grouped[rev.productId].push(rev);
    }
    const summaries: Record<string, ProductRatingSummary> = {};
    for (const [productId, list] of Object.entries(grouped)) {
      summaries[productId] = calculateProductRatingSummary(list);
    }
    return summaries;
  }, [allReviews]);

  const activeModalReviews = useMemo(
    () =>
      detailState.product
        ? allReviews.filter((r) => r.productId === detailState.product!.id)
        : [],
    [allReviews, detailState.product]
  );

  const cartSummary = useMemo(() => calculateCartSummary(cartItems), [cartItems]);

  const handleAddToCart = (
    product: Product,
    color: string,
    colorHex: string,
    size: string,
    quantity = 1
  ) => {
    setCartItems((prev) =>
      addItemToCart(
        prev,
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          isShirt: product.isShirt,
          color,
          colorHex,
          size,
          image: product.image,
        },
        quantity
      )
    );
  };

  const handleUpdateQuantity = (key: string, delta: number) => {
    setCartItems((prev) => updateCartItemQuantity(prev, key, delta));
  };

  const handleRemoveItem = (key: string) => {
    setCartItems((prev) => removeCartItem(prev, key));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const handlePersistOrder = async (
    orderCode: string,
    customer: OrderFormInput,
    items: CartItem[],
    summary: CartSummary
  ) => {
    const saved = await createOrderRecord({
      orderCode,
      customer,
      items,
      summary,
      customerUid: user?.uid,
    });
    setLocalOrders((prev) => [saved, ...prev.filter((o) => o.orderCode !== saved.orderCode)]);
  };

  const handleNavigateStore = (hash?: string) => {
    setActiveView('store');
    if (hash) {
      window.setTimeout(() => {
        const el = document.querySelector(hash);
        el?.scrollIntoView({behavior: 'smooth'});
      }, 40);
    }
  };

  const handleOpenOrders = () => {
    setActiveView('orders');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleOpenForum = () => {
    setActiveView('forum');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleOpenAccount = () => {
    if (!user) {
      setAuthModalState({open: true, tab: 'login'});
      return;
    }
    setActiveView('account');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleSignInGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const handleSignOut = async () => {
    await signOut(auth);
    if (activeView === 'account') {
      setActiveView('store');
    }
  };

  const handleSaveCustomerProfile = async (fields: {
    fullName: string;
    phone: string;
    defaultAddress: string;
  }) => {
    if (!user) return;
    await updateCustomerProfileFields(user.uid, fields);
    setCustomerProfile((prev) =>
      prev
        ? {...prev, ...fields, updatedAtMs: Date.now()}
        : {
            uid: user.uid,
            email: user.email ?? '',
            fullName: fields.fullName,
            phone: fields.phone,
            defaultAddress: fields.defaultAddress,
            createdAtMs: Date.now(),
            updatedAtMs: Date.now(),
          }
    );
  };

  const handleCancelCustomerOrder = async (orderCode: string) => {
    await cancelCustomerPendingOrder(orderCode);
    setLocalOrders(updateLocalOrder(orderCode, 'cancelled', ''));
  };

  const handleUpdateOrder = async (
    orderCode: string,
    status: OrderStatus,
    adminNote: string,
    source: 'cloud' | 'local'
  ) => {
    if (source === 'cloud') {
      await updateOrderStatusInFirestore(orderCode, status, adminNote);
    }
    setLocalOrders(updateLocalOrder(orderCode, status, adminNote));
  };

  const handleDeleteOrder = async (orderCode: string, source: 'cloud' | 'local') => {
    if (source === 'cloud') {
      await deleteOrderInFirestore(orderCode);
    }
    setLocalOrders(deleteLocalOrder(orderCode));
  };

  const handleSubmitReview = async (productId: string, input: ReviewFormInput) => {
    const fallbackName =
      customerProfile?.fullName || user?.displayName || user?.email?.split('@')[0] || 'Khách hàng';
    const safeAuthorName = sanitizeReviewAuthorName(input.authorName, fallbackName);
    const safeComment = sanitizeReviewComment(input.comment);

    if (user) {
      const created = await createCloudReview({
        productId,
        authorUid: user.uid,
        authorName: safeAuthorName,
        rating: input.rating,
        comment: safeComment,
      });
      setCloudReviews((prev) => [created, ...prev.filter((r) => r.reviewId !== created.reviewId)]);
      return;
    }

    const now = Date.now();
    const localReview: ProductReview = {
      reviewId: generateReviewId(productId),
      productId,
      authorName: safeAuthorName,
      rating: input.rating,
      comment: safeComment,
      createdAtMs: now,
      updatedAtMs: now,
      source: 'local',
    };
    setLocalReviews(saveLocalReview(localReview));
  };

  const handleUpdateReview = async (review: ProductReview, input: ReviewFormInput) => {
    const safeAuthorName = sanitizeReviewAuthorName(input.authorName, review.authorName);
    const safeComment = sanitizeReviewComment(input.comment);

    if (review.source === 'cloud') {
      await updateCloudReview({
        reviewId: review.reviewId,
        authorName: safeAuthorName,
        rating: input.rating,
        comment: safeComment,
      });
      setCloudReviews((prev) =>
        prev.map((r) =>
          r.reviewId === review.reviewId
            ? {
                ...r,
                authorName: safeAuthorName,
                rating: input.rating,
                comment: safeComment,
                updatedAtMs: Date.now(),
              }
            : r
        )
      );
      return;
    }

    setLocalReviews(
      updateLocalReview(review.reviewId, {
        authorName: safeAuthorName,
        rating: input.rating,
        comment: safeComment,
      })
    );
  };

  const handleDeleteReview = async (review: ProductReview) => {
    if (review.source === 'cloud') {
      await deleteCloudReview(review.reviewId);
      setCloudReviews((prev) => prev.filter((r) => r.reviewId !== review.reviewId));
      return;
    }
    setLocalReviews(deleteLocalReview(review.reviewId));
  };

  const handleSendForumMessage = async (content: string) => {
    if (!user) return;
    const fallbackName =
      customerProfile?.fullName || user.displayName || user.email?.split('@')[0] || 'Thành viên';
    await sendForumMessage({
      authorUid: user.uid,
      authorName: fallbackName,
      isOwner: isAdmin,
      content,
    });
  };

  const handleDeleteForumMessage = async (messageId: string) => {
    await deleteForumMessage(messageId);
  };

  const handleBanForumUser = async (
    targetUid: string,
    targetUserName: string,
    messageIdToDelete?: string
  ) => {
    if (!user || !isAdmin) return;
    await banUserFromForum({
      targetUid,
      targetUserName,
      reason: 'Vi phạm quy định cộng đồng Shop Tiến Anh Quyết Chiến',
      bannedByUid: user.uid,
    });
    if (messageIdToDelete) {
      await deleteForumMessage(messageIdToDelete);
    }
  };

  const handleUnbanForumUser = async (targetUid: string) => {
    if (!user || !isAdmin) return;
    await unbanUserFromForum(targetUid);
  };

  const displayCustomerName =
    customerProfile?.fullName || user?.displayName || user?.email?.split('@')[0] || null;

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F0D] text-[#EDF2EE] overflow-x-clip">
      <ChristmasAtmosphere />
      <Header
        cartCount={cartSummary.totalItemsCount}
        activeView={activeView}
        isSignedIn={Boolean(user)}
        isAdmin={isAdmin}
        customerName={displayCustomerName}
        customerEmail={user?.email ?? customerProfile?.email ?? null}
        userPhotoUrl={user?.photoURL ?? null}
        customerOrdersCount={customerOrders.length}
        onOpenCart={() => setIsCartOpen(true)}
        onNavigateStore={handleNavigateStore}
        onOpenOrders={handleOpenOrders}
        onOpenForum={handleOpenForum}
        onOpenAuth={(tab = 'login') => setAuthModalState({open: true, tab})}
        onOpenAccount={handleOpenAccount}
        onSignOut={handleSignOut}
        showPromoBanner={showPromoBanner}
        onDismissPromoBanner={() => setShowPromoBanner(false)}
      />

      {activeView === 'orders' ? (
        <main className="flex-1">
          <OrderManagementView
            user={user}
            authReady={authReady}
            isAdmin={isAdmin}
            ordersLoading={ordersLoading}
            ordersError={ordersError}
            cloudOrders={cloudOrders}
            localOrders={localOrders}
            onBackToStore={() => handleNavigateStore('#top')}
            onSignInGoogle={handleSignInGoogle}
            onSignOut={handleSignOut}
            onUpdateOrder={handleUpdateOrder}
            onDeleteOrder={handleDeleteOrder}
          />
        </main>
      ) : activeView === 'account' && user ? (
        <main className="flex-1">
          <CustomerAccountView
            user={user}
            profile={customerProfile}
            orders={customerOrders}
            ordersLoading={customerOrdersLoading}
            onBackToStore={() => handleNavigateStore('#top')}
            onSignOut={handleSignOut}
            onSaveProfile={handleSaveCustomerProfile}
            onCancelOrder={handleCancelCustomerOrder}
          />
        </main>
      ) : activeView === 'forum' ? (
        <main className="flex-1">
          <ForumView
            user={user}
            customerProfile={customerProfile}
            isAdmin={isAdmin}
            messages={forumMessages}
            messagesLoading={forumLoading}
            messagesError={forumError}
            userBan={userForumBan}
            allBans={allForumBans}
            onBackToStore={() => handleNavigateStore('#top')}
            onOpenAuth={(tab = 'login') => setAuthModalState({open: true, tab})}
            onSendMessage={handleSendForumMessage}
            onDeleteMessage={handleDeleteForumMessage}
            onBanUser={handleBanForumUser}
            onUnbanUser={handleUnbanForumUser}
          />
        </main>
      ) : (
        <main className="flex-1">
          <Hero />
          <ProductCatalog
            cartSummary={cartSummary}
            ratingSummaries={ratingSummaries}
            onAddToCart={(product, color, colorHex, size) =>
              handleAddToCart(product, color, colorHex, size, 1)
            }
            onOpenDetail={(product, color, size) =>
              setDetailState({product, color, size})
            }
            onOpenCart={() => setIsCartOpen(true)}
          />
          <PromoSection />
        </main>
      )}

      <Footer />

      <ProductModal
        product={detailState.product}
        initialColor={detailState.color}
        initialSize={detailState.size}
        reviews={activeModalReviews}
        currentUser={user}
        customerProfile={customerProfile}
        isAdmin={isAdmin}
        onClose={() => setDetailState({product: null, color: '', size: ''})}
        onAddToCart={handleAddToCart}
        onSubmitReview={handleSubmitReview}
        onUpdateReview={handleUpdateReview}
        onDeleteReview={handleDeleteReview}
        onOpenAuth={() => setAuthModalState({open: true, tab: 'login'})}
      />

      <CartDrawer
        isOpen={isCartOpen}
        items={cartItems}
        summary={cartSummary}
        customerUser={user}
        customerProfile={customerProfile}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onPersistOrder={handlePersistOrder}
        onOpenOrderManager={handleOpenOrders}
        onOpenCustomerAuth={(tab = 'login') => setAuthModalState({open: true, tab})}
        onOpenCustomerAccount={handleOpenAccount}
      />

      <CustomerAuthModal
        isOpen={authModalState.open}
        initialTab={authModalState.tab}
        onClose={() => setAuthModalState((prev) => ({...prev, open: false}))}
        onAuthSuccess={(profile) => {
          setCustomerProfile(profile);
          if (!isCartOpen) {
            setActiveView('account');
          }
        }}
      />

      {activeView === 'store' && <FloatingChatbox cartSummary={cartSummary} />}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StorefrontApp />
    </ErrorBoundary>
  );
}
