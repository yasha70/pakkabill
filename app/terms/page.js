import InfoPage from '../_info/InfoPage';
import { Biz } from '../_info/biz';

export const metadata = {
  title: "Terms and conditions · PakkaBill",
  description: "The terms for using PakkaBill.",
};

export default function Terms() {
  return (
    <InfoPage here="/terms">
      <h1>Terms and conditions</h1>
      <p className="muted">Last updated: 30 September 2026. These terms are an agreement between you and <b><Biz k="name" /></b> ("PakkaBill", "we", "us") for using the PakkaBill website (pakkabill.online) and the PakkaBill app for Android.</p>

      <div className="card"><p><b>In short:</b> PakkaBill is a tool that helps you make bills and understand your profit. You are responsible for the data you enter and for your own tax filings. Pro is a prepaid plan that does not renew by itself. You can stop using PakkaBill and delete your account at any time.</p></div>

      <h2>1. Who can use PakkaBill</h2>
      <p>You must be at least 18 years old and able to enter a contract under Indian law. If you use PakkaBill for a business, you confirm you are allowed to act for that business.</p>

      <h2>2. Your account</h2>
      <ul>
      <li>An account is optional for making bills on one device; it is needed for Pro, cloud backup and using PakkaBill on several devices.</li>
      <li>Give a mobile number you own and keep your password secret. You are responsible for what happens under your account. Tell us at once if you think someone else is using it.</li>
      <li>One person may hold one account. Do not create accounts to get extra free trials.</li>
      </ul>

      <h2>3. What PakkaBill does, and what it does not</h2>
      <ul>
      <li>PakkaBill works out bills, GST, and profit and loss from the details and files you give it. Results are only as correct as those inputs (for example, product costs you enter and the reports you download from Meesho or other marketplaces).</li>
      <li><b>PakkaBill is not a chartered accountant, tax adviser or legal adviser.</b> Its reports are to help you understand your business. Check your GST returns, income tax filings and invoices before you file or send them, and ask a qualified professional when in doubt.</li>
      <li>PakkaBill is not connected to, endorsed by or a partner of Meesho, Amazon, Flipkart, the GST Network or any government body. Their names are used only to describe which reports PakkaBill can read.</li>
      <li>Marketplaces change their report formats from time to time. We try to keep up, but a new format may not be read correctly until we update PakkaBill.</li>
      </ul>

      <h2>4. Your data</h2>
      <p>The bills, reports and details you add are yours. You give us only the permission we need to store them (if you turn on cloud backup) and to run the service. How we handle data is explained in the <a href="/privacy">Privacy policy</a>. Keep your own copy: use <i>My account → Download all my data</i> from time to time.</p>

      <h2>5. Free use, PakkaBill Pro and payment</h2>
      <ul>
      <li>PakkaBill has a free plan with limits shown in the app, and a paid plan, PakkaBill Pro, currently <Biz k="monthly" /> a month or <Biz k="yearly" /> a year (prices include any applicable taxes unless shown otherwise, and may change for future purchases; a plan you have already paid for is not affected).</li>
      <li>New accounts may get a free Pro trial for the number of days shown in the app. No payment details are needed for the trial and it simply ends.</li>
      <li>You pay by UPI to the account shown in the app and enter the UPI transaction number (UTR). Pro starts once the payment is confirmed, usually within a few hours.</li>
      <li><b>Plans do not renew automatically.</b> Nothing is charged again unless you choose to pay again. A new payment adds time on top of what is left.</li>
      <li>Refunds are covered by the <a href="/refund">Refund and cancellation policy</a>.</li>
      <li>In the app installed from Google Play, Pro cannot be bought; a Pro plan bought on the website works there when you log in.</li>
      </ul>

      <h2>6. Fair use</h2>
      <p>Do not use PakkaBill to make false or fake invoices, to evade tax, or for anything unlawful; do not try to break, overload, copy or resell the service, reach other people's data, or get around plan limits. We may suspend or close accounts that do, and report unlawful activity where the law requires.</p>

      <h2>7. Availability and changes</h2>
      <p>We work to keep PakkaBill running and your data safe, but the service is provided "as is" and may sometimes be unavailable (for example during updates or outages at our hosting providers). Bills saved on your device keep working offline. We may improve, change or remove features; if we stop a paid feature you have paid for, we will give a fair refund for the unused time.</p>

      <h2>8. Limitation of liability</h2>
      <p>To the extent the law allows, PakkaBill is not liable for indirect or consequential losses, such as lost profit, penalties or interest from tax filings, or losses from decisions made using PakkaBill reports. Our total liability for any claim is limited to the amount you paid us in the 12 months before the claim. Nothing in these terms limits rights you have as a consumer that cannot be limited by law.</p>

      <h2>9. Ending the agreement</h2>
      <p>You can stop using PakkaBill at any time and delete your account from <i>My account → Delete my account</i> or on the <a href="/delete-account">account deletion page</a>. We may end or suspend an account that breaks these terms, after telling you where reasonable.</p>

      <h2>10. Changes to these terms</h2>
      <p>We may update these terms. We will change the date at the top and, for important changes, show a note in the app. Using PakkaBill after the change means you accept the new terms.</p>

      <h2>11. Law, complaints and disputes</h2>
      <p>These terms are governed by the laws of India. For any complaint, contact our grievance officer (details on the <a href="/contact">Contact us</a> page); we acknowledge complaints within 24 hours and aim to resolve them within 15 days. If a dispute cannot be settled by talking, the courts at the place of our business address shown on the Contact page have jurisdiction, subject to your rights under the Consumer Protection Act, 2019.</p>
    </InfoPage>
  );
}
