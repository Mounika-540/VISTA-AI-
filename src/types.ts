export type Category =
  | 'All'
  | 'Audio'
  | 'Wearables'
  | 'Footwear'
  | 'Home & Lighting'
  | 'Photography'
  | 'Desk & Carry';

export type NavSection =
  | 'home'
  | 'assistant'
  | 'explore'
  | 'cart'
  | 'wishlist'
  | 'profile';

export type ModelKind =
  | 'headphones'
  | 'smartwatch'
  | 'sneaker'
  | 'lamp'
  | 'camera'
  | 'speaker'
  | 'earbuds'
  | 'keyboard'
  | 'backpack'
  | 'mouse'
  | 'glasses'
  | 'mug'
  | 'stand'
  | 'wallet';

export interface ProductColorOption {
  name: string;
  hex: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: Exclude<Category, 'All'>;
  price: number;
  originalPrice?: number;
  rating: number;
  reviews: number;
  stock: number;
  tagline: string;
  description: string;
  image?: string;
  svgArtwork?: ModelKind;
  accentHex: string;
  modelKind: ModelKind;
  colors: ProductColorOption[];
  tags: string[];
  complementaryIds: string[];
  specs: ProductSpec[];
  featured?: boolean;
  badge?: string;
}

export interface CartItem {
  id: string;
  productId: string;
  quantity: number;
  selectedColor: string;
  selectedHex: string;
  addedAt: number;
}

export interface WishlistEntry {
  productId: string;
  savedAt: number;
}

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  selectedColor: string;
}

export interface OrderRecord {
  id: string;
  createdAt: number;
  items: OrderItemSnapshot[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  promoCode?: string;
  shippingName: string;
  shippingAddress: string;
  paymentMethod: string;
  status: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  memberSince: string;
  stylePreference: 'Minimalist Tech' | 'Urban Performance' | 'Studio Creative' | 'Ambient Living';
  preferredCategories: Exclude<Category, 'All'>[];
  budgetCeiling: number;
  shippingAddress: string;
  city: string;
  soundEffects: boolean;
}

export type BasketFinish = 'obsidian' | 'titanium' | 'violet';
export type BasketCameraPreset = 'perspective' | 'top' | 'detail';

export interface AssistantAction {
  label: string;
  prompt: string;
}

export interface ComparisonPair {
  products: Product[];
  summary: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  intent?: string;
  products?: Product[];
  comparison?: ComparisonPair;
  actions?: AssistantAction[];
  cartFeedback?: {
    type: 'added' | 'removed' | 'updated' | 'cleared' | 'wishlist';
    label: string;
  };
}

export interface ConversationContext {
  lastShownProductIds: string[];
  lastCategory: Exclude<Category, 'All'> | null;
  lastMaxPrice: number | null;
  lastMinPrice: number | null;
  lastColor: string | null;
  lastSelectedProductId: string | null;
  turnCount: number;
}
