# PakkaBill on Google Play

Everything needed to publish the PakkaBill Android app. The images in this folder are ready to upload.

| File | Where it goes in Play Console |
|---|---|
| `icon-512.png` | Store listing → App icon (512 × 512) |
| `feature-graphic.png` | Store listing → Feature graphic (1024 × 500) |
| `screenshot-1…6-*.png` | Store listing → Phone screenshots (1080 × 1920) |
| `PakkaBill.aab` (signed; the artifact of the latest "Publish Android app" run) | Production / Testing → Create release → App bundles |

Package name: `com.pakkabill.app` (cannot change after the first upload).

## Store listing

**App name** (27/30): `PakkaBill: Know Real Profit`

**Short description** (80/80):
`Real profit on Meesho, Amazon, Flipkart and more, after fees and GST. GST bills.`

**Full description:**

```
KNOW YOUR REAL PROFIT ON EVERY PLATFORM.
Sales are not profit. PakkaBill takes the payment reports of Meesho, Amazon, Flipkart, Shopify or any other platform you sell on and shows what you really earned, after every fee, return, RTO, GST and product cost, reconciled to the paisa. And it makes GST bills that work offline.

PROFIT AND LOSS FOR EVERY PLATFORM
• Meesho, Amazon and Flipkart payment reports and Shopify order exports are read as they are
• Myntra, AJIO, JioMart, your own website or any other platform: choose the columns of its report once, and PakkaBill remembers them
• All your platforms in one P&L, or one platform at a time
• RTO, customer returns and exchanges shown separately, with the fees charged on each
• Profit by SKU and break-even price
• Reconcile every order with what the platform paid you
• A home-screen widget with your profit, and a weekly reminder

SELLER TOOLS FOR EVERY PLATFORM
• Labels & packing chart: Meesho, Flipkart, Amazon and courier labels sorted by SKU and size, with a packing chart, in one PDF to print (4×6 and 4×4 label sizes too)
• Label cropper: any platform's shipping labels, one label per page for thermal printers
• Product photos: your photo made to fit Amazon, Flipkart, Meesho, Myntra, AJIO, Nykaa, your own website and more, with the right size, shape, background and file weight for each

MEESHO TOOLS
• Low shipping image: versions of your product photo, to find the one Meesho charges less shipping for
• Meesho listing: the bulk catalogue upload Excel from your photos
• Auto listing: fills Meesho's catalogue form for you; you check and submit
• Meesho Lens: competitors' prices, sales speed and return risk

MAKE GST BILLS IN SECONDS
• Tax invoices, bills of supply and estimates with CGST, SGST and IGST worked out for you
• A clean A4 bill in your shop's colour, with HSN summary, amount in words, bank details and a UPI QR code for the exact amount
• Send the bill PDF straight to the buyer's WhatsApp, save it or print it
• Save parties and items with HSN and GST rate; offered while you type
• Track paid and unpaid bills and money still to collect

WORKS OFFLINE
• Your bills are saved on your phone and work without internet
• Move your bills between the app and the PakkaBill website with a backup file

GST AND RETURNS
• GST summary by month and rate
• GSTR-1 JSON file, ready to upload on the GST portal: Meesho, Amazon and Flipkart GST reports are read as they are, and any other platform's sales report after you choose its columns once

SAFE AND PRIVATE
• Lock the app with your fingerprint, face or screen lock
• No ads. We never sell your data
• Download all your data or delete your account at any time

Made in India for online sellers and GST businesses.
```

**App category:** Business
**Tags:** Invoicing, Accounting, Business tools
**Website:** https://pakkabill.online
**Email:** your support email (required, shown publicly)
**Privacy policy:** https://pakkabill.online/privacy

## App content (Policy → App content)

