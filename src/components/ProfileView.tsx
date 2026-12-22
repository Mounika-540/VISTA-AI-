import { useState } from 'react';
import { Check, Download, RotateCcw, ShoppingBag, Volume2, VolumeX } from 'lucide-react';
import { Category, OrderRecord, UserProfile } from '../types';
import { CATEGORIES } from '../data/catalogue';

interface ProfileViewProps {
  profile: UserProfile;
  orders: OrderRecord[];
  cartCount: number;
  wishlistCount: number;
  onSaveProfile: (profile: UserProfile) => void;
  onExportData: () => void;
  onResetAll: () => void;
}

const STYLE_OPTIONS: UserProfile['stylePreference'][] = [
  'Minimalist Tech',
  'Urban Performance',
  'Studio Creative',
  'Ambient Living',
];

export function ProfileView({
  profile,
  orders,
  cartCount,
  wishlistCount,
  onSaveProfile,
  onExportData,
  onResetAll,
}: ProfileViewProps) {
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [savedFlash, setSavedFlash] = useState(false);

  const toggleCategory = (cat: Exclude<Category, 'All'>) => {
    setDraft((prev) => {
      const exists = prev.preferredCategories.includes(cat);
      return {
        ...prev,
        preferredCategories: exists
          ? prev.preferredCategories.filter((c) => c !== cat)
          : [...prev.preferredCategories, cat],
      };
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(draft);
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1600);
  };

  const totalSpent = orders.reduce((s, o) => s + o.total, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">User Profile</h1>
          <p className="mt-1 text-sm text-slate-400">
            Personalize recommendations locally. All records stay inside your browser&apos;s IndexedDB.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExportData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400/40"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-rose-400/40 hover:text-rose-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Data
          </button>
        </div>
      </div>

      {/* Real shopping summary strip */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { label: 'Active Cart', value: `${cartCount} items` },
          { label: 'Wishlist Saved', value: `${wishlistCount} items` },
          { label: 'Orders Placed', value: `${orders.length}` },
          { label: 'Lifetime Total', value: `$${totalSpent.toFixed(2)}` },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-violet-300/15 bg-[#120f2b]/75 p-4"
          >
            <div className="text-xs text-slate-400">{stat.label}</div>
            <div className="mt-1 font-mono text-xl font-semibold text-white tabular-nums">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile Form */}
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-violet-300/18 bg-[#120f2b]/80 p-5 lg:col-span-7"
        >
          <div className="flex items-center gap-3 border-b border-white/8 pb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-violet-600 font-display text-lg font-bold text-white">
              {draft.name
                .split(' ')
                .map((s) => s[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div>
              <div className="font-display text-base font-semibold text-white">{draft.name}</div>
              <div className="text-xs text-slate-400">Member since {draft.memberSince}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs text-slate-400">Display Name</label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-white/12 bg-[#0a0819] px-3 py-2 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Email</label>
              <input
                type="email"
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                className="mt-1 w-full rounded-lg border border-white/12 bg-[#0a0819] px-3 py-2 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Shipping Address</label>
              <input
                type="text"
                value={draft.shippingAddress}
                onChange={(e) => setDraft({ ...draft, shippingAddress: e.target.value })}
                className="mt-1 w-full rounded-lg border border-white/12 bg-[#0a0819] px-3 py-2 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">City & Postal Code</label>
              <input
                type="text"
                value={draft.city}
                onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                className="mt-1 w-full rounded-lg border border-white/12 bg-[#0a0819] px-3 py-2 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-slate-400">Style Preference</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {STYLE_OPTIONS.map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setDraft({ ...draft, stylePreference: style })}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    draft.stylePreference === style
                      ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                      : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-slate-400">Favorite Categories (used by local assistant ranking)</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {CATEGORIES.filter((c): c is Exclude<Category, 'All'> => c !== 'All').map((cat) => {
                const active = draft.preferredCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-violet-400/60 bg-violet-500/25 text-white'
                        : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/8 pt-4">
            <button
              type="button"
              onClick={() => setDraft({ ...draft, soundEffects: !draft.soundEffects })}
              className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-white/[0.03] px-3 py-2 text-xs text-slate-200 hover:border-cyan-400/40"
            >
              {draft.soundEffects ? (
                <Volume2 className="h-4 w-4 text-cyan-300" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-500" />
              )}
              Cart sound chimes: {draft.soundEffects ? 'On' : 'Off'}
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-600 px-5 py-2 text-xs font-semibold text-white transition-all hover:from-cyan-400 hover:to-violet-500"
            >
              {savedFlash ? (
                <>
                  <Check className="h-4 w-4" />
                  Saved
                </>
              ) : (
                'Save Preferences'
              )}
            </button>
          </div>
        </form>

        {/* Order History */}
        <div className="rounded-2xl border border-violet-300/18 bg-[#120f2b]/80 p-5 lg:col-span-5">
          <h2 className="font-display text-base font-semibold text-white">Order History</h2>
          {orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-400">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-medium text-slate-200">No orders yet</p>
              <p className="mt-1 max-w-xs text-xs text-slate-400">
                Orders placed through the 3D Cart checkout are stored locally in IndexedDB.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-xl border border-white/8 bg-[#171336]/75 p-3.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-cyan-300">#{order.id}</span>
                    <span className="text-slate-400">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-emerald-300">{order.status}</div>
                  <div className="mt-2 space-y-1 border-t border-white/6 pt-2 text-[11px] text-slate-300">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between gap-2">
                        <span className="truncate">
                          {item.quantity}× {item.name} ({item.selectedColor})
                        </span>
                        <span className="shrink-0 font-mono tabular-nums">
                          ${(item.price * item.quantity).toFixed(0)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex justify-between border-t border-white/6 pt-2 text-xs font-semibold text-white tabular-nums">
                    <span>Total Paid</span>
                    <span className="font-mono text-cyan-300">${order.total.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
