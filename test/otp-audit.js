// OTP by SMS (api/_lib/otp.js): off until a provider is set, the request each provider gets, and the
// code checks (wrong code, tries, used once, purpose). Run: node test/otp-audit.js
process.env.PB_DEV_MEMORY_DB = '1';
const otp = require('../server/lib/otp');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const ENV = ['OTP_PROVIDER', 'FAST2SMS_API_KEY', 'MSG91_AUTH_KEY', 'MSG91_TEMPLATE_ID', 'TWOFACTOR_API_KEY', 'TWOFACTOR_TEMPLATE', 'GUPSHUP_API_KEY', 'GUPSHUP_TEMPLATE_ID', 'GUPSHUP_SOURCE', 'GUPSHUP_APP_NAME'];
const set = (o) => { ENV.forEach((k) => delete process.env[k]); Object.assign(process.env, o); };
let sent = [];
global.fetch = async (url, opts = {}) => { sent.push({ url: String(url), opts }); return { ok: true, status: 200, text: async () => '{"return":true,"type":"success","Status":"Success"}' }; };
const lastCode = () => { const u = sent[sent.length - 1].url; return (/variables_values=(\d{6})/.exec(u) || /otp=(\d{6})/.exec(u) || /\/SMS\/\d{10}\/(\d{6})/.exec(u) || [])[1]; };

