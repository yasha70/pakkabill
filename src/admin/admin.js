// The admin panel: log in, the tabs, and everything they load from /api/admin.
let started = false;
export function startAdmin() {
  if (started) return;
  started = true;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const when = (t) => (t ? new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
  const day = (t) => (t ? new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

  let token = '';
  try { token = sessionStorage.getItem('pb-admin') || ''; } catch {}

  function toast(msg, bad) {
    document.querySelectorAll('.toast').forEach((x) => x.remove());
    const t = document.createElement('div');
    t.className = 'toast' + (bad ? ' bad' : '');
    t.setAttribute('role', 'status');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 4500);
  }

  async function api(action, extra = {}) {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: JSON.stringify({ action, ...extra }),
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && action !== 'login') { signOut(); throw new Error(data.error || 'Please log in again.'); }
    if (!res.ok) throw new Error(data.error || 'Server error (' + res.status + ')');
    return data;
  }

  function signOut() {
    token = '';
    try { sessionStorage.removeItem('pb-admin'); } catch {}
    $('#app').classList.add('hidden');
    $('#login').classList.remove('hidden');
  }

  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('#loginErr').textContent = '';
    try {
      token = (await api('login', { password: $('#pw').value })).token;
      try { sessionStorage.setItem('pb-admin', token); } catch {}
      $('#pw').value = '';
      start();
    } catch (err) { $('#loginErr').textContent = err.message; }
  });
  $('#logout').addEventListener('click', signOut);

  document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => show(b.dataset.tab)));
  function show(tab) {
    document.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    document.querySelectorAll('[data-panel]').forEach((p) => p.classList.toggle('hidden', p.dataset.panel !== tab));
    ({ overview: loadOverview, customers: loadUsers, payments: loadPayments, activity: loadActivity, visitors: loadVisitors, support: loadTickets, offers: loadOffers, settings: loadSettings })[tab]?.();
  }

  function stateBadge(s, o) {
    const cls = s === 'COMPLETED' ? 'pro' : s === 'REJECTED' || s === 'REFUNDED' ? 'bad' : 'wait';
    const label = { COMPLETED: o && o.paymentId ? 'Paid' : 'Approved', REJECTED: 'Rejected', PENDING: 'Waiting for you', REFUNDED: 'Refunded' }[s] || s;
    return `<span class="pill ${cls}">${esc(label)}</span>`;
  }
  const payRef = (o) => o.utr || (o.paymentId ? `Razorpay ${o.paymentId}${o.payMethod ? ' · ' + o.payMethod : ''}` : '—');
  function paymentsTable(list, withActions) {
    if (!list.length) return '<p class="empty">No payments yet.</p>';
    return `<table><thead><tr><th>Date</th><th>Mobile</th><th>Plan</th><th class="num">Amount</th><th>UTR / Razorpay</th><th>Status</th>${withActions ? '<th></th>' : ''}</tr></thead><tbody>${list
      .map((o) => `<tr><td>${when(o.createdAt)}</td><td><a href="#" data-cust="${esc(o.phone)}">${esc(o.phone)}</a></td><td>${o.plan === 'yearly' ? 'Yearly' : 'Monthly'}</td><td class="num">${money(o.amount / 100)}</td><td><code>${esc(payRef(o))}</code></td><td>${stateBadge(o.state, o)}</td>${
        withActions ? `<td>${o.state === 'PENDING' ? `<div class="actions"><button class="btn sm" data-approve="${esc(o.id)}">Approve</button><button class="btn danger sm" data-reject="${esc(o.id)}">Reject</button></div>` : ''}</td>` : ''
      }</tr>`)
      .join('')}</tbody></table>`;
  }

  async function loadOverview() {
    try {
      const [s, p] = await Promise.all([api('stats'), api('payments', { size: 5 })]);
      const n = (x) => Number(x || 0).toLocaleString('en-IN');
      $('#stats').innerHTML = [
        ['Customers', n(s.users), `+${n(s.newWeek)} this week`],
        ['Pro right now', n(s.pro), s.users ? `${((s.pro / s.users) * 100).toFixed(1)}% of customers` : ''],
        ['Earned this month', money(s.revenueMonth), ''],
        ['Earned in total', money(s.revenue), `${n(s.payers)} paying customers`],
        ['Active this week', n(s.activeWeek), `${n(s.activeToday)} today`],
        ['Open tickets', n(s.tickets ? s.tickets.active : 0), ''],
        ...(() => {
          // OTP SMS: today's count and the last 14 days (about 20 paise each with most SMS companies)
          const o = s.otp || {}, sms = o.sms || [], today = sms.length ? sms[sms.length - 1].sms : 0, two = sms.reduce((a, d) => a + d.sms, 0);
          return [['OTPs sent today', o.on ? n(today) : 'Off', o.on ? `${n(two)} in 14 days · about ${money(two * 0.2)}` : 'Turn on in Settings → OTP']];
        })(),
      ].map(([l, v, sub]) => `<div class="stat"><div class="l">${l}</div><div class="v">${v}</div>${sub ? `<div class="muted" style="font-size:12px;font-weight:600">${esc(sub)}</div>` : ''}</div>`).join('');
      const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const topS = Math.max(1, ...s.signups.map((d) => d.signups));
      $('#signups').innerHTML = s.signups.map((d) => `<div class="bar"><b>${d.signups || ''}</b><i style="height:${Math.round((d.signups / topS) * 110) + 3}px" title="${d.day} ${MN[d.month]}: ${d.signups} new"></i><span>${d.day}</span></div>`).join('');
      const fun = [['Signed up', s.users], ['Active this week', s.activeWeek], ['Ever paid', s.payers], ['Pro right now', s.pro]];
      $('#funnel').innerHTML = `<div class="funnel">${fun.map(([l, v]) => `<div><span>${l}</span><i style="width:${s.users ? Math.max(1, Math.round((v / s.users) * 100)) : 0}%"></i><b>${n(v)}</b></div>`).join('')}</div>`;
      $('#setupBanner').innerHTML = !s.paymentsReady
        ? `<div class="banner warn"><b>Payments are not switched on yet</b>, so every feature is free for everyone. Add your Razorpay keys or UPI ID in <b>Settings</b> to start selling Pro.</div>`
        : s.waiting
        ? `<div class="banner warn"><b>${s.waiting} payment${s.waiting > 1 ? 's' : ''} waiting for you.</b> Match the UTR in your bank or UPI app, then approve in <b>Payments</b>.</div>`
        : '<div class="banner ok">Payments are on. No payments waiting.</div>';
      if (s.tickets && s.tickets.needsReply) $('#setupBanner').innerHTML += `<div class="banner warn"><b>${s.tickets.needsReply} support ticket${s.tickets.needsReply > 1 ? 's' : ''} waiting for your reply.</b> Open <b>Support</b> to answer.</div>`;
      setTkBadge(s.tickets);
      const top = Math.max(1, ...s.series.map((m) => m.amount));
      $('#chart').innerHTML = s.series.map((m) => `<div class="bar"><b>${m.amount ? money(m.amount) : ''}</b><i style="height:${Math.round((m.amount / top) * 110) + 3}px" title="${esc(m.label)}: ${money(m.amount)}"></i><span>${esc(m.label)}</span></div>`).join('');
      const remind = (u, ended) => {
        const text = ended
          ? `Namaste${u.shopName ? ' ' + u.shopName : ''}! Your PakkaBill Pro plan ended on ${day(u.paidUntil)}. Renew in a minute from the Plan page to get unlimited bills, PDF and WhatsApp sharing back: ${location.origin}/#/plan`
          : `Namaste${u.shopName ? ' ' + u.shopName : ''}! Your PakkaBill Pro plan ends on ${day(u.paidUntil)}. Renew from the Plan page to keep unlimited bills, PDF and WhatsApp sharing: ${location.origin}/#/plan`;
        return `<li><span class="who"><b><a href="#" data-cust="${esc(u.phone)}">${esc(u.shopName || u.phone)}</a></b><span class="muted">${esc(u.phone)} · ${ended ? 'ended' : 'ends'} ${day(u.paidUntil)}</span></span><a class="btn sm wa" target="_blank" rel="noopener" href="https://wa.me/91${esc(u.phone)}?text=${encodeURIComponent(text)}">WhatsApp reminder</a></li>`;
      };
      $('#expiring').innerHTML = s.expiring.length || s.lapsed.length
        ? `<ul class="people">${s.expiring.map((u) => remind(u, false)).join('')}${s.lapsed.map((u) => remind(u, true)).join('')}</ul>`
        : '<p class="empty">Nobody to remind right now.</p>';
      $('#latest').innerHTML = paymentsTable(p.payments.slice(0, 5), false);
    } catch (e) { toast(e.message, true); }
  }


  // ---------- support tickets ----------
  const TK_STATUS = { open: 'Open', progress: 'In progress', waiting: 'Waiting for customer', resolved: 'Resolved', closed: 'Closed' };
  const TK_TOPIC = { bug: 'Something is not working', payment: 'Payment or Pro plan', bills: 'Bills, PDF or printing', gst: 'GST summary or GSTR-1', meesho: 'Seller tools', account: 'Login or account', idea: 'Suggestion', other: 'Something else' };
  const TK_QUICK = [
    ['Looking into it', 'Thank you for telling us. We are looking into this and will update you here shortly.'],
    ['Need screenshot', 'Could you please send a screenshot of the screen where this happens? Use the 📎 button below your reply box.'],
    ['Reopen app', 'We have released a fix. Please close PakkaBill fully and open it again, then check once more.'],
    ['Payment found', 'We found your payment and PakkaBill Pro is now active on your account. Thank you for choosing Pro!'],
    ['Payment not found', 'We could not find this payment yet. Please check the 12-digit UTR in your UPI app and send it again, or share a screenshot of the payment.'],
    ['Fixed', 'This is fixed now. Please check and let us know if you still face any problem.'],
  ];
  let tkFilter = 'active', tkOpen = '', tkTimer = null;
  const tkPill = (s) => `<span class="pill st-${esc(s)}">${esc(TK_STATUS[s] || s)}</span>`;
  const prPill = (p) => (p && p !== 'normal' ? `<span class="pill pr-${esc(p)}">${esc(p[0].toUpperCase() + p.slice(1))}</span>` : '');
  const ACT_LABEL = { update: 'Update PakkaBill now', refresh_plan: 'Refresh my plan', plan: 'Open Plan page', login: 'Log in', shop: 'Open Shop', reports: 'Open GST summary', gstr1: 'Open GSTR-1 JSON', new_bill: 'Make a new bill', items: 'Open Items', parties: 'Open Parties', listing: 'Open Meesho listing', lens: 'Open Meesho Lens', pnl: 'Open Meesho P&L', tickets: 'Open my tickets', help_center: 'Browse help topics', shops: 'Open Shops & cloud', labels: 'Open Labels & packing', crop: 'Open Label cropper', lowship: 'Open Low shipping image', autolist: 'Open Auto listing' };
  const PROB_LABEL = { pdf: 'PDF', print: 'Printing', limit: 'Bill limit', design: 'Design', logo: 'Logo', lost: 'Lost bills', paid_not_active: 'Paid, Pro not on', utr_error: 'UTR not accepted', renew: 'Renew', refund: 'Refund', tax_wrong: 'IGST/CGST', hsn: 'HSN/GST rate', gstr1: 'GSTR-1', listing: 'Meesho listing', pnl: 'Meesho P&L', lens: 'Meesho Lens', labels: 'Labels & packing', crop: 'Label cropper', lowship: 'Low shipping', autolist: 'Auto listing', blank: "App won't open", slow: 'App slow', button: 'Button broken', error: 'Error message', login: 'Log in', forgot: 'Forgot password', newphone: 'New phone', install: 'Install' };
  const hrs = (min) => (min == null ? '' : min < 60 ? `${min} min` : `${Math.round(min / 60)} h`);
  function waitTag(t) {
    if (!t.unreadAdmin || !['open', 'progress', 'waiting'].includes(t.status)) return '';
    const min = Math.round((Date.now() - t.updatedAt) / 60000);
    return min >= 30 ? `<span class="ai-tag${min >= 120 ? ' late' : ' human'}" title="Waiting for your reply">⏱ ${hrs(min)}</span>` : '';
  }
  function aiTag(t) {
    const a = t.ai;
    if (!a || !a.state || a.state === 'off') return '';
    if (a.feedback === 'solved' && t.status === 'resolved') return '<span class="ai-tag auto">✓ Solved by assistant</span>';
    if (a.state === 'pending') return Date.now() - t.updatedAt < 120000 ? '<span class="ai-tag wait">Assistant checking…</span>' : '<span class="ai-tag human">Needs you</span>';
    if (a.state === 'human' && ['open', 'progress', 'waiting'].includes(t.status) && t.unreadAdmin) return '<span class="ai-tag human">Needs you</span>';
    if (a.state === 'done') return '<span class="ai-tag auto">🤖 Auto-answered</span>';
    return '';
  }

  // ---------- assistant settings and phone alerts ----------
  let aiSettings = null, chatStats = null, customAnswers = [];
  // The chat assistant on the Help page: how many questions, and the ones it could not answer.
  function chatHtml(c) {
    if (!c || !c.questions) return '<div class="ai-stat">Chat assistant: no questions yet.</div>';
    const un = c.unanswered || [];
    return `<div class="ai-stat">Chat assistant: <b>${c.questions}</b> questions · answered <b>${c.answered || 0}</b> · not sure <b>${c.unsure || 0}</b>${c.ai ? ` · by Claude <b>${c.ai}</b>` : ''} · 👍 <b>${c.helpful || 0}</b> 👎 <b>${c.notHelpful || 0}</b></div>
      ${un.length ? `<details open><summary class="muted" style="cursor:pointer">Questions it could not answer (${un.length}): teach it the answer</summary><ul class="ai-unans">${un.map((x, i) => `<li>${esc(x.q)} <span class="muted">· ${ago(x.at)}</span> <button type="button" class="btn sec sm" data-teach="${i}">Answer this</button></li>`).join('')}</ul></details>` : ''}`;
  }
  // Answers the admin teaches the assistant; it uses them straight away.
  function taughtHtml() {
    const opts = Object.entries(ACT_LABEL).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('');
    return `<details${customAnswers.length ? '' : ''}><summary class="muted" style="cursor:pointer">Answers you taught the assistant (${customAnswers.length})</summary>
      <ul class="ai-taught">${customAnswers.map((a) => `<li><b>${esc(a.title)}</b><span class="muted">${esc(a.text.slice(0, 120))}${a.text.length > 120 ? '…' : ''}</span><span class="row" style="gap:6px"><button type="button" class="btn sec sm" data-edit="${esc(a.id)}">Edit</button><button type="button" class="btn danger sm" data-del="${esc(a.id)}">Delete</button></span></li>`).join('') || '<li class="muted">None yet. Use "Answer this" on a question above, or write one now.</li>'}</ul>
      <button type="button" class="btn sec sm" data-new-answer>+ Teach a new answer</button></details>
      <form class="ai-teach hidden" id="aiTeach">
        <h3>Teach the assistant</h3>
        <input type="hidden" name="aid">
        <label class="f">Question<input name="atitle" maxlength="140" placeholder="Can I add two shops in one account?" required></label>
        <label class="f"><span>Other ways people ask it <span class="muted">(one per line, optional)</span></span><textarea name="aq" rows="2" placeholder="two shops&#10;second shop"></textarea></label>
        <label class="f">Answer<textarea name="atext" rows="4" maxlength="1500" placeholder="Write the answer the customer should see." required></textarea></label>
        <label class="f">Button under the answer <span class="muted">(optional)</span><select name="aact"><option value="">No button</option>${opts}</select></label>
        <div class="row"><button class="btn" type="submit">Save answer</button><button class="btn sec" type="button" data-cancel>Cancel</button></div>
      </form>`;
  }
  function bindTeach(counts) {
    const form = $('#aiTeach'); if (!form) return;
    const open = (a) => {
      form.classList.remove('hidden');
      const f = form.elements;
      f.aid.value = a.id || ''; f.atitle.value = a.title || ''; f.atext.value = a.text || '';
      f.aq.value = (a.q || []).filter((x) => x !== String(a.title || '').toLowerCase()).join('\n');
      f.aact.value = (a.actions || [])[0] || '';
      form.scrollIntoView({ behavior: 'smooth', block: 'center' }); (a.title ? f.atext : f.atitle).focus();
    };
    $('#aiBar').onclick = async (e) => {
      const t = e.target.closest('[data-teach],[data-edit],[data-del],[data-new-answer],[data-cancel]'); if (!t) return;
      if (t.dataset.teach != null) open({ title: (chatStats.unanswered[+t.dataset.teach] || {}).q || '' });
      else if (t.dataset.edit) open(customAnswers.find((a) => a.id === t.dataset.edit) || {});
      else if ('newAnswer' in t.dataset) open({});
      else if ('cancel' in t.dataset) form.classList.add('hidden');
      else if (t.dataset.del && confirm('Delete this answer? The assistant will stop using it.')) {
        try { await api('deleteCustomAnswer', { id: t.dataset.del }); toast('Answer deleted.'); loadTickets(); } catch (err) { toast(err.message, true); }
      }
    };
    form.onsubmit = async (e) => {
      e.preventDefault();
      const f = form.elements;
      const answer = { id: f.aid.value || undefined, title: f.atitle.value, q: f.aq.value, text: f.atext.value, actions: f.aact.value ? [f.aact.value] : [] };
      try { await api('saveCustomAnswer', { answer }); toast('Saved. The assistant uses this answer from now on.'); loadTickets(); } catch (err) { toast(err.message, true); }
    };
  }
  function pushOK() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function b64(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); s += '==='.slice((s.length + 3) % 4); const r = atob(s); return Uint8Array.from(r, (c) => c.charCodeAt(0)); }
  async function adminPush() {
    if (!pushOK()) throw new Error('This browser cannot show notifications. Use Chrome on Android or a computer.');
    const p = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    if (p !== 'granted') throw new Error(p === 'denied' ? 'Notifications are blocked. Allow them for this site in the browser settings.' : 'Notifications were not turned on.');
    const reg = (await navigator.serviceWorker.getRegistration('/')) || (await navigator.serviceWorker.register('/sw.js'));
    await navigator.serviceWorker.ready;
    const { key } = await api('pushKey');
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
    await api('pushSub', { sub: sub.toJSON() });
    try { localStorage.setItem('pb-admin-push', '1'); } catch {}
  }
  // Which quick fixes customers see on the Help page, and how often they fix the problem.
  function qfHtml(qf) {
    const rows = Object.entries(qf || {}).filter(([, r]) => r.shown).sort((a, b) => b[1].shown - a[1].shown);
    if (!rows.length) return '';
    const shown = rows.reduce((n, [, r]) => n + r.shown, 0), solved = rows.reduce((n, [, r]) => n + (r.solved || 0), 0);
    return `<div class="ai-stat">Quick fixes on the Help page: shown <b>${shown}</b> · fixed it <b>${solved}</b>${shown ? ` (${Math.round((solved / shown) * 100)}%)` : ''}</div>
      <div class="ai-top" aria-label="Most asked">${rows.slice(0, 6).map(([k, r]) => `<span>${esc(PROB_LABEL[k] || k)}: ${r.shown}${r.solved ? ` · ${r.solved} fixed` : ''}</span>`).join('')}</div>`;
  }
  function renderAiBar(counts) {
    const s = aiSettings; if (!s) return;
    const alertsOn = pushOK() && Notification.permission === 'granted' && (() => { try { return localStorage.getItem('pb-admin-push') === '1'; } catch { return false; } })();
    $('#aiBar').innerHTML = `<div class="row">
        <label class="check"><input type="checkbox" id="aiAuto"${s.auto ? ' checked' : ''}><span><b>Auto-answer new tickets</b></span></label>
        <label class="check"${s.aiReady ? '' : ' title="Add ANTHROPIC_API_KEY in Vercel to use Claude"'}><input type="checkbox" id="aiAi"${s.ai && s.aiReady ? ' checked' : ''}${s.aiReady ? '' : ' disabled'}><span><b>Claude AI answers</b> <span class="muted">${s.aiReady ? esc(s.model) : 'not connected'}</span></span></label>
        <span class="row" style="gap:8px;margin-left:auto">${alertsOn ? '<span class="ai-tag auto">🔔 Phone alerts on</span><button class="btn sec sm" type="button" id="aiTest">Send test</button>' : '<button class="btn sm" type="button" id="aiPush">🔔 Alerts on this device</button>'}</span>
      </div>
      ${counts ? `<div class="ai-stat">Answered automatically: <b>${counts.autoAnswered || 0}</b> · Solved without you: <b>${counts.autoSolved || 0}</b> · Need you now: <b>${counts.needsReply || 0}</b>${counts.teamMinutes != null ? ` · Your usual first reply: <b>${hrs(counts.teamMinutes)}</b>` : ''}</div>` : ''}
      ${qfHtml(counts && counts.quickFix)}
      ${chatHtml(chatStats)}
      ${taughtHtml()}
      <form class="ai-wa" id="aiWa"><label class="f">Support WhatsApp <span class="muted">(optional, shown on the Help page)</span><input type="tel" name="wa" inputmode="tel" maxlength="14" placeholder="98765 43210" value="${esc(s.whatsapp || '')}"></label><button class="btn sec sm" type="submit">Save</button></form>
      ${s.aiReady ? '' : '<div class="muted">Built-in answers are on. For smarter answers in Hindi, Hinglish or English that can also read screenshots, add <code>ANTHROPIC_API_KEY</code> in Vercel → Settings → Environment Variables, then redeploy.</div>'}`;
    const save = async (whatsapp) => {
      try { aiSettings = (await api('saveAssistSettings', { auto: $('#aiAuto').checked, ai: $('#aiAi').checked || (!s.aiReady && s.ai), whatsapp })).settings; toast('Assistant settings saved.'); renderAiBar(counts); }
      catch (e) { toast(e.message, true); }
    };
    $('#aiWa').onsubmit = (e) => { e.preventDefault(); save(e.target.wa.value); };
    bindTeach(counts);
    $('#aiAuto').onchange = () => save();
    $('#aiAi').onchange = () => save();
    const pb = $('#aiPush');
    if (pb) pb.onclick = async () => { pb.disabled = true; try { await adminPush(); toast('Alerts are on. You will get new payments and tickets that need you on this device.'); renderAiBar(counts); } catch (e) { toast(e.message, true); pb.disabled = false; } };
    const tb = $('#aiTest');
    if (tb) tb.onclick = async () => { try { const r = await api('pushTest'); toast(r.sent ? 'Test sent. It should pop up in a few seconds.' : 'No device got it. Tap "Alerts on this device" again.', !r.sent); if (!r.sent) { try { localStorage.removeItem('pb-admin-push'); } catch {} renderAiBar(counts); } } catch (e) { toast(e.message, true); } };
  }

  function setTkBadge(c) {
    const b = $('#tkBadge'); if (!b || !c) return;
    b.hidden = !c.needsReply; b.textContent = c.needsReply || '';
  }
  async function loadTickets() {
    try {
      const { tickets, counts, chat, custom } = await api('tickets', { status: tkFilter, q: $('#tkQ').value });
      customAnswers = custom || [];
      setTkBadge(counts);
      if (!aiSettings) aiSettings = (await api('assistSettings')).settings;
      chatStats = chat || null;
      renderAiBar(counts);
      $('#tkList').innerHTML = tickets.length ? `<ul class="tk-list">${tickets.map((t) => `<li><button type="button" class="tk-row${t.unreadAdmin ? ' is-new' : ''}${t.id === tkOpen ? ' is-on' : ''}" data-tk="${esc(t.id)}">
          <span class="no">${t.unreadAdmin ? '<i class="dot" title="Waiting for your reply"></i>' : ''}${esc(t.no)}</span>
          <span class="sub">${esc(t.subject)}</span>
          <span class="row" style="gap:6px;justify-content:flex-end">${waitTag(t)}${t.tried ? '<span class="ai-tag tried" title="The customer tried the quick fix and it did not help">Quick fix didn\'t help</span>' : ''}${aiTag(t)}${prPill(t.priority)}${tkPill(t.status)}</span>
          <span class="meta">${esc(t.name || 'No name')} · ${esc(t.phone)}${t.guest ? ' · no account' : ''} · ${esc(TK_TOPIC[t.category] || t.category)} · ${ago(t.updatedAt)} · ${t.last.by === 'support' ? 'You: ' : t.last.by === 'assistant' ? 'Assistant: ' : ''}${esc(t.last.text || '')}</span>
        </button></li>`).join('')}</ul>`
        : `<p class="empty">${tkFilter === 'active' ? 'No open tickets. All caught up!' : 'No tickets here.'}</p>`;
    } catch (e) { toast(e.message, true); }
  }
  $('#tkFilter').addEventListener('click', (e) => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    tkFilter = b.dataset.f;
    document.querySelectorAll('#tkFilter [data-f]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    loadTickets();
  });
  $('#tkQ').addEventListener('input', () => { clearTimeout(tkTimer); tkTimer = setTimeout(loadTickets, 250); });
  $('#tkList').addEventListener('click', (e) => { const b = e.target.closest('[data-tk]'); if (b) openTicket(b.dataset.tk); });

  async function openTicket(id) {
    tkOpen = id;
    const box = $('#tkDetail');
    box.classList.remove('hidden'); $('#tkWrap').classList.add('has-open');
    box.innerHTML = '<p class="empty">Opening…</p>';
    try {
      const { ticket: t } = await api('ticket', { id });
      const d = t.diag || {};
      const wa = `https://wa.me/91${t.phone}?text=${encodeURIComponent(`Namaste${t.name ? ' ' + t.name : ''}! This is PakkaBill support about your ticket ${t.no}: "${t.subject}".`)}`;
      const diag = [['App version', d.app], ['Latest version', d.latest], ['Page', d.page], ['Plan', d.plan], ['Device', d.ua], ['Screen', d.screen], ['Installed app', d.installed], ['Online', d.online], ['Colours', d.theme], ['Language', d.lang]].filter(([, v]) => v);
      box.innerHTML = `<div class="tk-head"><div><span class="muted">${esc(t.no)} · ${esc(TK_TOPIC[t.category] || t.category)} · raised ${when(t.createdAt)}</span><h2>${esc(t.subject)}</h2></div>
          <button class="btn sec sm" type="button" id="tkClose">Close</button></div>
        <div class="tk-who"><b>${esc(t.name || 'No name')}</b><span class="muted">${esc(t.phone)} · ${t.guest ? 'no account (guest)' : 'PakkaBill account'}</span>
          <a class="btn sm wa" target="_blank" rel="noopener" href="${wa}">WhatsApp</a><a class="btn sec sm" href="tel:+91${esc(t.phone)}">Call</a></div>
        <div class="row" style="margin-bottom:12px">
          <label class="f" style="min-width:170px">Status<select id="tkStatus">${Object.entries(TK_STATUS).map(([k, v]) => `<option value="${k}"${k === t.status ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
          <label class="f" style="min-width:140px">Priority<select id="tkPrio">${['low', 'normal', 'high', 'urgent'].map((k) => `<option value="${k}"${k === t.priority ? ' selected' : ''}>${k[0].toUpperCase() + k.slice(1)}</option>`).join('')}</select></label>
        </div>
        <div class="tk-find" id="tkFind">${findingsHtml(t.ai)}</div>
        ${diag.length ? `<details><summary class="muted" style="cursor:pointer;margin-bottom:6px">Customer's app details</summary><dl class="tk-diag">${diag.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl></details>` : ''}
        <ol class="tk-thread" id="tkThread">${t.messages.map((m) => m.by === 'system'
          ? `<li class="tk-sys">${esc(m.text)} · ${when(m.at)}</li>`
          : `<li class="tk-msg ${m.by === 'support' ? 'sup' : m.by === 'assistant' ? 'bot' : 'cust'}"><div class="b">${esc(m.text)}${m.img ? `<img alt="Screenshot" data-img="${m.img}" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">` : ''}${m.actions ? `<div class="tk-chips">${m.actions.map((a) => `<span>${esc(ACT_LABEL[a] || a)}</span>`).join('')}</div>` : ''}</div><span class="m">${m.by === 'support' ? 'You' : m.by === 'assistant' ? '🤖 Assistant (automatic)' : esc(t.name || 'Customer')} · ${when(m.at)}</span></li>`).join('')}</ol>
        <form id="tkReply">
          <div class="tk-quick" aria-label="Quick replies">${TK_QUICK.map(([l], i) => `<button type="button" data-q="${i}">${esc(l)}</button>`).join('')}</div>
          <textarea id="tkText" rows="4" maxlength="2000" placeholder="Write your reply. The customer sees it in PakkaBill and gets a phone notification if they turned them on." aria-label="Reply"></textarea>
          <div class="tk-chips" id="tkActs"></div>
          <div class="row" style="margin-top:10px">
            <label class="f" style="min-width:210px">After sending, mark as<select id="tkAfter"><option value="progress">In progress</option><option value="waiting">Waiting for customer</option><option value="resolved">Resolved</option></select></label>
            <button class="btn" type="submit" style="align-self:flex-end">Send reply</button>
          </div>
        </form>`;
      const th = $('#tkThread'); th.scrollTop = th.scrollHeight;
      th.querySelectorAll('img[data-img]').forEach(async (img) => {
        try { const r = await api('ticketImage', { id: t.id, n: Number(img.dataset.img) }); img.src = r.image; img.onclick = () => { const lb = document.createElement('div'); lb.className = 'tk-lb'; lb.innerHTML = '<img alt="Screenshot">'; lb.firstChild.src = r.image; lb.onclick = () => lb.remove(); document.body.appendChild(lb); }; }
        catch { img.alt = 'Screenshot could not load'; }
      });
      $('#tkClose').onclick = () => { tkOpen = ''; box.classList.add('hidden'); $('#tkWrap').classList.remove('has-open'); loadTickets(); };
      box.querySelector('.tk-quick').onclick = (e) => { const b = e.target.closest('[data-q]'); if (!b) return; const q = TK_QUICK[+b.dataset.q]; $('#tkText').value = q[1]; if (q[0] === 'Payment found' || q[0] === 'Fixed') $('#tkAfter').value = 'resolved'; $('#tkText').focus(); };
      const set = async (patch) => { try { await api('ticketSet', { id: t.id, ...patch }); toast('Saved.'); openTicket(t.id); loadTickets(); } catch (e) { toast(e.message, true); } };
      $('#tkStatus').onchange = (e) => set({ status: e.target.value });
      $('#tkPrio').onchange = (e) => set({ priority: e.target.value });
      // buttons to send with the reply (from the assistant's suggestion)
      let acts = [];
      const drawActs = () => {
        $('#tkActs').innerHTML = acts.map((a, i) => `<span>${esc(ACT_LABEL[a] || a)}<button type="button" data-x="${i}" aria-label="Remove button">×</button></span>`).join('');
      };
      $('#tkActs').onclick = (e) => { const b = e.target.closest('[data-x]'); if (b) { acts.splice(+b.dataset.x, 1); drawActs(); } };
      const bindFind = () => {
        const sug = $('#tkSuggest'), run = $('#tkRun');
        if (sug) sug.onclick = async () => {
          sug.disabled = true; sug.textContent = 'Checking…';
          try {
            const r = await api('ticketDraft', { id: t.id });
            $('#tkFind').innerHTML = findingsHtml({ ...(t.ai || {}), findings: r.findings, summary: r.draft.summary || (t.ai || {}).summary, source: r.draft.source, aiError: r.draft.aiError, outcome: r.draft.outcome }, true);
            bindFind();
            $('#tkText').value = r.draft.text; acts = r.draft.actions || []; drawActs();
            $('#tkAfter').value = r.draft.outcome === 'answered' ? 'waiting' : 'progress';
            $('#tkText').focus();
            toast('Suggested reply added below. Edit it if you like, then send.');
          } catch (err) { toast(err.message, true); sug.disabled = false; sug.textContent = 'Re-check and suggest a reply'; }
        };
        if (run) run.onclick = async () => {
          run.disabled = true; run.textContent = 'Answering…';
          try { await api('ticketAssist', { id: t.id }); toast('The assistant answered the customer.'); openTicket(t.id); loadTickets(); }
          catch (err) { toast(err.message, true); run.disabled = false; run.textContent = 'Let the assistant answer'; }
        };
      };
      bindFind();
      $('#tkReply').onsubmit = async (e) => {
        e.preventDefault();
        const text = $('#tkText').value.trim(); if (!text) { toast('Write a reply first.', true); return; }
        const btn = e.target.querySelector('button[type=submit]'); btn.disabled = true;
        try {
          const r = await api('ticketReply', { id: t.id, message: text, status: $('#tkAfter').value, actions: acts });
          toast(r.ticket && r.ticket.pushed ? 'Reply sent to the app and to the customer\'s phone.' : 'Reply sent. The customer sees it in PakkaBill.');
          openTicket(t.id); loadTickets();
        } catch (err) { toast(err.message, true); btn.disabled = false; }
      };
      loadTickets();
    } catch (e) { box.innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
  }

  function findingsHtml(ai, fresh) {
    const a = ai || {};
    const src = a.source === 'ai' ? `Claude${a.model ? ' (' + esc(a.model) + ')' : ''}` : a.source === 'rules' ? 'built-in answers' : '';
    const outcome = { answered: 'answered the customer', escalate: 'handed it to you', ack: 'thanked the customer' }[a.outcome] || '';
    return `<h3>🤖 What the assistant found ${src ? `<span class="muted">· ${src}${outcome && !fresh ? ' · ' + outcome : ''}</span>` : ''}</h3>
      ${a.findings && a.findings.length ? `<ul>${a.findings.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="muted" style="margin:0">Not checked yet. Tap "Re-check" to look at this customer\'s account, payments and app.</p>'}
      ${a.summary ? `<p class="sum"><b>Summary:</b> ${esc(a.summary)}</p>` : ''}
      ${a.aiError ? `<p class="sum">Claude was unavailable (${esc(a.aiError)}), so the built-in answer was used.</p>` : ''}
      <div class="row"><button class="btn sec sm" type="button" id="tkSuggest">Re-check and suggest a reply</button><button class="btn sec sm" type="button" id="tkRun">Let the assistant answer</button></div>`;
  }

  function ago(t) {
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 60) return 'Just now';
    const h = Math.round(m / 60);
    if (h < 24) return `${h} hour${h > 1 ? 's' : ''} ago`;
    const d = Math.round(h / 24);
    return d < 30 ? `${d} day${d > 1 ? 's' : ''} ago` : day(t);
  }
  // ---------- customers (one page at a time) ----------
  let uf = 'all', upage = 0, qTimer;
  const planPill = (u) => (u.blocked ? '<span class="pill blk">Blocked</span> ' : '') + (u.pro ? (u.trial ? '<span class="pill wait">Trial</span>' : '<span class="pill pro">Pro</span>') : '<span class="pill free">Free</span>');
  const pager = (el, r, go) => {
    el.innerHTML = r.pages > 1 ? `<button class="btn sec sm" data-pg="${r.page - 1}" ${r.page <= 0 ? 'disabled' : ''}>‹ Previous</button><span>Page ${r.page + 1} of ${r.pages} · ${r.total.toLocaleString('en-IN')} in all</span><button class="btn sec sm" data-pg="${r.page + 1}" ${r.page + 1 >= r.pages ? 'disabled' : ''}>Next ›</button>` : r.total ? `<span>${r.total.toLocaleString('en-IN')} in all</span>` : '';
    el.onclick = (e) => { const b = e.target.closest('[data-pg]'); if (b && !b.disabled) go(Number(b.dataset.pg)); };
  };
  $('#ufilters').addEventListener('click', (e) => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    uf = b.dataset.f; upage = 0; $('#q').value = '';
    $('#ufilters').querySelectorAll('[data-f]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    loadUsers();
  });
  $('#q').addEventListener('input', () => { clearTimeout(qTimer); qTimer = setTimeout(() => { upage = 0; loadUsers(); }, 250); });
  async function loadUsers() {
    try {
      const r = await api('users', { filter: uf, q: $('#q').value, page: upage, size: 50 });
      $('#users').innerHTML = r.users.length
        ? `<table><thead><tr><th>Mobile</th><th>Shop</th><th>Plan</th><th>Pro until</th><th>Cloud</th><th>Last seen</th><th>Joined</th></tr></thead><tbody>${r.users
            .map((u) => `<tr class="click" data-open="${esc(u.phone)}"><td><b>${esc(u.phone)}</b>${u.verified ? ' <span title="Number verified by OTP" style="color:#12714b">✓</span>' : ''}</td><td>${esc(u.shopName) || '<span class="muted">—</span>'}${u.note ? ' <span title="Has a note">📝</span>' : ''}</td><td>${planPill(u)}</td><td>${u.paidUntil ? day(u.paidUntil) : '—'}</td><td>${u.cloud ? `${u.cloud.shops} shop${u.cloud.shops > 1 ? 's' : ''} · ${(u.cloud.bytes / 1048576).toFixed(1)} MB` : '<span class="muted">—</span>'}</td><td>${u.lastSeen ? ago(u.lastSeen) : '—'}</td><td>${day(u.createdAt)}</td></tr>`)
            .join('')}</tbody></table>${r.capped ? '<p class="muted">Showing the first 200 matches. Type more to narrow the search.</p>' : ''}`
        : '<p class="empty">No customers here.</p>';
      pager($('#upager'), r, (p) => { upage = p; loadUsers(); });
    } catch (e) { toast(e.message, true); }
  }
  $('#users').addEventListener('click', (e) => { const r = e.target.closest('[data-open]'); if (r) openCustomer(r.dataset.open); });

  $('#csv').addEventListener('click', async () => {
    const b = $('#csv'); b.disabled = true;
    try {
      const all = [];
      for (let p = 0; ; p++) {
        b.textContent = `Downloading… ${all.length}`;
        const r = await api('users', { filter: uf, q: $('#q').value, page: p, size: 200 });
        all.push(...r.users);
        if (p + 1 >= r.pages) break;
      }
      const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = [['Mobile', 'Shop', 'Name', 'Sells', 'Sells on', 'Orders a day', 'City', 'Signed up from', 'Plan', 'Pro until', 'Last plan', 'Last seen', 'Joined', 'Number verified', 'Blocked', 'Note']].concat(
        all.map((u) => { const p = u.profile || {}; return [u.phone, u.shopName, p.name, (p.sells || []).join(', '), (p.where || []).join(', '), p.orders, p.city, fromLabel(u.from), u.pro ? 'Pro' : 'Free', u.paidUntil ? day(u.paidUntil) : '', u.lastPlan, u.lastSeen ? day(u.lastSeen) : '', day(u.createdAt), u.verified ? 'Yes' : '', u.blocked ? 'Yes' : '', u.note]; }),
      );
      const blob = new Blob(['﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `pakkabill-customers-${uf}-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (e) { toast(e.message, true); }
    b.disabled = false; b.textContent = 'Download CSV';
  });

  // Where in the app a customer made their account (sent by pro.js as `from`).
  const FROM = { header: 'Top bar button', menu: 'Side menu card', account: 'My account page', plan: 'Plan page', bills: 'After saving a bill', pnl: 'Meesho P&L', download: 'After a download', claim: 'Claiming an offer' };
  const fromLabel = (f) => (f ? FROM[f] || (/^pro-/.test(f) ? 'Pro feature: ' + f.slice(4) : f) : '');
  function aboutShop(u) {
    const p = u.profile || {};
    const rows = [['Name', p.name], ['Sells', (p.sells || []).join(', ')], ['Sells on', (p.where || []).join(', ')], ['Orders a day', p.orders], ['City', p.city], ['Signed up from', fromLabel(u.from)]].filter((r) => r[1]);
    if (!rows.length) return `<div class="card"><h3 style="margin-top:0">About the shop</h3><p class="muted" style="margin:0">${u.profiled ? 'They chose not to share details.' : 'Not filled in yet.'}</p></div>`;
    return `<div class="card"><h3 style="margin-top:0">About the shop</h3><dl>${rows.map((r) => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl></div>`;
  }

  // ---------- one customer ----------
  const drawer = $('#cdrawer'), dback = $('#cback');
  function closeCustomer() { drawer.hidden = true; dback.hidden = true; drawer.innerHTML = ''; }
  dback.addEventListener('click', closeCustomer);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !drawer.hidden) closeCustomer(); });
  async function openCustomer(phone, notice = '') {
    drawer.hidden = false; dback.hidden = false;
    drawer.innerHTML = '<p class="muted">Loading…</p>';
    try {
      const c = await api('customer', { phone });
      const u = c.user;
      drawer.innerHTML = `<div class="dh"><div><h2 id="cname">${esc(u.shopName || u.phone)}</h2><p class="muted" style="margin:4px 0 0">${esc(u.phone)} · ${planPill(u)}</p></div><button class="btn sec sm" data-x>Close</button></div>
        ${notice}<div class="row" style="margin-bottom:12px">${/^\d{10}$/.test(u.phone) ? `<a class="btn sm wa" target="_blank" rel="noopener" href="https://wa.me/91${esc(u.phone)}">WhatsApp</a><a class="btn sec sm" href="tel:+91${esc(u.phone)}">Call</a>` : ''}</div>
        <div class="card"><dl>
          <dt>Plan</dt><dd>${u.pro ? `${u.trial ? 'Free trial' : 'Pro'} till ${day(u.paidUntil)}` : u.paidUntil ? `Free (Pro ended ${day(u.paidUntil)})` : 'Free, never paid'}</dd>
          <dt>Joined</dt><dd>${when(u.createdAt)}</dd>
          <dt>Last seen</dt><dd>${u.lastSeen ? when(u.lastSeen) : '—'}</dd>
          <dt>Mobile number</dt><dd>${u.phone === 'owner' ? '—' : u.verified ? '✓ Verified by OTP' : 'Not verified (made before OTP was on)'}</dd>
          <dt>Cloud backup</dt><dd>${u.cloud ? `${u.cloud.shops} shop${u.cloud.shops > 1 ? 's' : ''}, ${(u.cloud.bytes / 1048576).toFixed(1)} MB` : 'Off'}</dd>
          <dt>Notifications</dt><dd>${c.devices ? `On, ${c.devices} device${c.devices > 1 ? 's' : ''}` : 'Off'}</dd>
        </dl></div>
        ${aboutShop(u)}
        <div class="card"><h3 style="margin-top:0">Plan</h3><div class="actions"><button class="btn sec sm" data-grant="30">+1 month</button><button class="btn sec sm" data-grant="365">+1 year</button><button class="btn sec sm" data-grant="?">+ days…</button>${u.pro ? '<button class="btn danger sm" data-revoke>Remove Pro</button>' : ''}</div></div>
        <div class="card"><h3 style="margin-top:0">Send a notification</h3>${c.devices ? `<input type="text" id="ntitle" maxlength="80" placeholder="Title, e.g. Your payment is confirmed"><textarea id="nbody" rows="2" maxlength="300" placeholder="Message (optional)" style="margin-top:8px"></textarea><div class="row" style="margin-top:8px"><button class="btn sm" data-notify>Send to their phone</button></div>` : '<p class="muted" style="margin:0">This customer has not turned on notifications. Use WhatsApp instead.</p>'}</div>
        <div class="card"><h3 style="margin-top:0">Private note</h3><textarea id="cnote" rows="3" maxlength="1000" placeholder="Only you see this. E.g. Paid by cash, gave extra month">${esc(u.note)}</textarea><div class="row" style="margin-top:8px"><button class="btn sec sm" data-note>Save note</button></div></div>
        <div class="card"><h3 style="margin-top:0">Payments</h3>${c.orders.length ? `<ul class="log">${c.orders.map((o) => `<li><time>${when(o.createdAt)}</time><span>${money(o.amount / 100)} · ${o.plan === 'yearly' ? 'Yearly' : 'Monthly'} · ${o.utr ? 'UTR ' : ''}<code>${esc(payRef(o))}</code> ${stateBadge(o.state, o)}</span></li>`).join('')}</ul>` : '<p class="muted" style="margin:0">No payments.</p>'}</div>
        <div class="card"><h3 style="margin-top:0">Help requests</h3>${c.tickets.length ? `<ul class="log">${c.tickets.map((t) => `<li><time>${when(t.updatedAt)}</time><span>${esc(t.no || '')} ${esc(t.subject || '')} ${tkPill(t.status)}</span></li>`).join('')}</ul>` : '<p class="muted" style="margin:0">No help requests.</p>'}</div>
        <div class="card"><h3 style="margin-top:0">Account</h3><div class="actions"><button class="btn sec sm" data-reset>Reset password</button>${u.phone !== 'owner' ? `<button class="btn ${u.blocked ? 'sec' : 'danger'} sm" data-block="${u.blocked ? '0' : '1'}">${u.blocked ? 'Unblock account' : 'Block account'}</button>` : ''}</div><p class="muted" style="margin:8px 0 0">Blocking logs the customer out everywhere and stops them logging in. Bills on their phone keep working.</p></div>`;
      drawer.onclick = (e) => customerAction(e, u.phone);
      drawer.querySelector('[data-x]').focus();
    } catch (e) { drawer.innerHTML = `<p class="empty">${esc(e.message)}</p><button class="btn sec sm" data-x>Close</button>`; drawer.onclick = (ev) => { if (ev.target.closest('[data-x]')) closeCustomer(); }; }
  }
  async function customerAction(e, phone) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-x')) return closeCustomer();
    if (b.dataset.copy) { try { await navigator.clipboard.writeText(b.dataset.copy); toast('Password copied.'); } catch { prompt('Copy the password:', b.dataset.copy); } return; }
    try {
      if (b.dataset.grant) {
        const days = b.dataset.grant === '?' ? prompt('How many days of Pro to add?', '30') : b.dataset.grant;
        if (!days) return;
        const { user } = await api('grant', { phone, days: Number(days) });
        toast(`Pro now runs till ${day(user.paidUntil)}.`);
      } else if (b.hasAttribute('data-revoke')) {
        if (!confirm(`Remove Pro from ${phone} now? They go back to the free plan.`)) return;
        await api('revoke', { phone }); toast('Pro removed.');
      } else if (b.hasAttribute('data-reset')) {
        if (!confirm(`Make a new password for ${phone}? Their old password stops working and they are logged out everywhere.`)) return;
        const { password } = await api('resetPassword', { phone });
        const msg = `Namaste! Your new PakkaBill password is ${password}\n\nOpen PakkaBill, tap Log in, enter your mobile number ${phone} and this password. Then set your own password in My account → Change password.`;
        const box = `<div class="card pwbox"><h3 style="margin-top:0">New password for ${esc(phone)}</h3><p class="pwv">${esc(password)}</p>
          <p class="muted" style="margin:0 0 10px">Only 6 digits, so it is easy to type. Their old password no longer works, they are logged out everywhere, and after logging in they are asked to set their own.</p>
          <div class="actions"><button class="btn sm" data-copy="${esc(password)}">Copy password</button>${/^\d{10}$/.test(phone) ? `<a class="btn sm wa" target="_blank" rel="noopener" href="https://wa.me/91${esc(phone)}?text=${encodeURIComponent(msg)}">Send on WhatsApp</a>` : ''}</div></div>`;
        await openCustomer(phone, box);
        return;
      } else if (b.dataset.block) {
        const on = b.dataset.block === '1';
        if (on && !confirm(`Block ${phone}? They are logged out everywhere and cannot log in until you unblock them.`)) return;
        await api('block', { phone, blocked: on }); toast(on ? 'Account blocked.' : 'Account unblocked.');
      } else if (b.hasAttribute('data-note')) {
        await api('saveNote', { phone, note: $('#cnote').value }); toast('Note saved.'); return;
      } else if (b.hasAttribute('data-notify')) {
        const { sent } = await api('notify', { phone, title: $('#ntitle').value, body: $('#nbody').value });
        toast(sent ? `Sent to ${sent} device${sent > 1 ? 's' : ''}.` : 'Could not reach their phone. Try WhatsApp.', !sent); return;
      } else return;
      openCustomer(phone);
      if (!$('[data-panel="customers"]').classList.contains('hidden')) loadUsers();
    } catch (err) { toast(err.message, true); }
  }

  document.addEventListener('click', (e) => { const a = e.target.closest('[data-cust]'); if (a) { e.preventDefault(); openCustomer(a.dataset.cust); } });

  // ---------- visitors ----------
  let vr = 7;
  const PAGE_NAME = { '/#/': 'Home', '/#/pnl': 'Profit & Loss', '/#/bills': 'Bills', '/#/new': 'New bill', '/#/parties': 'Parties', '/#/items': 'Items', '/#/shop': 'Shop', '/#/shops': 'Shops & cloud', '/#/plan': 'Plan', '/#/account': 'My account', '/#/app': 'Get the app', '/#/support': 'Help', '/#/reports': 'GST summary', '/#/gstr1': 'GSTR-1', '/#/lens': 'Meesho Lens', '/#/autolist': 'Auto listing', '/#/listing': 'Meesho listing', '/terms': 'Terms page', '/privacy': 'Privacy page', '/about': 'About us', '/contact': 'Contact', '/refund': 'Refunds page', '/delete-account': 'Delete account page' };
  const bars = (list, name = (x) => x) => {
    if (!list.length) return '<p class="empty">No visits yet.</p>';
    const top = list[0].count;
    return `<div class="funnel">${list.map((x) => `<div><span title="${esc(x.name)}">${esc(name(x.name))}</span><i style="width:${Math.max(2, Math.round((x.count / top) * 100))}%"></i><b>${x.count.toLocaleString('en-IN')}</b></div>`).join('')}</div>`;
  };
  $('#vrange').addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (!b) return; vr = Number(b.dataset.r); $('#vrange').querySelectorAll('[data-r]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); loadVisitors(); });
  $('#vrefresh').addEventListener('click', () => loadVisitors());
  async function loadVisitors() {
    try {
      const v = await api('visitors', { range: vr });
      const n = (x) => Number(x || 0).toLocaleString('en-IN');
      const lbl = vr === 1 ? 'today' : `last ${vr} days`;
      $('#vstats').innerHTML = [
        ['On the site now', n(v.now), 'visits in the last 5 minutes'],
        ['Visitors today', n(v.today.visitors), `${n(v.today.visits)} visits · ${n(v.today.pv)} pages`],
        [`Visitors, ${lbl}`, n(v.week.visitors), `${n(v.week.visits)} visits · ${n(v.week.pv)} pages`],
        ['Visitors, 30 days', n(v.month.visitors), `${n(v.month.visits)} visits`],
        ['New vs returning', `${n(v.week.newVisitors)} / ${n(v.week.returning)}`, `visits in the ${lbl}`],
        ['Logged-in visits', n(v.week.loggedIn), `in the ${lbl}`],
        ['From outside India', n(v.week.abroad), v.week.visits ? `${Math.round((v.week.abroad / v.week.visits) * 100)}% of visits, ${lbl}` : `in the ${lbl}`],
        ['Bots kept out', n(v.week.bots + (v.gate ? v.gate.blocked + Math.max(0, v.gate.checked - v.gate.passed) : 0)), `blocked or not counted, ${lbl}`],
      ].map(([l, x, sub]) => `<div class="stat"><div class="l">${l}</div><div class="v">${x}</div><div class="muted" style="font-size:12px;font-weight:600">${esc(sub)}</div></div>`).join('');
      const topV = Math.max(1, ...v.series.map((d) => d.visits));
      $('#vchart').innerHTML = v.series.map((d) => `<div class="bar"><b style="font-size:10px">${d.visitors || ''}</b><i style="height:${Math.round((d.visits / topV) * 110) + 3}px" title="${d.day.slice(6)}/${d.day.slice(4, 6)}: ${d.visitors} visitors, ${d.visits} visits, ${d.pv} pages"></i><span style="font-size:10px">${Number(d.day.slice(6))}</span></div>`).join('');
      $('#vpages').innerHTML = bars(v.pages, (p) => PAGE_NAME[p] || p);
      $('#vsrc').innerHTML = bars(v.sources);
      $('#vcity').innerHTML = bars(v.cities);
      $('#vdev').innerHTML = bars(v.devices);
      const cn = (c) => { try { return c && c !== '??' ? new Intl.DisplayNames(['en'], { type: 'region' }).of(c) : 'Unknown'; } catch { return c; } };
      $('#vcty').innerHTML = bars(v.countries || [], cn);
      const b = v.bots || { reasons: [], countries: [], recent: [] };
      const g = v.gate || { blocked: 0, checked: 0, passed: 0, blockedFrom: [], checkedFrom: [] };
      const gateHtml = `<div class="funnel" style="margin-bottom:12px"><div><span>Stopped at the door (scripts, scanners)</span><i style="width:100%"></i><b>${n(g.blocked)}</b></div><div><span>Asked for the browser check</span><i style="width:100%"></i><b>${n(g.checked)}</b></div><div><span>Passed the check (real browsers)</span><i style="width:${g.checked ? Math.max(2, Math.round((g.passed / g.checked) * 100)) : 0}%"></i><b>${n(g.passed)}</b></div></div>
        <p class="muted" style="margin:0 0 10px;font-size:13px">Visitors from outside India get a one-second browser check before the website opens. Visitors in India, Google and WhatsApp previews never see it.</p>${g.blockedFrom.length ? `<h3 style="margin:0 0 6px;font-size:14px">Stopped, by country</h3>${bars(g.blockedFrom, cn)}` : ''}`;
      $('#vbots').innerHTML = gateHtml + (b.reasons.length
        ? `${bars(b.reasons)}<h3 style="margin:14px 0 6px;font-size:14px">From</h3>${bars(b.countries, cn)}
          <details style="margin-top:12px"><summary>Latest ${b.recent.length} bots</summary><div class="tablewrap" style="margin-top:8px"><table><thead><tr><th>Time</th><th>Why</th><th>Country</th><th>Page</th><th>Browser name</th></tr></thead><tbody>${b.recent.map((r) => `<tr><td>${when(r.t)}</td><td>${esc(r.why)}</td><td>${esc(cn(r.country))}</td><td>${esc(PAGE_NAME[r.path] || r.path)}</td><td style="white-space:normal;max-width:360px;font-size:12px">${esc(r.ua)}</td></tr>`).join('')}</tbody></table></div></details>`
        : '') || '<p class="empty">No bots caught yet.</p>';
      $('#vrecent').innerHTML = v.recent.length
        ? `<table><thead><tr><th>Time</th><th>Page</th><th>From</th><th>Device</th><th>City</th><th>Country</th><th>Who</th></tr></thead><tbody>${v.recent.map((r) => `<tr><td>${ago(r.t) === 'Just now' ? 'Just now' : when(r.t)}</td><td>${esc(PAGE_NAME[r.path] || r.path)}</td><td>${esc(r.src)}</td><td>${esc(r.dev)}</td><td>${esc(r.place)}</td><td>${esc(r.country ? cn(r.country) : '')}</td><td>${r.phone ? `<a href="#" data-cust="${esc(r.phone)}">${esc(r.phone)}</a>` : `<span class="muted">${r.isNew ? 'New visitor' : 'Returning visitor'}</span>`}</td></tr>`).join('')}</tbody></table>`
        : '<p class="empty">No visits yet. Visits appear here a few seconds after someone opens PakkaBill.</p>';
    } catch (e) { toast(e.message, true); }
  }

  async function loadActivity() {
    try {
      const { log } = await api('activity');
      $('#activity').innerHTML = log.length
        ? `<ul class="log">${log.map((x) => `<li><time>${when(x.t)}</time><span>${esc(x.what)}${x.phone ? ` · <a href="#" data-cust="${esc(x.phone)}">${esc(x.phone)}</a>` : ''}</span></li>`).join('')}</ul>`
        : '<p class="empty">Nothing yet. Actions you take in this panel show up here.</p>';
    } catch (e) { toast(e.message, true); }
  }

  // ---------- payments (one page at a time) ----------
  let payF = 'all', ppage = 0, pqTimer;
  $('#pq').addEventListener('input', () => { clearTimeout(pqTimer); pqTimer = setTimeout(() => { ppage = 0; loadPayments(); }, 250); });
  $('#pfilters').addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (!b) return; payF = b.dataset.f; ppage = 0; loadPayments(); });
  async function loadPayments() {
    try {
      const r = await api('payments', { status: payF, q: $('#pq').value, page: ppage, size: 50 });
      const F = [['all', 'All'], ['PENDING', 'Waiting'], ['COMPLETED', 'Approved'], ['REJECTED', 'Rejected'], ['REFUNDED', 'Refunded']];
      $('#pfilters').innerHTML = F.map(([k, l]) => `<button data-f="${k}" aria-pressed="${payF === k}">${l}<small>${(r.counts[k] || 0).toLocaleString('en-IN')}</small></button>`).join('');
      $('#payments').innerHTML = paymentsTable(r.payments, true);
      pager($('#ppager'), r, (p) => { ppage = p; loadPayments(); });
    } catch (e) { toast(e.message, true); }
  }
  $('#payments').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-approve],[data-reject]');
    if (!b) return;
    const approve = !!b.dataset.approve;
    const row = b.closest('tr');
    const utr = row ? row.children[4].textContent : '';
    if (!confirm(approve ? `Approve UTR ${utr}? Only do this after you have found this payment in your bank or UPI app.` : `Reject UTR ${utr}? The customer can then send a corrected number.`)) return;
    b.disabled = true;
    try {
      await api(approve ? 'approve' : 'reject', { id: approve ? b.dataset.approve : b.dataset.reject });
      toast(approve ? 'Approved. Pro is on for this customer.' : 'Rejected.');
      loadPayments();
    } catch (err) { toast(err.message, true); b.disabled = false; }
  });

  const form = $('#settingsForm');
  const BIZ = ['bizName', 'bizEmail', 'bizPhone', 'bizAddress', 'grievanceName'];
  async function loadSettings() {
    try {
      const { settings, otpEnv, gupshupHook } = await api('getSettings');
      form.monthly.value = settings.monthly;
      form.yearly.value = settings.yearly;
      form.freeBills.value = settings.freeBills;
      form.enforce.checked = !!settings.enforce;
      form.upiId.value = settings.upiId || '';
      const rz = settings.razorpay || {};
      form.rzpKeyId.value = rz.keyId || ''; form.rzpKeySecret.value = rz.keySecret || '';
      form.payeeName.value = settings.payeeName || '';
      form.trialDays.value = settings.trialDays == null ? 7 : settings.trialDays;
      form.syncFree.checked = !!settings.syncFree;
      BIZ.forEach((k) => { form[k].value = settings[k] || ''; });
      const g = settings.gst || {};
      form.gstProvider.value = g.provider === 'off' ? '' : g.provider || '';
      form.gstApiKey.value = g.apiKey || ''; form.gstClientId.value = g.clientId || ''; form.gstClientSecret.value = g.clientSecret || ''; form.gstSandbox.checked = !!g.sandbox;
      form.gstUrl.value = g.url || ''; form.gstHeader.value = g.header || '';
      gstShow();
      const o = settings.otp || {};
      form.otpOn.checked = !!o.on; form.otpProvider.value = o.provider || ''; form.otpKey.value = o.apiKey || ''; form.otpTemplate.value = o.templateId || '';
      form.otpSource.value = o.source || ''; form.otpAppName.value = o.appName || ''; form.otpButton.checked = !!o.button;
      $('#gsHook').value = gupshupHook ? location.origin + gupshupHook : '';
      // an SMS company in Vercel's environment variables works until one is chosen here
      const note = $('#otpEnvNote');
      note.hidden = !(otpEnv && !o.provider);
      note.innerHTML = otpEnv && !o.provider ? `OTP is <b>on</b> now through Vercel's environment variables (${esc(otpEnv)}). Choose a company here to manage it from this panel instead.` : '';
      otpShow();
    } catch (e) { toast(e.message, true); }
  }
  $('#rzpHook').value = location.origin + '/api/pay?razorpay=webhook';
  $('#rzpHookCopy').addEventListener('click', async () => { const v = $('#rzpHook').value; try { await navigator.clipboard.writeText(v); toast('Webhook address copied.'); } catch { prompt('Copy the webhook address:', v); } });
  $('#rzpTestBtn').addEventListener('click', async () => {
    const out = $('#rzpTestOut');
    out.textContent = 'Checking with Razorpay…';
    try {
      const r = await api('rzpTest', { keyId: form.rzpKeyId.value, keySecret: form.rzpKeySecret.value });
      out.textContent = r.live ? '✓ Keys work (live mode). Save settings to start taking payments.' : '✓ Keys work, but these are TEST keys: no real money is taken. Use rzp_live_ keys to sell.';
    } catch (e) { out.textContent = '✗ ' + e.message; }
  });
  function otpShow() {
    const p = form.otpProvider.value;
    document.querySelectorAll('[data-otp]').forEach((el) => { el.hidden = el.dataset.otp !== p; });
    document.querySelector('[data-otp-keys]').hidden = !p;
    document.querySelector('[data-otp-tpl]').hidden = !['msg91', '2factor', 'gupshup'].includes(p);
    document.querySelector('[data-otp-tpl-label]').textContent = p === '2factor' ? 'Template name (optional)' : 'Template ID';
  }
  form.otpProvider.addEventListener('change', otpShow);
  const otpForm = () => ({ on: form.otpOn.checked, provider: form.otpProvider.value, apiKey: form.otpKey.value, templateId: form.otpTemplate.value, source: form.otpSource.value, appName: form.otpAppName.value, button: form.otpButton.checked });
  // what a Gupshup failure reason means, in plain words
  function waHint(m) {
    const t = `${m.code || ''} ${m.reason || ''}`;
    if (/did not match|4003/i.test(t)) return form.otpButton.checked
      ? 'The code did not fit the template. Untick "Copy code button needs the code too", save and test again. Also check the Template ID is the long ID from Gupshup (not the template name) and the template has exactly one {{1}}.'
      : 'The code did not fit the template. Tick "My template has a Copy code button that needs the code too", save and test again.';
    if (/param|132000|1005/i.test(t)) return 'The template and the code do not match. Tick or untick "Copy code button needs the code too" and try again, and check the template has exactly one {{1}}.';
    if (/opt|sandbox|1008|not.*live/i.test(t)) return 'Your Gupshup app is still in sandbox: it can only send to numbers that joined it. Take the app live in Gupshup (with your own business number).';
    if (/balance|wallet|insufficient|credit|1003|1006/i.test(t)) return 'Add balance to your Gupshup wallet.';
    if (/not.*exist|not.*whatsapp|1002|131026|undeliver/i.test(t)) return 'This number cannot get WhatsApp messages (no WhatsApp, or it cannot receive business messages).';
    if (/template|132001|132015|paused|disabled|not approved/i.test(t)) return 'The template ID is wrong, not approved yet, or paused. Copy the ID of an APPROVED Authentication template.';
    if (/131049|ecosystem|spam|limit/i.test(t)) return 'WhatsApp held the message back (sending limits for a new number). Try again later.';
    return '';
  }
  const WA_LABEL = { submitted: 'Sent to Gupshup, no report yet', enqueued: 'Queued', sent: 'Sent', delivered: '✓ Delivered', read: '✓ Read', failed: '✗ Failed' };
  const waLine = (m) => `${WA_LABEL[m.status] || m.status}${m.reason ? ': ' + m.reason : ''}${m.code ? ` (code ${m.code})` : ''}`;
  async function waRefresh() {
    const box = $('#waList');
    try {
      const r = await api('otpRecent');
      if (!r.list.length) { box.textContent = 'No WhatsApp OTPs in the last 3 days.'; return; }
      box.innerHTML = (r.hookSeen ? '' : '<p style="margin:0 0 6px">No delivery report has come from Gupshup yet. Paste the delivery report address above in Gupshup to see what happens to each OTP.</p>') +
        '<table style="width:100%;font-size:.88rem"><tbody>' + r.list.map((m) => `<tr><td>${new Date(m.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(m.to)}</td><td>${esc(waLine(m))}${m.status === 'failed' && waHint(m) ? `<br><b>${esc(waHint(m))}</b>` : ''}</td></tr>`).join('') + '</tbody></table>';
    } catch (e) { box.textContent = e.message; }
  }
  $('#waRefresh').addEventListener('click', waRefresh);
  // "Find my templates": pick the approved template instead of copying its ID by hand
  $('#gsTplBtn').addEventListener('click', async () => {
    const box = $('#gsTplList'), b = $('#gsTplBtn');
    box.textContent = 'Asking Gupshup…'; b.disabled = true;
    try {
      const { templates } = await api('gupshupTemplates', { otp: otpForm() });
      const list = templates.sort((x, y) => (y.category === 'AUTHENTICATION') - (x.category === 'AUTHENTICATION') || (y.status === 'APPROVED') - (x.status === 'APPROVED'));
      box.innerHTML = list.length ? list.map((t, i) => `<div style="border:1px solid var(--rule,#ddd);border-radius:10px;padding:8px 10px;margin-top:6px;display:flex;gap:10px;align-items:center;justify-content:space-between">
          <div style="min-width:0"><b>${esc(t.name)}</b> <span class="muted">${esc(t.category)} · ${esc(t.language)} · ${esc(t.status)}</span><br><span class="muted" style="font-size:.85rem">${esc(t.text)}</span><br><code style="font-size:.8rem">${esc(t.id)}</code></div>
          <button class="btn ${t.status === 'APPROVED' ? '' : 'sec'} sm" type="button" data-use="${i}">Use this</button></div>`).join('')
        : 'No templates in this Gupshup app. Make an Authentication template in Gupshup first.';
      box.querySelectorAll('[data-use]').forEach((u) => u.addEventListener('click', () => {
        const t = list[+u.dataset.use];
        form.otpTemplate.value = t.id;
        toast(`Template "${t.name}" chosen. Save settings, then send a test OTP.`);
        if (t.status !== 'APPROVED') toast(`"${t.name}" is ${t.status}, not APPROVED yet.`, true);
      }));
    } catch (e) { box.textContent = '✗ ' + e.message; }
    b.disabled = false;
  });
  $('#gsHookCopy').addEventListener('click', async () => { const v = $('#gsHook').value; if (!v) return toast('Save the Gupshup settings first.', true); try { await navigator.clipboard.writeText(v); toast('Address copied.'); } catch { prompt('Copy the address:', v); } });
  // after a test: Gupshup's delivery report for that message, checked every 3 seconds for a minute
  async function waWatch(id, out, first) {
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      const { msg } = await api('otpStatus', { id }).catch(() => ({ msg: null }));
      if (!msg || msg.status === 'submitted') continue;
      out.textContent = first + '\n\nWhatsApp: ' + waLine(msg) + (msg.status === 'failed' && waHint(msg) ? '\n→ ' + waHint(msg) : '');
      if (['delivered', 'read', 'failed'].includes(msg.status)) return waRefresh();
    }
    out.textContent = first + '\n\nNo delivery report from Gupshup in a minute. If the message did not come: paste the delivery report address in Gupshup (above) and test again to see the reason, or open Gupshup → your app → Analytics/Logs for this message.';
  }
  $('#otpTryBtn').addEventListener('click', async () => {
    const out = $('#otpTryOut'), b = $('#otpTryBtn');
    out.hidden = false; out.textContent = 'Sending…'; b.disabled = true;
    try {
      const r = await api('otpTest', { phone: $('#otpTry').value, otp: otpForm() });
      if (r.via === 'whatsapp') {
        const first = `Gupshup accepted it (message ${r.id || 'without an ID'}). The WhatsApp message should say ${r.code}. Waiting for WhatsApp's delivery report…`;
        out.textContent = first;
        b.disabled = false;
        return waWatch(r.id, out, first.replace(' Waiting for WhatsApp\'s delivery report…', ''));
      }
      out.textContent = (r.via === 'whatsapp'
        ? ''
        : `✓ The SMS company accepted it. The SMS should say ${r.code}. If it does not come in a minute, check the balance and DLT approval in your SMS company's dashboard.`) + (form.otpOn.checked ? '' : ' Tick "Turn on OTP" and save to switch it on for customers.');
    } catch (e) { out.textContent = '✗ ' + e.message; }
    b.disabled = false;
  });
  function gstShow() { document.querySelectorAll('[data-gst]').forEach((el) => { el.hidden = el.dataset.gst !== form.gstProvider.value; }); }
  form.gstProvider.addEventListener('change', gstShow);
  $('#gstTryBtn').addEventListener('click', async () => {
    const out = $('#gstTryOut'), g = $('#gstTry').value.trim().toUpperCase();
    out.hidden = false; out.textContent = 'Looking up…';
    try {
      const r = await fetch('/api/config?gstin=' + encodeURIComponent(g)); const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Lookup failed');
      out.textContent = j.offline ? `Service is off. From the number: ${j.stateName}, PAN ${j.pan}, ${j.entity}.`
        : [j.legalName && 'Legal name: ' + j.legalName, j.tradeName && 'Trade name: ' + j.tradeName, j.address && 'Address: ' + j.address, j.status && 'Status: ' + j.status, j.type && 'Type: ' + j.type, j.regDate && 'Registered: ' + j.regDate, j.cached && '(saved answer)'].filter(Boolean).join('\n');
    } catch (e) { out.textContent = e.message; }
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('saveSettings', { monthly: form.monthly.value, yearly: form.yearly.value, freeBills: form.freeBills.value, enforce: form.enforce.checked, upiId: form.upiId.value, payeeName: form.payeeName.value, trialDays: form.trialDays.value, syncFree: form.syncFree.checked, biz: Object.fromEntries(BIZ.map((k) => [k, form[k].value])),
        razorpay: { keyId: form.rzpKeyId.value, keySecret: form.rzpKeySecret.value },
        gst: { provider: form.gstProvider.value, apiKey: form.gstApiKey.value, clientId: form.gstClientId.value, clientSecret: form.gstClientSecret.value, sandbox: form.gstSandbox.checked, url: form.gstUrl.value, header: form.gstHeader.value },
        otp: otpForm() });
      toast('Settings saved.');
    } catch (err) { toast(err.message, true); }
  });

  // ----- Offers, messages, coupons, gifts -----
  const AUD = { all: 'Everyone', free: 'Free users', pro: 'Pro users', guests: 'Not logged in', phones: 'Chosen numbers' };
  const TONE = { info: 'Information', offer: 'Offer', warn: 'Important' };
  const pf = $('#promoForm');
  const isoDay = (t) => (t ? new Date(t + 5.5 * 3600e3).toISOString().slice(0, 10) : '');
  function statusOf(x) {
    const now = Date.now();
    if (!x.active) return '<span class="pill free">Draft</span>';
    if (x.startAt && x.startAt > now) return `<span class="pill wait">Starts ${day(x.startAt)}</span>`;
    if (x.endAt && x.endAt < now) return '<span class="pill free">Ended</span>';
    return '<span class="pill pro">Live</span>';
  }
  function syncPromoForm() {
    $('#phonesField').classList.toggle('hidden', pf.audience.value !== 'phones');
    const trial = Number(pf.trialDays.value) > 0;
    $('#trialNote').classList.toggle('hidden', !trial);
    pf.cta.disabled = trial;
    $('#linkField').classList.toggle('hidden', trial || pf.cta.value !== 'link');
    $('#ctaLabelField').classList.toggle('hidden', trial || pf.cta.value === 'none');
  }
  ['audience', 'trialDays', 'cta'].forEach((n) => pf[n].addEventListener('input', syncPromoForm));
  function resetPromoForm() {
    pf.reset();
    pf.id.value = '';
    $('#promoFormTitle').textContent = 'Publish a message or offer';
    $('#promoSave').textContent = 'Publish';
    $('#promoCancel').classList.add('hidden');
    syncPromoForm();
  }
  $('#promoCancel').addEventListener('click', resetPromoForm);
  let promoCache = [];
  let couponCache = [];
  async function loadOffers() {
    try {
      const { promos, coupons } = await api('promos');
      promoCache = promos;
      couponCache = coupons;
      $('#promoList').innerHTML = promos.length
        ? `<table><thead><tr><th>Title</th><th>Style</th><th>Who</th><th>Free days</th><th>Status</th><th class="num">Claimed</th><th></th></tr></thead><tbody>${promos
            .map((p) => `<tr><td style="white-space:normal;min-width:200px"><b>${esc(p.title)}</b>${p.message ? `<div class="muted">${esc(p.message.slice(0, 90))}${p.message.length > 90 ? '…' : ''}</div>` : ''}</td><td>${TONE[p.tone]}</td><td>${AUD[p.audience]}${p.audience === 'phones' ? ` (${p.phones.length})` : ''}</td><td>${p.trialDays || '—'}</td><td>${statusOf(p)}</td><td class="num">${p.trialDays ? p.claims : '—'}</td>
              <td><div class="actions"><button class="btn sec sm" data-edit="${esc(p.id)}">Edit</button><button class="btn sec sm" data-toggle="${esc(p.id)}">${p.active ? 'Pause' : 'Make live'}</button><button class="btn danger sm" data-del="${esc(p.id)}">Delete</button></div></td></tr>`)
            .join('')}</tbody></table>`
        : '<p class="empty">Nothing published yet.</p>';
      $('#couponList').innerHTML = coupons.length
        ? `<table><thead><tr><th>Code</th><th>Discount</th><th>For</th><th class="num">Used</th><th>Status</th><th></th></tr></thead><tbody>${coupons
            .map((c) => `<tr><td><code>${esc(c.code)}</code></td><td>${c.kind === 'flat' ? money(c.value) + ' off' : c.value + '% off'}</td><td>${c.plans === 'both' ? 'Both plans' : c.plans === 'yearly' ? 'Yearly' : 'Monthly'}</td><td class="num">${c.used}${c.maxUses ? ' / ' + c.maxUses : ''}</td><td>${statusOf(c)}</td>
              <td><div class="actions"><button class="btn sec sm" data-share="${esc(c.code)}">Copy share text</button><button class="btn danger sm" data-cdel="${esc(c.code)}">Delete</button></div></td></tr>`)
            .join('')}</tbody></table>`
        : '<p class="empty">No coupons yet.</p>';
    } catch (e) { toast(e.message, true); }
  }
  pf.addEventListener('submit', async (e) => {
    e.preventDefault();
    const promo = Object.fromEntries(new FormData(pf));
    promo.active = pf.active.checked;
    promo.cta = pf.cta.value;
    try {
      await api('savePromo', { promo });
      toast(promo.id ? 'Saved.' : promo.active ? 'Published. Customers see it next time they open PakkaBill.' : 'Saved as a draft.');
      resetPromoForm();
      loadOffers();
    } catch (err) { toast(err.message, true); }
  });
  $('#promoList').addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const p = promoCache.find((x) => x.id === (b.dataset.edit || b.dataset.toggle || b.dataset.del));
    if (!p) return;
    try {
      if (b.dataset.edit) {
        pf.id.value = p.id; pf.title.value = p.title; pf.message.value = p.message; pf.tone.value = p.tone;
        pf.audience.value = p.audience; pf.phones.value = (p.phones || []).join(', '); pf.trialDays.value = p.trialDays;
        pf.cta.value = p.cta; pf.ctaLabel.value = p.ctaLabel; pf.link.value = p.link;
        pf.startAt.value = isoDay(p.startAt); pf.endAt.value = isoDay(p.endAt); pf.active.checked = p.active;
        $('#promoFormTitle').textContent = 'Edit message';
        $('#promoSave').textContent = 'Save changes';
        $('#promoCancel').classList.remove('hidden');
        syncPromoForm();
        pf.scrollIntoView({ behavior: 'smooth' });
      } else if (b.dataset.toggle) {
        await api('savePromo', { promo: { ...p, phones: (p.phones || []).join(','), startAt: isoDay(p.startAt), endAt: isoDay(p.endAt), active: !p.active } });
        loadOffers();
      } else if (b.dataset.del) {
        if (!confirm(`Delete "${p.title}"? Customers stop seeing it.`)) return;
        await api('deletePromo', { id: p.id });
        loadOffers();
      }
    } catch (err) { toast(err.message, true); }
  });

  const cf = $('#couponForm');
  cf.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const { coupon } = await api('saveCoupon', { coupon: Object.fromEntries(new FormData(cf)) });
      toast(`Coupon ${coupon.code} saved.`);
      cf.reset();
      loadOffers();
    } catch (err) { toast(err.message, true); }
  });
  $('#couponList').addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    try {
      if (b.dataset.share) {
        const c = couponCache.find((x) => x.code === b.dataset.share);
        const off = c.kind === 'flat' ? `${money(c.value)} off` : `${c.value}% off`;
        const text = `Get ${off} PakkaBill Pro with code ${c.code}${c.endAt ? ` (till ${day(c.endAt)})` : ''}. Open ${location.origin}/#/plan, pick a plan and enter the code.`;
        try { await navigator.clipboard.writeText(text); toast('Copied. Paste it on WhatsApp or Instagram.'); } catch { prompt('Copy this text:', text); }
      } else if (b.dataset.cdel) {
        if (!confirm(`Delete coupon ${b.dataset.cdel}?`)) return;
        await api('deleteCoupon', { code: b.dataset.cdel });
        loadOffers();
      }
    } catch (err) { toast(err.message, true); }
  });

  const gf = $('#giftForm');
  gf.audience.addEventListener('input', () => $('#giftPhones').classList.toggle('hidden', gf.audience.value !== 'phones'));
  gf.addEventListener('submit', async (e) => {
    e.preventDefault();
    const who = gf.audience.options[gf.audience.selectedIndex].text.toLowerCase();
    if (!confirm(`Give ${gf.days.value} days of Pro to ${who}?`)) return;
    try {
      const { count } = await api('gift', { audience: gf.audience.value, days: gf.days.value, phones: gf.phones.value });
      toast(`Done. ${count} account${count === 1 ? '' : 's'} got ${gf.days.value} extra days of Pro.`);
    } catch (err) { toast(err.message, true); }
  });

  // ----- This device -----
  const KAVYA = {
    name: 'Kavya Clothing',
    gstin: '23AZYPA2461L1Z4',
    stateCode: '23',
    address: 'Circular Road, opp. Bharatiya Vidyalaya\nNear Bachpan Play School, Kamla Ganj\nShivpuri, Madhya Pradesh 473551',
    logo: 'data:image/png;base64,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',
    template: 'royal',
    accent: '#252B6E',
  };
  function idb() {
    return new Promise((resolve, reject) => {
      const r = indexedDB.open('pakkabill', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  }
  async function saveBusiness(patch) {
    try {
      const db = await idb();
      const current = await new Promise((res, rej) => {
        const g = db.transaction('kv').objectStore('kv').get('business');
        g.onsuccess = () => res(g.result || {});
        g.onerror = () => rej(g.error);
      });
      await new Promise((res, rej) => {
        const t = db.transaction('kv', 'readwrite');
        t.objectStore('kv').put({ ...current, ...patch }, 'business');
        t.oncomplete = res;
        t.onerror = () => rej(t.error);
      });
    } catch {
      const k = 'pakkabill:business';
      const current = JSON.parse(localStorage.getItem(k) || '{}');
      localStorage.setItem(k, JSON.stringify({ ...current, ...patch }));
    }
  }
  async function ownerPro() {
    const r = await api('ownerSession');
    localStorage.setItem('pb-acct', JSON.stringify({ token: r.token, user: r.user }));
  }
  $('#owner').addEventListener('click', async () => {
    try { await ownerPro(); toast('Pro is on for this browser. Reopen PakkaBill to see it.'); } catch (e) { toast(e.message, true); }
  });
  $('#kavya').addEventListener('click', async () => {
    if (!confirm('Replace the shop name, GSTIN, address, logo and design on this device with Kavya Clothing?')) return;
    try {
      await ownerPro();
      await saveBusiness(KAVYA);
      toast('Done. Close any open PakkaBill tabs and open PakkaBill again.');
    } catch (e) { toast(e.message, true); }
  });

  function start() {
    $('#login').classList.add('hidden');
    $('#app').classList.remove('hidden');
    // links from phone alerts: /admin#support/<ticket id>, /admin#payments
    const m = /^#(support|payments)(?:\/(T[0-9A-Z]+))?$/.exec(location.hash);
    show(m ? m[1] : 'overview');
    if (m && m[2]) openTicket(m[2]);
  }
  window.addEventListener('hashchange', () => { if (token && !$('#app').classList.contains('hidden')) start(); });
  if (token) start();
}
