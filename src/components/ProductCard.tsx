import { useState } from 'react';
import { Check, Heart, Plus, Star } from 'lucide-react';
import { Product } from '../types';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onAddToCart: (product: Product, colorName: string, colorHex: string) => void;
  onToggleWishlist: (productId: string) => void;
  onInspect: (product: Product) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  onAddToCart,
  onToggleWishlist,
  onInspect,
}: ProductCardProps) {
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [justAdded, setJustAdded] = useState(false);

  const selectedColor = product.colors[selectedColorIdx] ?? product.colors[0];

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToCart(product, selectedColor.name, selectedColor.hex);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1100);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleWishlist(product.id);
  };

  return (
    <article
      onClick={() => onInspect(product)}
      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-violet-300/15 bg-[#120f2b]/75 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-400/35 hover:shadow-[0_14px_38px_rgba(6,182,212,0.12)]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <ProductVisual product={product} className="h-full w-full" />

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
            isWishlisted
              ? 'border-violet-400/60 bg-violet-600/80 text-white'
              : 'border-white/15 bg-[#090717]/75 text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200'
          }`}
        >
          <Heart className="h-4 w-4" fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>

        {product.badge && (
          <span className="pointer-events-none absolute top-3 left-3 text-xs font-medium tracking-wide text-cyan-200/95 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
            {product.badge}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
          <span className="truncate">
            {product.brand} · {product.category}
          </span>
          <span className="flex shrink-0 items-center gap-1 tabular-nums text-slate-300">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <h3 className="mt-1.5 line-clamp-1 font-display text-base font-semibold text-white">
          {product.name}
        </h3>

        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
          {product.tagline}
        </p>

        {/* Color swatches */}
        <div className="mt-3 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-1.5">
            {product.colors.map((color, idx) => (
              <button
                key={color.name}
                type="button"
                title={color.name}
                aria-label={`Select color ${color.name}`}
                onClick={() => setSelectedColorIdx(idx)}
                className={`h-4 w-4 rounded-full transition-transform ${
                  idx === selectedColorIdx
                    ? 'scale-110 ring-2 ring-cyan-300 ring-offset-2 ring-offset-[#120f2b]'
                    : 'ring-1 ring-white/25 hover:scale-105'
                }`}
                style={{ backgroundColor: color.hex }}
              />
            ))}
          </div>
          <span className="truncate text-[11px] text-slate-400">{selectedColor.name}</span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/8 pt-3.5 mt-4">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="font-mono text-base font-semibold text-white">
              ${product.price.toFixed(0)}
            </span>
            {product.originalPrice && (
              <span className="font-mono text-xs text-slate-500 line-through">
                ${product.originalPrice.toFixed(0)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap transition-all ${
              justAdded
                ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/50'
                : 'bg-gradient-to-r from-cyan-500 to-violet-600 text-white hover:from-cyan-400 hover:to-violet-500'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Added
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                Add to Cart
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
