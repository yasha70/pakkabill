import InfoPage from '../_info/InfoPage';
import { Biz, BizIf } from '../_info/biz';

export const metadata = {
  title: "Contact us · PakkaBill",
  description: "Contact PakkaBill support and our grievance officer.",
};

export default function Contact() {
  return (
    <InfoPage here="/contact">
      <h1>Contact us</h1>
      <p>The fastest way to reach us is <b>Help</b> inside PakkaBill: it answers most questions straight away and passes the rest to a person, and you get the reply as a notification.</p>
      <a className="cta" href="/#/support">Open Help &amp; support</a>

      <div className="grid" style={{ marginTop: 22 }}>
      <div className="card"><b>Business</b><Biz k="name" /><BizIf of="address"><div><Biz k="address" /></div></BizIf></div>
      <BizIf of="email"><div className="card"><b>Email</b><Biz k="email" /></div></BizIf>
      <BizIf of="phone"><div className="card"><b>Phone / WhatsApp</b><Biz k="phone" /><div className="muted">10 am to 7 pm, Monday to Saturday</div></div></BizIf>
      <div className="card"><b>Reply time</b>Within 1 working day, usually within a few hours.</div>
      </div>

      <h2>Grievance officer</h2>
      <p>As required by the Information Technology Act, 2000 and its rules, and the Consumer Protection (E-Commerce) Rules, 2020, you can raise a complaint about PakkaBill, your data or a payment with our grievance officer:</p>
      <div className="card">
      <p style={{ margin: 0 }}><b><Biz k="grievance" /></b><br />
      <BizIf of="email"><span>Email: <Biz k="email" /><br /></span></BizIf>
      <BizIf of="address"><span>Address: <Biz k="address" /><br /></span></BizIf>
      Or write to us through <b>Help</b> in the app.</p>
      </div>
      <p>We acknowledge every complaint within <b>24 hours</b> and aim to resolve it within <b>15 days</b>.</p>

      <h2>Useful links</h2>
      <ul>
      <li><a href="/refund">Refunds and cancellation</a></li>
      <li><a href="/delete-account">Delete your account</a></li>
      <li><a href="/privacy">Privacy policy</a> · <a href="/terms">Terms and conditions</a></li>
      </ul>
    </InfoPage>
  );
}