(async () => {
  set({}); ok(!(await otp.enabled()), 'off with nothing set');
  set({ OTP_PROVIDER: 'fast2sms' }); ok(!(await otp.enabled()), 'off when the key is missing');
  set({ OTP_PROVIDER: 'msg91', MSG91_AUTH_KEY: 'k' }); ok(!(await otp.enabled()), 'msg91 needs the template id too');
  const PD = process.env.PB_DEV_MEMORY_DB; delete process.env.PB_DEV_MEMORY_DB;
  set({ OTP_PROVIDER: 'test' }); ok(!(await otp.enabled()), 'the test provider never works on the live site');
  process.env.PB_DEV_MEMORY_DB = PD;

  let n = 0;
  for (const [cfg, check] of [
    [{ OTP_PROVIDER: 'fast2sms', FAST2SMS_API_KEY: 'F2S' }, (r) => r.url.startsWith('https://www.fast2sms.com/dev/bulkV2?route=otp&variables_values=') && /numbers=98\d{8}$/.test(r.url) && r.opts.headers.authorization === 'F2S'],
    [{ OTP_PROVIDER: 'msg91', MSG91_AUTH_KEY: 'M91', MSG91_TEMPLATE_ID: 'tpl1' }, (r) => r.url.startsWith('https://control.msg91.com/api/v5/otp?template_id=tpl1&mobile=9198') && r.opts.method === 'POST' && r.opts.headers.authkey === 'M91'],
    [{ OTP_PROVIDER: '2factor', TWOFACTOR_API_KEY: 'TF', TWOFACTOR_TEMPLATE: 'PakkaBill' }, (r) => /^https:\/\/2factor\.in\/API\/V1\/TF\/SMS\/98\d{8}\/\d{6}\/PakkaBill$/.test(r.url)],
  ]) {
    set(cfg); sent = [];
    const phone = '98765432' + String(10 + n++);
    ok(await otp.enabled(), cfg.OTP_PROVIDER + ': on');
    await otp.send(phone, 'signup', '1.1.1.' + n);
    ok(sent.length === 1 && check(sent[0]), cfg.OTP_PROVIDER + ': request ' + (sent[0] && sent[0].url));
    const code = lastCode();
    ok(/^\d{6}$/.test(code), cfg.OTP_PROVIDER + ': a 6-digit code');
    await otp.check(phone, 'login', code).then(() => ok(false, 'a sign-up code must not log in'), () => ok(true, ''));
    await otp.send(phone, 'signup', '1.1.1.' + n);
    const c2 = lastCode();
    const wrong = c2 === '000000' ? '111111' : '000000';
    await otp.check(phone, 'signup', wrong).then(() => ok(false, 'wrong code accepted'), (e) => ok(/4 tries left/.test(e.message), 'wrong code: ' + e.message));
    await otp.check(phone, 'signup', c2).then(() => ok(true, ''), (e) => ok(false, 'right code refused: ' + e.message));
    await otp.check(phone, 'signup', c2).then(() => ok(false, 'a code works only once'), () => ok(true, ''));
  }
  // five wrong tries use the code up, and sending is limited (3 in 10 minutes for a number)
  set({ OTP_PROVIDER: 'fast2sms', FAST2SMS_API_KEY: 'F2S' }); sent = [];
  await otp.send('9123456789', 'login', '2.2.2.2'); const c = lastCode();
  for (let i = 0; i < 5; i++) await otp.check('9123456789', 'login', c === '000000' ? '111111' : '000000').catch(() => {});
  await otp.check('9123456789', 'login', c).then(() => ok(false, 'code still works after 5 wrong tries'), () => ok(true, ''));
  await otp.send('9123456789', 'login', '2.2.2.2'); await otp.send('9123456789', 'login', '2.2.2.2');
  await otp.send('9123456789', 'login', '2.2.2.2').then(() => ok(false, 'a 4th SMS in 10 minutes was sent'), (e) => ok(e.status === 429, 'SMS limit per number'));
  // a provider that says no
  global.fetch = async () => ({ ok: true, status: 200, text: async () => '{"return":false,"message":"Invalid key"}' });
  await otp.send('9234567890', 'login', '3.3.3.3').then(() => ok(false, 'failed SMS reported as sent'), (e) => ok(e.status === 502, 'a failed SMS is reported'));

  // ---- the whole flow through /api/auth: sign-up, forgot password, verify an older account, delete ----
  global.fetch = async (url, opts = {}) => { sent.push({ url: String(url), opts }); return { ok: true, status: 200, text: async () => '{"return":true}' }; };
  set({ OTP_PROVIDER: 'fast2sms', FAST2SMS_API_KEY: 'F2S' });
  const auth = require('../server/routes/auth');
  let ipN = 0;
  const call = (body, token) => new Promise((resolve) => {
    const res = { statusCode: 0, headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(t) { resolve({ status: this.statusCode, ...JSON.parse(t) }); } };
    auth({ method: 'POST', body, headers: { 'x-forwarded-for': '10.0.' + (ipN++ % 250) + '.1', ...(token ? { authorization: 'Bearer ' + token } : {}) } }, res);
  });
  const P = '9000000001';
  let r = await call({ action: 'signup', phone: P, password: 'secret1' });
  ok(r.status === 400 && /code/.test(r.error), 'sign-up without an OTP is refused: ' + r.error);
  r = await call({ action: 'otpSend', phone: P, purpose: 'signup' }); ok(r.sent, 'sign-up OTP sent');
  r = await call({ action: 'signup', phone: P, password: 'secret1', otp: lastCode(), shopName: 'Test' });
  ok(r.token && r.user.verified, 'sign-up with OTP makes a verified account');
  const t1 = r.token;
  r = await call({ action: 'otpSend', phone: P, purpose: 'signup' }); ok(r.status === 409, 'no sign-up OTP for a number that has an account');
  // website only for now: the Android app signs up with number and password, no OTP
  const appSignup = (body) => new Promise((resolve) => {
    const res = { statusCode: 0, setHeader() {}, end(t) { resolve({ status: this.statusCode, ...JSON.parse(t) }); } };
    auth({ method: 'POST', body, headers: { 'x-forwarded-for': '10.9.9.9', 'user-agent': 'PakkaBillApp/3.4 (Android; store=play)' } }, res);
  });
  r = await appSignup({ action: 'signup', phone: '9000000077', password: 'apppass1' });
  ok(r.token && !r.user.verified, 'Android app sign-up works without OTP: ' + r.error);
  r = await call({ action: 'signup', phone: '9000000078', password: 'webpass1' });
  ok(r.status === 400, 'a website sign-up still needs the OTP');
  // forgot password
  r = await call({ action: 'otpSend', phone: '9000000099', purpose: 'reset' }); ok(r.status === 404, 'no reset OTP for an unknown number');
  r = await call({ action: 'otpSend', phone: P, purpose: 'reset' }); ok(r.sent, 'reset OTP sent');
  const rc = lastCode();
  r = await call({ action: 'otpReset', phone: P, otp: rc, newPassword: '123' }); ok(r.status === 400 && /6 characters/.test(r.error), 'short new password refused');
  r = await call({ action: 'otpLogin', phone: P, otp: rc }); ok(r.status === 400, 'a reset code does not log in');
  r = await call({ action: 'otpSend', phone: P, purpose: 'reset' }); const rc2 = lastCode();
  r = await call({ action: 'otpReset', phone: P, otp: rc2, newPassword: 'newpass1' }); ok(r.token && r.user.verified, 'password reset with OTP logs in: ' + r.error);
  const t2 = r.token;
  r = await call({ action: 'login', phone: P, password: 'newpass1' }); ok(!!r.token, 'the new password works');
  r = await call({ action: 'login', phone: P, password: 'secret1' }); ok(r.status === 401, 'the old password does not');
  r = await call({ action: 'profile', skip: true }, t1); ok(r.status === 401, 'other devices are logged out after a reset');
  // an older account (made with OTP off) verifies its number from My account
  const core = require('../server/lib/core');
  const Q = '9000000002';
  await core.saveUser({ phone: Q, pass: await core.hashPassword('oldpass1'), createdAt: Date.now(), paidUntil: 0 });
  r = await call({ action: 'login', phone: Q, password: 'oldpass1' }); ok(r.token && !r.user.verified, 'older account is not verified');
  const tq = r.token;
  r = await call({ action: 'otpSend', purpose: 'verify' }); ok(r.status === 401, 'verify OTP needs a login');
  r = await call({ action: 'otpSend', phone: P, purpose: 'verify' }, tq); ok(r.sent && sent[sent.length - 1].url.includes(Q), 'verify OTP goes to the account\'s own number, not the one sent');
  r = await call({ action: 'verify', otp: '00000' + (lastCode() === '000000' ? '1' : '0') }, tq); ok(r.status === 401, 'wrong verify OTP refused');
  r = await call({ action: 'otpSend', purpose: 'verify' }, tq);
  r = await call({ action: 'verify', otp: lastCode() }, tq); ok(r.user && r.user.verified, 'older account verified: ' + r.error);
  r = await call({ action: 'otpSend', purpose: 'verify' }, tq); ok(r.status === 400, 'no second verify for a verified number');
  // delete the account with an OTP instead of the password
  await require('../server/lib/db').cmd(['DEL', `rl:otp:ph:${P}`]); // 3 SMS per number in 10 minutes were used above
  r = await call({ action: 'delete', otp: '123456' }, t2); ok(r.status >= 400, 'delete with an OTP that was never sent is refused');
  r = await call({ action: 'otpSend', purpose: 'delete' }, t2);
  r = await call({ action: 'delete', otp: lastCode() }, t2); ok(r.deleted, 'account deleted with OTP: ' + r.error);
  r = await call({ action: 'login', phone: P, password: 'newpass1' }); ok(r.status === 401, 'deleted account cannot log in');
  // ---- the admin panel switch (Settings > OTP by SMS) ----
  const db = require('../server/lib/db');
  const setAdmin = async (o) => { await db.setJSON('settings', { ...(await core.getSettings(true)), otp: o }); core.forgetSettings(); };
  set({});
  await setAdmin({ on: true, provider: 'msg91', apiKey: 'AK' }); ok(!(await otp.enabled()), 'admin: MSG91 without a template stays off');
  await setAdmin({ on: true, provider: '2factor', apiKey: 'TFK', templateId: 'PB' }); ok(await otp.enabled(), 'admin: on with a company and key');
  sent = [];
  await require('../server/lib/db').cmd(['DEL', 'rl:otp:ph:9000000003']);
  await otp.send('9000000003', 'signup', '4.4.4.4');
  ok(/^https:\/\/2factor\.in\/API\/V1\/TFK\/SMS\/9000000003\/\d{6}\/PB$/.test(sent[0] && sent[0].url), 'admin: SMS goes through the admin\'s company and key');
  set({ OTP_PROVIDER: 'fast2sms', FAST2SMS_API_KEY: 'F2S' });
  await setAdmin({ on: false, provider: '2factor', apiKey: 'TFK' }); ok(!(await otp.enabled()), 'admin: switched off wins over Vercel variables');
  await setAdmin({}); ok(await otp.enabled(), 'no company in admin: Vercel variables still work');
  set({});
  ok(!(await otp.enabled()), 'nothing anywhere: off');
  // the admin's test SMS checks the typed settings before saving
  await otp.test('9000000004', { provider: 'msg91', apiKey: 'AK' }).then(() => ok(false, 'test SMS without template'), (e) => ok(/Template ID/.test(e.message), 'test SMS asks for the MSG91 template'));
  sent = [];
  const tr = await otp.test('9000000004', { provider: 'fast2sms', apiKey: 'K2' });
  ok(tr.sent && sent[0].url.includes('variables_values=' + tr.code) && sent[0].opts.headers.authorization === 'K2', 'test SMS sent with the typed key');

  // ---- Gupshup: OTP on WhatsApp ----
  await setAdmin({ on: true, provider: 'gupshup', apiKey: 'GSK', templateId: 'tpl-uuid' }); ok(!(await otp.enabled()), 'gupshup: off without number and app name');
  await setAdmin({ on: true, provider: 'gupshup', apiKey: 'GSK', templateId: 'tpl-uuid', source: '98765 43210', appName: 'PakkaBillApp' });
  ok(await otp.enabled() && (await otp.channel()) === 'whatsapp', 'gupshup: on, sent on WhatsApp');
  sent = [];
  await require('../server/lib/db').cmd(['DEL', 'rl:otp:ph:9000000005']);
  await otp.send('9000000005', 'signup', '5.5.5.5');
  const g = sent[0], gb = new URLSearchParams(g.opts.body), gt = JSON.parse(gb.get('template') || '{}');
  ok(g.url === 'https://api.gupshup.io/wa/api/v1/template/msg' && g.opts.method === 'POST' && g.opts.headers.apikey === 'GSK' && /x-www-form-urlencoded/.test(g.opts.headers['Content-Type']), 'gupshup: endpoint and API key');
  ok(gb.get('channel') === 'whatsapp' && gb.get('source') === '919876543210' && gb.get('destination') === '919000000005' && gb.get('src.name') === 'PakkaBillApp', 'gupshup: channel, numbers with 91, app name');
  ok(gt.id === 'tpl-uuid' && Array.isArray(gt.params) && /^\d{6}$/.test(gt.params[0]), 'gupshup: template id and the code as {{1}}');
  await otp.check('9000000005', 'signup', gt.params[0]).then(() => ok(true, ''), (e) => ok(false, 'gupshup code refused: ' + e.message));
  global.fetch = async () => ({ ok: true, status: 200, text: async () => '{"status":"error","message":"Template Not Found"}' });
  await require('../server/lib/db').cmd(['DEL', 'rl:otp:ph:9000000006']);
  await otp.send('9000000006', 'login', '5.5.5.6').then(() => ok(false, 'gupshup error reported as sent'), (e) => ok(e.status === 502 && /WhatsApp/.test(e.message), 'gupshup: an error reply is reported'));
  global.fetch = async (url, opts = {}) => { sent.push({ url: String(url), opts }); return { ok: true, status: 202, text: async () => '{"status":"submitted","messageId":"x"}' }; };
  await otp.test('9000000004', { provider: 'gupshup', apiKey: 'GSK' }).then(() => ok(false, 'gupshup test without fields'), (e) => ok(/four Gupshup boxes/.test(e.message), 'gupshup test asks for all fields'));
  const gtr = await otp.test('9000000004', { provider: 'gupshup', apiKey: 'GSK', templateId: '3f1c9a2e-7b1d-4c2e-9a51-0e6f3c2d1b7a', source: '919876543210', appName: 'A' });
  ok(gtr.sent && gtr.via === 'whatsapp', 'gupshup test OTP sent');
  // delivery reports: message id kept, Gupshup's callback (v2 and Meta format) updates it, wrong token refused
  global.fetch = async (url, opts = {}) => { sent.push({ url: String(url), opts }); return { ok: true, status: 202, text: async () => '{"status":"submitted","messageId":"gs-111"}' }; };
  await setAdmin({ on: true, provider: 'gupshup', apiKey: 'GSK', templateId: 'tpl-uuid', source: '919876543210', appName: 'PB' });
  await require('../server/lib/db').cmd(['DEL', 'rl:otp:ph:9000000007']);
  await otp.send('9000000007', 'login', '7.7.7.7');
  ok((await otp.waStatus('gs-111')).status === 'submitted', 'gupshup: message id kept');
  const path = await otp.hookPath(), tok = new URLSearchParams(path.split('?')[1]).get('gupshup');
  const hook = (token, body) => new Promise((resolve) => { const res = { statusCode: 0, setHeader() {}, end(t) { resolve({ status: this.statusCode, ...JSON.parse(t) }); } }; otp.webhook({ method: 'POST', body, headers: {} }, res, token); });
  ok((await hook('wrong', {})).status === 404, 'gupshup hook: wrong token refused');
  await hook(tok, { type: 'message-event', payload: { id: 'wa-1', gsId: 'gs-111', type: 'sent', payload: {} } });
  ok((await otp.waStatus('gs-111')).status === 'sent', 'gupshup hook v2: sent');
  await hook(tok, { type: 'message-event', payload: { id: 'gs-111', type: 'failed', payload: { code: 1005, reason: 'Template params does not match' } } });
  const fm = await otp.waStatus('gs-111');
  ok(fm.status === 'failed' && fm.code === 1005 && /params/.test(fm.reason), 'gupshup hook v2: failed with the reason');
  global.fetch = async () => ({ ok: true, status: 202, text: async () => '{"status":"submitted","messageId":"gs-222"}' });
  await require('../server/lib/db').cmd(['DEL', 'rl:otp:ph:9000000007']);
  await otp.send('9000000007', 'login', '7.7.7.7');
  await hook(tok, { entry: [{ changes: [{ value: { statuses: [{ gs_id: 'gs-222', status: 'delivered' }] } }] }] });
  await hook(tok, { entry: [{ changes: [{ value: { statuses: [{ gs_id: 'gs-222', status: 'sent' }] } }] }] });
  ok((await otp.waStatus('gs-222')).status === 'delivered', 'gupshup hook Meta format: delivered, and a late "sent" does not undo it');
  const rec = await otp.waRecent();
  ok(rec.list.length >= 2 && rec.hookSeen > 0 && /^90••••0007$/.test(rec.list[0].to), 'recent WhatsApp OTPs listed with a hidden number');
  // the Copy code button option sends the code twice; a refused test shows Gupshup's answer
  sent = [];
  global.fetch = async (url, opts = {}) => { sent.push({ url: String(url), opts }); return { ok: true, status: 202, text: async () => '{"status":"submitted","messageId":"x"}' }; };
  await otp.test('9000000004', { provider: 'gupshup', apiKey: 'GSK', templateId: '3f1c9a2e-7b1d-4c2e-9a51-0e6f3c2d1b7a', source: '919876543210', appName: 'A', button: true });
  ok(JSON.parse(new URLSearchParams(sent[0].opts.body).get('template')).params.length === 2, 'button option: code also for the button');
  global.fetch = async () => ({ ok: false, status: 401, text: async () => '{"status":"error","message":"Authentication Failed"}' });
  await otp.test('9000000004', { provider: 'gupshup', apiKey: 'BAD', templateId: '3f1c9a2e-7b1d-4c2e-9a51-0e6f3c2d1b7a', source: '919876543210', appName: 'A' }).then(() => ok(false, 'bad key accepted'), (e) => ok(/Authentication Failed/.test(e.message), 'admin test shows Gupshup\'s answer: ' + e.message));
  global.fetch = async (url, opts = {}) => { sent.push({ url: String(url), opts }); return { ok: true, status: 202, text: async () => '{"status":"submitted","messageId":"x"}' }; };
  // template ID mix-ups are caught; "Find my templates" reads Gupshup's list
  ok(/Namespace/.test(otp.gupshupTemplateMistake('0cdebaa1_47dc_484f_886b_fa795c225c9e')), 'namespace pasted as template ID is caught');
  ok(/name/.test(otp.gupshupTemplateMistake('otp_verif')), 'template name pasted as template ID is caught');
  ok(otp.gupshupTemplateMistake('3f1c9a2e-7b1d-4c2e-9a51-0e6f3c2d1b7a') === '', 'a real template ID passes');
  await otp.test('9000000004', { provider: 'gupshup', apiKey: 'K', templateId: 'otp_verif', source: '919876543210', appName: 'PAKKABILL' }).then(() => ok(false, 'name as ID accepted'), (e) => ok(e.status === 400, 'test refuses a template name'));
  sent = [];
  global.fetch = async (url, opts = {}) => { sent.push({ url: String(url), opts }); return { ok: true, status: 200, text: async () => JSON.stringify({ status: 'success', templates: [{ id: 'aaaa-1', elementName: 'otp_verif', status: 'APPROVED', category: 'AUTHENTICATION', languageCode: 'en', data: '{{1}} is your verification code.' }] }) }; };
  const tl = await otp.gupshupTemplates({ apiKey: 'K', appName: 'PAKKABILL' });
  ok(sent[0].url === 'https://api.gupshup.io/sm/api/v1/template/list/PAKKABILL' && sent[0].opts.headers.apikey === 'K', 'templates: asked with the app name and key');
  ok(tl.length === 1 && tl[0].id === 'aaaa-1' && tl[0].name === 'otp_verif' && tl[0].status === 'APPROVED', 'templates: name, ID and status read');
  global.fetch = async () => ({ ok: false, status: 401, text: async () => 'Portal User Not Found With APIKey' });
  await otp.gupshupTemplates({ apiKey: 'K', appName: 'X' }).then(() => ok(false, 'listed'), (e) => ok(/by hand/.test(e.message), 'templates: newer Gupshup apps get the copy-by-hand steps'));
  global.fetch = async () => ({ ok: false, status: 401, text: async () => '{"status":"error","message":"Authentication Failed"}' });
  await otp.gupshupTemplates({ apiKey: 'BAD', appName: 'X' }).then(() => ok(false, 'bad key listed'), (e) => ok(/Authentication Failed/.test(e.message), 'templates: Gupshup\'s answer shown'));
  global.fetch = async (url, opts = {}) => { sent.push({ url: String(url), opts }); return { ok: true, status: 202, text: async () => '{"status":"submitted","messageId":"x"}' }; };
  await setAdmin({});
  set({ OTP_PROVIDER: 'gupshup', GUPSHUP_API_KEY: 'k', GUPSHUP_TEMPLATE_ID: 't', GUPSHUP_SOURCE: '919876543210', GUPSHUP_APP_NAME: 'A' });
  ok(await otp.enabled(), 'gupshup from Vercel variables');
  set({});

  // the admin's daily SMS count
  const days = await otp.smsSeries(14);
  ok(days.length === 14 && days[13].sms >= 10, 'SMS counted per day: ' + days[13].sms);

  console.log(`${pass}/${pass + fail} OTP checks passed`);
  if (fail) process.exit(1);
})();
