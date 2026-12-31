import '../../src/styles/nav.css';
import '../../src/styles/app.css';
import '../../src/styles/official.css';
import '../../src/styles/dashboard.css';
import '../../src/styles/pages.css';
import '../../src/styles/home.css';
import '../../src/styles/landing.css';
import { LOGO_DATA_URL } from '../../src/lib/logo';

const SITE = 'https://pakkabill.online/';
const TITLE = "PakkaBill: Know your real profit on every platform";
const SHARE_DESCRIPTION = "Every fee, return, RTO, GST and product cost taken out, for Meesho, Amazon, Flipkart, Shopify and more. Labels, packing chart, product photos and GST bills too. Free, in English and हिंदी.";

export const metadata = {
  title: 'Meesho, Amazon & Flipkart Profit Calculator | PakkaBill',
  description: "See your real profit on Meesho, Amazon, Flipkart, Shopify and more, after every fee, return, RTO and GST, matched to the payments. Plus labels for every platform, product photos, GST bills and GSTR-1. Free, in Hindi too.",
  manifest: '/manifest.webmanifest',
  alternates: { canonical: SITE },
  icons: { icon: LOGO_DATA_URL, apple: '/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'PakkaBill', statusBarStyle: 'default' },
  other: { 'apple-mobile-web-app-capable': 'yes' },
  openGraph: {
    type: 'website',
    siteName: 'PakkaBill',
    url: SITE,
    title: TITLE,
    description: SHARE_DESCRIPTION,
    locale: 'en_IN',
    images: [{ url: SITE + 'img/og.jpg', width: 1200, height: 630, alt: TITLE }],
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' };

export default function AppLayout({ children }) {
  return children;
}
