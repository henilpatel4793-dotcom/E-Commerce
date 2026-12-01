import { useState } from "react";

function makeFallbackSvg(title = "Product", category = "ShopZone") {
  const safeTitle = String(title).slice(0, 32).replace(/[<>&"']/g, "");
  const safeCat = String(category).slice(0, 24).replace(/[<>&"']/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f8fafc"/>
        <stop offset="100%" stop-color="#e2e8f0"/>
      </linearGradient>
    </defs>
    <rect width="600" height="600" fill="url(#g)"/>
    <rect x="170" y="130" width="260" height="220" rx="24" fill="#ffffff" stroke="#cbd5e1" stroke-width="4"/>
    <circle cx="300" cy="220" r="44" fill="#ff9900" opacity="0.18"/>
    <path d="M276 220h48M300 196v48" stroke="#ff9900" stroke-width="6" stroke-linecap="round"/>
    <text x="300" y="415" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="20" font-weight="700" fill="#0f1111">${safeCat}</text>
    <text x="300" y="450" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="16" fill="#475569">${safeTitle}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export default function ProductImage({
  src,
  alt = "",
  category = "",
  className = "",
  loading = "lazy",
}) {
  const [errored, setErrored] = useState(false);
  const fallback = makeFallbackSvg(alt, category);
  const resolvedSrc = !src || errored ? fallback : src;

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading={loading}
      onError={() => {
        if (!errored) setErrored(true);
      }}
      className={className}
    />
  );
}
