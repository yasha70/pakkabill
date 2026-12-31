# PakkaBill

Tools for online sellers on Meesho, Amazon, Flipkart, Shopify, Myntra and any other platform, with GST
billing on the side. One static page that works offline.

The app opens on Home. The seller tools are the main navigation (sidebar: Home, then the group
"Seller tools": Profit & Loss, Labels & packing chart, Product photos, Label cropper; phone tabs Home · Profit
· + New bill · Labels · Profile); the tools that only work with Meesho (Auto listing, Meesho listing, Meesho
Lens) sit under "Meesho tools". Billing is one compact tab: every billing page (Bills, Parties, Items, GST summary,
GSTR-1) shows a small bar of chips to move between them, with New bill; the Profile page shows the same
bar so bills stay one tap away on a phone. The logo opens Home.

- Meesho P&L: profit and loss and payment reconciliation from the payment reports of Meesho, Amazon, Flipkart,
  Shopify and any other platform, together or one by one, with Excel and PDF.
- Labels & packing chart: Meesho, Flipkart, Amazon (Easy Ship) and courier labels in SKU and size order with a packing chart (sizes counted in the seller's own groups for any product, blouse inches as L / XL / XXL to start), checked against Meesho's manifest, as one PDF.
- Product photos (`#/lowship`): one photo checked against each platform's main-photo rules (Amazon, Flipkart, Meesho, Myntra, AJIO, Nykaa, Shopify or own website, others) and a version made to fit each; plus low shipping photos for Meesho.
- Meesho Lens: competitor prices and sales on Meesho.
- Label cropper: label-only 4×4 / 4×6 pages or cuts the empty space, for Meesho, Flipkart, Amazon and courier labels.
- Meesho listing: the bulk catalog upload Excel from catalogue photos and a Meesho template.
- Billing: bills with Original / Duplicate / Triplicate copies, CGST+SGST or IGST by place of supply,
  the garment 5% / 18% slab, UPI QR, PDF, printing and WhatsApp sharing; GSTR-1 JSON built from
  Meesho's sales, sales return and tax invoice reports, Amazon's and Flipkart's GST reports, and any other
  platform's sales report (Myntra, AJIO, JioMart, Snapdeal, Nykaa, Shopify, own website) read by its columns.
- Bill designs and columns: 20 designs in a picture gallery (Shop, the bill form and the bill view).
  Free: Carbon, Modern, Classic, Ledger, Plain, Trader (the full GST tax invoice format, every part in a
  box), Compact (small type, 30+ items on one page), Bill book (like a printed bill book, amounts in
  Rs. and P. columns), Minimal (black type, thin lines, saves ink), Corporate (colour band down the side,
  boxed total) and Bold (solid colour table header, big total bar); Pro: Royal, Elegant, Boutique, Studio
  (bold type, big total), Utsav (festive toran border), Prism (slanted colour header), Sapphire (full colour
  header with a gold line), Rangoli (festive rangoli corners) and Zari (woven saree-border bands).
- Bill PDF: each page is drawn at 5x (3970 x 5615, about 480 DPI); phones that cannot make an image that
  big (iPhones) get 4x, 3x or 2x. Prices that include GST: GST is taken out of the price with CGST equal to
  SGST, so the total is exactly the price typed (bills from calcV 2; older bills keep their numbers).
- Fetch details (GST number): fills the buyer or shop name, address and state by itself once a valid GSTIN
  is typed (not when an old bill is opened), shows status, taxpayer type (composition flagged), registered
  and cancelled dates, legal name, nature of business, jurisdiction, e-invoicing and other places of
  business. Answers are kept on the device for 30 days (`pb-gst-cache`). IFSC on the Shop page fills the
  bank and branch from Razorpay's free IFSC directory (`/api/config?ifsc=`). Columns are chips above the items, on the bill view and on
  the Shop page for new bills: HSN code, Item code, Description, Size, Colour, MRP, Unit column, Rate
  with GST and Tax split per item (CGST and SGST, or IGST, rate and amount on each line). HSN can't be
  turned off on a bill to a GST-registered buyer. The discount shows its rupee amount (without GST when
  rates include GST, so quantity x rate - discount = taxable value) and its total. With MRP on, the bill
  shows the MRP total and what the buyer saves against the amount paid, and the bill form warns when
  the price with GST is above the MRP. Items keep MRP and item code. Old bills keep their design and the usual columns.
  When a table is too wide for the page it first lets long numbers break after a comma, then uses
  smaller type, so nothing is cut off in the PDF.
- Auto listing (`autolist.js`, #/autolist, with `lens/list.js` and `lens/listcore.js` in PakkaBill Lens 2.3):
  templates (Meesho category, every detail, sizes with price, return price, MRP and stock, name and
  description patterns) made in PakkaBill or saved straight from a form filled in Meesho; products with
  photos (IndexedDB), name, colour, SKU and price/stock changes; Send to Meesho, then one tap in the
  panel on Add Single Catalog fills every field by Meesho's own labels (text boxes, drop-downs, search
  lists, chips, radio buttons, size rows, SKU per size, photos), reads each value back, and lists what
  is left with a Point button that remembers the box. It never submits. Free: 1 template and 5 products
  at a time; Pro unlimited. Tests: `node test/autolist-audit.js` (logic) and a React + MUI stand-in form.
- GSTR-1 rules researched against the GST offline tool and the marketplace GST tools (GST Tool,
  GSTProSeller, GSTWali, OkayGST): the file says version GST3.2.4 (the current offline tool); no negative
  value is ever written (the offline tool refuses them): a state and rate whose returns are more than its
  sales is left out of Tables 7, 12 and 14 together and carried, with its HSN and operator, to the next
  return (saved in `pb-gstr1-carry` when the JSON is downloaded, added automatically next time, can be
  switched off); Table 7 lines are type OE with the operator in Table 14; Table 13 takes each document by
  its own date (a quarter's invoice file used for a monthly return no longer puts every month in one).
  The page is in numbered steps, and gives the GSTR-3B figures and an Excel workbook for the CA.
- GSTR-1 checker (`gstr1check.js`, under the GSTR-1 page): checks PakkaBill's JSON, or one made by any
  other tool, against the portal's rules before upload: GSTIN check digits, return period, tax from
  rate and value (Rs 1 tolerance), INTRA/INTER against the place of supply, state codes (25 and 28
  are gone), rates, duplicates, invoice numbers and dates, Table 12 split into B2B/B2C and tied to
  Tables 4, 5, 6, 7 and 9B, Table 13 ranges (series read across all numbers, overlaps, counts),
  Table 14 against Table 7, and a GSTR-3B 3.1/3.2 preview. Two files compare table by table and
  state by state; a cleaned copy fixes only safe things (zero lines, overlapping document ranges,
  document type names), never an amount. Tests: `node test/gstr1-audit.js`.
- GSTR-1 steps (`gstr1view.js`, on the GSTR-1 page), laid out like the marketplace GST tools (GST Tool):
  GST Profile, Import Data (a card for each platform: Meesho, Amazon, Amazon B2B, Flipkart and the GST
  portal TCS file; each opens its own upload window that says which files and how many are needed for the
  month or quarter, where to download them, which months each file covers, and shows Uploaded when done),
  Statement (each platform and month: sales, returns, net, IGST/SGST/CGST,
  invoice value, B2B/B2C/CDNR/nil/HSN split, the rows behind them and a CSV), TCS Report (your reports
  against the operators' GSTR-8 by operator, month and state: gross, returns, net, difference, TCS and
  0.5% due; operators matched by PAN, B2B through the operator counted, ₹1 tolerance; switch to use the
  GSTR-8 figures) and GSTR1 Report (each table as the portal shows it, a reconciliation from the reports to
  the return that accounts for every rupee, B2C HSN and documents switches, GSTR-1 Excel in the offline-tool
  format: b2b,sez,de, b2cl, b2cs, cdnr, exemp, hsn(b2b), hsn(b2c), docs, eco, and the JSON). Amazon B2B
  returns with a credit note number go to Table 9B (CDNR). Tests: `node test/gstr1view-audit.js`;
  sample reports in `test/fixtures/gstr1/`.
- Everything stays in the browser on the device. No server, no accounts, no data leaves the phone or laptop.

## Home (the app's first screen)

`#/dashboard` (`src/screens/HomeScreen.js`, styles in `src/styles/dashboard.css`) is where the website
starts, for everyone, on a phone or a laptop (the plain address `/` is the website's home page, below).

- Quick actions: New bill, New estimate, Check profit, Sort labels, Product photos, GSTR-1 file.
- Your numbers: billed this month, money to collect, GST charged, and the profit Profit & Loss last
  showed for the seller's own files (`src/pnl/app.js` saves it as `hisaab:last`, never for the sample data).
- Sales for the last six months, payments to collect (with Mark paid), and recent bills.
- Get set up: four steps (shop details, first bill, profit, free account), until done or hidden.
- At the foot, the business name and address from the admin panel (Settings, Business details) and the policies.

The side menu on computers is `src/shell/Sidebar.js`; every screen it shows comes from
`src/shell/navItems.js`. It folds to icons, and account, shop, plan and colours are in the menu at its foot.
Ctrl K (Cmd K on a Mac) opens `src/shell/CommandMenu.js`: search bills, parties and screens.

The website's own home page (about PakkaBill, pricing, questions) is at `/`, for everyone, logged in
or not; the app starts at `/#/dashboard` (`/dashboard` leads there). Nobody is sent from one to the other.
Every screen needs a login (`src/shell/LoginGate.js`): without one, its address opens the login page, and the screen asked
for shows after logging in; closing the login page goes to `/`. Only Help & support stays open, for people who cannot log in.
`/pnl.html` and `/labels.html` lead to the same login page. The Android app is separate and still opens without a login. The installed
web app (added to the phone's screen) opens on the dashboard. "About PakkaBill" on Home opens it. The Android app has its own screens and does not use this page.

## Look and design

Inside the app every page has one width, one plain heading, one kind of card and one accent colour: `src/styles/pages.css`
(and `pnl.css`, `labels.css` for the two framed tools). Icons in the tools' HTML come from `src/lib/toolIcons.js`, not emoji.

One look everywhere: an indigo-to-violet brand gradient (`--btn-grad`, `--brand-grad`, `#4f46e5` to
`#6d28d9`) with a saffron accent (`--accent`, `#f08a24`), white cards that lift a little on a textured page
(two faint colour glows, a fine dot grid and a light paper grain, all in `body`'s background), colour-coded
icon tiles for each tool (`--accent`, `--pink`, `--teal`, `--violet` and their `-soft` tints), boxed form
fields, and a dark mode with the same layout. Printed bills (`.sheet`) are not touched, so old bills keep
their design.

Type: headings use Figtree (`--font-display`, "PB Display"), with a small gradient bar above page titles;
body text and every amount stay in Hind (`--font-text`, `--font-head`), which also draws all Devanagari and
the rupee sign (Figtree is loaded for Latin only). A few accent words on the home page use Instrument Serif
italic ("PB Serif"); in Hindi they turn back into the heading font. Both fonts are self-hosted in `fonts/`
(SIL Open Font License, texts next to them), preloaded by the page and kept offline by `sw.js`.
Figtree was picked over Plus Jakarta Sans, Manrope, Onest, Inter Tight, Hanken and Schibsted Grotesk and
Bricolage Grotesque because its full stops and commas sit tight at headline sizes and it is the smallest.

- `src/styles/official.css`: the colours (light and dark), headings, cards, buttons, form fields, the
  desktop side menu (the tool list scrolls and fades at the bottom edge; on a laptop screen the
  account and help cards under it are smaller so more tools show), the phone top bar and bottom bar. It is loaded
  after `src/styles/app.css`, so it wins over it (the order is set in `app/(app)/layout.js`).
- `src/home/` and `src/styles/home.css`: the home page (see below).
- `design/shots.cjs` makes the home page's pictures (`img/home-*.webp`, including four bill designs) and
  the share picture (`img/og.jpg`) from the app itself with its sample data: `npm run dev`, then
  `node design/shots.cjs`. Run it after a change to how the app looks. The hero's Profit & Loss card
  repeats the sample's numbers (₹1,15,741 sales, ₹17,951 kept, where every ₹100 went): if the sample
  data changes, change them in `src/home/HomePage.js` too.
- The P&L and Labels tools (`src/styles/pnl.css`, `labels.css`), the admin panel (`admin.css`) and the
  information pages (`app/_info/info.css`) carry the same colours in their own `:root` blocks. The tool scripts
  (`pro.js`, `support.js`, `shops.js`...) use the colour variables, with the navy as the fallback.
- White text sits on `--btn-bg` (dark enough in dark mode too), never on `--carbon`, which is the
  colour for links and selected things and turns light in dark mode.

## Log in and sign up

Log in, sign up and forgot password are a full page with its own address: `/login`, `/signup` and
`/forgot-password` (`app/(app)/login` and its neighbours show the app; `pro.js` opens the page). On a laptop
PakkaBill and what an account gives are on the left and the form on the right; on a phone the form
fills the screen. Every Log in or Sign up button in the app and on the home page opens the same page
without leaving the screen behind it; Close, Escape, the phone's back button or "Continue without an
account" go back. A logged-in visitor to `/login` goes to My account.

The form itself (`authHtml` / `wireAuth` in `pro.js`): a Log in / Create account switch at the top of
the page, mobile number with +91 (a green tick when it is a full number), password with Show and
a strength line, the 6-digit code boxes when OTP is on (paste and SMS autofill, with a "1 Mobile
number, 2 Code" steps line), "Log in with a code", and clear messages with a button to the right next
step (wrong tab, wrong password, no account, no internet: Try again). The field a message is about gets
a red border until it is typed in again. Enter after the number moves to the password. A new password
may not be the account's own mobile number (checked in the form and in `server/routes/auth.js`).

## Home page

The page starts with the website's home page (`#pb-home`: `src/home/HomePage.js`, what it does in
`src/home/behaviour.js`, its look in `src/styles/home.css`). Its order comes from
a study of 21 leading sites (Indian billing and seller tools such as myBillBook, Vyapar, Zoho Invoice,
Khatabook, Swipe, ClearTax, Lisstify and GST Tool, and Stripe, Linear, Ramp, Notion and others):
a slim announcement bar; a top bar with Log in and Sign up; the hero, with one order of the app's sample shop
printed as a bill (₹484.27 paid, ₹75.57 kept; `Hero.js`); the reports PakkaBill reads; the problem in large
words that light up as you scroll (`Statement.js`); a profit calculator for 100 orders with six sliders
(`Calculator.js`); a seller's working day, dark, with real app screens on a phone (`Day.js`, `img/day-*.webp`);
the tools as a bento of small, real-looking parts; three ways of working compared, and the three steps
(`Compare.js`); "20 bill designs" with the real sample bill in Bill book, Sapphire, Utsav and Zari
(`img/home-design-*.webp`); privacy, with who makes PakkaBill (the business name, address, email and phone
saved in the admin panel, Settings → Business details); Free and Pro with prices and trial days read from
`/api/config`; questions; a closing band (with the Android app's version, size and lowest Android version
read from `download/app.json`); and a footer with the tools, company and legal links. The look of the newer
parts is in `src/styles/landing.css`. On a phone a "Check my profit" bar stays at the bottom once the hero's buttons have scrolled
away, and parts fade up as they come into view (not when the device asks for less motion). Only true
facts: sample numbers are marked as sample, and there are no invented user counts, ratings or reviews.
Everything is in English and Hindi (the choice is
saved as `hisaab:lang`, so the P&L and Labels tools open in the same language). It shows at `/`
(`/home` and `#/home` lead there); the app's screens are at `/#/dashboard`, `/#/pnl` and so on. Share preview image: `img/og.jpg`
(1200×630).

Search: the page title leads with what sellers search for ("Meesho Profit Calculator, Labels & GST Bills |
PakkaBill", under 60 characters), the description stays under 160, and the structured data (JSON-LD in
`src/shell/PakkaBillPage.js`) has Organization, WebSite and SoftwareApplication, with no ratings until there are real ones.
Lighthouse: SEO, accessibility and best practices 100 on `/` and `/home`. Phone speed was about 65 when all the
app's code sat inside one `index.html`; it has not been measured again since the move to Next.js. Google reads the home page's text at `/`.

## OTP sign-up (off until you turn it on in the admin panel)

Sign-up by OTP and "Log in with OTP" are built in. Turn them on in Admin → Settings → OTP by SMS
with an SMS company's key. Plain steps: [docs/TURN-ON-OTP.md](docs/TURN-ON-OTP.md).

## Deploying

A Next.js project (`npm run dev`, `npm run build`, `npm start`), deployed on Vercel.

- `app/(app)/`: the app's own page (`/`, `/login`, `/signup`, `/forgot-password`), which shows `src/shell/PakkaBillPage.js`.
- `src/`: the app's React code: `screens/` (bills, parties, items, reports, shop), `bills/` (bill maths, designs, PDF,
  print), `gstr1/` (reading marketplace reports and building the return; the Android app is built from it too,
  through `gstr1/engine.js`), `store/` (what is saved on the device), `ui/`, `lib/`, `home/` and `styles/`. It was
  recovered from the compiled app, so some variables inside functions still have one-letter names.
- `app/`: other React pages (About, Contact, Terms, Privacy, Refunds, Delete account, Page not found); their
  shared frame and the business details from the admin panel are in `app/_info/`.
- `pages/api/`: the API routes. Each is a thin wrapper (time limit, upload size) around its handler in
  `server/routes/`; shared server code is in `server/lib/`.
- `proxy.js`: the browser check for visitors from outside India.
- `public/`: files served as they are: pictures, fonts, the outside libraries the P&L and Labels pages load, the offline
  worker, `lens/` (the extension) and the APK. Script names in this README without a folder are in `src/tools/`.
- `src/tools/`: the app's other tools (photos, cropper, listing, Lens, account and plans, help, backup). Each is a
  module that draws its own page and puts what the app calls on `window`; `index.js` loads them in order.
- `src/pnl/`, `src/labels/`, `src/admin/`: the P&L, Labels and admin pages. The page's frame is React
  (`PnlPage.js`...); what happens inside it is plain JavaScript. `app/tools/` serves the first two at their old
  addresses, `/pnl.html` and `/labels.html`, because the app shows them in a frame.
- The Android app's engines are built from `src/pnl/engine.js`, `src/labels/engine.js`, `src/gstr1/` and some of
  `src/tools/`, so moving one means updating `android/` too.
- `next.config.mjs`: addresses, redirects and headers (before: `vercel.json`, which now only holds the cron job).

## Installing on a phone

Open the deployed address once, then:
- Android (Chrome): menu > Install app
- iPhone (Safari): Share > Add to Home Screen

After that it opens from the home screen with no internet. Bills stay on each device;
move them with Shop > Download backup and Restore.

## Android app

PakkaBill for Android (`android/`, package `com.pakkabill.app`) is a native app: Kotlin, Jetpack
Compose and Material 3 on the newest tools (Android Gradle Plugin 9.4, Kotlin 2.4, target Android 17 /
API 37, minimum Android 8). Every PakkaBill screen is drawn natively; only Meesho's own website opens
inside the app, for Meesho Lens and Auto listing, which work on Meesho's pages.

- GST billing (4.0): tax invoices, bills of supply and estimates; CGST+SGST or IGST by place of supply,
  rates with or without GST (calcV 2), the garment 5% / 18% slab, discount, round off, HSN summary,
  amount in words, bill numbers by financial year (`SF/26-27/0001`), GSTIN check (check digit and
  state), saved parties and items offered while typing, paid/unpaid with money to collect, the GST
  summary by month and rate, and a CSV for the CA. The bill is an A4 PDF drawn on the phone with the
  shop's colour, bank details and a UPI QR code for the exact amount; it is previewed in the app, sent
  straight to the buyer's WhatsApp chat, saved to Downloads/PakkaBill or printed. The GST math
  (`android/core/.../bill/Gst.kt`) is the website's, line for line, and `BillTest` checks it against
  numbers from the website's own code. Bills are kept on the phone (`files/bills/bills.json`); a
  billing backup from the website restores into the app and the other way round.
- Meesho P&L: worked out on the phone by the website's audited engine (`src/pnl/engine.js`, run in Rhino),
  with reconcile, product costs, expenses, Excel and PDF, the home-screen profit widget and a weekly
  reminder.
- Every website tool (4.1), each run by the website's own engine so both always give the same
  answer: `android/engines/build.mjs` takes the engines from the website's files when the app is built
  (made ES5 with Babel, run in Rhino), and the core tests run the website's own audits on them.
  - Labels & packing chart: Meesho label and manifest PDFs (picked, or shared from any app with "Sort
    labels in PakkaBill") to the packing chart and the labels sorted by SKU and size, as PDF, CSV or
    WhatsApp text, saved, shared or printed.
  - GSTR-1 JSON: Meesho, Amazon and Flipkart reports (CSV/Excel) to the GST portal file (any other platform's
    report by its columns on the website), the
    statement, TCS report and Excel for the CA, plus the checker for a GSTR-1 JSON; the same JSON as
    the website, byte for byte.
  - Low shipping image: versions of the main photo, saved to the gallery, and Meesho's real shipping
    for each (4.2): "Get Meesho's real shipping" opens Meesho's supplier panel in the app with the
    website's shipping bookmark code in it (`lens/shipcore.js`, `shiphook.js`, `shipbm.js`) and the app
    as the PakkaBill tab it talks to. The seller uploads their own photo once in Add Single Catalog;
    Meesho then prices every version itself, with the seller's login, and the prices fill in with
    the cheapest marked. Prices can still be typed by hand.
  - Meesho's supplier panel decides who it lets in. In the emulator on GitHub's servers it answered
    "Access Denied" (meesho.com itself opened fine for Lens), most likely because of the servers'
    address; the app does not disguise itself to get past that. If a seller's phone is turned away
    too, Auto listing and the shipping check still work the website's way: the PakkaBill Lens
    extension on a laptop, or the PB Shipping bookmark in the phone's Chrome.
  - Meesho listing: the bulk-upload Excel from the seller's own category template and photos, in the
    website's six steps, with its ready-made detail sets and size charts.
  - Meesho Lens: meesho.com inside the app, read by the website's Lens code, with seller price, sales
    speed and return risk in a panel; Meesho links shared from the Meesho app open in it ("Check in
    PakkaBill Lens").
  - Auto listing: templates, the seller's details and products with photos; "Fill in Meesho" opens
    Meesho's supplier panel in the app with the PakkaBill Lens extension's own form filler in it, as
    Chrome runs it on a laptop, so the catalogue form fills on the phone too. Its storage is the
    app's, reachable only from supplier.meesho.com; Meesho's page is left as it is, and the seller
    checks and submits each form in Meesho.
- The website's look and Home (4.3): the same navy brand, white cards on a light grey page, rounded
  cards and controls, no wallpaper and no gradients, in light and dark. The app opens on Home (the
  website's #/dashboard): a greeting, the four main tools, All tools, your numbers (Meesho profit,
  billed this month, money to collect), Safe to use and the account. Pages change with a short fade
  and each keeps its scroll position. Labels & packing chart has the website's new options: blouse
  sizes as L / XL / XXL for the labels too ("Free Size" read from the SKU), Labels to download (one
  size only), and pages Label only 4×4 inch and Cut empty space. The Label cropper is under More
  tools and on the + button (`labels/LabelCrop.kt`, engine `core/.../labels/Crop.kt`, checked by
  `CropTest` with the website's own cropper checks).
- Also: splash screen, edge-to-edge, adaptive and themed icons, launcher shortcuts (New bill, Meesho
  P&L, Upload, Costs), fingerprint/face app lock, Hindi, dark mode, Google Play in-app updates and
  reviews. The app is recognised by `PakkaBillApp/` in its user agent (`store=play` when installed
  from Google Play, where Pro is not sold because Play requires its own billing for that).

Bottom bar: Home · Profit · + (new bill, estimate, sort or crop labels, Meesho files) · Labels · Tools
(every tool, Bills included, grouped as on the website's menu).

Building: pushing `android/` (or a website file the engines come from) to `main` runs
`.github/workflows/android.yml`. It builds the Play Store bundle (.aab) and the website APK unsigned
(branch `apk-build`), runs the app's scripts for Meesho's pages in Chromium (Auto listing on the
website's stand-in for Meesho's form, `android/ci/autolist-web-check.cjs`; the shipping check on a
stand-in for Meesho's photo upload and shipping, `android/ci/ship-web-check.cjs`), and tests a debug build on an Android emulator: it
drives the app through every tool with sample files and saves screenshots and results (branch
`apk-shots`). Started by hand on another branch, it keeps these as the run's artifacts. Building
needs Node 22 besides the JDK (the engines are built with it). Check the newest library versions
with the "Android versions" workflow.

Signing: the upload key `pakkabill-release-key-2026-12-04.p12` (alias `pakkabill`, certificate SHA-256
`83:F7:08:9F:…:9B:9A:3F:A0`) is kept by the owner and never committed, because this repo is public.
It replaced the first key (`pakkabill-release.p12`, `A0:A6:8E:F1:…`) from 4.4 on 4 December 2026,
so a phone with 3.6 or older uninstalls it once to install 4.4. Sign the bundle with `jarsigner` and the APK with `apksigner`,
then put the APK at `download/PakkaBill.apk` and update `download/app.json`. Every update needs a
higher `versionCode` and the same key.

Publishing in one tap: add the key once as repository secrets (Settings → Secrets and variables →
Actions): `ANDROID_KEYSTORE_BASE64` (the text inside key.txt, see below), `ANDROID_KEYSTORE_PASSWORD`,
`ANDROID_KEY_ALIAS` (`pakkabill`) and `ANDROID_KEY_PASSWORD` (for a .p12 the same password, or empty).

Making key.txt, in the folder that has `pakkabill-release-key-2026-12-04.p12`:
- Windows (PowerShell): `[Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path .\pakkabill-release-key-2026-12-04.p12))) | Set-Content -NoNewline key.txt`
- Windows (Command Prompt): `certutil -encode pakkabill-release-key-2026-12-04.p12 key.txt`
- Mac: `base64 -i pakkabill-release-key-2026-12-04.p12 -o key.txt`; Linux: `base64 -w0 pakkabill-release-key-2026-12-04.p12 > key.txt`

Open key.txt, select all of its text, copy it and paste it as the secret's value (the text inside the
file, not its name). Line breaks, certutil's BEGIN/END lines, base64url and quotes are all read
(`.github/scripts/android-key.py`). If the secret still is not right, the run says why: a file name
or a password pasted instead, text cut short, a wrong password or alias (it then names the aliases in
the key file). Then
Actions → "Publish Android app" → Run workflow (it also runs by itself after every passing "Android app" build on main, and publishes when the versionCode is higher than the website's). It takes the newest build from `main` whose "Android
app" run passed, signs it, refuses a different key (phones could not update) or a versionCode that
is not higher, commits `download/PakkaBill.apk` and `download/app.json` (the website serves them),
and keeps the signed bundle (.aab) as the run's artifact for Google Play. `.well-known/assetlinks.json` lists the key fingerprints
(add Google Play's app signing key after the first Play upload) so PakkaBill links open in the app.

Publishing on Google Play: see `play-store/README.md` (listing text, data safety answers, images).
Account deletion (`/delete-account` and in My account) and the privacy policy (`/privacy`) are
required by Google Play.

## Meesho listing

`#/listing` makes the Excel for Meesho's bulk catalog upload. The seller adds Meesho's category
template (a prefilled one works too), fills product details and sizes once, drops in the front, back
and side photo of each colour, and pastes the links from Meesho's Images Bulk Upload. The tool writes
the rows into the seller's own template, so Meesho's instructions, dropdowns and formulas stay as they
were. Manufacturer and packer details start from Shop settings. Measurements are typed from the seller's own
size chart for any product; "Fill empty cells with typical blouse measurements" shows only on a blouse
template, so a kurti, jeans or kids' chart never gets blouse numbers.

- `listing.js` the whole tool, loaded with the app but only started when the page opens. It carries
  JSZip 3.10.1 (MIT) so it works offline. The app calls `window.pbListingMount(el)`.
- Template, details, sizes and the current batch stay on the device (`pb-listing` in localStorage and
  the `pakkabill-listing` IndexedDB). They are not part of the Shop backup.

## Meesho P&L

`#/pnl` is profit and loss and payment reconciliation from Meesho's payment report (Excel with
Order Payments, Ads Cost, Referral Payments and Compensation and Recovery) and, optionally, the orders
CSV. Every settlement row is checked against Meesho's Final Settlement Amount, money received ties to
bank credits, and the P&L covers GST (output GST, input credit on Meesho charges and ads, TCS), TDS,
cost of goods with returns and RTO back in stock or written off, packaging and other expenses. Combo
size comes from the product name ("Combo of 2", "Pack of 5"), or from the letters before the number in
the SKU (BPYG05 = 4 pieces) when the seller's names show their SKUs follow that rule. Downloads the P&L as
Excel and PDF.

Sizes under one SKU: on the Costs tab, "Add sizes" under a SKU lists its sizes (one tap adds the sizes found in
the Orders report) and each size gets only a purchase price; its selling price is never typed, it is the
average the buyer paid for that size in the Meesho files. Sizes are matched by SKU and the Orders report's
Size column (or a listed size at the end of the SKU / in the product name). A size with no price of its own
uses the SKU's price. Every price is dated: an order is costed at the price that applied on its order date, so
changing a price never rewrites months already worked out (a price can also be set from an earlier day to
correct a mistake). P&L, Full details, "Profit by size" shows per size the units sold, selling price,
purchase price, margin (selling - purchase price) and the real profit after Meesho charges, returns and
packaging; the sizes of a SKU always add up to the SKU. The Excel download has a "Size wise" sheet, and the
cost sheet has a Size column. Tests: `node test/pnl-variants-audit.js`.

The same tool reads the other platforms' payment reports, alone or next to Meesho's (all of them
together, or one at a time with the platform chips above the P&L, Returns, Reconcile and Costs tabs):

- Amazon: Payments, All statements, Download Flat File V2 (`.txt`, tab separated, one settlement per
  file), the Date Range Report CSV and the Transaction view CSV (UTF-16 or UTF-8). Fees, refunds,
  TCS, TDS, ads and subscription fees are read; reserve held back or released and transfers to the bank
  are left out (neither income nor cost), and so are transactions Amazon has not released yet.
- Flipkart: Payments, Reports, Settled transactions (Excel), every sheet: Orders, Ads, Storage & Recall,
  MP Fee Rebate, TDS and TCS recovery. Weight, dimensions and slabs are not read as money.
- Shopify: the orders export (Orders, Export, All orders, CSV) and Shopify Payments payout transactions
  for the exact gateway fees. Without the payouts, Settings > Shopify costs takes the gateway fee (% of
  prepaid orders) and the courier cost per parcel, applied to files already added too. Unpaid orders wait
  in Reconcile; cancelled ones are not sales.
- Any other platform (Myntra, Ajio, JioMart, the seller's own website): the first time a layout is seen,
  the seller says once which columns hold the order number, payment date and amount paid (or sale and
  refund), and the choice is kept by the file's headings (Settings > Other platforms' columns).

Orders of other platforms are kept apart by platform (`pl`, ids `amazon:<order>`), so the same order
number on two platforms never merges, and rows repeated across files are counted once. A file of the
wrong kind says which report to download instead (Flipkart's orders report, Amazon's MTR and XML
statements, Meesho's GST report, Shopify's products export). Words name the platform the numbers come
from (Amazon, "your platforms" for all of them), in Hindi too, and Meesho-only sellers see exactly what
they saw before. Tests: `node test/pnl-platforms-audit.js` (163 checks), and the engine runs the same
in the Android app (Rhino).

"What your numbers say" (`E.insights`, on the P&L tab, in the Excel file's Insights sheet, on page 2 of
the full report and in the easy summary) works from the same totals as the statement, so it always agrees
with it: one kept order step by step (the parts of "every Rs 100" divided by the orders kept, adding up to
the profit per order to the paisa), this month against the month before (totals and the biggest reason
when both months are complete in the files, otherwise product profit per kept order, which a part-month
cannot bend), how much of the product profit the top products make, how many extra kept orders the ads
must bring to pay for themselves, days from order to Meesho's payment, a product that pays much more
shipping per order than the rest, and what Rs 10 more on the best seller adds in a month (less its GST
and any commission). A sale Meesho took back counts as a customer return even when the status column
still says delivered or is blank. Returns not reversed yet show the profit they will really take (the
sale less its GST and the goods back in stock, plus a return fee), not the sale. Whole rupees are rounded,
not cut. Tests: `node test/pnl-audit.js` (950 checks).

Account health (`E.accountHealth`, the "Account health" tab) is shown only to the owner account, as the
first tab and the one the P&L opens on,
for now (`pbPnlAccess().owner`, phone `owner`). It gives a score out of 100 from RTO (25), returns (25), the
order trend of the last weeks against the weeks before (20), exchanges (10), cancellations (10) and how much
of the orders one product makes (10), each scored between a healthy and a bad level (`E.HEALTH_BENCH`); the
order pattern week by week and by day of the week; and suggestions, most useful first, to get more orders
(products falling, best products to push, products rising, the safest price range, the best day) and to cut
returns, exchanges and RTO (sizes and products that come back, states and products with high RTO, cancellations,
with the money a month it saves). Rates are the Returns tab's. To give it to every seller, return `true` from
`A.owner` in `src/pnl/app.js`.

- `src/pnl/` the whole tool (`engine.js` the numbers, `app.js`, `views.js`, `exports.js`, `guide.js`), shown inside PakkaBill in a frame (`pnl.html?embed=1`) with PakkaBill's
  colours, fonts and light/dark setting. Shop name and GSTIN start from Shop settings.
- `pnl-libs.js` SheetJS (xlsx-js-style), jsPDF, jsPDF-AutoTable and JSZip, loaded only by the P&L page.
- Uploaded reports stay on the device in the `hisaab` IndexedDB; costs, expenses, return marks and
  settings in localStorage under `hisaab.v1.`. Settings > Download backup moves them to another device.

## Product photos (every platform) and low shipping image (Meesho)

`#/lowship` has two tabs (`#/lowship?tab=fit` or `?tab=ship` opens one; otherwise the last one used, and
low shipping for sellers who used it before).

**Fit every platform** (`FIT`, `fitCheck`, `fitPlace`, `fitFrame`, `fitScale` in `lowship.js`, tested in
`test/lowship-audit.js`): the seller picks where they sell and adds up to 10 photos. Each photo is checked
against each platform's main-photo rules (smallest size, shape, pure white or white background, how much of
the photo the product fills, file weight) and a version is made for each: on a plain background the product
is cut out (the same flood fill as below) and placed in the middle at the share the platform asks for, on pure
white where the platform asks for white; a busy photo is kept whole, trimmed a little (up to 10%) or with plain
space round it to get the shape. Sizes: Amazon square up to 2000 px (pure white, product 88%), Flipkart square
up to 1500 px, Meesho 1000 × 1000, Myntra 3:4 (1080 × 1440 to 1500 × 2000), AJIO 4:5 (1080 × 1350 to
1200 × 1500), Nykaa 3:4 1500 × 2000, Shopify or own website square up to 2048 px, other platforms 1000 × 1000.
A photo is made only as big as it allows without being blown up (never under what the platform needs or
1000 px for zoom), and a JPEG under the platform's file limit (at most 2 MB). The rules come from each
platform's public seller guides and seller-tool documentation (checked December 2026) and can differ by
category, so the page says so; the platform's own check decides.

**Low shipping (Meesho)**: Meesho can show a different shipping charge for photos of the same product that look almost the
same. Tools that cut this charge make many versions of the seller's own photo and test each one in
Meesho's catalogue upload. `#/lowship` (the **Image** tab, in place of Listing, which moved to More
tools) does the same, professionally: the product stays full size and every version still looks like
the seller's photo. 12, 24 (default) or 40 versions, the seller's own photo first, then small changes:
zoom in or out 3-9%, a 1-3° turn (drawn a little bigger so no corners show), a small shift, a
little more or less light, contrast or colour, warmer or cooler, a clean white background (found by
flood-filling the plain background from the border), a thin border, sharpening and JPEG quality.
Same shape as the photo (1000-1500 px) or square 1000×1000, each under 1 MB.

**Smart look (default)**, after what other low-shipping tools change most: the product is cut out from
a plain background and placed in a 1000×1000 square at 52-90% of its size (white, sitting low, or the
photo's own background), soft studio backgrounds (cream, light grey, blush, sky, mint), mixed with the
small changes and coloured frames. On a busy photo the versions that need the cut-out are skipped and
the next ones take their place, so the count stays 12 / 24 / 40. Versions that were cheapest before in
the chosen categories (`ranking`) go first. After a check, **Try 12 more like the cheapest** (`around`)
makes small steps round the winner (size ±2-8%, background or frame colour, 1° turn, light, warmth,
sharpening) and sends only those, with the seller's photo, to the Meesho check; their keys hold their
settings (`x-f65_bdcream`, `encode`/`decode`) so names survive a reload. Each version shows Meesho's
photo check: size, file weight and how much of it the product fills (`photoCheck`). Download one, the
cheapest of each photo, or all as a ZIP. Runs in the browser; photos never leave the device. Code:
`lowship.js` (engine `window.PBShip`); tests: `node test/lowship-audit.js`.

**No extension: the shipping bookmark** (phone or laptop Chrome). The Image tab offers a bookmark
(`shipmark.js`, built by `lens/build.py` from `lens/shipcore.js`, `shiphook.js` and `lens/shipbm.js`, with the
site's own address put in when the bookmark is made). "Open Meesho" opens supplier.meesho.com from the
Image tab; the seller taps the bookmark there (phone: types `pbship` in the address bar), and it starts
watching the page's own requests, the same way the extension does. The seller uploads their own photo
once; it learns Meesho's shipping request, checks it gets back the same number, then prices every
version in each chosen category and sends each price straight back to the Image tab by window
messages (`pbsb`, checked against the PakkaBill and Meesho addresses). Nothing is installed, nothing
goes anywhere but Meesho, and it never submits a catalogue. Other "low shipping" websites that show a
price under each image without an extension are estimating it; Meesho's real number can only come from
the seller's own Meesho tab.

Lens 3.5 also works on pakkabill-one.vercel.app, starts the check by itself once it has learned your
photo's price, tries versions with no answer once more, stops with a clear message when Meesho says the
seller is logged out, and lists the versions cheapest first with the saving against the seller's photo.

**Real shipping from Meesho, live** (laptop, PakkaBill Lens 2.2+): "Check in Meesho" hands every
version to the extension (`lens/bridge.js`). On supplier.meesho.com, `lens/ship.js` shows a panel:
in Catalog Upload → Add Single Catalog it finds Meesho's photo box and the shipping charge (or the
seller points to each once), puts each version into the photo box, waits for Meesho's charge to
settle, reads it and sends it back. The Image tab shows each price as it comes, which version is
being checked, progress, the cheapest, and the saving against the seller's own photo; it remembers
the best version per category. "Put it in Meesho's photo box" puts the cheapest in. It never
submits a catalogue. On a phone the seller types the shipping Meesho shows.

## Labels & packing chart

`#/labels` (also `/labels.html` on its own) takes the label PDFs Meesho gives for Ready to Ship orders
and the manifest PDF (Flipkart's and Amazon's label PDFs and courier labels that show the SKU are read too, and
sorted the same way; only Meesho labels are checked against Meesho's manifest), reads the Product Details table on each label (SKU, size, quantity, colour, order
number) and the courier, and makes one PDF: a pick list (pieces of each SKU and size, with tick boxes),
the labels in SKU-then-size or size-then-SKU order (optionally grouped by courier, orders with two or
more products last), then the manifest. Labels are checked against the manifest both ways. "Label
only, 4×6 inch" cuts each label away from its invoice for thermal printers. Pages it cannot read are
kept at the end in their original order.

Packing chart: Meesho's Supplier Manifest PDF has "Picklist" pages (SKU, Color, Size, Total Quantity) and
then one table per courier (S. No., Sub Order No., AWB, SKU, Qty., Size), where one parcel's order number,
AWB and size run over two or three lines. Every parcel is read from the courier tables and the result is
checked against the picklist. The chart has a row per SKU and a column per size with totals; "Count sizes
in groups" counts sizes together (for blouses, PakkaBill's groups: inch sizes as 26–30 L, 32–34 XL, 36–40 XXL,
a free-size range by its middle, the same rule as the P&L's Returns tab). It turns on by itself when most
pieces are sizes the groups change. It shows for all parcels or one courier, and downloads as a PDF (all, then
each courier), Excel (CSV) or WhatsApp text. With labels only, the chart is made from the labels.

**Change size groups** (under "Count sizes in groups", on the packing chart and in How to arrange) works for any
product. Each of up to 8 groups has a name (up to 12 letters: L, 3XL+, Kids 2-5, Shoes 7-8...), the numbers it
covers (bust or waist inches, age in years, UK / IND shoe size, cm: "36 inch", "Waist 30", "UK 7", "IND-6",
"2-3 Years", "100 cm" are read as numbers, a range by its middle; "32B" or "0-6 Months" are not) and sizes
written another way ("Also count": XS, 3XL, Free Size...). A number between two groups goes up to the next one,
a half size stays with the group below unless the next one starts there. "Start from" fills in ready-made
groups to check against the seller's own chart: Blouse (PakkaBill's), Kurti, top or dress (bust 36 S to 46
3XL), Jeans or trousers (waist 28 S to 38 3XL), Kids (age 0-2 to 13-16), 3XL and bigger as 3XL+, or Empty.
While typing it shows the pieces of the added files in each group, how their sizes are counted and which stay
as written; mistakes (no name, a name twice, one number only, a group with nothing in it, a size in two groups
or named like another group, groups sharing numbers, bigger numbers on a smaller letter size) are named and
their boxes marked before anything changes. **Use for now** uses them until the page is closed; **Save as my
default** also keeps them on this device (`pakkabill:labels.sizes`), so the tool counts that way every time it
opens ("Your saved groups" next to the button); saving PakkaBill's blouse groups forgets the seller's own. The
chart, the labels' order, Labels to download, the PDFs (a card per group for up to 4 groups, a tag icon for the
seller's own groups), CSV and WhatsApp text all follow the groups in use. Engine: `PBL.setSizes`, `checkSizes`,
`sizes`, `defaultSizes`, `groupName`, `sizeNumber`; PakkaBill's groups give exactly the old blouse rule, and the
Android app keeps them.

Page: Full page, Label only 4×6 inch, Label only 4×4 inch (every page exactly 288 × 288 pt), or **Cut empty space** (label and invoice as Meesho made them, the blank
white area at the bottom of each label page cut off, as in the Label cropper; rotated pages too; manifest pages are
not cut).

- `src/labels/` the whole tool; `engine.js` runs in Node for `test/labels-audit.js`.
- `labels-libs.js` PDF.js 3.11.174 (reads text, `isEvalSupported: false`) and pdf-lib 1.17.1 (builds the
  PDF); `pdf.worker.min.js` is PDF.js's worker. Files never leave the device.
- `src/labels/packingPdf.js` the designed PDF pages (packing chart, first page of the sorted PDF) in the P&L PDF's
  doodle style: indigo band with doodles, PakkaBill mark, size cards, size split bar, size-mix bars and a
  "PAKKA" stamp when the manifest matches Meesho's picklist. It uses PakkaBill's fonts from
  `pnl-pdf-fonts.js` through `pdf-fontkit.js` (fontkit 1.1.1, MIT). All three load only when a PDF is made;
  without them the plain pages in `labels.js` are used.

## GST number lookup

In a new bill (Bill to), a party and the Shop page, a **Fetch details** button under the GSTIN box fills
the registered name (trade name, else legal name, only when the name box is empty), the address and the
state, and shows the status (Active / Cancelled), taxpayer type, constitution, registration date and legal
name. A cancelled number is shown in red.

- `gst.js` (browser) asks `GET /api/config?gstin=...` (part of the config endpoint, because the Hobby plan allows 12 functions). Offline, or with no lookup service, it still fills the
  state and shows the PAN's kind of business (company, proprietor...).
- `server/lib/gst.js` checks the number (pattern, state code, check digit), then ask the service
  chosen in admin (Settings > GST number lookup): **Cashfree Verification** (client ID and secret) or any
  other GSTIN API (an https address with `{gstin}` in it and an optional header for its key). Environment
  variables do the same: `CASHFREE_CLIENT_ID` / `CASHFREE_CLIENT_SECRET` (`CASHFREE_SANDBOX=1`), or
  `GST_LOOKUP_URL` / `GST_LOOKUP_HEADER`. Answers in the GST portal's shape (`lgnm`, `tradeNam`, `pradr`...)
  or with longer names (`legal_name_of_business`, `principal_place_address`...) are both read.
- Each number's answer is kept for 30 days, so it is paid for once; 30 lookups an hour per visitor and
  2,000 a day in all protect the credits. Tests: `test/gst-audit.js`.

## PakkaBill Pro (paid plans)

| | Free | Pro (monthly or yearly) |
|---|---|---|
| Bills a month | set in admin (15) | unlimited |
| Shops (GSTINs) | 1 | up to 10 |
| Cloud backup and sync | only if the admin allows (first shop, 3 MB) | every shop, 30 MB |
| Designs (20) | 11: Carbon, Modern, Classic, Ledger, Plain, Trader, Compact, Bill book, Minimal, Corporate and Bold | all 20: + Royal, Elegant, Boutique, Studio, Utsav, Prism, Sapphire, Rangoli and Zari |
| Logo and signature, PDF / share / WhatsApp, GSTR-1 JSON | – | ✓ |

- **Free trial:** every new account gets Pro free for `trialDays` (admin → Settings, default 7, 0 turns
  it off). The Plan page shows the days left.
- **Renewals:** the last 3 days of Pro show a reminder in the app once a day, and a daily job
  (`server/routes/cron.js`, Vercel Cron at 09:00 IST) sends a phone notification 3 days before and on the day
  Pro ends. Set `CRON_SECRET` in Vercel to lock that endpoint to the scheduler.
- **Paying:** after paying in the UPI app, "Paste" finds the 12-digit UTR in whatever was copied.
  Renewing adds the new time on top of what is left.

Payment is by UPI QR: the customer scans the shop owner's UPI QR (amount filled in), pays from any UPI
app and submits the 12-digit transaction number (UTR). The owner finds that UTR in their bank or UPI
app and approves it in `/admin`, which turns Pro on. A UTR can only be submitted once. Until a UPI ID
is saved in `/admin` > Settings, everything stays free.

**Razorpay** (optional, recommended): with a Key ID and Key Secret saved in `/admin` > Settings > Razorpay
(or `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`), the Pay button opens Razorpay's checkout (UPI, cards,
net banking, wallets) and Pro turns on by itself, with nothing to approve. The server makes the
Razorpay order at the plan price (coupon applied), checks checkout's signature, then asks Razorpay
for the payment itself (same order, full amount, captured; an authorised payment is captured) before
adding Pro, once per order. If the app closes right after paying, Razorpay's webhook
(`/api/pay?razorpay=webhook`, events `payment.captured`, `order.paid` and `refund.processed`) or the next
visit to the plan page catches up. A full refund made in the Razorpay dashboard takes back the Pro time
that payment added (a part refund keeps Pro; use Remove Pro in admin if needed). With a UPI ID saved too, customers can still choose the UPI QR. Code:
`server/lib/razorpay.js`; tests: `node test/razorpay-audit.js`.

Trying Razorpay locally with test keys: copy `.env.example` to `.env` (never committed or deployed), put in
the `rzp_test_` Key ID and Secret, run `npm install` then `npm run dev` and open http://localhost:3000.
It runs the app and every `/api` function in one process with an in-memory database: sign up with any
mobile number, open the Plan page, pick a plan and tap Pay; in Razorpay's test checkout use a test UPI
ID such as `success@razorpay` or a test card. Pro turns on, and Payments in `/admin` shows it (set
`ADMIN_PASSWORD` in `.env` to log in). Keep test keys off the live site: with them anyone could get Pro
by paying with a test card.

- `pages/api/` (handlers in `server/routes/`): `auth` (sign up, log in), `me`, `config`, `pay` (submit a UTR, Razorpay
  orders, confirmations and webhook, list my payments), `admin`.
- `pro.js` plan checks, upgrade dialog, UPI payment screen and the Plan page inside the app.
- `src/admin/` admin panel at `/admin`: earnings chart, customers (last seen, CSV export), payments to
  approve, Pro-ending reminders over WhatsApp, prices and UPI ID.
- Offers tab: publish messages shown as a card in the app and on the Plan page, to everyone, free
  users, Pro users, people not logged in, or chosen numbers, with optional start/end dates, a button
  (Pro plans or a link) and free Pro days customers claim once. Coupon codes (% or ₹ off, use limit,
  end date) and gifting Pro days to a group.
- `server/routes/news.js` messages for the viewer and claiming free days.

### Setting it up on Vercel

1. Storage: a Postgres database (Neon). Save its connection string (the pooled one) as `DB_URL`; the tables
   are made by themselves, in the schema `pakkabill` (`server/lib/postgres.js`). Coming from the older Upstash
   Redis storage: `node scripts/redis-to-postgres.mjs` copies everything over (see the top of that file).
2. Environment variable `ADMIN_PASSWORD` (8+ characters) for `/admin`. Redeploy.
3. In `/admin` > Settings, save your Razorpay keys (Test keys first) and/or your UPI ID and the name
   customers should see.

Plan checks run in the browser, so a technical user could get around them. UPI QR payments are only
counted after the owner approves them; Razorpay payments once Razorpay confirms them to the server.

## Multiple shops (GSTINs)

`shops.js` (loaded before the app) keeps several shops in one browser. Each shop has its own database
(`pakkabill` for the first, `pakkabill-<id>` for others; localStorage prefix to match), so bills,
parties, items, numbering, GST summary and backup files never mix. The app asks `pbShopDb()` /
`pbShopPrefix()` which one to open; switching sets the active shop and reopens the app.

- Switcher: the shop button in the phone top bar (when there are 2+ shops) and the shop card in the
  desktop side menu. `#/shops` ("Shops & cloud" in the menu and Tools) lists shops, adds one (name,
  GSTIN → state filled in, copy items / parties / bank, UPI, logo, design, terms; bill prefix from the
  initials) and deletes one (not the first shop, and not the open one).
- More than one shop is a Pro feature (`pbGate('shops')`). If Pro ends, every shop stays usable.

## Cloud backup and sync

`sync.js` + `server/routes/sync.js` (`server/lib/sync.js`). When a customer is logged in and backup is part of
their plan, each shop is gzip-compressed on the device and uploaded in 500 KB parts whenever it
changes (checked every 30 s, when the app is hidden, and before switching shops).

- Redis: `sync:<phone>` index (per shop: version, parts, size, name, GSTIN, device, time) and
  `sync:<phone>:<shop>:<a|b>:<n>` parts; uploads alternate between two slots so the last good copy is
  never half-overwritten, and `synclock:` allows one upload per shop at a time.
- Versions: an upload names the version it started from; if another device saved first, it gets a
  conflict, downloads, merges and uploads again. Merge is per record (bills, parties, items): the
  newer edit wins, records deleted on one device stay deleted, new records from both are kept; shop
  settings take the side that changed.
- New device: logging in on the Plan page downloads every shop straight away ("Restored N bills").
  If that device already had a different business in its first shop, it is kept as a separate shop.
- The open shop is only replaced when it is safe (not while a bill is being made); otherwise a
  "Changes from your other device are ready" bar waits for the customer.
- Restoring always works, even after Pro ends; only uploads need Pro (or the admin's free setting).
- The admin sees each customer's cloud use (shops, MB) in Customers.

## Label cropper

`#/crop` (under "Seller tools" in the side menu and the All tools sheet; not in the phone tabs)
makes label PDFs print one label per label on thermal printers. **Label size**: 4 × 4 inch (default) or
4 × 6 inch makes every page exactly that size: the label alone (all sides cut, the Meesho invoice under it left
out at the "TAX INVOICE" line) is scaled to fit inside the "Margin", turned upright by its text, and clipped so
nothing else prints (`fitPage` / `PBCrop.fitMatrix`). **Any size** only cuts the empty white space, as below.
Each page is drawn on a canvas, the lowest
non-white pixels are found (a row needs 2+ dark pixels, so specks are ignored) and the page's
MediaBox / CropBox / TrimBox / BleedBox / ArtBox are set just below them, with the "Space kept" gap
(0–40 pt). "Also cut top and sides" trims all four edges. Nothing is redrawn, so text and barcodes stay
sharp. Rotated pages are cut along their visual bottom; blank pages are left as they are; a page is
never cut below 18 pt. Files are done one at a time (phones), the result can be downloaded, shared,
or joined into one PDF, and changing a setting crops every file again.

- `cropper.js` the page (`window.pbCropMount`) and the engine (`window.PBCrop`, tested in Node by
  `test/cropper-audit.js`). It loads `labels-libs.js` (PDF.js + pdf-lib) and `pdf.worker.min.js` only
  when the page opens. Files never leave the device.

## Meesho Lens (competitor insights)

`#/lens` lists every competitor product you opened on Meesho: price and price changes,
estimated bank settlement and earning after GST, rating and ratings, estimated orders per
day (from how fast ratings grow, about the last week), share of poor and average ratings,
and seller followers and products. Everything stays on the device.

Products come in two ways:
- **Laptop:** the Chrome/Edge extension, `pakkabill-lens.zip` (download from the Lens page).
  It shows a panel on Meesho product pages and syncs into PakkaBill when the Lens page opens.
- **Phone:** the Lens bookmark (copy it from the Lens page). On a Meesho product page it reads
  the page and opens PakkaBill with that product.

Source is in `lens/`: `core.js` (reading and estimates, shared by all three), `page.js`
(PakkaBill page), and the extension files. Run `python3 lens/build.py` after editing to
rebuild `lens.js` and `pakkabill-lens.zip`.

## Help & support (tickets)

`#/support` (`support.js`) lets anyone raise a ticket: topic, subject, message and an optional
screenshot (shrunk to ~430 KB JPEG in the browser). Logged-in customers' tickets belong to their
account; guests give a mobile number and the device keeps a private key per ticket
(`pb-support-guest` in localStorage). Basic app details go with each ticket (app version, last page,
browser, screen, plan). Replies from support show as a dot on the Tools button, the Help menu link
and the Tools card until read. The Plan page links to a payment ticket.

- `server/routes/support.js`: create, list, get, reply, image, unread (rate limited).
- `server/lib/support.js`: storage in Redis: `ticket:{id}` (conversation), `ticketimg:{id}:{n}`
  (screenshots), sorted sets `tickets` and `tickets:u:{phone}`, numbers from `ticket:seq` (PB-1001…).
- Admin panel, **Support** tab: filter and search, conversation with screenshots, customer's app
  details, WhatsApp and call buttons, quick replies, status (Open, In progress, Waiting for customer,
  Resolved, Closed) and priority. Payment tickets start as High. The tab shows how many tickets wait
  for a reply, and the Overview shows open tickets.

### Chat assistant

The top of the Help page is a chat with the PakkaBill assistant (`#/support?chat=1`,
`server/lib/chat.js`). Customers ask in their own words, in English or Hinglish (voice input in
Chrome), and get an answer in seconds with one-tap buttons and follow-up suggestions:

- **How to use**: `server/lib/guide.js` has 54 how-to articles written from the app's real screens
  (making bills, estimates, WhatsApp, PDF, printing, items, parties, shop details, logo, designs,
  UPI and bank, numbering, GST rules, GST summary, GSTR-1 JSON, backup, install, every Meesho tool:
  P&L, Labels & packing, Label cropper, Low shipping image, Auto listing, Meesho listing and Lens,
  Pro and payments…). The built-in search understands common Hinglish and Hindi. Tests:
  `node test/guide-audit.js` (questions for every tool in English, Hinglish and Hindi; every page in
  the menu has an article; every suggestion on the Help page gets an answer; every one-tap button an
  answer offers exists in the app; Help-page tickets get the right quick answer).
- **Problems**: the same checks as tickets (account, plan, payments, UTR, app version) run first,
  so "paid but Pro not active" gets that customer's real payment status.
- **Talk to a person** sends the chat to the team as a ticket (straight to a person).
- Chats stay on the device for 3 days; 👍/👎 and questions it could not answer show in the admin
  Support tab, so you can see what to add.

With `ANTHROPIC_API_KEY` set, Claude (`claude-opus-5`, adaptive thinking, low effort for fast
replies) answers the chat from the whole guide plus the customer's facts, in any language, and
remembers the conversation. The guide sits in a cached system prompt, so repeat chats cost less.
Greetings, payment approvals and refunds never go to the AI.

### Free assistant upgrades (no AI key needed)

- Understands Hindi in Devanagari ("बिल कैसे बनाएं"), Hinglish and spelling mistakes ("invoce",
  "whatsap"); 112 of 112 test questions answered correctly.
- 54 answers, including honest ones for what PakkaBill does not do yet (credit notes, e-invoice,
  stock, purchases, staff logins, other languages) with what to do instead.
- Answers from the customer's own records: "Am I on Pro?" (end date, days left, pending payment),
  "Is my app up to date?", "Any reply on my ticket?".
- Suggestions match the page the customer came from (New bill, Shop, GST summary, Plan…).
- **Help Center** (`#/support?guide=1`, deep links `&a=<id>`): every answer by topic, with search,
  buttons, related topics and "Ask a follow-up".
- 🔊 Read aloud on answers (the phone's own voice, Hindi or English).
- **Teach the assistant** (admin → Support): questions it could not answer have "Answer this";
  your answer (with other wordings and an optional button) is used straight away in the chat and
  the Help Center. Stored in Redis `guide:custom`.

### Guided help and finding it

Help is one tap away everywhere: a **Help** button in the phone top bar (with a red dot when there
is a reply), a **Need help?** card in the desktop side menu, and Help first in the Tools panel.

The Help page asks before it tickets: pick a topic (Bills, Payment, App not working, GST, Meesho,
Login, Suggestion, Something else), then the exact problem, then answer one or two quick taps
(device, page, printer, UTR…). The **quick fix** for that problem, checked against the customer's
own account and app, shows straight away (`preview`, no ticket stored). "Yes, that fixed it" ends
there; "No, I still need help" opens a short form that sends the answers, app details, optional
screenshot and an **urgent** flag. Tickets whose quick fix did not help skip the repeat answer and go
straight to the team (High, or Urgent) with a phone alert to the admin.

The Help page shows the team's real typical first-reply time (median of the last 30 tickets) and,
if set in the admin Support tab, a **WhatsApp us** button. The admin sees which quick fixes are
shown and how often they fix the problem, "Quick fix didn't help" tags, and how long each ticket
has waited (red after 2 hours).

### Automatic answers (PakkaBill assistant)

Every new ticket is investigated straight away (`server/lib/assist.js`) and usually answered in a few
seconds, with one-tap fixes under the answer (Update PakkaBill now, Refresh my plan, Open Plan page,
Shop, GST summary, Parties, Items, Meesho tools). What it checks:

- the account and Pro plan, the customer's payments, and any 12-digit UTR in the message
  (pending, approved, rejected, not submitted, or submitted from another account);
- whether the app on the phone is out of date (the ticket carries the installed and the latest version);
- known problems: blank screen, PDF, printing, free-bill limit, designs, logo, lost bills, backup
  and new phone, CGST/SGST vs IGST, GSTR-1, Meesho listing, P&L and Lens, login, installing.

The customer answers "Yes, it's solved" (ticket resolved) or "I still need help" (goes to you, High).
A follow-up the same answer can't fix, a payment waiting for approval, a refund, a UTR from another
account or lost bills always go to a person. It never approves payments or changes accounts.
Approving or rejecting a payment in **Payments** posts the result in the customer's open payment
tickets automatically. Answered tickets with no reply for 3 days are resolved automatically.

In the admin **Support** tab: turn auto-answers on or off, see "What the assistant found" on each
ticket, **Re-check and suggest a reply** (fills your reply box, with the fix buttons), or
**Let the assistant answer**.

**Claude AI (optional).** Add `ANTHROPIC_API_KEY` in Vercel → Settings → Environment Variables and
redeploy. Claude then writes the answers from the same findings, in the customer's language (English,
Hindi or Hinglish), and reads attached screenshots. It uses `claude-opus-5` with adaptive thinking,
structured JSON output and Anthropic's server-side fallback (`fallbacks: "default"`), and falls back
to the built-in answers on any error. Optional: `PB_AI_MODEL` (another model) and `PB_AI_PER_DAY`
(daily cap on AI answers, default 300). Money cases (payment waiting, refund, disputed UTR) always
use the exact built-in answer.

### Phone notifications

Customers can turn on notifications on the Help page (and after submitting a UTR): support replies,
"ticket resolved" and "payment approved / not approved" then reach the phone even when PakkaBill is
closed (Web Push, `server/lib/push.js`, handled in `sw.js`). The admin can turn on alerts for new
payments and tickets that need a person from the Support tab. The signing keys are created
automatically and kept in Redis (`push:vapid`); set `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY` to use
your own. On iPhone, notifications work once PakkaBill is added to the Home Screen.
