// Served at /labels.html (see next.config.mjs).
import '../../../src/styles/labels.css';
import LabelsPage from '../../../src/labels/LabelsPage';
import { EMBED_SCRIPT } from '../embed';

export const metadata = {
  title: "PakkaBill: Labels and packing chart for Meesho, Flipkart and Amazon",
  description: "Shipping labels from Meesho, Flipkart, Amazon and couriers sorted by SKU and size, a packing chart (from the Meesho manifest too), and one PDF to print. Free, and your files never leave your phone or computer.",
  alternates: { canonical: 'https://pakkabill.online/labels.html' },
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function Page() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: EMBED_SCRIPT }} />
      <LabelsPage />
      <script src="/labels-libs.js" defer />
    </>
  );
}