| Section | Answer |
|---|---|
| Privacy policy | `https://pakkabill.online/privacy` |
| Ads | No, the app does not contain ads |
| App access | "All or some functionality is restricted": give reviewers a test login (mobile number + password of an account you create for Google, ideally with Pro gifted from the admin panel). Bills work without logging in. |
| Content rating | Fill the questionnaire: category **Utility, Productivity, Communication or Other**; answer **No** to violence, sexuality, language, drugs, gambling. Users can't interact or share content with each other. Result: Everyone / 3+ |
| Target audience | **18 and over** only |
| News app | No |
| Government app | No |
| Financial features | Declare that the app does **not** offer loans, banking, money transfer, crypto or trading: it is a billing and accounting tool that makes invoices. |
| Health | No |
| Data safety | See below |
| Account deletion | In-app: My account → Delete my account. Web link: `https://pakkabill.online/delete-account` |

### Data safety answers

- **Does your app collect or share user data?** Yes, it collects. It does **not share** data with third parties (hosting providers are service providers, which Google does not count as sharing).
- **Is all data encrypted in transit?** Yes.
- **Can users request that data be deleted?** Yes (in-app and at the web link above).

| Data type | Collected | Optional? | Purposes |
|---|---|---|---|
| Personal info → **Phone number** | Yes | Optional (only to create an account) | Account management, App functionality |
| Personal info → **Name** (shop name) | Yes | Optional | Account management, App functionality |
| Financial info → **Purchase history** (Pro payments, UPI transaction number) | Yes | Optional | Account management, App functionality |
| Financial info → **Other financial info** (bills, parties, items in cloud backup) | Yes | Optional (only if cloud backup is on) | App functionality |
| Messages → **Other in-app messages** (help requests) | Yes | Optional | Customer support |
| App activity → **App interactions** (pages opened, visit counts) | Yes | Required | Analytics |
| Location → **Approximate location** (city from the connection, not GPS) | Yes | Required | Analytics |
| App info and performance → **Diagnostics** (app version, sent with help requests) | Yes | Optional | Customer support, App functionality |

For each: data is **not processed ephemerally**, it is **not shared**. Nothing else is collected (no precise location, contacts, photos, device IDs or advertising ID).

## Payments policy (important)

Google Play only allows digital upgrades (like PakkaBill Pro) to be sold inside a Play app through **Google Play Billing**. So the Play version of the app does **not** show the UPI payment screen: it says buying Pro isn't available in the app, and an account that already has Pro works as usual. The website and the APK from the website keep UPI payments. To sell Pro inside the Play app later, add Google Play Billing subscriptions (can be built on request once the app is on Play).

## Publishing steps

1. **Developer account**: https://play.google.com/console → sign up ($25 one-time). Verify your identity and phone number (takes 1 to 3 days).
2. **Create app**: name *PakkaBill: GST Billing App*, default language English (India), App, Free.
3. **Store listing**: paste the texts above, upload the icon, feature graphic and 6 screenshots.
4. **App content**: fill every section with the answers above.
5. **Testing first (required for new personal accounts)**: Testing → Closed testing → create a track, upload the signed `PakkaBill.aab`, add **at least 12 testers** (their Gmail addresses) and keep them opted in for **14 days**. Share the opt-in link with them.
6. **App signing**: on the first upload, keep **"Use Google-generated app signing key"** (recommended). The key sent with this app is your **upload key**; keep it and its password safe, it signs every update.
7. **After the first upload**: Play Console → Test and release → App integrity → App signing: copy the **SHA-256 certificate fingerprint** of the *App signing key* and send it to update `/.well-known/assetlinks.json`, so pakkabill.online links open straight in the Play version of the app.
8. **Production**: after 14 days of testing, apply for production access (a few questions about your testing), then Production → Create release → upload the bundle → Review and roll out.
9. When the listing is live, set `"play"` in `download/app.json` to the Play Store link; the website's **Get the app** page then shows a Google Play button.

## Updating the app later

Every update needs a higher `versionCode` in `android/app/build.gradle.kts`. Pushing to `main` builds a new bundle on GitHub Actions (branch `apk-build`); it is signed with the upload key and uploaded as a new release.
