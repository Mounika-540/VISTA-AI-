import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Compass,
  Heart,
  Home,
  Menu,
  MessageSquare,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  CartItem,
  Category,
  ChatMessage,
  ConversationContext,
  NavSection,
  OrderRecord,
  Product,
  UserProfile,
  WishlistEntry,
} from './types';
import {
  CATEGORIES,
  HERO_SHOWCASE_IMAGE,
  PRODUCTS,
  getComplementaryForList,
  getProductById,
} from './data/catalogue';
import {
  DEFAULT_PROFILE,
  loadInitialCart,
  loadInitialMessages,
  loadInitialWishlist,
  loadOrders,
  loadPreferences,
  loadProfile,
  resetAllLocalData,
  saveCart,
  saveMessages,
  saveOrders,
  savePreferences,
  saveProfile,
  saveWishlist,
} from './services/storage';
import {
  INITIAL_CONTEXT,
  createWelcomeMessage,
  processAssistantInput,
} from './services/assistantEngine';
import { playCartChime } from './utils/sound';
import { VistaLogo } from './components/VistaLogo';
import { ProductCard } from './components/ProductCard';
import { CartScene3D } from './components/CartScene3D';
import { AssistantPanel } from './components/AssistantPanel';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartView } from './components/CartView';
import { ProfileView } from './components/ProfileView';

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'assistant', label: 'AI Shopping Assistant', icon: MessageSquare },
  { id: 'explore', label: 'Explore Products', icon: Compass },
  { id: 'cart', label: '3D Cart', icon: ShoppingBag },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'profile', label: 'Profile', icon: User },
];

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';

