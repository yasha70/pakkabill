'use client';

import { useState } from 'react';

async function post(body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch('/api/auth', { method: 'POST', headers, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Something went wrong. Try again.');
  return j;
}

// Log this browser out too, if it was using the deleted account.
function forgetLogin(phone) {
  try {
    const a = JSON.parse(localStorage.getItem('pb-acct') || 'null');
    if (a?.user && phone.replace(/\D/g, '').slice(-10) === a.user.phone) {
      localStorage.removeItem('pb-acct');
      localStorage.removeItem('pb-sync');
    }
  } catch { /* ignore */ }
}

export default function DeleteForm() {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  async function submit(e) {
    e.preventDefault();
    if (!window.confirm('Delete this PakkaBill account and its cloud backups for good? This cannot be undone.')) return;
    const number = phone.trim();
    setBusy(true);
    setMsg({ ok: true, text: 'Deleting…' });
    try {
      const { token } = await post({ action: 'login', phone: number, password });
      await post({ action: 'delete', password }, token);
      forgetLogin(number);
      setPhone('');
      setPassword('');
      setMsg({ ok: true, text: 'Your PakkaBill account has been deleted.' });
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" autoComplete="on" onSubmit={submit}>
      <h2 style={{ marginTop: 0 }}>Delete now</h2>
      <label htmlFor="phone">Mobile number</label>
      <input type="tel" id="phone" inputMode="numeric" maxLength={14} autoComplete="username" placeholder="10-digit number" required value={phone} onChange={(e) => setPhone(e.target.value)} />
      <label htmlFor="pw">Password</label>
      <input type="password" id="pw" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />{' '}
      <button type="submit" disabled={busy}>Delete my account permanently</button>
      <p className={`msg ${msg ? (msg.ok ? 'ok' : 'bad') : ''}`} role="status">{msg?.text}</p>
    </form>
  );
}
