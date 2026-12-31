// Served at /pnl.html (see next.config.mjs).
import '../../../src/styles/pnl.css';
import PnlPage from '../../../src/pnl/PnlPage';
import { EMBED_SCRIPT } from '../embed';

export const metadata = {
  title: "PakkaBill: P&L and reconciliation for Meesho, Amazon, Flipkart and Shopify",
  alternates: { canonical: 'https://pakkabill.online/pnl.html' },
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function Page() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: EMBED_SCRIPT }} />
      <PnlPage />
      <script src="/pnl-libs.js" defer />
    </>
  );
}
