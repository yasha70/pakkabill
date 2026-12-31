import InfoPage from '../_info/InfoPage';
import { Biz } from '../_info/biz';

export const metadata = {
  title: "Refund and cancellation policy · PakkaBill",
  description: "Refunds and cancellation for PakkaBill Pro.",
};

export default function Refund() {
  return (
    <InfoPage here="/refund">
      <h1>Refund and cancellation policy</h1>
      <p className="muted">Last updated: 30 September 2026. Applies to PakkaBill Pro bought on the PakkaBill website or the app downloaded from it.</p>

      <div className="card"><p><b>In short:</b> Pro never renews by itself, so there is nothing to cancel. If you paid by mistake, paid twice, or Pro did not work for you, ask within 7 days and we refund the full amount to the UPI account you paid from.</p></div>

      <h2>1. Cancellation</h2>
      <p>PakkaBill Pro is a prepaid plan (<Biz k="monthly" /> a month or <Biz k="yearly" /> a year). It is <b>not</b> an automatic subscription: we never take money without you paying again yourself. When your plan ends, your account moves to the free plan; your bills, shops and data stay safe.</p>

      <h2>2. When you get a full refund</h2>
      <ul>
      <li>You paid twice for the same plan, or paid more than the price shown.</li>
      <li>Your payment reached us but Pro was not switched on within 3 working days.</li>
      <li>You ask within <b>7 days</b> of paying for a new plan, because Pro did not work as described for you.</li>
      <li>We stop a paid feature you have paid for (you get the unused part back).</li>
      </ul>

      <h2>3. When a refund is not given</h2>
      <ul>
      <li>More than 7 days after payment, for a plan that worked as described. The plan simply runs until its end date.</li>
      <li>Free trials and free days from offers (nothing was paid).</li>
      <li>Accounts closed for breaking the <a href="/terms">Terms</a>, such as making fake invoices.</li>
      </ul>

      <h2>4. How to ask</h2>
      <p>Open PakkaBill → <b>Help</b> → <i>Payment and Pro</i>, or write to us (see <a href="/contact">Contact us</a>), with your mobile number and the UPI transaction number (UTR). We reply within 2 working days.</p>

      <h2>5. How refunds are paid</h2>
      <p>Approved refunds go back to the same UPI account or bank account the payment came from, within <b>5 to 7 working days</b>. If a payment could not be matched to your account (for example a wrong UTR), we check it with our bank and refund it or switch Pro on, whichever you prefer.</p>

      <h2>6. Payments you did not make</h2>
      <p>If you see a payment to PakkaBill that you did not make, tell your bank and contact us at once.</p>

      <p className="muted">Pro is a digital service; nothing is shipped, so there is no shipping or delivery policy. Pro is available right after the payment is confirmed.</p>
    </InfoPage>
  );
}
