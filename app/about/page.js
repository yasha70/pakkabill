import InfoPage from '../_info/InfoPage';
import { Biz, BizIf } from '../_info/biz';

export const metadata = {
  title: "About us · PakkaBill",
  description: "PakkaBill helps Indian online sellers know their real profit and make GST bills.",
};

export default function About() {
  return (
    <InfoPage here="/about">
      <h1>About PakkaBill</h1>
      <p className="hi">Know your real profit · अपना असली मुनाफ़ा जानिए</p>
      <p>PakkaBill is made for small Indian sellers: Meesho, Amazon and Flipkart sellers, boutiques, and shops that make GST bills. Most sellers see their sales go up but never know what they really earn after marketplace fees, returns, RTO, GST and the cost of the product. PakkaBill shows that number, reconciled to the paisa, in about two minutes.</p>

      <div className="grid">
      <div className="card"><b>Profit &amp; Loss</b>Upload the payment reports from Meesho, Amazon, Flipkart, Shopify or any other platform and see your real profit, by month, by product, by category and by platform, with RTO, returns and exchanges shown separately.</div>
      <div className="card"><b>GST bills in seconds</b>Tax invoices and estimates with CGST, SGST and IGST worked out, shared on WhatsApp or printed.</div>
      <div className="card"><b>GST returns help</b>GST summary and a GSTR-1 file from your marketplace reports, ready for the GST portal.</div>
      <div className="card"><b>Private by design</b>Your reports are read on your own phone or computer. No ads, and we never sell your data.</div>
      </div>

      <h2>Why we built it</h2>
      <p>Sales are not profit. A seller can sell a lot on Meesho, Amazon or Flipkart and still lose money once RTO parcels, return shipping and fees are taken out. We wanted every small seller to have the kind of clear profit and loss statement that big brands get from their accountants, in simple words, in English and Hindi, at a price anyone can afford.</p>

      <h2>How it works</h2>
      <ol>
      <li>Download your payment report: from the Meesho Supplier Panel (Payments → Download), Amazon Seller Central (Payments → All Statements → Flat File V2), Flipkart Seller Hub (settled transactions) or Shopify (orders export).</li>
      <li>Open PakkaBill → Profit &amp; Loss and upload it.</li>
      <li>Add what each product costs you once. PakkaBill remembers it.</li>
      <li>See your real profit, and download it as a PDF or Excel report.</li>
      </ol>
      <p>There is a step-by-step guide in English and Hindi inside the tool (<i>How to use</i> tab).</p>

      <h2>Who runs PakkaBill</h2>
      <p>PakkaBill is run by <b><Biz k="name" /></b><BizIf of="address"><span>, <Biz k="address" /></span></BizIf>. Questions, ideas or problems: see <a href="/contact">Contact us</a>, or tap <b>Help</b> inside the app.</p>

      <a className="cta" href="/#/pnl">Know your real profit</a>
    </InfoPage>
  );
}
