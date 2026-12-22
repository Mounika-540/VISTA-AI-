import { CartItem, ChatMessage, OrderRecord, UserProfile, WishlistEntry } from '../types';

const DB_NAME = 'vista_ai_store';
const DB_VERSION = 1;

const STORES = {
  cart: 'cart',
  wishlist: 'wishlist',
  messages: 'messages',
  orders: 'orders',
  profile: 'profile',
} as const;

const PREFS_KEY = 'vista_ai_preferences_v1';

export interface LocalPreferences {
  lastCategory: string;
  currency: string;
  soundEffects: boolean;
  recentSearches: string[];
  autoRotateBasket: boolean;
}

export const DEFAULT_PREFERENCES: LocalPreferences = {
  lastCategory: 'All',
  currency: 'USD',
  soundEffects: true,
  recentSearches: [],
  autoRotateBasket: true,
};

export const DEFAULT_PROFILE: UserProfile = {
  id: 'primary',
  name: 'Maya Lin',
  email: 'maya.lin@vista-shop.local',
  memberSince: 'March 2026',
  stylePreference: 'Minimalist Tech',
  preferredCategories: ['Audio', 'Home & Lighting', 'Desk & Carry'],
  budgetCeiling: 450,
  shippingAddress: '418 Harbor View Terrace, Suite 9B',
  city: 'Seattle, WA 98101',
  soundEffects: true,
};

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORES.cart)) {
          db.createObjectStore(STORES.cart, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.wishlist)) {
          db.createObjectStore(STORES.wishlist, { keyPath: 'productId' });
        }
        if (!db.objectStoreNames.contains(STORES.messages)) {
          db.createObjectStore(STORES.messages, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.orders)) {
          db.createObjectStore(STORES.orders, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.profile)) {
          db.createObjectStore(STORES.profile, { keyPath: 'id' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

async function readAll<T>(storeName: string): Promise<T[]> {
  const db = await openDatabase();
  if (!db) {
    try {
      const raw = window.localStorage.getItem(`vista_fb_${storeName}`);
      return raw ? (JSON.parse(raw) as T[]) : [];
    } catch {
      return [];
    }
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

async function replaceAll<T>(storeName: string, items: T[]): Promise<void> {
  const db = await openDatabase();
  if (!db) {
    try {
      window.localStorage.setItem(`vista_fb_${storeName}`, JSON.stringify(items));
    } catch {
      // ignore quota errors
    }
    return;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      items.forEach((item) => {
        store.put(item);
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function putOne<T>(storeName: string, item: T): Promise<void> {
  const db = await openDatabase();
  if (!db) {
    try {
      window.localStorage.setItem(`vista_fb_${storeName}_single`, JSON.stringify(item));
    } catch {
      // ignore
    }
    return;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadInitialCart(): Promise<CartItem[]> {
  const items = await readAll<CartItem>(STORES.cart);
  return items.sort((a, b) => a.addedAt - b.addedAt);
}

export async function saveCart(items: CartItem[]): Promise<void> {
  await replaceAll(STORES.cart, items);
}

export async function loadInitialWishlist(): Promise<WishlistEntry[]> {
  const entries = await readAll<WishlistEntry>(STORES.wishlist);
  return entries.sort((a, b) => b.savedAt - a.savedAt);
}

export async function saveWishlist(entries: WishlistEntry[]): Promise<void> {
  await replaceAll(STORES.wishlist, entries);
}

export async function loadInitialMessages(): Promise<ChatMessage[]> {
  const msgs = await readAll<ChatMessage>(STORES.messages);
  return msgs.sort((a, b) => a.timestamp - b.timestamp);
}

export async function saveMessages(messages: ChatMessage[]): Promise<void> {
  const trimmed = messages.slice(-60);
  await replaceAll(STORES.messages, trimmed);
}

export async function loadOrders(): Promise<OrderRecord[]> {
  const orders = await readAll<OrderRecord>(STORES.orders);
  return orders.sort((a, b) => b.createdAt - a.createdAt);
}

export async function saveOrders(orders: OrderRecord[]): Promise<void> {
  await replaceAll(STORES.orders, orders);
}

export async function loadProfile(): Promise<UserProfile> {
  const profiles = await readAll<UserProfile>(STORES.profile);
  if (profiles.length > 0) return { ...DEFAULT_PROFILE, ...profiles[0] };
  return DEFAULT_PROFILE;
}

export async function saveProfile(profile: UserProfile): Promise<void> {
  await putOne(STORES.profile, profile);
}

export function loadPreferences(): LocalPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...(JSON.parse(raw) as Partial<LocalPreferences>) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: Partial<LocalPreferences>): LocalPreferences {
  const merged = { ...loadPreferences(), ...prefs };
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage errors
  }
  return merged;
}

export async function resetAllLocalData(): Promise<void> {
  await replaceAll(STORES.cart, []);
  await replaceAll(STORES.wishlist, []);
  await replaceAll(STORES.messages, []);
  await replaceAll(STORES.orders, []);
  await putOne(STORES.profile, DEFAULT_PROFILE);
  try {
    window.localStorage.removeItem(PREFS_KEY);
  } catch {
    // ignore
  }
}
