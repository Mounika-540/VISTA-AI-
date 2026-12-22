import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Heart,
  Plus,
  Send,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ChatMessage, Product } from '../types';
import { STARTER_PROMPTS } from '../services/assistantEngine';
import { ProductVisual } from './ProductVisual';

interface AssistantPanelProps {
  messages: ChatMessage[];
  wishlistIds: string[];
  onSend: (prompt: string) => void;
  onAddToCart: (product: Product, colorName: string, colorHex: string) => void;
  onToggleWishlist: (productId: string) => void;
  onInspectProduct: (product: Product) => void;
  onClearChat: () => void;
  compact?: boolean;
}

export function AssistantPanel({
  messages,
  wishlistIds,
  onSend,
  onAddToCart,
  onToggleWishlist,
  onInspectProduct,
  onClearChat,
  compact = false,
}: AssistantPanelProps) {
  const [input, setInput] = useState('');
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setInput('');
  };

  const quickAdd = (product: Product) => {
    const color = product.colors[0];
    onAddToCart(product, color.name, color.hex);
    setAddedIds((prev) => ({ ...prev, [product.id]: true }));
    window.setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [product.id]: false }));
    }, 1000);
  };

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-2xl border border-violet-300/18 bg-[#100d26]/82 ${
        compact ? 'h-[430px]' : 'h-[calc(100vh-11.5rem)] min-h-[540px]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-white/8 px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500/25 to-violet-500/30 text-cyan-300 ring-1 ring-cyan-400/30">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate font-display text-sm font-semibold text-white">
              Shopping Assistant
            </h3>
            <p className="truncate text-[11px] text-slate-400">
              Natural-language search, comparisons & cart control
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClearChat}
          title="Clear conversation"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] font-medium text-slate-400 transition-colors hover:border-white/20 hover:text-slate-200"
        >
          <Trash2 className="h-3 w-3" />
          <span className="hidden sm:inline">Reset</span>
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`animate-vista-in flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed sm:max-w-[85%] ${
                  isUser
                    ? 'bg-gradient-to-r from-cyan-600/90 to-violet-600/90 text-white'
                    : 'border border-white/10 bg-[#171336]/90 text-slate-100'
                }`}
              >
                <p>{msg.text}</p>

                {msg.cartFeedback && (
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-cyan-500/15 px-2.5 py-1 text-xs font-medium text-cyan-200 ring-1 ring-cyan-400/30">
                    <ShoppingBag className="h-3.5 w-3.5" />
                    {msg.cartFeedback.label}
                  </div>
                )}
              </div>

              {/* Inline product recommendation grid */}
              {msg.products && msg.products.length > 0 && (
                <div
                  className={`mt-2.5 grid w-full gap-2.5 ${
                    msg.products.length === 1
                      ? 'max-w-xs grid-cols-1'
                      : 'grid-cols-1 sm:grid-cols-2'
                  }`}
                >
                  {msg.products.map((product) => {
                    const isSaved = wishlistIds.includes(product.id);
                    const wasAdded = Boolean(addedIds[product.id]);
                    return (
                      <div
                        key={product.id}
                        onClick={() => onInspectProduct(product)}
                        className="group flex cursor-pointer items-center gap-3 rounded-xl border border-violet-300/15 bg-[#151131]/90 p-2 transition-colors hover:border-cyan-400/40"
                      >
                        <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg">
                          <ProductVisual product={product} className="h-full w-full" compact />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold text-white">
                            {product.name}
                          </div>
                          <div className="truncate text-[11px] text-slate-400">
                            {product.category} · <span className="font-mono text-cyan-300 tabular-nums">${product.price}</span>
                          </div>
                          <div
                            className="mt-1.5 flex items-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => quickAdd(product)}
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                                wasAdded
                                  ? 'bg-emerald-500/20 text-emerald-200'
                                  : 'bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/35'
                              }`}
                            >
                              {wasAdded ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                              {wasAdded ? 'Added' : 'Add'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleWishlist(product.id)}
                              aria-label="Toggle wishlist"
                              className={`flex h-6 w-6 items-center justify-center rounded-md border transition-colors ${
                                isSaved
                                  ? 'border-violet-400/50 bg-violet-500/30 text-white'
                                  : 'border-white/10 text-slate-400 hover:text-white'
                              }`}
                            >
                              <Heart className="h-3 w-3" fill={isSaved ? 'currentColor' : 'none'} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Inline side-by-side comparison */}
              {msg.comparison && msg.comparison.products.length >= 2 && (
                <div className="mt-2.5 w-full overflow-hidden rounded-xl border border-cyan-400/25 bg-[#14102f]/95">
                  <div className="grid grid-cols-2 divide-x divide-white/10">
                    {msg.comparison.products.slice(0, 2).map((p) => (
                      <div key={p.id} className="p-3">
                        <div
                          onClick={() => onInspectProduct(p)}
                          className="cursor-pointer overflow-hidden rounded-lg aspect-[4/3]"
                        >
                          <ProductVisual product={p} className="h-full w-full" compact />
                        </div>
                        <div className="mt-2 truncate text-xs font-semibold text-white">{p.name}</div>
                        <div className="mt-0.5 font-mono text-xs text-cyan-300 tabular-nums">
                          ${p.price} · {p.rating.toFixed(1)}★
                        </div>
                        <div className="mt-2 space-y-1 border-t border-white/8 pt-2 text-[11px] text-slate-400">
                          {p.specs.slice(0, 2).map((spec) => (
                            <div key={spec.label} className="flex justify-between gap-2">
                              <span className="truncate">{spec.label}</span>
                              <span className="truncate font-medium text-slate-200">{spec.value}</span>
                            </div>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => quickAdd(p)}
                          className="mt-2.5 w-full rounded-lg bg-gradient-to-r from-cyan-500/80 to-violet-600/80 py-1.5 text-[11px] font-semibold text-white transition-opacity hover:opacity-95"
                        >
                          Add to 3D Cart
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick follow-up chips */}
              {msg.actions && msg.actions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {msg.actions.map((action) => (
                    <button
                      key={action.label}
                      type="button"
                      onClick={() => onSend(action.prompt)}
                      className="inline-flex items-center gap-1 rounded-lg border border-violet-300/20 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:border-cyan-400/45 hover:bg-cyan-500/10 hover:text-cyan-200"
                    >
                      {action.label}
                      <ArrowRight className="h-3 w-3 opacity-70" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Starter prompt strip */}
      {!compact && (
        <div className="flex gap-1.5 overflow-x-auto border-t border-white/6 px-4 py-2">
          {STARTER_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onSend(prompt)}
              className="shrink-0 rounded-lg border border-white/10 bg-[#18143a]/80 px-2.5 py-1 text-[11px] text-slate-300 whitespace-nowrap transition-colors hover:border-cyan-400/40 hover:text-cyan-200"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <form onSubmit={handleSubmit} className="border-t border-white/8 p-3">
        <div className="flex items-center gap-2 rounded-xl border border-violet-300/25 bg-[#0a0819]/90 px-3 py-1.5 focus-within:border-cyan-400/60 focus-within:shadow-[0_0_0_3px_rgba(34,211,238,0.12)]">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Try "show audio under $250" or "add Aurora X1 to my cart"...'
            className="w-full bg-transparent py-1.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Send message"
            disabled={!input.trim()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-r from-cyan-500 to-violet-600 text-white transition-opacity hover:opacity-95 disabled:opacity-35"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
