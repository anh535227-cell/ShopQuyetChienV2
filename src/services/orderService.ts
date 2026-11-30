import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import type {User} from 'firebase/auth';
import {db, handleFirestoreError, OperationType} from '../firebase';
import type {CartItem, CartSummary, OrderFormInput} from '../utils/cartLogic';
import type {ManagedOrder, OrderLineItem, OrderStatus} from '../utils/orderManagement';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'anh535227@gmail.com';
const LOCAL_ORDERS_KEY = 'taqc_local_orders_v1';

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (typeof val === 'number') return val;
  return Date.now();
}

export function loadLocalOrders(): ManagedOrder[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalOrder(order: ManagedOrder): ManagedOrder[] {
  const existing = loadLocalOrders().filter((o) => o.orderCode !== order.orderCode);
  const next = [order, ...existing].slice(0, 50);
  try {
    window.localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function updateLocalOrder(
  orderCode: string,
  status: OrderStatus,
  adminNote: string
): ManagedOrder[] {
  const next = loadLocalOrders().map((order) =>
    order.orderCode === orderCode
      ? {...order, status, adminNote, updatedAtMs: Date.now()}
      : order
  );
  try {
    window.localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function deleteLocalOrder(orderCode: string): ManagedOrder[] {
  const next = loadLocalOrders().filter((order) => order.orderCode !== orderCode);
  try {
    window.localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export async function createOrderRecord(params: {
  orderCode: string;
  customer: OrderFormInput;
  items: CartItem[];
  summary: CartSummary;
  customerUid?: string;
}): Promise<ManagedOrder> {
  const normalizedPhone = params.customer.phone.replace(/[\s.-]/g, '').slice(0, 11);
  const sanitizedItems: OrderLineItem[] = params.items.slice(0, 30).map((item) => ({
    productId: item.productId.slice(0, 80),
    name: item.name.slice(0, 140),
    price: item.price,
    isShirt: item.isShirt,
    color: item.color.slice(0, 60),
    colorHex: item.colorHex.slice(0, 20),
    size: item.size.slice(0, 30),
    quantity: item.quantity,
  }));

  const now = Date.now();
  const localRecord: ManagedOrder = {
    orderCode: params.orderCode,
    customerName: params.customer.fullName.trim().slice(0, 120),
    phone: normalizedPhone,
    address: params.customer.address.trim().slice(0, 300),
    note: params.customer.note.trim().slice(0, 300),
    paymentMethod: params.customer.paymentMethod,
    status: 'pending',
    ...(params.customerUid ? {customerUid: params.customerUid} : {}),
    items: sanitizedItems,
    shirtCount: params.summary.shirtCount,
    subtotal: params.summary.subtotal,
    shippingFee: params.summary.shippingFee,
    total: params.summary.total,
    includesFreeCowboyHat: params.summary.promoUnlocked,
    createdAtMs: now,
    updatedAtMs: now,
  };

  // Persist locally so customer/tester sees immediate local order history
  saveLocalOrder(localRecord);

  // Persist to Firestore cloud database
  const path = `orders/${params.orderCode}`;
  try {
    await setDoc(doc(db, 'orders', params.orderCode), {
      orderCode: localRecord.orderCode,
      customerName: localRecord.customerName,
      phone: localRecord.phone,
      address: localRecord.address,
      note: localRecord.note,
      paymentMethod: localRecord.paymentMethod,
      status: 'pending',
      ...(params.customerUid ? {customerUid: params.customerUid} : {}),
      items: localRecord.items,
      shirtCount: localRecord.shirtCount,
      subtotal: localRecord.subtotal,
      shippingFee: localRecord.shippingFee,
      total: localRecord.total,
      includesFreeCowboyHat: localRecord.includesFreeCowboyHat,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return localRecord;
}

export function subscribeAllOrders(
  onData: (orders: ManagedOrder[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const orders: ManagedOrder[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          orderCode: String(d.orderCode ?? docSnap.id),
          customerName: String(d.customerName ?? ''),
          phone: String(d.phone ?? ''),
          address: String(d.address ?? ''),
          note: String(d.note ?? ''),
          paymentMethod: d.paymentMethod === 'bank' ? 'bank' : 'cod',
          status: (d.status as OrderStatus) ?? 'pending',
          adminNote: typeof d.adminNote === 'string' ? d.adminNote : '',
          customerUid: typeof d.customerUid === 'string' ? d.customerUid : undefined,
          items: Array.isArray(d.items) ? (d.items as OrderLineItem[]) : [],
          shirtCount: Number(d.shirtCount ?? 0),
          subtotal: Number(d.subtotal ?? 0),
          shippingFee: Number(d.shippingFee ?? 0),
          total: Number(d.total ?? 0),
          includesFreeCowboyHat: Boolean(d.includesFreeCowboyHat),
          createdAtMs: timestampToMs(d.createdAt),
          updatedAtMs: timestampToMs(d.updatedAt),
        };
      });
      onData(orders);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function updateOrderStatusInFirestore(
  orderCode: string,
  status: OrderStatus,
  adminNote: string
): Promise<void> {
  const path = `orders/${orderCode}`;
  try {
    await updateDoc(doc(db, 'orders', orderCode), {
      status,
      adminNote: adminNote.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrderInFirestore(orderCode: string): Promise<void> {
  const path = `orders/${orderCode}`;
  try {
    await deleteDoc(doc(db, 'orders', orderCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
