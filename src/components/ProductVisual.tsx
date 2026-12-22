import { useState } from 'react';
import { ModelKind, Product } from '../types';

interface ProductVisualProps {
  product: Product;
  className?: string;
  compact?: boolean;
}

function CustomProductArtwork({ kind, accent }: { kind: ModelKind; accent: string }) {
  const glowId = `glow-${kind}`;
  const metalId = `metal-${kind}`;

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
      style={{
        background: `radial-gradient(circle at 68% 30%, ${accent}2b 0%, rgba(21, 18, 46, 0.96) 52%, #0c0a1f 100%)`,
      }}
    >
      {/* Subtle architectural plinth plane */}
      <div
        className="pointer-events-none absolute bottom-0 inset-x-0 h-[34%]"
        style={{
          background: 'linear-gradient(180deg, rgba(16,14,34,0.2) 0%, rgba(7,6,18,0.88) 100%)',
          borderTop: '1px solid rgba(148, 163, 184, 0.14)',
        }}
      />

      <svg
        viewBox="0 0 280 210"
        className="relative z-10 h-[82%] w-[82%] drop-shadow-[0_18px_28px_rgba(0,0,0,0.62)]"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.45" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={metalId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0.9" />
            <stop offset="48%" stopColor="#475569" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="1" />
          </linearGradient>
        </defs>

        <ellipse cx="140" cy="166" rx="76" ry="11" fill="#04030c" opacity="0.72" />
        <ellipse cx="140" cy="108" rx="72" ry="62" fill={`url(#${glowId})`} />

        {kind === 'earbuds' && (
          <g>
            <rect x="86" y="76" width="108" height="82" rx="32" fill="#1b2033" stroke={accent} strokeOpacity="0.48" strokeWidth="2" />
            <rect x="92" y="84" width="96" height="66" rx="26" fill="#0f1323" />
            <path d="M90 108 H190" stroke="#475569" strokeWidth="2" />
            <circle cx="140" cy="132" r="3" fill={accent} />
            <g transform="translate(106,56)">
              <rect x="0" y="18" width="14" height="44" rx="7" fill={`url(#${metalId})`} />
              <ellipse cx="12" cy="18" rx="14" ry="11" fill="#1e2436" stroke={accent} strokeWidth="1.6" />
              <circle cx="16" cy="18" r="4" fill="#090c18" />
            </g>
            <g transform="translate(148,56)">
              <rect x="12" y="18" width="14" height="44" rx="7" fill={`url(#${metalId})`} />
              <ellipse cx="14" cy="18" rx="14" ry="11" fill="#1e2436" stroke={accent} strokeWidth="1.6" />
              <circle cx="10" cy="18" r="4" fill="#090c18" />
            </g>
          </g>
        )}

        {kind === 'speaker' && (
          <g>
            <rect x="92" y="34" width="96" height="130" rx="46" fill="#1e223d" stroke={accent} strokeOpacity="0.45" strokeWidth="2" />
            <ellipse cx="140" cy="48" rx="40" ry="12" fill="#11162a" stroke="#64748b" strokeWidth="1.5" />
            <circle cx="140" cy="48" r="8" fill={accent} opacity="0.7" />
            {[72, 84, 96, 108, 120, 132, 144].map((y) => (
              <line key={y} x1="99" y1={y} x2="181" y2={y} stroke="#475569" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="3 4" />
            ))}
            <ellipse cx="140" cy="158" rx="42" ry="7" fill="none" stroke={accent} strokeWidth="2.5" />
          </g>
        )}

        {kind === 'keyboard' && (
          <g transform="translate(0,12)">
            <polygon points="40,128 74,78 238,78 212,128" fill="#181f33" stroke="#64748b" strokeWidth="2" />
            <polygon points="40,128 212,128 212,140 40,140" fill="#0c1020" />
            <polygon points="212,128 238,78 238,90 212,140" fill="#27314a" />
            {[0, 1, 2, 3].map((row) =>
              Array.from({ length: 10 }).map((_, col) => {
                const x = 76 + col * 14.5 - row * 7.2;
                const y = 84 + row * 9.5;
                const isAccent = (row === 3 && col === 0) || (row === 0 && col === 9);
                return (
                  <rect
                    key={`${row}-${col}`}
                    x={x}
                    y={y}
                    width="11"
                    height="6.5"
                    rx="1.5"
                    fill={isAccent ? accent : col === 8 && row === 2 ? '#6366f1' : '#2d3752'}
                    opacity={isAccent ? 0.92 : 0.95}
                  />
                );
              })
            )}
            <circle cx="218" cy="89" r="5" fill={`url(#${metalId})`} stroke={accent} strokeWidth="1" />
          </g>
        )}

        {kind === 'mouse' && (
          <g transform="translate(0,6)">
            <path d="M102 150 C96 100 104 48 140 44 C176 48 184 100 178 150 C172 162 108 162 102 150 Z" fill="#1b2236" stroke="#64748b" strokeWidth="2" />
            <path d="M140 45 L140 94" stroke="#475569" strokeWidth="2" />
            <rect x="135" y="60" width="10" height="24" rx="5" fill={accent} opacity="0.88" />
            <path d="M108 134 C124 144 156 144 172 134" fill="none" stroke={accent} strokeOpacity="0.55" strokeWidth="2" />
          </g>
        )}

        {kind === 'backpack' && (
          <g>
            <path d="M114 48 C114 30 166 30 166 48" fill="none" stroke="#64748b" strokeWidth="5" strokeLinecap="round" />
            <rect x="88" y="48" width="104" height="114" rx="22" fill="#1e2236" stroke="#64748b" strokeWidth="2" />
            <rect x="96" y="56" width="88" height="44" rx="14" fill="#2a2f4d" />
            <rect x="102" y="106" width="76" height="46" rx="10" fill="#131727" stroke={accent} strokeOpacity="0.45" strokeWidth="1.5" />
            <line x1="104" y1="90" x2="176" y2="90" stroke={accent} strokeWidth="2" />
            <rect x="128" y="84" width="24" height="12" rx="3" fill={`url(#${metalId})`} />
            <rect x="78" y="74" width="12" height="66" rx="6" fill="#14182a" />
            <rect x="190" y="74" width="12" height="66" rx="6" fill="#14182a" />
          </g>
        )}

        {kind === 'glasses' && (
          <g transform="translate(0,12)">
            <line x1="48" y1="86" x2="72" y2="96" stroke={`url(#${metalId})`} strokeWidth="4" strokeLinecap="round" />
            <line x1="232" y1="86" x2="208" y2="96" stroke={`url(#${metalId})`} strokeWidth="4" strokeLinecap="round" />
            <rect x="64" y="78" width="66" height="44" rx="16" fill={accent} fillOpacity="0.14" stroke={`url(#${metalId})`} strokeWidth="3.5" />
            <rect x="150" y="78" width="66" height="44" rx="16" fill={accent} fillOpacity="0.14" stroke={`url(#${metalId})`} strokeWidth="3.5" />
            <path d="M130 92 Q140 84 150 92" fill="none" stroke={`url(#${metalId})`} strokeWidth="3.5" />
            <line x1="76" y1="88" x2="96" y2="108" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />
            <line x1="162" y1="88" x2="182" y2="108" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />
          </g>
        )}

        {kind === 'mug' && (
          <g>
            <ellipse cx="140" cy="158" rx="66" ry="12" fill="#23283d" stroke={accent} strokeOpacity="0.55" strokeWidth="2" />
            <path d="M180 76 H198 C216 76 216 126 198 126 H180" fill="none" stroke="#374151" strokeWidth="10" strokeLinecap="round" />
            <rect x="96" y="64" width="88" height="88" rx="12" fill="#1e2436" stroke="#64748b" strokeWidth="2" />
            <ellipse cx="140" cy="64" rx="44" ry="9" fill="#0d111f" stroke="#475569" strokeWidth="2" />
            <ellipse cx="140" cy="65" rx="34" ry="6" fill="#4f3524" />
            <path d="M124 48 Q128 38 124 28" fill="none" stroke={accent} strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
            <path d="M142 44 Q146 34 142 24" fill="none" stroke={accent} strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}

        {kind === 'stand' && (
          <g>
            <ellipse cx="140" cy="154" rx="56" ry="14" fill="#1f2538" stroke={accent} strokeWidth="2" />
            <rect x="132" y="54" width="16" height="98" rx="6" fill={`url(#${metalId})`} />
            <path d="M98 58 Q140 34 182 58" fill="none" stroke="#cbd5e1" strokeWidth="10" strokeLinecap="round" />
            <path d="M104 60 Q140 40 176 60" fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}

        {kind === 'wallet' && (
          <g transform="translate(0,6)">
            <rect x="86" y="54" width="102" height="62" rx="10" fill={accent} fillOpacity="0.28" stroke={accent} strokeWidth="1.5" transform="rotate(-9 136 85)" />
            <rect x="92" y="64" width="102" height="62" rx="10" fill="#312e81" stroke="#818cf8" strokeWidth="1.5" transform="rotate(-4 143 95)" />
            <rect x="86" y="76" width="114" height="74" rx="12" fill="#181f33" stroke="#64748b" strokeWidth="2" />
            <rect x="98" y="88" width="90" height="4" rx="2" fill={accent} opacity="0.65" />
            <rect x="150" y="106" width="38" height="22" rx="4" fill="#0c1020" stroke="#475569" strokeWidth="1.2" />
            <rect x="182" y="148" width="16" height="10" rx="3" fill={`url(#${metalId})`} />
          </g>
        )}
      </svg>

      {/* Soft edge vignette */}
      <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_48px_rgba(6,5,18,0.55)]" />
    </div>
  );
}

export function ProductVisual({ product, className = '', compact = false }: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (product.image && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#0e0c21] ${className}`}>
        <img
          src={product.image}
          alt={product.name}
          referrerPolicy="no-referrer"
          loading={compact ? 'lazy' : 'eager'}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090717]/65 via-transparent to-transparent" />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#0e0c21] ${className}`}>
      <CustomProductArtwork kind={product.svgArtwork ?? product.modelKind} accent={product.accentHex} />
    </div>
  );
}
