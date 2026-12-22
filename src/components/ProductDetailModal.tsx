import { useEffect, useState } from 'react';
import { Check, Heart, Plus, Star, X } from 'lucide-react';
import { Product } from '../types';
import { getComplementaryProducts } from '../data/catalogue';
import { ProductVisual } from './ProductVisual';

interface ProductDetailModalProps {
  product: Product | null;
  isWishlisted: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, colorName: string, colorHex: string, quantity?: number) => void;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
}

export function ProductDetailModal({
  product,
  isWishlisted,
  onClose,
  onAddToCart,
  onToggleWishlist,
  onSelectProduct,
}: ProductDetailModalProps) {
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedFlash, setAddedFlash] = useState(false);

  useEffect(() => {
    setSelectedColorIdx(0);
    setQuantity(1);
    setAddedFlash(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const selectedColor = product.colors[selectedColorIdx] ?? product.colors[0];
  const complementary = getComplementaryProducts(product, 3);

  const handleAdd = () => {
    onAddToCart(product, selectedColor.name, selectedColor.hex, quantity);
    setAddedFlash(true);
    window.setTimeout(() => setAddedFlash(false), 1200);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-vista-in relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-violet-300/25 bg-[#100d27] shadow-[0_24px_80px_rgba(0,0,0,0.75)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#090717]/80 text-slate-300 transition-colors hover:border-cyan-400/50 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="overflow-y-auto p-5 sm:p-7">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="overflow-hidden rounded-xl border border-white/10 aspect-[4/3] md:aspect-auto md:min-h-[320px]">
              <ProductVisual product={product} className="h-full w-full" />
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>{product.brand}</span>
                <span aria-hidden="true">·</span>
                <span>{product.category}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 tabular-nums text-slate-200">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {product.rating.toFixed(1)} ({product.reviews})
                </span>
              </div>

              <h2 className="mt-2 font-display text-2xl font-bold text-white">
                {product.name}
              </h2>

              <div className="mt-2.5 flex items-baseline gap-2.5 tabular-nums">
                <span className="font-mono text-2xl font-semibold text-cyan-300">
                  ${product.price.toFixed(2)}
                </span>
                {product.originalPrice && (
                  <span className="font-mono text-sm text-slate-500 line-through">
                    ${product.originalPrice.toFixed(2)}
                  </span>
                )}
                <span className="ml-auto text-xs text-emerald-300">
                  In stock ({product.stock})
                </span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                {product.description}
              </p>

              {/* Finish selector */}
              <div className="mt-5">
                <div className="text-xs text-slate-400">
                  Finish: <span className="font-medium text-white">{selectedColor.name}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.colors.map((color, idx) => (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => setSelectedColorIdx(idx)}
                      className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                        idx === selectedColorIdx
                          ? 'border-cyan-400/60 bg-cyan-500/15 text-white'
                          : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full ring-1 ring-white/25"
                        style={{ backgroundColor: color.hex }}
                      />
                      {color.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quantity + Buy Actions */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <div className="flex items-center rounded-lg border border-white/15 bg-[#0a0819]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="h-10 w-9 text-base text-slate-300 hover:text-white"
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span className="w-8 text-center font-mono text-sm text-white tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    className="h-10 w-9 text-base text-slate-300 hover:text-white"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAdd}
                  className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold whitespace-nowrap transition-all ${
                    addedFlash
                      ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/60'
                      : 'bg-gradient-to-r from-cyan-500 to-violet-600 text-white hover:from-cyan-400 hover:to-violet-500'
                  }`}
                >
                  {addedFlash ? (
                    <>
                      <Check className="h-4 w-4" />
                      Added to 3D Cart
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      Add to 3D Cart · ${(product.price * quantity).toFixed(0)}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  aria-label="Toggle wishlist"
                  className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${
                    isWishlisted
                      ? 'border-violet-400/60 bg-violet-600/30 text-white'
                      : 'border-white/15 bg-white/[0.03] text-slate-300 hover:border-cyan-400/40 hover:text-white'
                  }`}
                >
                  <Heart className="h-4 w-4" fill={isWishlisted ? 'currentColor' : 'none'} />
                </button>
              </div>

              {/* Specifications */}
              <div className="mt-6 border-t border-white/10 pt-4">
                <h3 className="text-xs font-semibold text-slate-300">Specifications</h3>
                <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  {product.specs.map((spec) => (
                    <div key={spec.label} className="border-b border-white/6 pb-1.5">
                      <dt className="text-slate-500">{spec.label}</dt>
                      <dd className="mt-0.5 font-medium text-slate-200">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>

          {/* Complementary recommendations */}
          {complementary.length > 0 && (
            <div className="mt-7 border-t border-white/10 pt-5">
              <h3 className="font-display text-sm font-semibold text-white">Pairs Well With</h3>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {complementary.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => onSelectProduct(rec)}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#151133]/75 p-2 text-left transition-colors hover:border-cyan-400/40"
                  >
                    <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg">
                      <ProductVisual product={rec} className="h-full w-full" compact />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-white">{rec.name}</div>
                      <div className="mt-0.5 font-mono text-xs text-cyan-300 tabular-nums">
                        ${rec.price}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
