import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js';

const root = path.dirname(fileURLToPath(import.meta.url));

// Files the browser must always check for a newer version.
const ALWAYS_FRESH = [
  '/lens/listcore.js',
  '/pnl.html',
  '/labels.html',
  '/labels-libs.js',
  '/pnl-libs.js',
  '/pdf-fontkit.js',
  '/pdf.worker.min.js',
];

const HEADERS = [
  {
    source: "/(.*)",
    headers: [
      {
        key: "X-Content-Type-Options",
        value: "nosniff"
      },
      {
        key: "Referrer-Policy",
        value: "strict-origin-when-cross-origin"
      },
      {
        key: "X-Frame-Options",
        value: "SAMEORIGIN"
      },
      {
        key: "Permissions-Policy",
        value: "geolocation=(), payment=(self \"https://api.razorpay.com\" \"https://checkout.razorpay.com\"), usb=(), interest-cohort=()"
      },
      {
        key: "Strict-Transport-Security",
        value: "max-age=63072000; includeSubDomains"
      }
    ]
  },
  {
    source: "/download/(.*).apk",
    headers: [
      {
        key: "Content-Type",
        value: "application/vnd.android.package-archive"
      },
      {
        key: "Content-Disposition",
        value: "attachment; filename=\"PakkaBill.apk\""
      },
      {
        key: "Cache-Control",
        value: "public, max-age=0, must-revalidate"
      }
    ]
  },
  {
    source: "/.well-known/assetlinks.json",
    headers: [
      {
        key: "Content-Type",
        value: "application/json"
      },
      {
        key: "Cache-Control",
        value: "public, max-age=3600"
      }
    ]
  },
  {
    source: "/sw.js",
    headers: [
      {
        key: "Cache-Control",
        value: "public, max-age=0, must-revalidate"
      },
      {
        key: "Service-Worker-Allowed",
        value: "/"
      }
    ]
  },
  {
    source: "/manifest.webmanifest",
    headers: [
      {
        key: "Content-Type",
        value: "application/manifest+json"
      }
    ]
  },
  {
    source: "/admin",
    headers: [
      {
        key: "Cache-Control",
        value: "no-store"
      },
      {
        key: "X-Robots-Tag",
        value: "noindex"
      }
    ]
  },
  {
    source: "/pakkabill-lens.zip",
    headers: [
      {
        key: "Cache-Control",
        value: "public, max-age=0, must-revalidate"
      },
      {
        key: "Content-Disposition",
        value: "attachment; filename=\"pakkabill-lens.zip\""
      }
    ]
  }
];

// Information pages, now React pages in app/. Their old .html addresses still work.
const INFO = ['about', 'contact', 'terms', 'privacy', 'refund', 'delete-account'];

export default function config(phase) {
  // Local testing without DB_URL in .env: an in-memory database. Nothing reaches the live site,
  // and everything is gone when the server stops.
  if (phase === PHASE_DEVELOPMENT_SERVER && !process.env.DB_URL && !process.env.DATABASE_URL) {
    process.env.PB_DEV_MEMORY_DB = '1';
  }
  return {
    poweredByHeader: false,
    // no generated AGENTS.md
    agentRules: false,
    experimental: { agentUpgrade: false },
    turbopack: { root },
    async headers() {
      return [
        ...HEADERS,
        ...ALWAYS_FRESH.map((source) => ({ source, headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }] })),
      ];
    },
    async redirects() {
      return [
        { source: '/index.html', destination: '/', permanent: true },
        { source: '/admin.html', destination: '/admin', permanent: false },
        { source: '/home', destination: '/', permanent: false },
        { source: '/dashboard', destination: '/#/dashboard', permanent: false },
        ...INFO.map((p) => ({ source: `/${p}.html`, destination: `/${p}`, permanent: true })),
      ];
    },
    async rewrites() {
      return {
        beforeFiles: [
          { source: '/pnl.html', destination: '/tools/pnl' },
          { source: '/labels.html', destination: '/tools/labels' },
        ],
      };
    },
  };
}