export default function App() {
  const [hydrated, setHydrated] = useState(false);
  const [activeNav, setActiveNav] = useState<NavSection>('home');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<WishlistEntry[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [context, setContext] = useState<ConversationContext>(INITIAL_CONTEXT);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category>('All');
  const [maxPrice, setMaxPrice] = useState<number>(1400);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);
  const [lastAddedCartId, setLastAddedCartId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  // Hydrate all stores from IndexedDB + localStorage
  useEffect(() => {
    let active = true;
    (async () => {
      const [c, w, m, o, p] = await Promise.all([
        loadInitialCart(),
        loadInitialWishlist(),
        loadInitialMessages(),
        loadOrders(),
        loadProfile(),
      ]);
      const prefs = loadPreferences();

      if (!active) return;

      // Seed one hero item in the basket on brand-new visits so the 3D scene immediately showcases product geometry
      const hasVisited = window.localStorage.getItem('vista_ai_initialized');
      let initialCart = c;
      if (!hasVisited && c.length === 0) {
        const seedProduct = getProductById('aurora-x1');
        if (seedProduct) {
          initialCart = [
            {
              id: `seed_${seedProduct.id}`,
              productId: seedProduct.id,
              quantity: 1,
              selectedColor: seedProduct.colors[0].name,
              selectedHex: seedProduct.colors[0].hex,
              addedAt: Date.now(),
            },
          ];
          await saveCart(initialCart);
        }
        window.localStorage.setItem('vista_ai_initialized', '1');
      }

      setCartItems(initialCart);
      setWishlist(w);
      setOrders(o);
      setProfile(p);
      setMessages(m.length > 0 ? m : [createWelcomeMessage(p)]);
      if (CATEGORIES.includes(prefs.lastCategory as Category)) {
        setSelectedCategory(prefs.lastCategory as Category);
      }
      setHydrated(true);
    })();

    return () => {
      active = false;
    };
  }, []);

  // Persist updates to IndexedDB
  useEffect(() => {
    if (!hydrated) return;
    saveCart(cartItems);
  }, [cartItems, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveWishlist(wishlist);
  }, [wishlist, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveMessages(messages);
  }, [messages, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveOrders(orders);
  }, [orders, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveProfile(profile);
  }, [profile, hydrated]);

  const wishlistIds = useMemo(() => wishlist.map((w) => w.productId), [wishlist]);

  const totalCartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const totalCartPrice = useMemo(
    () =>
      cartItems.reduce((sum, item) => {
        const p = getProductById(item.productId);
        return sum + (p ? p.price * item.quantity : 0);
      }, 0),
    [cartItems]
  );

  const handleAddToCart = useCallback(
    (product: Product, colorName: string, colorHex: string, quantity = 1) => {
      const id = `${product.id}_${colorName.toLowerCase().replace(/\s+/g, '-')}`;
      setCartItems((prev) => {
        const existing = prev.find((i) => i.id === id);
        if (existing) {
          return prev.map((i) =>
            i.id === id
              ? { ...i, quantity: Math.min(product.stock, i.quantity + quantity) }
              : i
          );
        }
        return [
          ...prev,
          {
            id,
            productId: product.id,
            quantity: Math.min(product.stock, quantity),
            selectedColor: colorName,
            selectedHex: colorHex,
            addedAt: Date.now(),
          },
        ];
      });
      setLastAddedCartId(id);
      window.setTimeout(() => setLastAddedCartId((curr) => (curr === id ? null : curr)), 1600);
      playCartChime('add', profile.soundEffects);
      showToast(`Added ${quantity} × ${product.name} to 3D Cart`);
    },
    [profile.soundEffects, showToast]
  );

  const handleUpdateQty = useCallback(
    (cartItemId: string, delta: number) => {
      setCartItems((prev) =>
        prev
          .map((item) => {
            if (item.id !== cartItemId) return item;
            const p = getProductById(item.productId);
            const max = p?.stock ?? 20;
            return { ...item, quantity: Math.min(max, item.quantity + delta) };
          })
          .filter((item) => item.quantity > 0)
      );
      if (delta < 0) playCartChime('remove', profile.soundEffects);
    },
    [profile.soundEffects]
  );

  const handleRemoveCartItem = useCallback(
    (cartItemId: string) => {
      setCartItems((prev) => prev.filter((item) => item.id !== cartItemId));
      playCartChime('remove', profile.soundEffects);
      showToast('Item removed from 3D Cart');
    },
    [profile.soundEffects, showToast]
  );

  const handleClearCart = useCallback(() => {
    setCartItems([]);
    playCartChime('remove', profile.soundEffects);
    showToast('3D Cart cleared');
  }, [profile.soundEffects, showToast]);

  const handleToggleWishlist = useCallback(
    (productId: string) => {
      const product = getProductById(productId);
      setWishlist((prev) => {
        const exists = prev.some((w) => w.productId === productId);
        if (exists) {
          if (product) showToast(`Removed ${product.name} from Wishlist`);
          return prev.filter((w) => w.productId !== productId);
        }
        if (product) showToast(`Saved ${product.name} to Wishlist`);
        return [{ productId, savedAt: Date.now() }, ...prev];
      });
    },
    [showToast]
  );

  const handleCategoryChange = useCallback((cat: Category) => {
    setSelectedCategory(cat);
    savePreferences({ lastCategory: cat });
  }, []);

  const handleSendMessage = useCallback(
    (prompt: string) => {
      const userMsg: ChatMessage = {
        id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        role: 'user',
        text: prompt,
        timestamp: Date.now(),
      };

      const result = processAssistantInput(prompt, context, cartItems, wishlistIds, profile);
      setContext(result.nextContext);
      setMessages((prev) => [...prev, userMsg, result.message]);

      if (result.command) {
        switch (result.command.type) {
          case 'add_to_cart': {
            const { product, quantity, colorName } = result.command;
            const color =
              product.colors.find((c) => c.name === colorName) ?? product.colors[0];
            handleAddToCart(product, color.name, color.hex, quantity);
            break;
          }
          case 'remove_from_cart': {
            const targetId = result.command.product.id;
            setCartItems((prev) => prev.filter((item) => item.productId !== targetId));
            playCartChime('remove', profile.soundEffects);
            showToast(`Removed ${result.command.product.name}`);
            break;
          }
          case 'clear_cart': {
            handleClearCart();
            break;
          }
          case 'add_wishlist': {
            const pid = result.command.product.id;
            setWishlist((prev) =>
              prev.some((w) => w.productId === pid)
                ? prev
                : [{ productId: pid, savedAt: Date.now() }, ...prev]
            );
            showToast(`Saved ${result.command.product.name} to Wishlist`);
            break;
          }
          case 'navigate': {
            setActiveNav(result.command.section);
            break;
          }
          case 'open_product': {
            setInspectedProduct(result.command.product);
            break;
          }
        }
      }
    },
    [cartItems, context, handleAddToCart, handleClearCart, profile, showToast, wishlistIds]
  );

  const handleClearChat = useCallback(() => {
    setContext(INITIAL_CONTEXT);
    setMessages([createWelcomeMessage(profile)]);
    showToast('Conversation reset');
  }, [profile, showToast]);

  const handleCompleteOrder = useCallback(
    (order: OrderRecord) => {
      setOrders((prev) => [order, ...prev]);
      setCartItems([]);
      playCartChime('checkout', profile.soundEffects);
      showToast(`Order #${order.id} confirmed`);
    },
    [profile.soundEffects, showToast]
  );

  const handleSaveProfile = useCallback(
    (next: UserProfile) => {
      setProfile(next);
      savePreferences({ soundEffects: next.soundEffects });
      showToast('Profile preferences saved');
    },
    [showToast]
  );

  const handleExportData = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile,
      cartItems,
      wishlist,
      orders,
      conversationTurns: messages.length,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vista-ai-data.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported local shopping data JSON');
  }, [cartItems, messages.length, orders, profile, showToast, wishlist]);

  const handleResetAll = useCallback(async () => {
    await resetAllLocalData();
    setCartItems([]);
    setWishlist([]);
    setOrders([]);
    setProfile(DEFAULT_PROFILE);
    setContext(INITIAL_CONTEXT);
    setMessages([createWelcomeMessage(DEFAULT_PROFILE)]);
    setSelectedCategory('All');
    setSearchQuery('');
    setMaxPrice(1400);
    window.localStorage.setItem('vista_ai_initialized', '1');
    showToast('Local data reset');
  }, [showToast]);

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setActiveNav('explore');
  };

  const askAssistantFromSearch = () => {
    const q = searchQuery.trim();
    if (!q) {
      setActiveNav('assistant');
      return;
    }
    setActiveNav('assistant');
    handleSendMessage(q);
    setSearchQuery('');
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PRODUCTS.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (p.price > maxPrice) return false;
      if (q) {
        const hay = `${p.name} ${p.brand} ${p.category} ${p.tagline} ${p.tags.join(' ')}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'rating') return b.rating - a.rating;
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || b.rating - a.rating;
    });
  }, [maxPrice, searchQuery, selectedCategory, sortBy]);

  const featuredProducts = useMemo(() => {
    const base =
      selectedCategory === 'All'
        ? PRODUCTS.filter((p) => p.featured)
        : PRODUCTS.filter((p) => p.category === selectedCategory);
    return base.slice(0, 6);
  }, [selectedCategory]);

  const wishlistProducts = useMemo(
    () =>
      wishlist
        .map((w) => getProductById(w.productId))
        .filter((p): p is Product => Boolean(p)),
    [wishlist]
  );

  const wishlistRecommendations = useMemo(
    () => getComplementaryForList(wishlistIds, 3),
    [wishlistIds]
  );

  const navigate = (section: NavSection) => {
    setActiveNav(section);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="px-5 pt-6 pb-5">
        <button type="button" onClick={() => navigate('home')} className="text-left">
          <VistaLogo />
          <p className="mt-1.5 text-xs text-slate-400">Shop Smarter. See Everything.</p>
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all ${
                active
                  ? 'bg-gradient-to-r from-cyan-500/20 to-violet-500/25 text-white ring-1 ring-cyan-400/35'
                  : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-cyan-300' : ''}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'cart' && totalCartCount > 0 && (
                <span className="font-mono text-xs font-semibold text-cyan-300 tabular-nums">
                  {totalCartCount}
                </span>
              )}
              {item.id === 'wishlist' && wishlist.length > 0 && (
                <span className="font-mono text-xs text-violet-300 tabular-nums">
                  {wishlist.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Live basket summary card at sidebar bottom */}
      <div className="p-3">
        <button
          type="button"
          onClick={() => navigate('cart')}
          className="w-full rounded-2xl border border-violet-300/18 bg-[#13102d]/85 p-3.5 text-left transition-colors hover:border-cyan-400/40"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Active 3D Basket</span>
            <ShoppingBag className="h-3.5 w-3.5 text-cyan-300" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between tabular-nums">
            <span className="font-mono text-base font-semibold text-white">
              ${totalCartPrice.toFixed(2)}
            </span>
            <span className="text-[11px] text-slate-400">
              {totalCartCount} {totalCartCount === 1 ? 'item' : 'items'}
            </span>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <div className="vista-canvas-bg min-h-screen text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-white/8 bg-[#0b081e]/92 lg:block">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="h-full w-72 border-r border-white/10 bg-[#0c0922]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close menu"
              className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#090717] text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="lg:pl-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-white/8 bg-[#090717]/88 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex flex-1 items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/12 text-slate-300 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <form
              onSubmit={handleGlobalSearchSubmit}
              className="flex w-full max-w-xl items-center gap-2 rounded-xl border border-violet-300/18 bg-[#120f2b]/90 px-3 py-1.5 focus-within:border-cyan-400/55"
            >
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products or type a shopping command..."
                className="w-full min-w-0 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="text-slate-500 hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={askAssistantFromSearch}
                className="hidden shrink-0 items-center gap-1 rounded-lg bg-cyan-500/18 px-2.5 py-1 text-xs font-medium text-cyan-200 whitespace-nowrap transition-colors hover:bg-cyan-500/30 sm:inline-flex"
              >
                <Sparkles className="h-3 w-3" />
                Ask AI
              </button>
            </form>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('wishlist')}
              aria-label="Wishlist"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 bg-[#120f2b]/80 text-slate-300 transition-colors hover:border-violet-400/45 hover:text-white"
            >
              <Heart className="h-4 w-4" />
              {wishlist.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-violet-500 px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                  {wishlist.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('cart')}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-cyan-400/30 bg-[#120f2b]/90 px-3 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-cyan-500/15"
            >
              <ShoppingBag className="h-4 w-4 text-cyan-300" />
              <span className="font-mono tabular-nums">{totalCartCount}</span>
              <span className="hidden text-slate-500 sm:inline">·</span>
              <span className="hidden font-mono text-cyan-300 tabular-nums sm:inline">
                ${totalCartPrice.toFixed(0)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('profile')}
              aria-label="User profile"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 font-display text-xs font-bold text-white"
            >
              {profile.name
                .split(' ')
                .map((s) => s[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </button>
          </div>
        </header>

        {/* Active Page Viewport */}
        <main className="mx-auto max-w-[1380px] px-4 py-6 sm:px-6 lg:px-8">
          {/* ---------------- HOME VIEW ---------------- */}
          {activeNav === 'home' && (
            <div className="space-y-8">
              {/* Hero Showroom Banner */}
              <section className="relative overflow-hidden rounded-3xl border border-violet-300/20">
                <div className="aspect-[16/7] min-h-[260px] w-full sm:min-h-[310px]">
                  <img
                    src={HERO_SHOWCASE_IMAGE}
                    alt="VISTA AI Futuristic Showroom"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#090717]/95 via-[#0b0820]/75 to-transparent" />
                </div>

                <div className="absolute inset-0 flex flex-col justify-center px-6 py-8 sm:px-10 md:max-w-2xl">
                  <p className="text-xs font-medium tracking-wide text-cyan-300">
                    VISTA AI · Interactive Visual Commerce
                  </p>
                  <h1 className="mt-2 font-display text-3xl font-bold leading-tight text-white sm:text-5xl">
                    Shop Smarter. See Everything.
                  </h1>
                  <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base">
                    Discover curated gear through natural-language commands, compare specs inline, and watch selected items drop into your interactive 3D shopping basket.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigate('assistant')}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-all hover:from-cyan-400 hover:to-violet-500"
                    >
                      Open Shopping Assistant
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('explore')}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-[#090717]/70 px-5 py-2.5 text-sm font-medium text-slate-100 whitespace-nowrap transition-colors hover:border-cyan-400/45"
                    >
                      Explore Catalogue
                    </button>
                  </div>
                </div>
              </section>

              {/* Interactive Split: Live Quick Assistant + Live 3D Shopping Basket */}
              <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="xl:col-span-7">
                  <AssistantPanel
                    messages={messages}
                    wishlistIds={wishlistIds}
                    onSend={handleSendMessage}
                    onAddToCart={handleAddToCart}
                    onToggleWishlist={handleToggleWishlist}
                    onInspectProduct={setInspectedProduct}
                    onClearChat={handleClearChat}
                    compact
                  />
                </div>
                <div className="xl:col-span-5">
                  <CartScene3D
                    cartItems={cartItems}
                    lastAddedId={lastAddedCartId}
                    heightClass="h-[430px]"
                    compact
                    onSelectProduct={setInspectedProduct}
                    onOpenCart={() => navigate('cart')}
                  />
                </div>
              </section>

              {/* Category Selection + Featured Discovery Grid */}
              <section className="space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                      Featured Discovery
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                      Curated audio, wearables, footwear, lighting, and carry essentials.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('explore')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
                  >
                    View all {PRODUCTS.length} products
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Category Filter Bar */}
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleCategoryChange(cat)}
                      className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                        selectedCategory === cat
                          ? 'bg-gradient-to-r from-cyan-500/25 to-violet-500/30 text-white ring-1 ring-cyan-400/45'
                          : 'border border-white/10 bg-[#120f2b]/65 text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {featuredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      isWishlisted={wishlistIds.includes(product.id)}
                      onAddToCart={handleAddToCart}
                      onToggleWishlist={handleToggleWishlist}
                      onInspect={setInspectedProduct}
                    />
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ---------------- AI ASSISTANT VIEW ---------------- */}
          {activeNav === 'assistant' && (
            <div className="space-y-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  AI Shopping Assistant
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Powered by local intent detection, contextual memory, and smart product matching—no API keys needed.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="xl:col-span-7">
                  <AssistantPanel
                    messages={messages}
                    wishlistIds={wishlistIds}
                    onSend={handleSendMessage}
                    onAddToCart={handleAddToCart}
                    onToggleWishlist={handleToggleWishlist}
                    onInspectProduct={setInspectedProduct}
                    onClearChat={handleClearChat}
                  />
                </div>
                <div className="space-y-4 xl:col-span-5">
                  <CartScene3D
                    cartItems={cartItems}
                    lastAddedId={lastAddedCartId}
                    heightClass="h-[390px] xl:h-[430px]"
                    onSelectProduct={setInspectedProduct}
                    onOpenCart={() => navigate('cart')}
                  />
                  <div className="rounded-2xl border border-violet-300/15 bg-[#120f2b]/75 p-4">
                    <h3 className="font-display text-sm font-semibold text-white">
                      Example Natural Commands
                    </h3>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {[
                        'Show wireless audio under $250',
                        'Add the first one to my cart',
                        'Recommend a minimalist desk setup',
                        'Compare headphones and earbuds',
                        'Save Pulse S4 to wishlist',
                        'What pairs well with my cart?',
                      ].map((cmd) => (
                        <button
                          key={cmd}
                          type="button"
                          onClick={() => handleSendMessage(cmd)}
                          className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-cyan-200"
                        >
                          {cmd}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ---------------- EXPLORE VIEW ---------------- */}
          {activeNav === 'explore' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                    Explore Products
                  </h1>
                  <p className="mt-1 text-sm text-slate-400">
                    Showing {filteredProducts.length} of {PRODUCTS.length} curated items.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 rounded-xl border border-white/12 bg-[#120f2b]/80 px-3 py-1.5">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-cyan-300" />
                    <span className="text-xs text-slate-400 whitespace-nowrap">Max ${maxPrice}</span>
                    <input
                      type="range"
                      min={60}
                      max={1400}
                      step={20}
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(Number(e.target.value))}
                      className="w-24 accent-cyan-400"
                    />
                  </div>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    aria-label="Sort products"
                    className="rounded-xl border border-white/12 bg-[#120f2b]/90 px-3 py-2 text-xs text-slate-200 focus:border-cyan-400/60 focus:outline-none"
                  >
                    <option value="featured">Sort: Featured</option>
                    <option value="rating">Sort: Highest Rated</option>
                    <option value="price-asc">Sort: Price Low → High</option>
                    <option value="price-desc">Sort: Price High → Low</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryChange(cat)}
                    className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                      selectedCategory === cat
                        ? 'bg-gradient-to-r from-cyan-500/25 to-violet-500/30 text-white ring-1 ring-cyan-400/45'
                        : 'border border-white/10 bg-[#120f2b]/65 text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {filteredProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#110e29]/70 py-16 text-center">
                  <p className="font-display text-lg font-semibold text-white">
                    No matching products found
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    Try widening your price ceiling or switching categories.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      handleCategoryChange('All');
                      setMaxPrice(1400);
                    }}
                    className="mt-4 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      isWishlisted={wishlistIds.includes(product.id)}
                      onAddToCart={handleAddToCart}
                      onToggleWishlist={handleToggleWishlist}
                      onInspect={setInspectedProduct}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ---------------- 3D CART VIEW ---------------- */}
          {activeNav === 'cart' && (
            <CartView
              cartItems={cartItems}
              lastAddedId={lastAddedCartId}
              profile={profile}
              onUpdateQty={handleUpdateQty}
              onRemoveItem={handleRemoveCartItem}
              onClearCart={handleClearCart}
              onAddToCart={handleAddToCart}
              onInspectProduct={setInspectedProduct}
              onCompleteOrder={handleCompleteOrder}
              onExplore={() => navigate('explore')}
            />
          )}

          {/* ---------------- WISHLIST VIEW ---------------- */}
          {activeNav === 'wishlist' && (
            <div className="space-y-8">
              <div>
                <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">Wishlist</h1>
                <p className="mt-1 text-sm text-slate-400">
                  Saved pieces persisted locally in your browser&apos;s IndexedDB.
                </p>
              </div>

              {wishlistProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#110e29]/75 py-16 text-center">
                  <Heart className="h-9 w-9 text-violet-300/70" />
                  <h2 className="mt-3 font-display text-lg font-semibold text-white">
                    Your wishlist is empty
                  </h2>
                  <p className="mt-1 max-w-sm text-sm text-slate-400">
                    Tap the heart icon on any product or ask the assistant to save items for later.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('explore')}
                    className="mt-4 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Explore Products
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {wishlistProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      isWishlisted
                      onAddToCart={handleAddToCart}
                      onToggleWishlist={handleToggleWishlist}
                      onInspect={setInspectedProduct}
                    />
                  ))}
                </div>
              )}

              <section>
                <h2 className="font-display text-lg font-semibold text-white">
                  Recommended For You
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {wishlistRecommendations.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      isWishlisted={wishlistIds.includes(product.id)}
                      onAddToCart={handleAddToCart}
                      onToggleWishlist={handleToggleWishlist}
                      onInspect={setInspectedProduct}
                    />
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ---------------- PROFILE VIEW ---------------- */}
          {activeNav === 'profile' && (
            <ProfileView
              profile={profile}
              orders={orders}
              cartCount={totalCartCount}
              wishlistCount={wishlist.length}
              onSaveProfile={handleSaveProfile}
              onExportData={handleExportData}
              onResetAll={handleResetAll}
            />
          )}
        </main>
      </div>

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={inspectedProduct}
        isWishlisted={inspectedProduct ? wishlistIds.includes(inspectedProduct.id) : false}
        onClose={() => setInspectedProduct(null)}
        onAddToCart={handleAddToCart}
        onToggleWishlist={handleToggleWishlist}
        onSelectProduct={setInspectedProduct}
      />

      {/* Ephemeral Action Toast */}
      {toast && (
        <div className="animate-vista-in pointer-events-none fixed right-5 bottom-5 z-50 rounded-xl border border-cyan-400/35 bg-[#0e0b24]/95 px-4 py-2.5 text-xs font-medium text-cyan-100 shadow-[0_12px_32px_rgba(0,0,0,0.65)]">
          {toast}
        </div>
      )}
    </div>
  );
}
