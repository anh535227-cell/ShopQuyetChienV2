import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {db, handleFirestoreError, OperationType} from '../firebase';
import {normalizeVietnamesePhone} from '../utils/authValidation';
import type {CartItem} from '../utils/cartLogic';
import type {ManagedOrder, OrderLineItem, OrderStatus} from '../utils/orderManagement';

export interface CustomerProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  defaultAddress: string;
  createdAtMs: number;
  updatedAtMs: number;
}

const LOCAL_CART_KEY = 'taqc_cart_v1';

export function loadLocalCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]).slice(0, 30) : [];
  } catch {
    return [];
  }
}

export function saveLocalCart(items: CartItem[]): void {
  try {
    window.localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(items.slice(0, 30)));
  } catch {
    // Ignore storage quota errors
  }
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (typeof val === 'number') return val;
  return Date.now();
}

function sanitizeFullName(rawName: string, email: string): string {
  const candidate = rawName.trim() || email.split('@')[0]?.trim() || 'Khách hàng';
  const padded = candidate.length < 2 ? `${candidate} KH` : candidate;
  return padded.slice(0, 120);
}

function sanitizePhone(rawPhone: string): string {
  const normalized = normalizeVietnamesePhone(rawPhone);
  return /^0[0-9]{9,10}$/.test(normalized) ? normalized : '';
}

function sanitizeCartItems(items: CartItem[]): CartItem[] {
  return items.slice(0, 30).map((item) => ({
    key: String(item.key).slice(0, 120),
    productId: String(item.productId).slice(0, 80),
    name: String(item.name).slice(0, 140),
    price: Number(item.price),
    isShirt: Boolean(item.isShirt),
    color: String(item.color).slice(0, 60),
    colorHex: String(item.colorHex).slice(0, 20),
    size: String(item.size).slice(0, 30),
    image: String(item.image).slice(0, 300),
    quantity: Math.max(1, Math.min(99, Math.floor(Number(item.quantity) || 1))),
  }));
}

export async function getCustomerCloudCart(uid: string): Promise<CartItem[]> {
  const path = `carts/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'carts', uid));
    if (!snap.exists()) return [];
    const d = snap.data();
    return Array.isArray(d.items) ? sanitizeCartItems(d.items as CartItem[]) : [];
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCustomerCloudCart(uid: string, items: CartItem[]): Promise<void> {
  const path = `carts/${uid}`;
  try {
    await setDoc(doc(db, 'carts', uid), {
      uid,
      items: sanitizeCartItems(items),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getCustomerProfile(uid: string): Promise<CustomerProfile | null> {
  const path = `customers/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'customers', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid ?? uid),
      fullName: String(d.fullName ?? ''),
      email: String(d.email ?? ''),
      phone: String(d.phone ?? ''),
      defaultAddress: String(d.defaultAddress ?? ''),
      createdAtMs: timestampToMs(d.createdAt),
      updatedAtMs: timestampToMs(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertCustomerProfileOnAuth(params: {
  uid: string;
  fullName: string;
  email: string;
  phone?: string;
  defaultAddress?: string;
}): Promise<CustomerProfile> {
  const path = `customers/${params.uid}`;
  const docRef = doc(db, 'customers', params.uid);

  const safeEmail = params.email.trim().slice(0, 150);
  const safeName = sanitizeFullName(params.fullName, safeEmail);
  const safePhone = sanitizePhone(params.phone ?? '');
  const safeAddress = (params.defaultAddress ?? '').trim().slice(0, 300);

  let existingSnap;
  try {
    existingSnap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(docRef, {
        uid: params.uid,
        fullName: safeName,
        email: safeEmail,
        phone: safePhone,
        defaultAddress: safeAddress,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const now = Date.now();
      return {
        uid: params.uid,
        fullName: safeName,
        email: safeEmail,
        phone: safePhone,
        defaultAddress: safeAddress,
        createdAtMs: now,
        updatedAtMs: now,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    const d = existingSnap.data();
    const mergedName =
      params.fullName.trim().length >= 2
        ? params.fullName.trim().slice(0, 120)
        : String(d.fullName ?? safeName);
    const mergedPhone = safePhone || String(d.phone ?? '');
    const mergedAddress = safeAddress || String(d.defaultAddress ?? '');

    if (
      mergedName !== String(d.fullName ?? '') ||
      mergedPhone !== String(d.phone ?? '') ||
      mergedAddress !== String(d.defaultAddress ?? '')
    ) {
      try {
        await updateDoc(docRef, {
          fullName: mergedName,
          phone: mergedPhone,
          defaultAddress: mergedAddress,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }

    return {
      uid: params.uid,
      fullName: mergedName,
      email: String(d.email ?? safeEmail),
      phone: mergedPhone,
      defaultAddress: mergedAddress,
      createdAtMs: timestampToMs(d.createdAt),
      updatedAtMs: Date.now(),
    };
  }
}

export async function updateCustomerProfileFields(
  uid: string,
  fields: {
    fullName: string;
    phone: string;
    defaultAddress: string;
  }
): Promise<void> {
  const path = `customers/${uid}`;
  const safeName = fields.fullName.trim().slice(0, 120);
  const safePhone = sanitizePhone(fields.phone);
  const safeAddress = fields.defaultAddress.trim().slice(0, 300);

  try {
    await updateDoc(doc(db, 'customers', uid), {
      fullName: safeName,
      phone: safePhone,
      defaultAddress: safeAddress,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelCustomerPendingOrder(orderCode: string): Promise<void> {
  const path = `orders/${orderCode}`;
  try {
    await updateDoc(doc(db, 'orders', orderCode), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeCustomerOrders(
  uid: string,
  onData: (orders: ManagedOrder[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'orders'), where('customerUid', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const orders: ManagedOrder[] = snapshot.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            orderCode: String(d.orderCode ?? docSnap.id),
            customerName: String(d.customerName ?? ''),
            phone: String(d.phone ?? ''),
            address: String(d.address ?? ''),
            note: String(d.note ?? ''),
            paymentMethod: d.paymentMethod === 'bank' ? ('bank' as const) : ('cod' as const),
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
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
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
