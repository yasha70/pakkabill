'use client';

// The admin panel at /admin.
import { useEffect } from 'react';
import { startAdmin } from './admin';

// React draws this frame once and never changes it; ./admin fills it in and handles every tap.
export default function AdminPage() {
  useEffect(() => {
    startAdmin();
  }, []);
  return (
    <>
      <div className="drawer-back" id="cback" hidden />
      <aside className="drawer" id="cdrawer" role="dialog" aria-modal="true" aria-labelledby="cname" hidden />
      <div className="wrap">
        <section id="login" className="login card">
          <h1>PakkaBill Admin</h1>
          <p className="sub">Enter the admin password set in Vercel.</p>
          <form id="loginForm" className="row">
            <input id="pw" type="password" autoComplete="current-password" placeholder="Admin password" style={{ flex: "1" }} required />
            {' '}
            <button className="btn" type="submit">Log in</button>
          </form>
          <p className="err" id="loginErr" role="alert" />
        </section>
        <div id="app" className="hidden">
          <header className="top">
            <div className="brand">
              <b>PakkaBill</b>
              <span>Admin</span>
            </div>
            <nav className="tabs" role="tablist">
              <button role="tab" data-tab="overview" aria-selected="true">Overview</button>
              {' '}
              <button role="tab" data-tab="visitors" aria-selected="false">Visitors</button>
              {' '}
              <button role="tab" data-tab="customers" aria-selected="false">Customers</button>
              {' '}
              <button role="tab" data-tab="payments" aria-selected="false">Payments</button>
              {' '}
              <button role="tab" data-tab="support" aria-selected="false">
                Support
                <span className="tbadge" id="tkBadge" hidden />
              </button>
              {' '}
              <button role="tab" data-tab="offers" aria-selected="false">Offers</button>
              {' '}
              <button role="tab" data-tab="activity" aria-selected="false">Activity</button>
              {' '}
              <button role="tab" data-tab="settings" aria-selected="false">Settings</button>
              {' '}
              <button role="tab" data-tab="device" aria-selected="false">This device</button>
            </nav>
            <button className="btn sec sm" id="logout">Log out</button>
          </header>
          <section data-panel="overview">
            <div id="setupBanner" />
            <div className="stats" id="stats" />
            <div className="grid2" style={{ alignItems: "start" }}>
              <div className="card">
                <h2>Earnings by month</h2>
                <p className="sub">Approved payments, last 6 months.</p>
                <div className="chart" id="chart" />
              </div>
              <div className="card">
                <h2>Remind before Pro runs out</h2>
                <p className="sub">Pro ending in the next 7 days, and Pro that ended in the last 14 days. One tap opens WhatsApp with a ready message.</p>
                <div id="expiring" />
              </div>
            </div>
            <div className="grid2" style={{ alignItems: "start" }}>
              <div className="card">
                <h2>New customers per day</h2>
                <p className="sub">Accounts created in the last 14 days (Indian time).</p>
                <div className="chart" id="signups" />
              </div>
              <div className="card">
                <h2>Customer funnel</h2>
                <p className="sub">How many customers move from signing up to paying.</p>
                <div id="funnel" />
              </div>
            </div>
            <div className="card">
              <h2>Latest payments</h2>
              <p className="sub">The five most recent payments customers submitted.</p>
              <div className="tablewrap" id="latest" />
            </div>
          </section>
          <section data-panel="visitors" className="hidden">
            <div className="row" style={{ justifyContent: "space-between", marginBottom: "12px", flexWrap: "wrap", gap: "10px" }}>
              <div className="seg" id="vrange" role="group" aria-label="Period">
                <button data-r="1" aria-pressed="false">Today</button>
                <button data-r="7" aria-pressed="true">7 days</button>
                <button data-r="30" aria-pressed="false">30 days</button>
              </div>
              <button className="btn sec sm" id="vrefresh" type="button">Refresh</button>
            </div>
            <div className="stats" id="vstats" />
            <div className="card">
              <h2>Visitors per day</h2>
              <p className="sub">Last 30 days. The tall bar is visits; the number on top is different people (visitors).</p>
              <div className="chart" id="vchart" style={{ gap: "4px" }} />
            </div>
            <div className="grid2" style={{ alignItems: "start" }}>
              <div className="card">
                <h2>Pages people open</h2>
                <div id="vpages" />
              </div>
              <div className="card">
                <h2>Where visitors come from</h2>
                <div id="vsrc" />
              </div>
              <div className="card">
                <h2>Cities</h2>
                <div id="vcity" />
              </div>
              <div className="card">
                <h2>Devices</h2>
                <div id="vdev" />
              </div>
              <div className="card">
                <h2>Countries</h2>
                <p className="sub">Real visitors only. PakkaBill is for Indian sellers, so most should be India.</p>
                <div id="vcty" />
              </div>
              <div className="card">
                <h2>Bots kept out</h2>
                <p className="sub">Automated visits (crawlers, scanners, scripts) are not counted as visitors. Why they were flagged, and where from:</p>
                <div id="vbots" />
              </div>
            </div>
            <div className="card">
              <h2>Latest visits</h2>
              <p className="sub">
                The most recent 100 visits. Logged-in customers show their mobile number; everyone else is anonymous. We keep counts for 90 days and store no IP addresses.
              </p>
              <div className="tablewrap" id="vrecent" />
            </div>
          </section>
          <section data-panel="customers" className="hidden">
            <div className="card">
              <h2>Customers</h2>
              <p className="sub">
                Tap a customer to see their plan, payments, help requests and cloud backup, give or remove Pro, reset a password, send a notification or block the account.
              </p>
              <div className="chips" id="ufilters" role="group" aria-label="Show customers">
                <button data-f="all" aria-pressed="true">All</button>
                <button data-f="new" aria-pressed="false">New this week</button>
                <button data-f="pro" aria-pressed="false">Pro</button>
                <button data-f="expiring" aria-pressed="false">Pro ending in 7 days</button>
                <button data-f="lapsed" aria-pressed="false">Pro ended (30 days)</button>
                <button data-f="free" aria-pressed="false">Free</button>
                <button data-f="active" aria-pressed="false">Active this week</button>
                <button data-f="inactive" aria-pressed="false">Not seen in 30 days</button>
              </div>
              <div className="row" style={{ margin: "12px 0" }}>
                <input id="q" type="search" placeholder="Search mobile or shop name" style={{ flex: "1", maxWidth: "360px" }} />
                <button className="btn sec sm" id="csv" type="button">Download CSV</button>
              </div>
              <div className="tablewrap" id="users" />
              <div className="pager" id="upager" />
            </div>
          </section>
          <section data-panel="payments" className="hidden">
            <div className="card">
              <h2>Payments</h2>
              <p className="sub">
                Razorpay payments turn Pro on by themselves and show here as Paid. UPI QR payments come with the 12-digit transaction number (UTR): find the same UTR and amount in your bank or UPI app, then Approve. Approve turns Pro on straight away; Reject lets the customer send a corrected number.
              </p>
              <div className="chips" id="pfilters" role="group" aria-label="Show payments" />
              <div className="row" style={{ margin: "12px 0" }}>
                <input id="pq" type="search" placeholder="Search mobile, UTR or pay_ ID" style={{ flex: "1", maxWidth: "360px" }} />
              </div>
              <div className="tablewrap" id="payments" />
              <div className="pager" id="ppager" />
            </div>
          </section>
          <section data-panel="activity" className="hidden">
            <div className="card">
              <h2>Activity</h2>
              <p className="sub">
                Everything done in this admin panel: Pro given or removed, payments approved, passwords reset, accounts blocked, settings changed. The latest 300 actions are kept.
              </p>
              <div id="activity" />
            </div>
          </section>
          <section data-panel="support" className="hidden">
            <div className="tk-wrap" id="tkWrap">
              <div className="card">
                <h2>Support tickets</h2>
                <p className="sub">
                  Problems and questions sent from the Help & support page in PakkaBill. The assistant checks each new ticket and answers it in seconds; a red dot means a ticket needs you. Your replies show in the customer's app and on their phone.
                </p>
                <div className="ai-bar" id="aiBar">
                  <span className="muted">Loading assistant settings…</span>
                </div>
                <div className="tk-bar">
                  <div className="seg" role="group" aria-label="Show tickets" id="tkFilter">
                    <button type="button" data-f="active" aria-pressed="true">Active</button>
                    {' '}
                    <button type="button" data-f="resolved" aria-pressed="false">Resolved</button>
                    {' '}
                    <button type="button" data-f="closed" aria-pressed="false">Closed</button>
                    {' '}
                    <button type="button" data-f="all" aria-pressed="false">All</button>
                  </div>
                  <input id="tkQ" type="search" placeholder="Search ticket no., mobile, name or subject" style={{ flex: "1", minWidth: "200px" }} />
                </div>
                <div id="tkList">
                  <p className="empty">Loading…</p>
                </div>
              </div>
              <div className="card hidden" id="tkDetail" aria-live="polite" />
            </div>
          </section>
          <section data-panel="offers" className="hidden">
            <form className="card" id="promoForm">
              <h2 id="promoFormTitle">Publish a message or offer</h2>
              <p className="sub">
                It appears as a small card inside PakkaBill and on the customer's Plan page. Add free Pro days to turn it into an offer customers can claim once.
              </p>
              <input type="hidden" name="id" />
              <div className="grid2">
                <label className="f">
                  Title
                  <input type="text" name="title" maxLength="80" placeholder="Diwali gift: 7 days of Pro free" required />
                </label>
                {' '}
                <label className="f">
                  Style
                  <select name="tone">
                    <option value="info">Information (violet)</option>
                    <option value="offer">Offer (orange)</option>
                    <option value="warn">Important (yellow)</option>
                  </select>
                </label>
              </div>
              <label className="f" style={{ marginTop: "12px" }}>
                <span>
                  Message
                  {' '}
                  <span className="muted">(optional)</span>
                </span>
                <textarea name="message" rows="3" maxLength="400" placeholder="Tap below to claim. Valid till 5 November." />
              </label>
              <div className="grid2" style={{ marginTop: "12px" }}>
                <label className="f">
                  Who sees it
                  <select name="audience">
                    <option value="all">Everyone</option>
                    <option value="free">Free users (and people not logged in)</option>
                    <option value="pro">Pro users</option>
                    <option value="guests">People not logged in</option>
                    <option value="phones">Only these mobile numbers</option>
                  </select>
                </label>
                {' '}
                <label className="f">
                  <span>
                    Free Pro days to claim
                    {' '}
                    <span className="muted">(0 = none)</span>
                  </span>
                  <input type="number" name="trialDays" min="0" max="365" defaultValue="0" />
                </label>
              </div>
              <label className="f hidden" id="phonesField" style={{ marginTop: "12px" }}>
                Mobile numbers
                {' '}
                <span className="muted">(one per line or separated by commas)</span>
                <textarea name="phones" rows="3" placeholder="9876543210, 9123456780" />
              </label>
              <div className="grid2" style={{ marginTop: "12px" }}>
                <label className="f">
                  Button
                  <select name="cta">
                    <option value="none">No button</option>
                    <option value="upgrade">Open Pro plans</option>
                    <option value="link">Open a link</option>
                  </select>
                </label>
                {' '}
                <label className="f" id="ctaLabelField">
                  Button text
                  <input type="text" name="ctaLabel" maxLength="30" placeholder="See Pro plans" />
                </label>
              </div>
              <label className="f hidden" id="linkField" style={{ marginTop: "12px" }}>
                Link
                {' '}
                <span className="muted">(https://…)</span>
                <input type="text" name="link" placeholder="https://youtube.com/…" />
              </label>
              <p className="muted" id="trialNote" style={{ margin: "8px 0 0" }}>With free Pro days, the button is always "Claim N days of Pro free".</p>
              <div className="grid2" style={{ marginTop: "12px" }}>
                <label className="f">
                  <span>
                    Starts
                    {' '}
                    <span className="muted">(optional)</span>
                  </span>
                  <input type="date" name="startAt" />
                </label>
                {' '}
                <label className="f">
                  <span>
                    Ends
                    {' '}
                    <span className="muted">(optional, end of day)</span>
                  </span>
                  <input type="date" name="endAt" />
                </label>
              </div>
              <label className="check" style={{ marginTop: "12px" }}>
                <input type="checkbox" name="active" defaultChecked />
                <span>Live (untick to save as a draft)</span>
              </label>
              <div className="row" style={{ marginTop: "14px" }}>
                <button className="btn" type="submit" id="promoSave">Publish</button>
                <button className="btn sec hidden" type="button" id="promoCancel">Cancel editing</button>
              </div>
            </form>
            <div className="card">
              <h2>Your messages and offers</h2>
              <p className="sub">"Claimed" counts customers who took the free Pro days.</p>
              <div className="tablewrap" id="promoList" />
            </div>
            <div className="grid2" style={{ alignItems: "start" }}>
              <form className="card" id="couponForm">
                <h2>Coupon code</h2>
                <p className="sub">Customers type it on the payment screen; the QR amount drops right away. Saving an existing code updates it.</p>
                <div className="grid2">
                  <label className="f">
                    Code
                    <input type="text" name="code" maxLength="20" placeholder="DIWALI20" style={{ textTransform: "uppercase" }} required />
                  </label>
                  {' '}
                  <label className="f">
                    Discount
                    <span className="row" style={{ gap: "6px" }}>
                      <input type="number" name="value" min="1" style={{ width: "90px" }} required />
                      <select name="kind" style={{ width: "auto" }}>
                        <option value="percent">% off</option>
                        <option value="flat">₹ off</option>
                      </select>
                    </span>
                  </label>
                  {' '}
                  <label className="f">
                    For
                    <select name="plans">
                      <option value="both">Both plans</option>
                      <option value="monthly">Monthly only</option>
                      <option value="yearly">Yearly only</option>
                    </select>
                  </label>
                  {' '}
                  <label className="f">
                    <span>
                      Uses allowed
                      {' '}
                      <span className="muted">(0 = no limit)</span>
                    </span>
                    <input type="number" name="maxUses" min="0" defaultValue="0" />
                  </label>
                  {' '}
                  <label className="f">
                    <span>
                      Ends
                      {' '}
                      <span className="muted">(optional)</span>
                    </span>
                    <input type="date" name="endAt" />
                  </label>
                </div>
                <div className="row" style={{ marginTop: "14px" }}>
                  <button className="btn" type="submit">Save coupon</button>
                </div>
              </form>
              <form className="card" id="giftForm">
                <h2>Gift Pro days</h2>
                <p className="sub">Adds free Pro days straight to accounts, no claiming needed. Good for festivals or saying sorry after a problem.</p>
                <div className="grid2">
                  <label className="f">
                    Who
                    <select name="audience">
                      <option value="free">All free users</option>
                      <option value="all">Every customer</option>
                      <option value="pro">Current Pro users</option>
                      <option value="phones">Only these numbers</option>
                    </select>
                  </label>
                  {' '}
                  <label className="f">
                    Days
                    <input type="number" name="days" min="1" max="365" defaultValue="7" required />
                  </label>
                </div>
                <label className="f hidden" id="giftPhones" style={{ marginTop: "12px" }}>
                  Mobile numbers
                  <textarea name="phones" rows="2" placeholder="9876543210, 9123456780" />
                </label>
                <div className="row" style={{ marginTop: "14px" }}>
                  <button className="btn" type="submit">Give Pro days</button>
                </div>
              </form>
            </div>
            <div className="card">
              <h2>Coupons</h2>
              <div className="tablewrap" id="couponList" />
            </div>
          </section>
          <section data-panel="settings" className="hidden">
            <form className="card" id="settingsForm">
              <h2>Your UPI account</h2>
              <p className="sub">Customers pay this UPI ID by scanning a QR code in the app. Paid features switch on once a UPI ID is saved here.</p>
              <div className="grid2" style={{ marginBottom: "18px" }}>
                <label className="f">
                  UPI ID
                  <input type="text" name="upiId" placeholder="yourname@okaxis" autoComplete="off" spellCheck="false" />
                </label>
                {' '}
                <label className="f">
                  Name shown to customers
                  <input type="text" name="payeeName" placeholder="Kavya Clothing" maxLength="50" />
                </label>
              </div>
              <h2>Razorpay</h2>
              <p className="sub">
                Customers tap
                {' '}
                <b>Pay</b>
                {' '}
                and pay in Razorpay's checkout (any UPI app, card, net banking or wallet). Pro turns on by itself the moment Razorpay confirms the money; nothing to approve. With a UPI ID saved above too, customers can still choose the UPI QR instead.
              </p>
              <ol className="sub" style={{ margin: "0 0 10px", paddingLeft: "20px" }}>
                <li>
                  In the Razorpay Dashboard, switch to
                  {' '}
                  <b>Live mode</b>
                  , open
                  {' '}
                  <b>Account & Settings → API keys</b>
                  {' '}
                  and generate a key. Copy the
                  {' '}
                  <b>Key ID</b>
                  {' '}
                  and
                  {' '}
                  <b>Key Secret</b>
                  {' '}
                  (the secret is shown only once).
                </li>
                <li>
                  Paste both here, tap
                  {' '}
                  <b>Test keys</b>
                  , then
                  {' '}
                  <b>Save settings</b>
                  .
                </li>
                <li>
                  Recommended: in
                  {' '}
                  <b>Account & Settings → Webhooks</b>
                  , add a webhook with the address below and the events
                  {' '}
                  <b>payment.captured</b>
                  ,
                  {' '}
                  <b>order.paid</b>
                  {' '}
                  and
                  {' '}
                  <b>refund.processed</b>
                  . Secret: any password (PakkaBill checks every payment and refund with Razorpay itself). It turns Pro on even if a customer closes the app right after paying, and a full refund in Razorpay takes back the Pro time that payment bought.
                </li>
              </ol>
              <div className="grid2">
                <label className="f">
                  Key ID
                  <input type="text" name="rzpKeyId" maxLength="60" placeholder="rzp_live_..." autoComplete="off" spellCheck="false" />
                </label>
                {' '}
                <label className="f">
                  Key Secret
                  <input type="password" name="rzpKeySecret" maxLength="120" autoComplete="new-password" />
                </label>
              </div>
              <div className="row" style={{ marginTop: "10px", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                <button className="btn sec" type="button" id="rzpTestBtn">Test keys</button>
                <span id="rzpTestOut" className="muted" />
              </div>
              <label className="f" style={{ margin: "10px 0 18px" }}>
                Webhook address
                {' '}
                <span className="muted">(for Razorpay → Webhooks)</span>
                <span className="row" style={{ gap: "8px" }}>
                  <input type="text" id="rzpHook" readOnly style={{ flex: "1" }} />
                  <button className="btn sec sm" type="button" id="rzpHookCopy">Copy</button>
                </span>
              </label>
              <h2>Prices and free plan</h2>
              <p className="sub">Changes apply to new payments right away.</p>
              <div className="grid2">
                <label className="f">
                  Monthly price (₹)
                  <input type="number" name="monthly" min="1" step="1" required />
                </label>
                {' '}
                <label className="f">
                  Yearly price (₹)
                  <input type="number" name="yearly" min="1" step="1" required />
                </label>
                {' '}
                <label className="f">
                  Free bills per month
                  <input type="number" name="freeBills" min="0" max="1000" step="1" required />
                </label>
              </div>
              <label className="check" style={{ marginTop: "14px" }}>
                <input type="checkbox" name="enforce" />
                <span>
                  <b>Lock Pro features for free users</b>
                  <br />
                  <span className="muted">Turn off to make everything free for everyone.</span>
                </span>
              </label>
              <h2 style={{ marginTop: "20px" }}>Trial and cloud backup</h2>
              <div className="grid2">
                <label className="f">
                  <span>
                    Free Pro days for new accounts
                    {' '}
                    <span className="muted">(0 = no trial)</span>
                  </span>
                  <input type="number" name="trialDays" min="0" max="90" step="1" />
                </label>
              </div>
              <label className="check" style={{ marginTop: "12px" }}>
                <input type="checkbox" name="syncFree" />
                <span>
                  <b>Let free users use cloud backup</b>
                  <br />
                  <span className="muted">Their first shop only, up to 3 MB. Pro always has cloud backup for every shop (up to 30 MB).</span>
                </span>
              </label>
              <h2 style={{ marginTop: "20px" }}>Business details for the Contact, Terms and Refund pages</h2>
              <p className="sub">
                Shown publicly on
                {' '}
                <a href="/contact" target="_blank">/contact</a>
                ,
                {' '}
                <a href="/terms" target="_blank">/terms</a>
                {' '}
                and
                {' '}
                <a href="/refund" target="_blank">/refund</a>
                . Indian law (IT Rules 2021, Consumer Protection E-Commerce Rules 2020) and payment providers ask for a business name, a contact email and a grievance officer. Use a business email, not a personal one.
              </p>
              <div className="grid2">
                <label className="f">
                  Business or owner name
                  <input type="text" name="bizName" maxLength="100" placeholder="PakkaBill / your legal name" />
                </label>
                {' '}
                <label className="f">
                  Support email
                  <input type="email" name="bizEmail" maxLength="100" placeholder="support@yourdomain.in" />
                </label>
                {' '}
                <label className="f">
                  Support phone or WhatsApp
                  {' '}
                  <span className="muted">(optional)</span>
                  <input type="tel" name="bizPhone" maxLength="20" />
                </label>
                {' '}
                <label className="f">
                  Grievance officer name
                  <input type="text" name="grievanceName" maxLength="80" />
                </label>
              </div>
              <label className="f" style={{ marginTop: "10px" }}>
                Business address
                {' '}
                <span className="muted">(city and state at least)</span>
                <input type="text" name="bizAddress" maxLength="300" />
              </label>
              <h2 style={{ marginTop: "20px" }}>GST number lookup</h2>
              <p className="sub">
                When someone types a GST number in a bill, a party or the Shop page and taps
                {' '}
                <b>Fetch details</b>
                , PakkaBill fills the registered name and address. Each new number is one paid lookup at the service you choose; answers are kept for 30 days, so a number is paid for once. With the service off, the button still fills the state, PAN and kind of business from the number itself.
              </p>
              <div className="grid2">
                <label className="f">
                  Service
                  <select name="gstProvider">
                    <option value="">Off (state and PAN only)</option>
                    <option value="gstinapi">GSTIN API, gstinapi.in (free trial, easiest)</option>
                    <option value="cashfree">Cashfree Verification (GSTIN)</option>
                    <option value="url">Another GSTIN API</option>
                  </select>
                </label>
              </div>
              <div data-gst="gstinapi" hidden>
                <p className="sub" style={{ margin: "0 0 8px" }}>
                  Sign up at
                  {' '}
                  <a href="https://www.gstinapi.in/register" target="_blank" rel="noopener">gstinapi.in/register</a>
                  {' '}
                  (free trial lookups, no card), open
                  {' '}
                  <b>API keys</b>
                  , create a key and paste it here.
                </p>
                <label className="f">
                  gstinapi.in API key
                  <input type="password" name="gstApiKey" maxLength="200" autoComplete="new-password" />
                </label>
              </div>
              <div className="grid2" data-gst="cashfree" hidden>
                <p className="sub" style={{ gridColumn: "1/-1", margin: "0" }}>
                  Use the keys of Cashfree's
                  {' '}
                  <b>Verification (Secure ID)</b>
                  {' '}
                  product, not the payment gateway keys. GSTIN verification must be switched on in your Cashfree account.
                </p>
                <label className="f">
                  Cashfree client ID
                  <input type="text" name="gstClientId" maxLength="120" autoComplete="off" />
                </label>
                {' '}
                <label className="f">
                  Cashfree client secret
                  <input type="password" name="gstClientSecret" maxLength="200" autoComplete="new-password" />
                </label>
                {' '}
                <label className="check">
                  <input type="checkbox" name="gstSandbox" />
                  <span>These are test (sandbox) keys</span>
                </label>
              </div>
              <div data-gst="url" hidden>
                <label className="f">
                  Lookup address
                  {' '}
                  <span className="muted">(must contain {"{"}gstin{"}"})</span>
                  <input type="url" name="gstUrl" maxLength="300" placeholder={"https://api.example.com/gstin/{gstin}"} />
                </label>
                {' '}
                <label className="f" style={{ marginTop: "10px" }}>
                  Header
                  {' '}
                  <span className="muted">(optional, for the API key)</span>
                  <input type="text" name="gstHeader" maxLength="300" placeholder="x-api-key: your-key" autoComplete="off" />
                </label>
              </div>
              <div className="row" style={{ marginTop: "10px", gap: "8px", alignItems: "flex-end" }}>
                <label className="f" style={{ flex: "1" }}>
                  Try a GST number
                  {' '}
                  <span className="muted">(after saving)</span>
                  <input type="text" id="gstTry" maxLength="15" placeholder="27AAPFU0939F1ZV" style={{ textTransform: "uppercase" }} />
                </label>
                <button className="btn sec" type="button" id="gstTryBtn">Look up</button>
              </div>
              <pre id="gstTryOut" className="muted" style={{ whiteSpace: "pre-wrap", margin: "8px 0 0", fontSize: ".85rem" }} hidden />
              <h2 style={{ marginTop: "20px" }}>OTP by SMS or WhatsApp</h2>
              <p className="sub">
                When on,
                {' '}
                <b>Create account</b>
                {' '}
                asks for an OTP sent to the mobile number (by SMS, or on WhatsApp with Gupshup), so only real numbers sign up.
                {' '}
                <b>Log in</b>
                {' '}
                then offers "Set a new password with OTP" and "Log in with OTP", and customers can verify their number and delete their account with an OTP. Each OTP costs about 12 to 25 paise at the company you choose.
                {' '}
                <b>Website only for now:</b>
                {' '}
                sign-up in the Android app keeps working with mobile number and password.
              </p>
              <p className="sub" id="otpEnvNote" hidden />
              <label className="check">
                <input type="checkbox" name="otpOn" />
                <span>
                  <b>Turn on OTP</b>
                </span>
              </label>
              <div className="grid2" style={{ marginTop: "8px" }}>
                <label className="f">
                  OTP company
                  <select name="otpProvider">
                    <option value="">Choose…</option>
                    <option value="gupshup">Gupshup, gupshup.io (on WhatsApp)</option>
                    <option value="fast2sms">Fast2SMS, fast2sms.com (easiest)</option>
                    <option value="msg91">MSG91, msg91.com</option>
                    <option value="2factor">2Factor, 2factor.in</option>
                  </select>
                </label>
              </div>
              <p className="sub" data-otp="fast2sms" hidden style={{ margin: "8px 0 0" }}>
                Make an account at fast2sms.com and add some balance. Open
                {' '}
                <b>Dev API</b>
                {' '}
                and copy the
                {' '}
                <b>API Authorization Key</b>
                . Fast2SMS guides you through the Indian SMS rules (DLT) once.
              </p>
              <p className="sub" data-otp="msg91" hidden style={{ margin: "8px 0 0" }}>
                At msg91.com copy your
                {' '}
                <b>Auth Key</b>
                . Make an OTP template whose message has
                {' '}
                <code>##OTP##</code>
                , for example
                {' '}
                <i>Your PakkaBill OTP is ##OTP##. It is valid for 10 minutes.</i>
                , and copy its
                {' '}
                <b>Template ID</b>
                .
              </p>
              <p className="sub" data-otp="2factor" hidden style={{ margin: "8px 0 0" }}>
                At 2factor.in copy your
                {' '}
                <b>API Key</b>
                . If you made an approved OTP template, type its name too (optional).
              </p>
              <p className="sub" data-otp="gupshup" hidden style={{ margin: "8px 0 0" }}>
                The OTP goes on
                {' '}
                <b>WhatsApp</b>
                , so the customer needs WhatsApp on that number. In Gupshup: make a WhatsApp app with your business number, add balance, and get an
                {' '}
                <b>Authentication</b>
                {' '}
                template approved whose one variable
                {' '}
                <code>{"{"}{"{"}1{"}"}{"}"}</code>
                {' '}
                is the code, for example
                {' '}
                <i>{"{"}{"{"}1{"}"}{"}"} is your PakkaBill verification code.</i>
                {' '}
                Copy the
                {' '}
                <b>API key</b>
                {' '}
                (top right, your profile), the
                {' '}
                <b>app name</b>
                , your
                {' '}
                <b>WhatsApp business number</b>
                {' '}
                (with 91) and the template's
                {' '}
                <b>ID</b>
                {' '}
                (Templates, the ID column).
              </p>
              <div className="grid2" data-otp="gupshup" hidden style={{ marginTop: "8px" }}>
                <label className="f">
                  WhatsApp business number
                  <input type="text" inputMode="numeric" name="otpSource" maxLength="16" placeholder="With 91, e.g. 919876543210" autoComplete="off" />
                </label>
                {' '}
                <label className="f">
                  Gupshup app name
                  {' '}
                  <span className="muted">(exactly as in Gupshup)</span>
                  <input type="text" name="otpAppName" maxLength="80" autoComplete="off" spellCheck="false" placeholder="PakkaBill" />
                </label>
                {' '}
                <label className="check" style={{ gridColumn: "1/-1" }}>
                  <input type="checkbox" name="otpButton" />
                  <span>
                    My template has a
                    {' '}
                    <b>Copy code</b>
                    {' '}
                    button that needs the code too
                    {' '}
                    <span className="muted">(try this if Gupshup reports a parameter mismatch)</span>
                  </span>
                </label>
              </div>
              <div data-otp="gupshup" hidden style={{ marginTop: "10px" }}>
                <label className="f">
                  Delivery report address
                  {' '}
                  <span className="muted">(save settings first, then paste it in Gupshup)</span>
                  <div className="row" style={{ gap: "8px" }}>
                    <input type="text" id="gsHook" readOnly style={{ flex: "1" }} placeholder="Save the Gupshup settings to get it" />
                    <button className="btn sec sm" type="button" id="gsHookCopy">Copy</button>
                  </div>
                </label>
                <p className="sub" style={{ margin: "6px 0 0" }}>
                  Gupshup says "submitted" at once and tells later whether WhatsApp delivered the OTP, or
                  {' '}
                  <b>why it failed</b>
                  . In Gupshup open your app →
                  {' '}
                  <b>Webhooks</b>
                  {' '}
                  (or Settings → Callback URL), paste this address and switch on
                  {' '}
                  <b>message events</b>
                  {' '}
                  (sent, delivered, read, failed). Then the test below and the list show what happened to each OTP.
                </p>
              </div>
              <div className="grid2" data-otp-keys="" hidden style={{ marginTop: "8px" }}>
                <label className="f">
                  API key
                  <input type="password" name="otpKey" maxLength="200" autoComplete="new-password" spellCheck="false" />
                </label>
                {' '}
                <label className="f" data-otp-tpl="">
                  <span data-otp-tpl-label="">Template ID</span>
                  <input type="text" name="otpTemplate" maxLength="100" autoComplete="off" spellCheck="false" />
                </label>
                <div data-otp="gupshup" hidden style={{ gridColumn: "1/-1" }}>
                  <button className="btn sec sm" type="button" id="gsTplBtn">Find my templates</button>
                  {' '}
                  <span className="muted" style={{ fontSize: ".85rem" }}>Fill the API key and app name, then tap to pick your approved OTP template.</span>
                  <div id="gsTplList" style={{ marginTop: "8px" }} />
                </div>
              </div>
              <div className="row" style={{ marginTop: "10px", gap: "8px", alignItems: "flex-end" }}>
                <label className="f" style={{ flex: "1" }}>
                  Send a test OTP to
                  {' '}
                  <span className="muted">(works before saving)</span>
                  <input type="text" inputMode="numeric" id="otpTry" maxLength="14" placeholder="Your 10-digit mobile number" />
                </label>
                <button className="btn sec" type="button" id="otpTryBtn">Send test OTP</button>
              </div>
              <pre id="otpTryOut" className="muted" style={{ whiteSpace: "pre-wrap", margin: "8px 0 0", fontSize: ".85rem" }} hidden />
              <div data-otp="gupshup" hidden style={{ marginTop: "12px" }}>
                <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
                  <b>Latest WhatsApp OTPs</b>
                  <button className="btn sec sm" type="button" id="waRefresh">Refresh</button>
                </div>
                <div id="waList" className="muted" style={{ fontSize: ".88rem", marginTop: "6px" }}>Tap Refresh.</div>
              </div>
              <div className="row" style={{ marginTop: "16px" }}>
                <button className="btn" type="submit">Save settings</button>
              </div>
            </form>
          </section>
          <section data-panel="device" className="hidden">
            <div className="card">
              <h2>Kavya Clothing on this device</h2>
              <p className="sub">
                Fills this browser's PakkaBill with the Kavya Clothing shop details, logo and Royal design, and turns on Pro here with the owner account. Phone, bank, UPI and signature already saved on this device are kept.
              </p>
              <button className="btn" id="kavya">Set up this device as Kavya Clothing</button>
            </div>
            <div className="card">
              <h2>Pro on this device only</h2>
              <p className="sub">Turns on Pro in this browser with the owner account, without changing the shop details.</p>
              <button className="btn sec" id="owner">Use Pro on this device</button>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
