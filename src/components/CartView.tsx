import { useState } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { CartItem, OrderRecord, Product, UserProfile } from '../types';
import { getComplementaryForList, getProductById } from '../data/catalogue';
import { CartScene3D } from './CartScene3D';
import { ProductVisual } from './ProductVisual';

interface CartViewProps {
  cartItems: CartItem[];
  lastAddedId: string | null;
  profile: UserProfile;
  onUpdateQty: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onClearCart: () => void;
  onAddToCart: (product: Product, colorName: string, colorHex: string) => void;
  onInspectProduct: (product: Product) => void;
  onCompleteOrder: (order: OrderRecord) => void;
  onExplore: () => void;
}

const FREE_SHIPPING_THRESHOLD = 250;

export function CartView({
  cartItems,
  lastAddedId,
  profile,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onAddToCart,
  onInspectProduct,
  onCompleteOrder,
  onExplore,
}: CartViewProps) {
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [shippingName, setShippingName] = useState(profile.name);
  const [shippingAddress, setShippingAddress] = useState(`${profile.shippingAddress}, ${profile.city}`);
  const [paymentMethod, setPaymentMethod] = useState('Card ending 4242');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  const enriched = cartItems
    .map((item) => ({ item, product: getProductById(item.productId) }))
    .filter((entry): entry is { item: CartItem; product: Product } => Boolean(entry.product));

  const subtotal = enriched.reduce((sum, e) => sum + e.product.price * e.item.quantity, 0);
  const discount = appliedPromo === 'VISTA15' ? subtotal * 0.15 : 0;
  const shipping = subtotal === 0 || subtotal - discount >= FREE_SHIPPING_THRESHOLD ? 0 : 14;
  const total = Math.max(0, subtotal - discount + shipping);
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - (subtotal - discount));

  const recommendations = getComplementaryForList(
    cartItems.map((c) => c.productId),
    3
  );

  const applyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (code === 'VISTA15') {
      setAppliedPromo('VISTA15');
      setPromoError(null);
    } else {
      setPromoError('Try promo code VISTA15 for 15% off.');
    }
  };

  const submitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (enriched.length === 0) return;

    const order: OrderRecord = {
      id: `VS-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: Date.now(),
      items: enriched.map(({ item, product }) => ({
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
        selectedColor: item.selectedColor,
      })),
      subtotal,
      discount,
      shipping,
      total,
      promoCode: appliedPromo ?? undefined,
      shippingName: shippingName.trim() || profile.name,
      shippingAddress: shippingAddress.trim() || profile.shippingAddress,
      paymentMethod,
      status: 'Confirmed — Preparing Shipment',
    };

    setConfirmedOrder(order);
    setShowCheckout(false);
    setAppliedPromo(null);
    setPromoInput('');
    onCompleteOrder(order);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Interactive 3D Cart
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Drag to orbit your basket, click any 3D item to inspect it, or manage quantities below.
          </p>
        </div>

        {enriched.length > 0 && (
          <button
            type="button"
            onClick={onClearCart}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-rose-400/40 hover:text-rose-200"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Empty Basket
          </button>
        )}
      </div>

      {/* Confirmation state */}
      {confirmedOrder && (
        <div className="animate-vista-in rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-300" />
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Order #{confirmedOrder.id} Confirmed
                </h2>
                <p className="mt-0.5 text-sm text-emerald-100/80">
                  {confirmedOrder.status}. Receipt saved locally in your Profile order history.
                </p>
                <div className="mt-2 font-mono text-xs text-slate-200 tabular-nums">
                  {confirmedOrder.items.length} line item(s) · Total paid: ${confirmedOrder.total.toFixed(2)}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmedOrder(null)}
              className="rounded-lg border border-emerald-300/30 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/15"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Full 3D Basket Viewport */}
        <div className="xl:col-span-7">
          <CartScene3D
            cartItems={cartItems}
            lastAddedId={lastAddedId}
            heightClass="h-[420px] sm:h-[480px]"
            onSelectProduct={onInspectProduct}
          />
        </div>

        {/* Right: Itemized Cart & Checkout Summary */}
        <div className="flex flex-col rounded-2xl border border-violet-300/18 bg-[#110e29]/82 p-5 xl:col-span-5">
          <div className="flex items-center justify-between border-b border-white/8 pb-3">
            <h2 className="font-display text-base font-semibold text-white">Order Summary</h2>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {enriched.reduce((s, e) => s + e.item.quantity, 0)} items
            </span>
          </div>

          {enriched.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-400">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="mt-3 font-medium text-slate-200">Your 3D basket is empty</p>
              <p className="mt-1 max-w-xs text-xs text-slate-400">
                Add products from the catalog or ask the assistant to place items in your cart.
              </p>
              <button
                type="button"
                onClick={onExplore}
                className="mt-4 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Explore Products
              </button>
            </div>
          ) : (
            <>
              <div className="mt-3 max-h-[250px] space-y-2.5 overflow-y-auto pr-1">
                {enriched.map(({ item, product }) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 rounded-xl border border-white/8 bg-[#171336]/75 p-2.5"
                  >
                    <div
                      onClick={() => onInspectProduct(product)}
                      className="h-14 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg"
                    >
                      <ProductVisual product={product} className="h-full w-full" compact />
                    </div>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onInspectProduct(product)}
                        className="truncate text-left text-xs font-semibold text-white hover:text-cyan-200"
                      >
                        {product.name}
                      </button>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                        <span
                          className="h-2.5 w-2.5 rounded-full ring-1 ring-white/25"
                          style={{ backgroundColor: item.selectedHex }}
                        />
                        <span>{item.selectedColor}</span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <div className="flex items-center rounded-md border border-white/10 bg-[#0a081a]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.id, -1)}
                            aria-label="Decrease quantity"
                            className="flex h-6 w-6 items-center justify-center text-slate-300 hover:text-white"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-6 text-center font-mono text-[11px] text-white tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.id, 1)}
                            aria-label="Increase quantity"
                            className="flex h-6 w-6 items-center justify-center text-slate-300 hover:text-white"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-cyan-300 tabular-nums">
                            ${(product.price * item.quantity).toFixed(0)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.id)}
                            aria-label={`Remove ${product.name}`}
                            className="text-slate-500 transition-colors hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Free shipping meter */}
              <div className="mt-4 rounded-lg border border-white/8 bg-[#0b0920]/75 p-2.5">
                <div className="flex justify-between text-[11px] text-slate-300">
                  <span>
                    {remainingForFreeShipping === 0
                      ? 'Free express shipping unlocked'
                      : `Add $${remainingForFreeShipping.toFixed(0)} for free express shipping`}
                  </span>
                  <span className="font-mono text-cyan-300 tabular-nums">
                    {Math.min(100, Math.round(((subtotal - discount) / FREE_SHIPPING_THRESHOLD) * 100))}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all duration-300"
                    style={{
                      width: `${Math.min(100, ((subtotal - discount) / FREE_SHIPPING_THRESHOLD) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              {/* Promo Code */}
              <form onSubmit={applyPromo} className="mt-3 flex gap-2">
                <div className="flex flex-1 items-center gap-2 rounded-lg border border-white/10 bg-[#0a0819] px-2.5">
                  <Tag className="h-3.5 w-3.5 text-slate-500" />
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Promo code (try VISTA15)"
                    className="w-full bg-transparent py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/40"
                >
                  Apply
                </button>
              </form>
              {promoError && <p className="mt-1 text-[11px] text-amber-300">{promoError}</p>}
              {appliedPromo && (
                <p className="mt-1 text-[11px] text-emerald-300">
                  Code {appliedPromo} applied — 15% discount active
                </p>
              )}

              {/* Totals */}
              <div className="mt-4 space-y-1.5 border-t border-white/8 pt-3 text-xs tabular-nums">
                <div className="flex justify-between text-slate-400">
                  <span>Subtotal</span>
                  <span className="font-mono text-slate-200">${subtotal.toFixed(2)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-300">
                    <span>Discount (VISTA15)</span>
                    <span className="font-mono">−${discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-400">
                  <span>Shipping</span>
                  <span className="font-mono text-slate-200">
                    {shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between border-t border-white/8 pt-2 text-sm font-semibold text-white">
                  <span>Total</span>
                  <span className="font-mono text-cyan-300">${total.toFixed(2)}</span>
                </div>
              </div>

              {!showCheckout ? (
                <button
                  type="button"
                  onClick={() => setShowCheckout(true)}
                  className="mt-4 w-full rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 py-3 text-sm font-semibold text-white transition-all hover:from-cyan-400 hover:to-violet-500"
                >
                  Proceed to Local Checkout
                </button>
              ) : (
                <form onSubmit={submitOrder} className="mt-4 space-y-2.5 border-t border-white/10 pt-3">
                  <input
                    type="text"
                    required
                    value={shippingName}
                    onChange={(e) => setShippingName(e.target.value)}
                    placeholder="Full name"
                    className="w-full rounded-lg border border-white/12 bg-[#0a0819] px-3 py-2 text-xs text-white focus:border-cyan-400/60 focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Shipping address"
                    className="w-full rounded-lg border border-white/12 bg-[#0a0819] px-3 py-2 text-xs text-white focus:border-cyan-400/60 focus:outline-none"
                  />
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full rounded-lg border border-white/12 bg-[#0a0819] px-3 py-2 text-xs text-white focus:border-cyan-400/60 focus:outline-none"
                  >
                    <option value="Card ending 4242">Simulated Card ending 4242</option>
                    <option value="Cash on Delivery">Cash on Delivery</option>
                    <option value="VISTA Local Credit">VISTA Local Credit</option>
                  </select>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCheckout(false)}
                      className="rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-slate-300"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-600 py-2 text-xs font-semibold text-white"
                    >
                      Confirm Order · ${total.toFixed(2)}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>

      {/* Smart complementary picks */}
      <section className="pt-2">
        <h2 className="font-display text-lg font-semibold text-white">Complete Your Setup</h2>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {recommendations.map((product) => (
            <div
              key={product.id}
              onClick={() => onInspectProduct(product)}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-violet-300/15 bg-[#120f2b]/75 p-3 transition-colors hover:border-cyan-400/40"
            >
              <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg">
                <ProductVisual product={product} className="h-full w-full" compact />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-white">{product.name}</div>
                <div className="font-mono text-xs text-cyan-300 tabular-nums">${product.price}</div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddToCart(product, product.colors[0].name, product.colors[0].hex);
                  }}
                  className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-cyan-500/20 px-2 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/35"
                >
                  <Plus className="h-3 w-3" />
                  Quick Add
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
