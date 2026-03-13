// ─── Brand SVG Icons ──────────────────────────────────────────────
// Inline SVG icons for platforms, tech stacks, IDEs, AI tools, models
// Usage: <BrandIcon id="react" size={16} color="#61DAFB" />

const ICON_PATHS = {
  // ── Platforms ──────────────────────────────────────────────────
  web: (
    <>
      <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <ellipse cx="10" cy="10" rx="4" ry="8" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <line x1="2" y1="10" x2="18" y2="10" stroke="currentColor" strokeWidth="1.2" />
      <line x1="3.5" y1="5.5" x2="16.5" y2="5.5" stroke="currentColor" strokeWidth="0.8" />
      <line x1="3.5" y1="14.5" x2="16.5" y2="14.5" stroke="currentColor" strokeWidth="0.8" />
    </>
  ),
  android: (
    <>
      <rect x="4" y="9" width="12" height="8" rx="2" fill="currentColor" />
      <rect x="5.5" y="7" width="9" height="4" rx="4.5" fill="currentColor" />
      <circle cx="7.5" cy="8.5" r="0.8" fill="#1a1a2e" />
      <circle cx="12.5" cy="8.5" r="0.8" fill="#1a1a2e" />
      <line x1="6.5" y1="4" x2="7.5" y2="6.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="13.5" y1="4" x2="12.5" y2="6.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </>
  ),
  ios: (
    <path d="M13.2 2.5c.4-.9.3-1.8.3-1.8s-.9.1-1.8.8c-.6.5-1 1.2-1 1.8 0 .1.7.1 1.3-.2.4-.2.9-.6 1.2-.6zm-1.1 2.1c-.7 0-1.3.4-1.7.4-.4 0-1-.4-1.6-.4-1.3 0-2.7 1.1-2.7 3.2 0 1.3.5 2.6 1.1 3.5.5.7 1 1.3 1.6 1.3.6 0 .9-.4 1.6-.4.7 0 .9.4 1.6.4.6 0 1-.5 1.5-1.2.3-.5.6-1 .7-1.5-1-.4-1.7-1.4-1.7-2.5 0-1 .6-1.8 1.4-2.3-.6-.7-1.3-1-1.8-1z" fill="currentColor" transform="translate(3,3) scale(1.1)" />
  ),

  // ── Frontend ───────────────────────────────────────────────────
  react: (
    <>
      <circle cx="10" cy="10" r="1.8" fill="currentColor" />
      <ellipse cx="10" cy="10" rx="8" ry="3" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <ellipse cx="10" cy="10" rx="8" ry="3" fill="none" stroke="currentColor" strokeWidth="1.2" transform="rotate(60 10 10)" />
      <ellipse cx="10" cy="10" rx="8" ry="3" fill="none" stroke="currentColor" strokeWidth="1.2" transform="rotate(120 10 10)" />
    </>
  ),
  react_native: (
    <>
      <circle cx="10" cy="10" r="1.8" fill="currentColor" />
      <ellipse cx="10" cy="10" rx="8" ry="3" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <ellipse cx="10" cy="10" rx="8" ry="3" fill="none" stroke="currentColor" strokeWidth="1.2" transform="rotate(60 10 10)" />
      <ellipse cx="10" cy="10" rx="8" ry="3" fill="none" stroke="currentColor" strokeWidth="1.2" transform="rotate(120 10 10)" />
      <rect x="6" y="14" width="8" height="4" rx="1" fill="none" stroke="currentColor" strokeWidth="0.8" />
    </>
  ),
  nextjs: (
    <path d="M10 2a8 8 0 1 0 0 16A8 8 0 0 0 10 2zm-1.5 4.5v7l5.5-3.5z" fill="currentColor" fillRule="evenodd" />
  ),
  vue: (
    <>
      <polygon points="10,3 2,17 6,17 10,10 14,17 18,17" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <polygon points="10,7 6.5,14 13.5,14" fill="none" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />
    </>
  ),
  nuxtjs: (
    <>
      <polygon points="3,16 10,4 17,16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <line x1="7" y1="16" x2="10" y2="10" stroke="currentColor" strokeWidth="1.2" />
      <line x1="13" y1="16" x2="10" y2="10" stroke="currentColor" strokeWidth="1.2" />
    </>
  ),
  svelte: (
    <path d="M14.5 3.5c-2-1.5-4.8-1-6 1L5.5 9c-1 1.5-.7 3.5.8 4.7.8.7 1.9 1 2.9.8l.2-.1c-.6-.5-1-1.2-1.1-2l-.1-.3c-.5-.4-.6-1.1-.3-1.6l3-4.5c.3-.5 1-.7 1.6-.3.5.4.6 1 .3 1.5l-1.2 1.8c.8 0 1.6.2 2.3.7l1.5-2.3c1.2-1.8.7-4.3-1.4-5.8zm-3 8l-3 4.5c-.3.5-1 .7-1.6.3-.5-.4-.6-1-.3-1.5l1.2-1.8c-.8 0-1.6-.2-2.3-.7l-1.5 2.3c-1.2 1.8-.7 4.3 1.4 5.8 2 1.5 4.8 1 6-1l3-4.5c1-1.5.7-3.5-.8-4.7-.8-.7-1.9-1-2.9-.8l-.2.1c.6.5 1 1.2 1.1 2l.1.3c.5.4.6 1.1.3 1.6z" fill="currentColor" transform="translate(1,0) scale(0.9)" />
  ),
  angular: (
    <>
      <polygon points="10,2 2,6 3.5,16 10,19 16.5,16 18,6" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <text x="10" y="13.5" textAnchor="middle" fontSize="8" fontWeight="bold" fill="currentColor" fontFamily="sans-serif">A</text>
    </>
  ),
  remix: (
    <>
      <rect x="3" y="3" width="14" height="14" rx="3" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <text x="10" y="14" textAnchor="middle" fontSize="10" fontWeight="bold" fill="currentColor" fontFamily="sans-serif">R</text>
    </>
  ),
  astro: (
    <path d="M7 17c-.5-1.5 0-3.2 1.5-3.8-.2.8.1 1.6.7 2.1 1 .9 2.6.7 3-.8.1-.4.1-.8 0-1.2.7.5 1.2 1.3 1.2 2.2 0 1.5-1.3 2.6-2.8 2.6H9c-.9 0-1.6-.4-2-1.1zM6 13l2-8.5c.1-.5.6-.8 1-.5l1 .7 1-.7c.4-.3.9 0 1 .5l2 8.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  ),
  solidjs: (
    <>
      <path d="M4 7l6-4 6 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 10l6 4 6-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 7l6 4 6-4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" opacity="0.5" />
    </>
  ),
  flutter: (
    <>
      <polygon points="4,10 10,4 14,4 8,10" fill="currentColor" opacity="0.7" />
      <polygon points="8,10 14,4 14,10 10,14" fill="currentColor" />
      <polygon points="8,10 10,14 14,10 14,16 10,16" fill="currentColor" opacity="0.5" />
    </>
  ),
  vanilla: (
    <>
      <rect x="3" y="3" width="14" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <text x="10" y="14" textAnchor="middle" fontSize="9" fontWeight="bold" fill="currentColor" fontFamily="monospace">JS</text>
    </>
  ),
  none_fe: (
    <>
      <rect x="3" y="5" width="14" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <text x="5.5" y="12" fontSize="6" fill="currentColor" fontFamily="monospace">&gt;_</text>
    </>
  ),

  // ── Backend ────────────────────────────────────────────────────
  node_express: (
    <>
      <polygon points="10,2 17.5,6 17.5,14 10,18 2.5,14 2.5,6" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <text x="10" y="13.5" textAnchor="middle" fontSize="8" fontWeight="bold" fill="currentColor" fontFamily="sans-serif">N</text>
    </>
  ),
  node_hono: (
    <>
      <path d="M10 3c-1 2-3 4-3 6.5a3 3 0 0 0 6 0C13 7 11 5 10 3z" fill="currentColor" opacity="0.8" />
      <path d="M10 7c-.5 1-1.5 2-1.5 3.2a1.5 1.5 0 0 0 3 0c0-1.2-1-2.2-1.5-3.2z" fill="currentColor" />
      <line x1="10" y1="13" x2="10" y2="17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  python_django: (
    <>
      <path d="M6 4c0 0-2.5 1-2.5 4s2.5 4 2.5 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M14 4c0 0 2.5 1 2.5 4s-2.5 4-2.5 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="7.5" cy="7.5" r="1" fill="currentColor" />
      <circle cx="12.5" cy="7.5" r="1" fill="currentColor" />
      <path d="M8 14l-1 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M12 14l1 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </>
  ),
  python_fastapi: (
    <>
      <path d="M6 4c0 0-2.5 1-2.5 4s2.5 4 2.5 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M14 4c0 0 2.5 1 2.5 4s-2.5 4-2.5 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="7.5" cy="7.5" r="1" fill="currentColor" />
      <circle cx="12.5" cy="7.5" r="1" fill="currentColor" />
      <path d="M8 14l-1 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M12 14l1 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M10 2l1 4-2 4 1 4" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity="0.5" />
    </>
  ),
  python_flask: (
    <>
      <path d="M6 4c0 0-2.5 1-2.5 4s2.5 4 2.5 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M14 4c0 0 2.5 1 2.5 4s-2.5 4-2.5 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="7.5" cy="7.5" r="1" fill="currentColor" />
      <circle cx="12.5" cy="7.5" r="1" fill="currentColor" />
      <path d="M8 14l-1 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M12 14l1 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </>
  ),
  go: (
    <>
      <rect x="2" y="5" width="16" height="10" rx="5" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <text x="10" y="13" textAnchor="middle" fontSize="7" fontWeight="bold" fill="currentColor" fontFamily="sans-serif">Go</text>
    </>
  ),
  rails: (
    <>
      <polygon points="10,3 4,8 4,15 10,18 16,15 16,8" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <polygon points="10,6 7,8 7,13 10,15 13,13 13,8" fill="currentColor" opacity="0.3" />
    </>
  ),
  java_spring: (
    <>
      <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M7 13c1-3 3-6 6-8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M7 13c2 1 4 0 5-1" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  php_laravel: (
    <>
      <rect x="3" y="3" width="14" height="14" rx="3" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <text x="10" y="14" textAnchor="middle" fontSize="10" fontWeight="bold" fill="currentColor" fontFamily="sans-serif">L</text>
    </>
  ),
  rust_axum: (
    <>
      <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="10" cy="10" r="2" fill="currentColor" />
      <line x1="10" y1="3" x2="10" y2="5.5" stroke="currentColor" strokeWidth="1.5" />
      <line x1="10" y1="14.5" x2="10" y2="17" stroke="currentColor" strokeWidth="1.5" />
      <line x1="3" y1="10" x2="5.5" y2="10" stroke="currentColor" strokeWidth="1.5" />
      <line x1="14.5" y1="10" x2="17" y2="10" stroke="currentColor" strokeWidth="1.5" />
      <line x1="5" y1="5" x2="6.8" y2="6.8" stroke="currentColor" strokeWidth="1.3" />
      <line x1="13.2" y1="13.2" x2="15" y2="15" stroke="currentColor" strokeWidth="1.3" />
      <line x1="15" y1="5" x2="13.2" y2="6.8" stroke="currentColor" strokeWidth="1.3" />
      <line x1="6.8" y1="13.2" x2="5" y2="15" stroke="currentColor" strokeWidth="1.3" />
    </>
  ),
  deno: (
    <>
      <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="12" cy="8" r="1.2" fill="currentColor" />
      <path d="M6 12c1-2 3-3 5-3" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </>
  ),
  none_be: (
    <>
      <path d="M4 5h12l-1 11H5z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M3 5h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M8 2l2 3 2-3" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),

  // ── Databases ──────────────────────────────────────────────────
  postgres: (
    <>
      <ellipse cx="10" cy="5" rx="6" ry="2.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M4 5v5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V5" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M4 10v5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V10" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </>
  ),
  mysql: (
    <>
      <ellipse cx="10" cy="5" rx="6" ry="2.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M4 5v10c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V5" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M4 10c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5" fill="none" stroke="currentColor" strokeWidth="1" />
    </>
  ),
  mongodb: (
    <path d="M10 2C8.5 4 7 6.5 7 9.5c0 3 1.5 5 3 6.5.1.1.1.5.1 1v1h-.2c-.3-.1-.5-.3-.5-.3C7 16 5 13.5 5 10c0-4 3-6.5 4.5-8h1c1.5 1.5 4.5 4 4.5 8 0 3.5-2 6-4.5 7.7 0 0-.2.2-.5.3h-.2v-1c0-.5 0-.9.1-1C11.5 14.5 13 12.5 13 9.5 13 6.5 11.5 4 10 2z" fill="currentColor" />
  ),
  redis: (
    <>
      <polygon points="10,2 18,7 10,12 2,7" fill="currentColor" opacity="0.5" />
      <polygon points="10,6 18,11 10,16 2,11" fill="currentColor" opacity="0.7" />
      <polygon points="10,10 18,15 10,20 2,15" fill="currentColor" opacity="0.4" transform="translate(0,-2)" />
    </>
  ),
  supabase: (
    <path d="M10 2L4 11h5l-1 7 8-9h-5l1-7z" fill="currentColor" />
  ),
  firebase: (
    <>
      <polygon points="4,16 6,4 8,8 10,2 16,16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <line x1="4" y1="12" x2="16" y2="12" stroke="currentColor" strokeWidth="1" />
    </>
  ),
  sqlite: (
    <>
      <path d="M8 3c-1 0-2 .5-2.5 1.5L4 8c-.5 1-.5 2 0 3l2 4c.5 1 1.5 1.5 2.5 1.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M8 3l5 0c1 0 2 .8 2 2v10c0 1.2-1 2-2 2H8" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="8" y1="8" x2="13" y2="8" stroke="currentColor" strokeWidth="1" />
      <line x1="8" y1="12" x2="13" y2="12" stroke="currentColor" strokeWidth="1" />
    </>
  ),
  dynamodb: (
    <>
      <ellipse cx="10" cy="5" rx="5" ry="2" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M5 5v10c0 1.1 2.2 2 5 2s5-.9 5-2V5" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M2 8l3 2-3 2" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18 8l-3 2 3 2" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  planetscale: (
    <>
      <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M10 3a7 7 0 0 1 7 7h-7z" fill="currentColor" opacity="0.4" />
      <line x1="10" y1="10" x2="17" y2="10" stroke="currentColor" strokeWidth="1.5" />
    </>
  ),
  none_db: (
    <>
      <ellipse cx="10" cy="7" rx="6" ry="2.5" fill="none" stroke="currentColor" strokeWidth="1.3" opacity="0.4" />
      <path d="M4 7v6c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V7" fill="none" stroke="currentColor" strokeWidth="1.3" opacity="0.4" />
      <text x="10" y="12" textAnchor="middle" fontSize="8" fill="currentColor" fontFamily="sans-serif">?</text>
    </>
  ),

  // ── Hosting ────────────────────────────────────────────────────
  vercel: (
    <polygon points="10,3 18,17 2,17" fill="currentColor" />
  ),
  netlify: (
    <>
      <rect x="3" y="3" width="14" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.3" transform="rotate(45 10 10) scale(0.72) translate(3.8 3.8)" />
      <rect x="3" y="3" width="14" height="14" rx="0" fill="currentColor" opacity="0.3" transform="rotate(45 10 10) scale(0.5) translate(10 10)" />
      <polygon points="10,4 16,10 10,16 4,10" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </>
  ),
  aws: (
    <>
      <path d="M3 12c2 1 4.5 1.5 7 1.5s5-0.5 7-1.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M13 14l3-2 1 3" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 8l3-3 3 5 3-5 3 3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  gcp: (
    <>
      <polygon points="10,3 17,7 17,13 10,17 3,13 3,7" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <circle cx="10" cy="10" r="3" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <line x1="10" y1="7" x2="10" y2="3" stroke="currentColor" strokeWidth="1" />
      <line x1="12.6" y1="11.5" x2="15.5" y2="13" stroke="currentColor" strokeWidth="1" />
      <line x1="7.4" y1="11.5" x2="4.5" y2="13" stroke="currentColor" strokeWidth="1" />
    </>
  ),
  railway: (
    <>
      <rect x="4" y="3" width="12" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <line x1="4" y1="7" x2="16" y2="7" stroke="currentColor" strokeWidth="1" />
      <line x1="4" y1="11" x2="16" y2="11" stroke="currentColor" strokeWidth="1" />
      <line x1="8" y1="3" x2="8" y2="17" stroke="currentColor" strokeWidth="0.8" />
      <line x1="12" y1="3" x2="12" y2="17" stroke="currentColor" strokeWidth="0.8" />
    </>
  ),
  render: (
    <>
      <rect x="3" y="3" width="14" height="14" rx="3" fill="currentColor" opacity="0.15" />
      <text x="10" y="14" textAnchor="middle" fontSize="10" fontWeight="bold" fill="currentColor" fontFamily="sans-serif">R</text>
    </>
  ),
  digitalocean: (
    <>
      <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M10 5c-2.8 0-5 2.2-5 5h3c0-1.1.9-2 2-2s2 .9 2 2-0.9 2-2 2v3c2.8 0 5-2.2 5-5s-2.2-5-5-5z" fill="currentColor" />
      <rect x="5" y="14" width="3" height="3" fill="currentColor" />
      <rect x="2" y="14" width="2" height="2" fill="currentColor" />
    </>
  ),
  flyio: (
    <>
      <path d="M5 10c0-3 2-5 5-5s5 2 5 5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M3 10h14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M6 13l4-3 4 3" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 16l2-3 2 3" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  cloudflare: (
    <>
      <path d="M5 14c-2 0-3-1.5-3-3s1-3 3-3c0-2 2-4 4.5-4s4 1.5 4.5 3.5c.3-.1.7-.2 1-.2 1.5 0 2.5 1 2.5 2.3 0 .2 0 .3-.1.5h1.1c1 0 1.5.8 1.5 1.5s-.5 1.5-1.5 1.5H5z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </>
  ),
  none_host: (
    <>
      <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.3" opacity="0.4" />
      <text x="10" y="13.5" textAnchor="middle" fontSize="10" fill="currentColor" fontFamily="sans-serif">?</text>
    </>
  ),

  // ── IDEs / Code Editors ────────────────────────────────────────
  vscode: (
    <>
      <path d="M14 3l3 1.5v11L14 17l-10-5 3-2.5L14 14V6L7 10.5 4 8z" fill="currentColor" opacity="0.85" />
    </>
  ),
  cursor: (
    <>
      <rect x="3" y="3" width="14" height="14" rx="3" fill="currentColor" opacity="0.15" />
      <path d="M7 6l6 4-6 4z" fill="currentColor" />
    </>
  ),
  windsurf: (
    <>
      <path d="M3 14c2-3 4-5 7-5s5 2 7 5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M5 12c1.5-2 3-3 5-3s3.5 1 5 3" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      <path d="M7 10c1-1 2-1.5 3-1.5s2 .5 3 1.5" fill="none" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" />
    </>
  ),
  antigravity: (
    <>
      <path d="M10 3l-3 7h2l-1 7 6-9h-3l2-5z" fill="currentColor" />
    </>
  ),
  webstorm: (
    <>
      <rect x="2.5" y="2.5" width="15" height="15" rx="2" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <text x="10" y="13" textAnchor="middle" fontSize="7" fontWeight="bold" fill="currentColor" fontFamily="sans-serif">WS</text>
    </>
  ),
  zed: (
    <>
      <path d="M5 5h10L5 15h10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  neovim: (
    <>
      <path d="M4 16V4l5 12V4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="14" y1="4" x2="14" y2="16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="14" cy="5" r="1.2" fill="currentColor" />
    </>
  ),
  other_ide: (
    <>
      <rect x="3" y="4" width="14" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <line x1="3" y1="8" x2="17" y2="8" stroke="currentColor" strokeWidth="1" />
      <circle cx="5.5" cy="6" r="0.7" fill="currentColor" />
      <circle cx="8" cy="6" r="0.7" fill="currentColor" />
      <circle cx="10.5" cy="6" r="0.7" fill="currentColor" />
    </>
  ),

  // ── AI Tools ───────────────────────────────────────────────────
  claude_code: (
    <>
      <path d="M10 3c-4 0-7 3-7 7s3 7 7 7 7-3 7-7-3-7-7-7z" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M7.5 8.5c.8-.8 1.6-1 2.5-1s1.7.2 2.5 1" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M7.5 12.5c.8.6 1.6.8 2.5.8s1.7-.2 2.5-.8" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </>
  ),
  copilot: (
    <>
      <path d="M4 10c0-3.3 2.7-6 6-6s6 2.7 6 6v2c0 1.1-.9 2-2 2h-1.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M7.5 14H6c-1.1 0-2-.9-2-2" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="7.5" cy="10" r="1.2" fill="currentColor" />
      <circle cx="12.5" cy="10" r="1.2" fill="currentColor" />
      <path d="M7.5 14v2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M12.5 14v2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </>
  ),
  codex: (
    <>
      <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <polygon points="10,4.5 12.5,8.5 12.5,12.5 10,15.5 7.5,12.5 7.5,8.5" fill="none" stroke="currentColor" strokeWidth="1" />
    </>
  ),
  aider: (
    <>
      <rect x="3" y="4" width="14" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <text x="5.5" y="13" fontSize="6" fill="currentColor" fontFamily="monospace">&gt;_</text>
      <path d="M13 7l2 2-2 2" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  none: (
    <>
      <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.3" opacity="0.4" />
      <line x1="6" y1="10" x2="14" y2="10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
    </>
  ),
  other: (
    <>
      <circle cx="6" cy="10" r="1.5" fill="currentColor" opacity="0.5" />
      <circle cx="10" cy="10" r="1.5" fill="currentColor" opacity="0.5" />
      <circle cx="14" cy="10" r="1.5" fill="currentColor" opacity="0.5" />
    </>
  ),

  // ── AI Models ──────────────────────────────────────────────────
  gemini: (
    <>
      <circle cx="10" cy="10" r="3" fill="currentColor" />
      <circle cx="10" cy="3" r="1.5" fill="currentColor" opacity="0.6" />
      <circle cx="10" cy="17" r="1.5" fill="currentColor" opacity="0.6" />
      <circle cx="3.5" cy="6.5" r="1.5" fill="currentColor" opacity="0.4" />
      <circle cx="16.5" cy="6.5" r="1.5" fill="currentColor" opacity="0.4" />
      <circle cx="3.5" cy="13.5" r="1.5" fill="currentColor" opacity="0.4" />
      <circle cx="16.5" cy="13.5" r="1.5" fill="currentColor" opacity="0.4" />
    </>
  ),
  openai: (
    <>
      <path d="M10 3v4M10 13v4M3 10h4M13 10h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M5.1 5.1l2.8 2.8M12.1 12.1l2.8 2.8M5.1 14.9l2.8-2.8M12.1 7.9l2.8-2.8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="10" cy="10" r="2" fill="currentColor" />
    </>
  ),
  claude: (
    <>
      <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M7.5 8.5c.8-.8 1.6-1 2.5-1s1.7.2 2.5 1" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M7.5 12.5c.8.6 1.6.8 2.5.8s1.7-.2 2.5-.8" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </>
  ),
};

export function BrandIcon({ id, size = 16, color, style }) {
  const paths = ICON_PATHS[id];
  if (!paths) return null;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ color: color || "currentColor", flexShrink: 0, display: "inline-block", verticalAlign: "middle", ...style }}
    >
      {paths}
    </svg>
  );
}
