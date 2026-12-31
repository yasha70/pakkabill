import InfoPage from '../_info/InfoPage';

export const metadata = {
  title: "Privacy policy · PakkaBill",
  description: "How PakkaBill handles your data.",
};

export default function Privacy() {
  return (
    <InfoPage here="/privacy">
      <h1>Privacy policy</h1>
      <p className="muted">Last updated: 30 September 2026. This policy covers the PakkaBill website (pakkabill.online) and the PakkaBill app for Android.</p>

      <div className="card"><p><b>In short:</b> your bills stay on your phone unless you turn on cloud backup. We do not sell your data, we show no ads and we use no third-party tracking or analytics tools; we only count visits with our own simple counter (see section 2). You can download all your data and delete your account at any time.</p></div>

      <h2>1. What PakkaBill keeps on your device</h2>
      <p>The bills, estimates, parties (buyers and suppliers), items, shop details, logo and settings you enter are saved on your own phone or computer, inside PakkaBill. The files you upload to the Meesho tools (payment reports, order reports) are read on your device and are not sent to us.</p>

      <h2>2. What we keep on our servers</h2>
      <table><tbody>
      <tr><th>Data</th><th>Why</th><th>When</th></tr>
      <tr><td>Mobile number, shop name and password (stored only as a secure one-way hash)</td><td>Your PakkaBill login</td><td>When you create an account</td></tr>
      <tr><td>Plan details, and for each payment: amount, plan, UPI transaction number (UTR) and date</td><td>To switch on PakkaBill Pro and keep payment records</td><td>When you pay for Pro</td></tr>
      <tr><td>Your shops' bills, parties, items and settings</td><td>Cloud backup, so you can log in on another device and get your data back</td><td>Only if cloud backup is on</td></tr>
      <tr><td>Help requests: what you write, your mobile number, and basic app details (app version, browser, page)</td><td>To answer you and fix problems</td><td>When you ask for help</td></tr>
      <tr><td>A notification address from your browser</td><td>To send replies and plan reminders to your phone</td><td>Only if you allow notifications</td></tr>
      <tr><td>Visit counts: pages opened, the website you came from, device type (phone, computer, app), approximate city worked out from your connection, and a random visitor number saved on your device. If you are logged in, your mobile number is linked to your visits.</td><td>To see how many people use PakkaBill and which pages help them, so we can improve it</td><td>Each visit; kept for 90 days. No cookies, and the IP address itself is not stored</td></tr>
      <tr><td>A security cookie (<code>pb_ok</code>) for visitors outside India, showing their browser passed a quick check. It holds no personal data.</td><td>To keep automated bots and scanners away from PakkaBill</td><td>30 days</td></tr>
      <tr><td>IP address</td><td>Short-lived counters that stop abuse (for example too many login attempts)</td><td>Each request; not stored with your account</td></tr>
      </tbody></table>
      <p>We do not collect your contacts, location, photos, SMS or call logs. The Android app asks for no special permissions apart from the optional fingerprint/face app lock, which is checked by your phone; PakkaBill never sees your fingerprint or face.</p>

      <h2>3. Who processes the data</h2>
      <p>PakkaBill runs on <b>Vercel</b> (hosting) and <b>Neon</b> (database). All data travels over encrypted HTTPS connections. The website loads its fonts from <b>Google Fonts</b>. If AI answers are switched on in Help, the question you type is sent to <b>Anthropic</b> to write the answer. Payments are made directly between your UPI app and our bank account; we never see your UPI PIN or bank details. We do not sell or rent your data to anyone, and we do not share it for advertising.</p>

      <h2>4. How long we keep it</h2>
      <ul>
      <li>Account and cloud backups: until you delete them or your account.</li>
      <li>Login sessions: up to 180 days, or until you log out.</li>
      <li>Payment records: as long as Indian tax law requires (up to 8 years), even after the account is deleted.</li>
      <li>Help requests: kept so we can follow up on problems; ask us in Help &amp; support and we will delete them.</li>
      </ul>

      <h2>5. Your choices and rights</h2>
      <ul>
      <li><b>See and download your data:</b> PakkaBill → My account → <i>Download all my data</i>.</li>
      <li><b>Correct it:</b> edit your shop, bills, parties and items in the app at any time.</li>
      <li><b>Stop cloud backup:</b> Shops &amp; cloud → turn off automatic backup, or delete a shop's backup.</li>
      <li><b>Delete your account:</b> PakkaBill → My account → <i>Delete my account</i>, or on the <a href="/delete-account">account deletion page</a>. This removes your login, plan and all cloud backups.</li>
      </ul>

      <h2>6. Children</h2>
      <p>PakkaBill is a business tool for sellers aged 18 and over. We do not knowingly collect data from children.</p>

      <h2>7. Security</h2>
      <p>Passwords are stored only as salted hashes, logins use random session keys, all traffic is encrypted, and each account can only read its own data. No system is perfect; if we ever find a breach that affects you, we will tell you.</p>

      <h2>8. Changes and contact</h2>
      <p>If this policy changes, we will update the date above and show a note in the app. For any privacy question or complaint (including under India's Digital Personal Data Protection Act, 2023), write to us through <b>Help &amp; support</b> in PakkaBill or contact our grievance officer (details on the <a href="/contact">Contact us</a> page). We aim to reply within 7 days.</p>
    </InfoPage>
  );
}
