import InfoPage from '../_info/InfoPage';
import DeleteForm from './DeleteForm';

export const metadata = {
  title: "Delete your account · PakkaBill",
  description: "Delete your PakkaBill account and cloud backups.",
};

export default function DeleteAccount() {
  return (
    <InfoPage here="/delete-account">
      <h1>Delete your PakkaBill account</h1>
      <p>You can delete your account in the app (PakkaBill → <b>My account</b> → <b>Delete my account</b>) or right here.</p>

      <div className="card">
      <h2 style={{ marginTop: 0 }}>What is deleted</h2>
      <ul>
      <li>Your login (mobile number and password) and your plan, including any Pro time left.</li>
      <li>Every shop saved in cloud backup: bills, parties, items and settings.</li>
      <li>Phone notification settings for your account.</li>
      </ul>
      <h2>What is kept</h2>
      <ul>
      <li>Payment records (amount, date, UPI transaction number), for as long as Indian tax law requires.</li>
      <li>Help requests you sent us (ask us in Help &amp; support and we will delete them too).</li>
      <li>Bills saved on your own phone or computer stay there until you delete them in the app or uninstall it.</li>
      </ul>
      </div>

      <DeleteForm />
      <p className="muted">Forgot your password? Open Help &amp; support in PakkaBill and ask us to delete your account; we will check it is your number and delete it within 7 days. See also our <a href="/privacy">privacy policy</a>.</p>
    </InfoPage>
  );
}
