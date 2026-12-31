import qrcode from 'qrcode-generator';
/* PakkaBill label sorter: puts Meesho, Flipkart, Amazon and other labels in SKU and size order and makes one PDF with a pick list
   and the manifest. Everything happens in the browser; no file is sent anywhere. */
import './engine'; // window.PBL

let started = false;
export function startLabels() {
  if (started) return;
  started = true;
  var L = window.PBL, words = L.words, lines = L.lines, parseLabel = L.parseLabel, parseManifest = L.parseManifest, checkManifest = L.checkManifest,
    canonSize = L.canonSize, showSize = L.showSize, itemCmp = L.itemCmp, sortLabels = L.sortLabels, pickList = L.pickList, isMixed = L.isMixed, courierOrder = L.courierOrder,
    skuKey = L.skuKey, pageKind = L.pageKind, pickCheck = L.pickCheck, looksBlouse = L.looksBlouse, packChart = L.packChart, skuCmp = L.skuCmp, labelSize = L.labelSize;

  /* ---------------- language ---------------- */
  var LANG = 'en';
  try { LANG = localStorage.getItem('hisaab:lang') === 'hi' ? 'hi' : 'en'; } catch (e) { /* ignore */ }
  var HI = {
    'Labels & packing chart': 'लेबल और पैकिंग चार्ट',
    'Free · your files stay on your device': 'मुफ़्त · आपकी फ़ाइलें आपके फ़ोन में ही रहती हैं',
    'Put your Meesho labels in SKU and size order, add a pick list and the manifest, and print everything as one PDF.': 'Meesho लेबल को SKU और साइज़ के क्रम में लगाएँ, पिक लिस्ट और मैनिफ़ेस्ट जोड़ें, और सब कुछ एक PDF में प्रिंट करें।',
    'Add PDFs': 'PDF जोड़ें', 'Check': 'जाँचें', 'Download': 'डाउनलोड',
    'Add label PDF and manifest PDF': 'लेबल PDF और मैनिफ़ेस्ट PDF जोड़ें',
    'Tap to choose, or drop files here. You can add many files at once.': 'चुनने के लिए टैप करें, या फ़ाइलें यहाँ छोड़ें। एक साथ कई फ़ाइलें जोड़ सकते हैं।',
    'Remove': 'हटाएँ',
    '{n} pages': '{n} पेज', '1 page': '1 पेज',
    '{n} labels': '{n} लेबल', '1 label': '1 लेबल',
    '{n} manifest pages': 'मैनिफ़ेस्ट के {n} पेज', '1 manifest page': 'मैनिफ़ेस्ट का 1 पेज',
    '{n} pages not read': '{n} पेज पढ़े नहीं गए', '1 page not read': '1 पेज पढ़ा नहीं गया',
    'Reading…': 'पढ़ रहे हैं…',
    'Reading {n} of {n} pages…': '{n2} में से {n1} पेज पढ़ लिए…',
    'Making your PDF…': 'आपकी PDF बन रही है…',
    'Cutting label {n} of {n}…': '{n2} में से {n1} लेबल काटे…',
    'Labels': 'लेबल', 'Pieces': 'पीस', 'SKUs': 'SKU', 'Couriers': 'कूरियर',
    'Manifest check': 'मैनिफ़ेस्ट जाँच',
    'Add the manifest PDF to check that every label is on it, and to print it with your labels.': 'मैनिफ़ेस्ट PDF जोड़ें, ताकि जाँच हो सके कि हर लेबल उसमें है, और वह लेबल के साथ प्रिंट हो जाए।',
    'All {n} labels are on the manifest.': 'सभी {n} लेबल मैनिफ़ेस्ट में हैं।',
    '{n} of {n} labels are on the manifest.': '{n2} में से {n1} लेबल मैनिफ़ेस्ट में हैं।',
    'Not on the manifest — check these before handing over:': 'ये मैनिफ़ेस्ट में नहीं हैं — कूरियर को देने से पहले जाँचें:',
    'On the manifest but no label was added:': 'मैनिफ़ेस्ट में हैं, पर इनका लेबल नहीं जोड़ा:',
    'The manifest lists {n} shipments.': 'मैनिफ़ेस्ट में {n} शिपमेंट हैं।',
    'Pages that could not be read': 'जो पेज पढ़े नहीं गए',
    'They stay at the end of the PDF in their original order, so nothing is lost.': 'ये PDF के आख़िर में अपने पुराने क्रम में रहेंगे, कुछ छूटेगा नहीं।',
    'page {n}': 'पेज {n}',
    'this page is a picture, so its text cannot be read': 'यह पेज एक फ़ोटो है, इसलिए इसका टेक्स्ट पढ़ा नहीं जा सकता',
    'no SKU table found on this page': 'इस पेज पर SKU वाली टेबल नहीं मिली',
    'How to arrange': 'कैसे लगाएँ',
    'Order labels by': 'लेबल का क्रम',
    'SKU, then size': 'पहले SKU, फिर साइज़', 'Size, then SKU': 'पहले साइज़, फिर SKU',
    'All sizes of a product together': 'एक प्रोडक्ट के सभी साइज़ साथ', 'All S together, then all M…': 'पहले सारे S, फिर सारे M…',
    'Keep each courier’s labels together': 'हर कूरियर के लेबल साथ रखें',
    'Handy when couriers pick up at different times.': 'जब कूरियर अलग-अलग समय पर आते हों, तब काम का।',
    'Orders with 2 or more products at the end': '2 या ज़्यादा प्रोडक्ट वाले ऑर्डर आख़िर में',
    'These need a bigger packet and more checking.': 'इनमें बड़ा पैकेट और ज़्यादा जाँच लगती है।',
    'Print a thank-you message and your store QR': 'धन्यवाद संदेश और अपने स्टोर का QR छापें',
    'Goes in the empty space under each label. Nothing on the label is covered.': 'यह हर लेबल के नीचे की खाली जगह में छपता है। लेबल का कुछ भी नहीं ढकता।',
    'Store name': 'स्टोर का नाम', 'Store link for the QR code': 'QR कोड के लिए स्टोर का लिंक', 'Message': 'संदेश',
    'Use the buyer’s first name': 'ख़रीदार का पहला नाम लिखें',
    'Read from Meesho labels. Other labels say “Thank you for your order!”': 'Meesho लेबल से पढ़ा जाता है। बाकी लेबल पर “Thank you for your order!” छपता है।',
    'Copy the link from your store page: open it on your phone and tap Share. Check your marketplace’s packaging rules before you print this on every parcel.': 'अपने स्टोर पेज को फ़ोन पर खोलें और Share दबाकर लिंक कॉपी करें। हर पार्सल पर छापने से पहले अपने मार्केटप्लेस के पैकेजिंग नियम देख लें।',
    'This does not look like a web link. The QR code is left out until it is fixed.': 'यह वेब लिंक नहीं लगता। ठीक होने तक QR कोड नहीं छपेगा।',
    'Adding the thank-you message {n} of {n}…': '{n2} में से {n1} लेबल पर धन्यवाद संदेश जोड़ा…',
    'Thank-you message printed on {n} labels.': '{n} लेबल पर धन्यवाद संदेश छपा।', 'Thank-you message printed on 1 label.': '1 लेबल पर धन्यवाद संदेश छपा।',
    '{n} labels had no empty space for the thank-you message, so they are unchanged.': '{n} लेबल पर धन्यवाद संदेश की खाली जगह नहीं थी, इसलिए वे वैसे ही हैं।',
    '1 label had no empty space for the thank-you message, so it is unchanged.': '1 लेबल पर धन्यवाद संदेश की खाली जगह नहीं थी, इसलिए वह वैसा ही है।',
    '“Cut empty space” always has room for it.': '“खाली जगह काटें” में इसकी जगह हमेशा मिलती है।',
    'On label-only pages the label may print up to 15% smaller to make room.': 'सिर्फ़ लेबल वाले पेज पर जगह बनाने के लिए लेबल 15% तक छोटा छप सकता है।',
    'Page': 'पेज',
    'Full page': 'पूरा पेज', 'Label and invoice, as Meesho gives it': 'लेबल और बिल, जैसे Meesho देता है',
    'Label and invoice, as the platform gives them': 'लेबल और बिल, जैसे प्लेटफ़ॉर्म देता है',
    'No labels found yet. Add the label PDF from Meesho, Flipkart, Amazon or your courier.': 'अभी कोई लेबल नहीं मिला। Meesho, Flipkart, Amazon या अपने कूरियर से लेबल वाली PDF जोड़ें।',
    'Put Meesho, Flipkart, Amazon and other labels in SKU and size order, make a packing chart, and print everything as one PDF.': 'Meesho, Flipkart, Amazon और दूसरे लेबल SKU और साइज़ के क्रम में लगाएँ, पैकिंग चार्ट बनाएँ और सब कुछ एक PDF में प्रिंट करें।',
    'Flipkart: download the shipping labels of your orders from Seller Hub (the label and its Tax Invoice on one page). Amazon: download the label and invoice PDF of your Easy Ship orders and add it as it is; PakkaBill reads the products from each invoice page and keeps it with its label. Labels from Shiprocket and other couriers are read when they show the SKU.': 'Flipkart: Seller Hub से अपने ऑर्डर के शिपिंग लेबल डाउनलोड करें (लेबल और उसका Tax Invoice एक ही पेज पर)। Amazon: Easy Ship ऑर्डर की लेबल और बिल वाली PDF डाउनलोड करें और वैसी ही जोड़ें; PakkaBill हर बिल वाले पेज से प्रोडक्ट पढ़ता है और उसे उसके लेबल के साथ रखता है। Shiprocket और दूसरे कूरियर के लेबल तब पढ़े जाते हैं जब उन पर SKU लिखा हो।',
    'an Amazon label: add its invoice page too, the products are on it': 'Amazon का लेबल: इसका बिल वाला पेज भी जोड़ें, प्रोडक्ट उसी पर लिखे हैं',
    'Flipkart and Amazon labels are not on Meesho’s manifest, so they are not checked.': 'Flipkart और Amazon के लेबल Meesho के मैनिफ़ेस्ट में नहीं होते, इसलिए उनकी जाँच नहीं होती।',
    '1 invoice page with its label': 'बिल वाला 1 पेज, अपने लेबल के साथ', '{n} invoice pages with their labels': 'बिल वाले {n} पेज, अपने लेबल के साथ',
    'Label only, 4×6 inch': 'सिर्फ़ लेबल, 4×6 इंच', 'For thermal label printers': 'थर्मल लेबल प्रिंटर के लिए',
    'Label only, 4×4 inch': 'सिर्फ़ लेबल, 4×4 इंच', 'For 4×4 thermal labels, exact size': '4×4 थर्मल लेबल के लिए, सही नाप',
    'Cut empty space': 'खाली जगह काटें', 'Label and invoice, blank white area at the bottom cut off': 'लेबल और बिल, नीचे की खाली सफ़ेद जगह काट दी जाती है', 'Cutting empty space {n} of {n}…': 'खाली जगह काट रहे हैं {n} / {n}…',
    'Add a pick list page at the start': 'शुरू में पिक लिस्ट का पेज जोड़ें',
    'How many pieces of each SKU and size to pack, with tick boxes.': 'हर SKU और साइज़ के कितने पीस पैक करने हैं, टिक बॉक्स के साथ।',
    'Manifest in the PDF': 'PDF में मैनिफ़ेस्ट',
    'At the end': 'आख़िर में', 'At the start': 'शुरू में', 'Leave out': 'न जोड़ें',
    'Download sorted PDF': 'सॉर्ट की हुई PDF डाउनलोड करें',
    'Share PDF': 'PDF शेयर करें', 'Copy pick list': 'पिक लिस्ट कॉपी करें',
    'Pick list copied. Paste it in WhatsApp for your packer.': 'पिक लिस्ट कॉपी हो गई। पैकिंग वाले को WhatsApp पर भेजें।',
    'Your PDF is ready: {n} pages.': 'आपकी PDF तैयार है: {n} पेज।',
    'Download again': 'फिर से डाउनलोड करें',
    'Print order': 'प्रिंट का क्रम', 'Pick list': 'पिक लिस्ट',
    'Size': 'साइज़', 'Qty': 'मात्रा', 'Courier': 'कूरियर', 'Order no.': 'ऑर्डर नंबर', 'Pcs': 'पीस', 'Orders': 'ऑर्डर',
    'Total': 'कुल', 'Other': 'अन्य',
    'and {n} more': 'और {n}',
    '2+ products': '2+ प्रोडक्ट',
    'How it works': 'यह कैसे काम करता है',
    'In the Meesho Supplier Panel, open Orders → Ready to Ship, select the orders and download the labels. Download the manifest from the same page.': 'Meesho सप्लायर पैनल में Orders → Ready to Ship खोलें, ऑर्डर चुनें और लेबल डाउनलोड करें। उसी पेज से मैनिफ़ेस्ट भी डाउनलोड करें।',
    'Add both PDFs here. PakkaBill reads the SKU, size, quantity and courier on each label.': 'दोनों PDF यहाँ जोड़ें। PakkaBill हर लेबल से SKU, साइज़, मात्रा और कूरियर पढ़ता है।',
    'Pick how to arrange them and download one PDF: pick list, labels in order, then the manifest.': 'क्रम चुनें और एक PDF डाउनलोड करें: पिक लिस्ट, क्रम में लेबल, फिर मैनिफ़ेस्ट।',
    'Your labels never leave this phone or computer. Nothing is uploaded.': 'आपके लेबल इस फ़ोन या कंप्यूटर से बाहर नहीं जाते। कुछ भी अपलोड नहीं होता।',
    'This file is not a PDF.': 'यह फ़ाइल PDF नहीं है।',
    'Could not open {x}. It may be damaged or password-protected.': '{x} नहीं खुली। फ़ाइल ख़राब हो सकती है या उस पर पासवर्ड है।',
    'This file was already added.': 'यह फ़ाइल पहले ही जोड़ी जा चुकी है।',
    'Still loading the PDF tools. Check your internet and try again.': 'PDF टूल अभी लोड हो रहे हैं। इंटरनेट देखें और फिर कोशिश करें।',
    'Could not make the PDF: {x}': 'PDF नहीं बन पाई: {x}',
    'No labels found yet. Add the label PDF from Meesho.': 'अभी कोई लेबल नहीं मिला। Meesho से लेबल वाली PDF जोड़ें।',
    'Manifest pages keep their own page size.': 'मैनिफ़ेस्ट के पेज अपने साइज़ में ही रहेंगे।',
    'Preview': 'झलक',
    'Start again': 'फिर से शुरू करें',
    'Packing chart': 'पैकिंग चार्ट',
    'From the manifest: {n} parcels · {n} pieces': 'मैनिफ़ेस्ट से: {n1} पार्सल · {n2} पीस',
    'From the labels: {n} labels · {n} pieces': 'लेबल से: {n1} लेबल · {n2} पीस',
    'From the picklist in the manifest: {n} pieces': 'मैनिफ़ेस्ट की पिकलिस्ट से: {n} पीस',
    'All': 'सभी', 'Parcels': 'पार्सल',
    'Most pieces first': 'सबसे ज़्यादा पीस पहले', 'SKU A to Z': 'SKU A से Z',
    'GRAND TOTAL': 'कुल जोड़',
    'Sizes counted as:': 'साइज़ ऐसे गिने गए:',
    'Matches Meesho’s picklist in the same file: {n} pieces.': 'इसी फ़ाइल में Meesho की पिकलिस्ट से पूरा मेल: {n} पीस।',
    'Does not match Meesho’s picklist in the same file. Check these:': 'इसी फ़ाइल में Meesho की पिकलिस्ट से मेल नहीं खाता। इन्हें जाँचें:',
    '{x}: manifest {n}, picklist {n}': '{x}: मैनिफ़ेस्ट {n1}, पिकलिस्ट {n2}',
    'Download packing chart (PDF)': 'पैकिंग चार्ट डाउनलोड करें (PDF)',
    'Excel (CSV)': 'Excel (CSV)', 'Copy for WhatsApp': 'WhatsApp के लिए कॉपी करें',
    'Packing chart copied. Paste it in WhatsApp.': 'पैकिंग चार्ट कॉपी हो गया। WhatsApp में पेस्ट करें।',
    'Add the label PDF too, to print the labels in SKU and size order.': 'लेबल को SKU और साइज़ के क्रम में प्रिंट करने के लिए लेबल PDF भी जोड़ें।',
    'Add the packing chart at the start': 'शुरू में पैकिंग चार्ट जोड़ें',
    'Pieces of each SKU in every size, with totals, for packing.': 'पैकिंग के लिए हर SKU के हर साइज़ के पीस, कुल जोड़ के साथ।',
    'Make a packing chart from the Meesho manifest, put your labels in SKU and size order, and print everything as one PDF.': 'Meesho मैनिफ़ेस्ट से पैकिंग चार्ट बनाएँ, लेबल को SKU और साइज़ के क्रम में लगाएँ, और सब कुछ एक PDF में प्रिंट करें।',
    'Add both PDFs here. With only the manifest you still get the packing chart. PakkaBill reads the SKU, size, quantity and courier of every parcel.': 'दोनों PDF यहाँ जोड़ें। सिर्फ़ मैनिफ़ेस्ट से भी पैकिंग चार्ट बन जाता है। PakkaBill हर पार्सल का SKU, साइज़, मात्रा और कूरियर पढ़ता है।',
    'Labels to download': 'कौन से लेबल डाउनलोड करें', 'All sizes': 'सभी साइज़', 'Mixed sizes': 'मिले-जुले साइज़',
    'Only size {x}: {n} labels.': 'सिर्फ़ साइज़ {x}: {n} लेबल।',
    'Pick a size to download only those labels.': 'सिर्फ़ उसी साइज़ के लेबल डाउनलोड करने के लिए साइज़ चुनें।',
    'Pick how to arrange them and download one PDF: packing chart, labels in order, then the manifest.': 'क्रम चुनें और एक PDF डाउनलोड करें: पैकिंग चार्ट, क्रम में लेबल, फिर मैनिफ़ेस्ट।',
    // size groups, for any product
    'Count sizes in groups: {x}': 'साइज़ को ग्रुप में गिनें: {x}',
    '{x} (PakkaBill’s blouse sizes; Free Size counts by the range in its SKU, like BLOUSE-26-30). Selling something else? Change the groups.': '{x} (PakkaBill के ब्लाउज़ साइज़; फ़्री साइज़ SKU में लिखी रेंज से गिना जाता है, जैसे BLOUSE-26-30)। कुछ और बेचते हैं? ग्रुप बदल दें।',
    '{x}. A size like 30-34 or 2-3 Years counts by its middle.': '{x}। 30-34 या 2-3 Years जैसा साइज़ अपने बीच वाले नंबर से गिना जाता है।',
    'Size groups: {x}.': 'साइज़ ग्रुप: {x}।',
    'Change size groups': 'साइज़ ग्रुप बदलें', 'Your saved groups': 'आपके सेव किए ग्रुप', 'For now, not saved': 'अभी के लिए, सेव नहीं',
    'Size groups': 'साइज़ ग्रुप', 'Close': 'बंद करें',
    'Count sizes together, for any product. Give each group a name, the numbers it covers (bust or waist inches, age, shoe size…) and any sizes written another way (like XS or Free Size). A number between two groups goes up to the next one.': 'किसी भी प्रोडक्ट के साइज़ साथ गिनें। हर ग्रुप का नाम, उसके नंबर (छाती या कमर के इंच, उम्र, जूते का साइज़…) और दूसरी तरह लिखे साइज़ (जैसे XS या Free Size) डालें। दो ग्रुप के बीच का नंबर अगले ग्रुप में जाता है।',
    'Start from': 'यहाँ से शुरू करें', 'Ready-made groups…': 'तैयार ग्रुप…',
    'Blouse (bust inches) · PakkaBill’s': 'ब्लाउज़ (छाती के इंच) · PakkaBill के',
    'Kurti, top or dress (bust inches)': 'कुर्ती, टॉप या ड्रेस (छाती के इंच)',
    'Jeans or trousers (waist inches)': 'जींस या ट्राउज़र (कमर के इंच)',
    'Kids (age in years)': 'बच्चे (उम्र, साल में)',
    'Letter sizes: XS with S, 3XL and up together': 'लेटर साइज़: XS को S में, 3XL और बड़े साथ',
    'Empty': 'खाली',
    'A starting point: check it against your own size chart.': 'यह सिर्फ़ शुरुआत है: अपने साइज़ चार्ट से मिलाकर देखें।',
    'Group': 'ग्रुप', 'Numbers': 'नंबर', 'Also count': 'ये भी गिनें',
    'Group {n}': 'ग्रुप {n}', '{x}: name': '{x}: नाम', '{x}: from': '{x}: कहाँ से', '{x}: to': '{x}: कहाँ तक', '{x}: other sizes': '{x}: दूसरे साइज़', 'Remove {x}': '{x} हटाएँ',
    'Add a group': 'ग्रुप जोड़ें',
    'Use for now': 'अभी के लिए इस्तेमाल करें', 'Save as my default': 'हर बार के लिए सेव करें',
    'Saved. These groups will be used every time.': 'सेव हो गया। अब हर बार यही ग्रुप इस्तेमाल होंगे।',
    'Using these groups for now. Save them to use them next time too.': 'अभी के लिए ये ग्रुप इस्तेमाल हो रहे हैं। अगली बार के लिए भी चाहिए तो सेव करें।',
    'Could not save on this device. The groups are used for now.': 'इस डिवाइस पर सेव नहीं हो सका। अभी के लिए ये ग्रुप इस्तेमाल हो रहे हैं।',
    'Back to PakkaBill’s blouse groups, saved for next time too.': 'फिर से PakkaBill के ब्लाउज़ ग्रुप, अगली बार के लिए भी सेव।',
    '{n} of {n} pieces in these files are counted in these groups.': 'इन फ़ाइलों के {n2} में से {n1} पीस इन ग्रुप में गिने गए।',
    'Other sizes stay as written: {x}.': 'बाकी साइज़ जैसे लिखे हैं वैसे ही रहेंगे: {x}।',
    'Add at least one group.': 'कम से कम एक ग्रुप जोड़ें।', 'Up to {n} groups.': 'ज़्यादा से ज़्यादा {n} ग्रुप।',
    'Give group {n} a name, up to {n} letters.': 'ग्रुप {n1} का नाम लिखें, {n2} अक्षर तक।',
    '{x} is there twice. Keep each group once.': '{x} दो बार है। हर ग्रुप एक ही बार रखें।',
    '{x}: type both numbers (0 to 999), or leave both empty.': '{x}: दोनों नंबर लिखें (0 से 999), या दोनों खाली छोड़ें।',
    '{x}: the first number is more than the second.': '{x}: पहला नंबर दूसरे से बड़ा है।',
    '{x}: add its numbers, or the sizes it counts.': '{x}: इसके नंबर लिखें, या इसमें गिने जाने वाले साइज़।',
    '{x} is the name of another group.': '{x} दूसरे ग्रुप का नाम है।',
    '{x} is in two groups.': '{x} दो ग्रुप में है।',
    '{x} and {x} share numbers. Each number can count in one group only.': '{x} और {x} में एक जैसे नंबर हैं। एक नंबर एक ही ग्रुप में गिना जा सकता है।',
    '{x} has smaller numbers than {x}. Bigger numbers should be a bigger size.': '{x} के नंबर {x} से छोटे हैं। बड़े नंबर बड़े साइज़ में होने चाहिए।'
  };
  // t('Reading {n} of {n} pages…', 3, 10); in Hindi {n1}/{n2} pick numbers by position. {x} is plain text.
  function t(s) {
    var args = [].slice.call(arguments, 1), out = (LANG === 'hi' && HI[s]) || s, i = 0;
    return out.replace(/\{(n|x)(\d*)\}/g, function (m, k, d) { var v = d ? args[d - 1] : args[i++]; return v == null ? '' : String(v); });
  }
  function plural(n, one, many) { return n === 1 ? t(one) : t(many, n); }

  /* ---------------- state ---------------- */
  var OPTS_KEY = 'pakkabill:labels.opts';
  var S = { files: [], busy: null, out: null, seq: 0 };
  S.opts = { by: 'sku', courier: true, mixedLast: true, mode: 'full', pick: true, man: 'end', blouse: null, chartSort: 'most', chartCourier: 'all', only: 'all' };
  try { var so = JSON.parse(localStorage.getItem(OPTS_KEY) || 'null'); if (so) for (var k in S.opts) if (so[k] != null) S.opts[k] = so[k]; } catch (e) { /* ignore */ }
  function saveOpts() { try { localStorage.setItem(OPTS_KEY, JSON.stringify(S.opts)); } catch (e) { /* ignore */ } }

  /* The thank-you strip under each label: a greeting, a short message and a QR code of the seller's store. Off
     until the seller turns it on; kept on this device, like the other choices here. */
  var STRIP_KEY = 'pakkabill:labels.strip';
  var ST = { on: false, greet: true, store: '', link: '', msg: 'We hope you like it. Please share your review.' };
  try { var sst = JSON.parse(localStorage.getItem(STRIP_KEY) || 'null'); if (sst) for (var sk in ST) if (typeof sst[sk] === typeof ST[sk]) ST[sk] = sst[sk]; } catch (e) { /* ignore */ }
  if (!sst) { try { var biz = JSON.parse(localStorage.getItem('pakkabill:business') || 'null'); if (biz && typeof biz.name === 'string') ST.store = biz.name.slice(0, 40); } catch (e) { /* ignore */ } }
  function saveStrip() { try { localStorage.setItem(STRIP_KEY, JSON.stringify(ST)); } catch (e) { /* ignore */ } }
  // the store link as a full web address, '' when empty, null when it is not one
  function stripLink() {
    var v = ST.link.trim(); if (!v) return '';
    if (!/^[a-z][a-z0-9+.\-]*:/i.test(v)) v = 'https://' + v;
    try { var u = new URL(v); return /^https?:$/.test(u.protocol) && /^[^.]+(\.[^.]+)+$/.test(u.hostname) && u.href.length <= 300 ? u.href : null; } catch (e) { return null; }
  }
  function stripTitle(name) { return ST.greet && name ? 'Thank you, ' + name + '!' : 'Thank you for your order!'; }
  function stripFoot() { var st = ST.store.trim(), l = stripLink(); return st && l ? st + ' - scan to visit our store' : l ? 'Scan to visit our store' : st; }
  function qrCanvas(text, px) {
    var q = qrcode(0, 'M'); q.addData(text); q.make();
    var n = q.getModuleCount(), cv = document.createElement('canvas'); cv.width = cv.height = (n + 4) * px;
    var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#000';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + 2) * px, (y + 2) * px, px, px);
    return cv;
  }

  /* Size groups, for any product: which sizes count together as one size. PakkaBill's are for blouses (26-30 L,
     32-34 XL, 36-40 XXL) unless the seller saved their own ("Save as my default", kept on this device); "Use for
     now" changes them until the page is closed. */
  var SIZES_KEY = 'pakkabill:labels.sizes';
  var mySizes = null; // the seller's saved sizes, or null for PakkaBill's
  try { var ss = JSON.parse(localStorage.getItem(SIZES_KEY) || 'null'), sc = ss && L.checkSizes(ss); if (sc && sc.ok) mySizes = sc.sizes; } catch (e) { /* ignore */ }
  L.setSizes(mySizes);
  // 'pb': PakkaBill's sizes, 'saved': the seller's saved sizes, 'now': changed for now and not saved
  function sizesState() {
    var cur = JSON.stringify(L.sizes());
    if (mySizes) return cur === JSON.stringify(mySizes) ? 'saved' : 'now';
    return cur === JSON.stringify(L.defaultSizes()) ? 'pb' : 'now';
  }
  function isPB() { return JSON.stringify(L.sizes()) === JSON.stringify(L.defaultSizes()); }
  // a group's numbers: "26–30", "32" ('' for a group without numbers); dash '-' for the PDF
  function rangeOf(g, dash) { return g.from == null ? '' : g.from === g.to ? String(g.from) : g.from + (dash || '–') + g.to; }
  // "26–30 = L · 32–34 = XL · 3XL, 4XL = 3XL+"
  function sizesText(gs) { return (gs || L.sizes()).map(function (g) { return [rangeOf(g)].concat(g.also || []).filter(Boolean).join(', ') + ' = ' + g.size; }).join(' · '); }
  function sizeList() { return L.sizes().map(function (g) { return g.size; }); }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  var toastT;
  function toast(msg) {
    var el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg; clearTimeout(toastT); toastT = setTimeout(function () { el.remove(); }, 3500);
  }
  function fmtDate(d) { try { return d.toLocaleDateString(LANG === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return d.toDateString(); } }

  // every page of every file, classified
  function allPages() { var a = []; S.files.forEach(function (f) { (f.pages || []).forEach(function (p) { a.push(p); }); }); return a; }
  // labels from Flipkart or Amazon in the batch: the wording drops "Meesho" and the manifest check skips them
  function isOtherPlat(p) { return p.plat === 'flipkart' || p.plat === 'amazon' || p.plat === 'amazoninv'; }
  function anyOther(labs) { return labs.some(isOtherPlat); }
  function meeshoLabs(labs) { return labs.filter(function (p) { return !isOtherPlat(p); }); }
  function labelPages() { return allPages().filter(function (p) { return p.kind === 'label'; }); }
  function manPages() { return allPages().filter(function (p) { return p.kind === 'man'; }); }
  function badPages() { return allPages().filter(function (p) { return p.kind === 'bad'; }); }
  var manCache = { key: null, val: null };
  function manInfo() {
    var m = manPages(), key = m.map(function (p) { return p.fid + ':' + p.pi; }).join(',');
    if (key !== manCache.key) manCache = { key: key, val: m.length ? parseManifest(m.map(function (p) { return p.lines; })) : null };
    return manCache.val;
  }
  // What the packing chart counts: the manifest when there is one (every parcel), else the labels.
  function chartSource() {
    var man = manInfo(), labs = labelPages();
    if (man && man.structured) return { from: 'man', items: man.rows, man: man, parcels: man.rows.length };
    if (labs.length) {
      var it = [];
      labs.forEach(function (p) { p.lab.rows.forEach(function (r) { it.push({ sku: r.sku, size: r.size, qty: r.qty, courier: p.lab.courier || 'Other', pid: p.fid + ':' + p.pi }); }); });
      return { from: 'labels', items: it, man: man, parcels: labs.length };
    }
    if (man && man.pick.length) return { from: 'pick', items: man.pick, man: man, parcels: null };
    return null;
  }
  function blouseOn(items) { return S.opts.blouse == null ? looksBlouse(items) : !!S.opts.blouse; }
  // parcels per courier, most first (a label with two products is one parcel)
  function parcelsOf(items) { var seen = {}, n = 0; items.forEach(function (it, i) { var k = it.pid || i; if (!seen[k]) { seen[k] = 1; n++; } }); return n; }
  function couriersOf(items) {
    var by = {}, n = {};
    items.forEach(function (it) { if (it.courier) (by[it.courier] = by[it.courier] || []).push(it); });
    Object.keys(by).forEach(function (c) { n[c] = parcelsOf(by[c]); });
    return { count: n, all: parcelsOf(items), names: Object.keys(n).sort(function (a, b) { return n[b] - n[a] || (a < b ? -1 : 1); }) };
  }
  function chartFor(src, courier) {
    var items = courier && courier !== 'all' ? src.items.filter(function (it) { return it.courier === courier; }) : src.items;
    var ch = packChart(items, { blouse: src.blouse != null ? src.blouse : blouseOn(src.items), sort: S.opts.chartSort });
    ch.parcels = courier && courier !== 'all' ? parcelsOf(items) : src.parcels;
    return ch;
  }
  // "L: 26, 28, 30 · XL: 32, 34 · ..." — how sizes were counted
  function mappedText(ch, sep) {
    var by = {}, order = [];
    ch.mapped.forEach(function (m) { if (!by[m.to]) { by[m.to] = []; order.push(m.to); } by[m.to].push(m.from); });
    return order.map(function (k) { return k + ': ' + by[k].join(', '); }).join(sep || ' · ');
  }

  /* ---------------- reading files ---------------- */
  function libsReady() {
    if (window.pdfjsLib && window.PDFLib) { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdf.worker.min.js'; return Promise.resolve(); }
    return new Promise(function (res, rej) {
      var n = 0, iv = setInterval(function () {
        if (window.pdfjsLib && window.PDFLib) { clearInterval(iv); window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdf.worker.min.js'; res(); }
        else if (++n > 150) { clearInterval(iv); rej(new Error('libs')); }
      }, 100);
    });
  }
  function addFiles(list) {
    var fs = [].slice.call(list || []);
    if (!fs.length) return;
    libsReady().then(function () {
      var chain = Promise.resolve();
      fs.forEach(function (file) {
        chain = chain.then(function () { return readFile(file); });
      });
      return chain;
    }, function () { toast(t('Still loading the PDF tools. Check your internet and try again.')); })
      .then(function () { S.busy = null; S.out = null; render(); });
  }
  function readFile(file) {
    if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') { toast(t('This file is not a PDF.')); return Promise.resolve(); }
    if (S.files.some(function (f) { return f.name === file.name && f.size === file.size; })) { toast(t('This file was already added.')); return Promise.resolve(); }
    var f = { id: ++S.seq, name: file.name, size: file.size, pages: [], n: 0 };
    S.busy = { msg: t('Reading…'), done: 0, of: 1 }; render();
    return file.arrayBuffer().then(function (buf) {
      f.bytes = new Uint8Array(buf);
      return window.pdfjsLib.getDocument({ data: f.bytes.slice(), isEvalSupported: false }).promise;
    }).then(function (doc) {
      f.doc = doc; f.n = doc.numPages;
      var p = Promise.resolve();
      for (var i = 1; i <= doc.numPages; i++) (function (i) {
        p = p.then(function () { return doc.getPage(i); }).then(function (page) {
          return page.getTextContent().then(function (tc) {
            var ls = lines(words(tc.items)), mk = pageKind(ls), lab = mk ? { ok: false, why: 'man' } : parseLabel(ls);
            f.pages.push({ fid: f.id, pi: i - 1, lab: lab, lines: ls, view: page.view.slice(), rot: page.rotate || 0, mk: mk, man: !!mk, plat: mk ? 'meesho' : L.platOf(ls) });
            S.busy = { msg: t('Reading {n} of {n} pages…', i, doc.numPages), done: i, of: doc.numPages }; paintBusy();
          });
        });
      })(i);
      return p;
    }).then(function () {
      classify(f); S.files.push(f);
    }, function (e) {
      console.warn('label sorter: read failed', e);
      toast(t('Could not open {x}. It may be damaged or password-protected.', file.name));
    });
  }
  // label / manifest / unread, page by page
  function classify(f) {
    L.pairInvoices(f.pages);
    var anyLabel = f.pages.some(function (p) { return p.lab.ok; }), anyMan = f.pages.some(function (p) { return p.man; });
    var prevMan = false;
    f.pages.forEach(function (p) {
      if (p.of) p.kind = 'att'; // an Amazon invoice page: printed after its label
      else if (p.lab.ok) p.kind = 'label';
      else if (p.man || (!anyLabel && anyMan) || (prevMan && p.lines.length)) p.kind = 'man';
      else p.kind = 'bad';
      prevMan = p.kind === 'man';
    });
  }
  function removeFile(id) {
    S.files = S.files.filter(function (f) { if (f.id === id && f.doc) f.doc.destroy(); return f.id !== id; });
    S.out = null; render();
  }
  function labItems(labs) {
    var it = [];
    labs.forEach(function (p) { p.lab.rows.forEach(function (r) { it.push({ sku: r.sku, size: r.size, qty: r.qty, courier: p.lab.courier || 'Other', pid: p.fid + ':' + p.pi }); }); });
    return it;
  }
  // blouse sizes as L / XL / XXL for the labels too (same tick as the packing chart)
  function labBlouse() { return blouseOn(labItems(labelPages())); }
  // every label, in print order
  function ordered() {
    var labs = labelPages().map(function (p, i) { p.i = i; return p; }), o = {};
    for (var k in S.opts) o[k] = S.opts[k];
    o.blouse = labBlouse();
    return sortLabels(labs, o);
  }
  // sizes the labels are packed in: [[size, labels]] in size order, '' (2+ sizes on one label) last
  function labelSizes(labs) {
    var bl = labBlouse(), n = {};
    labs.forEach(function (p) { var z = labelSize(p.lab, bl); n[z] = (n[z] || 0) + 1; });
    return Object.keys(n).sort(function (a, b) { return (a === '') - (b === '') || L.sizeCmp(a, b); }).map(function (z) { return [z, n[z]]; });
  }
  // the size picked under "Labels to download", or 'all' when no label has it
  function onlySize(labs) {
    var v = S.opts.only; if (v == null || v === 'all') return 'all';
    return labelSizes(labs).some(function (x) { return x[0] === v; }) ? v : 'all';
  }
  // the labels that go in the PDF: all of them, or only one size
  function picked(labs) {
    var v = onlySize(labs), bl = labBlouse();
    return v === 'all' ? labs : labs.filter(function (p) { return labelSize(p.lab, bl) === v; });
  }
  function sizeName(z) { return z === '' ? t('Mixed sizes') : z; }

  /* ---------------- making the PDF ---------------- */
  var LW = 288, LH = 432; // 4 x 6 inch; 4 x 4 inch (288 x 288) for mode 'label4', set in build()
  // Where the label is on the page (PDF points), found by drawing the page and finding the ink above the invoice.
  function labelBox(p) {
    if (p.box) return Promise.resolve(p.box);
    var f = fileOf(p.fid), v = p.view, SC = 0.5;
    return f.doc.getPage(p.pi + 1).then(function (page) {
      var vp = page.getViewport({ scale: SC, rotation: 0 });
      var cv = labelBox.cv || (labelBox.cv = document.createElement('canvas'));
      cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
      var ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      return page.render({ canvasContext: ctx, viewport: vp }).promise.then(function () {
        var W = cv.width, H = cv.height, d = ctx.getImageData(0, 0, W, H).data;
        function inkRow(y) { for (var x = 0, o = y * W * 4; x < W; x++, o += 4) if (d[o] < 225 || d[o + 1] < 225 || d[o + 2] < 225) return true; return false; }
        function py(yPt) { return Math.max(0, Math.min(H, Math.round((v[3] - yPt) * SC))); }
        // many short dashes across most of the width
        function dashRow(y) {
          var segs = 0, ink = 0, first = -1, last = -1, prev = false;
          for (var x = 0, o = y * W * 4; x < W; x++, o += 4) {
            var k = d[o] < 225 || d[o + 1] < 225 || d[o + 2] < 225;
            if (k) { ink++; if (first < 0) first = x; last = x; if (!prev) segs++; }
            prev = k;
          }
          return segs >= 12 && last - first >= W * 0.6 && ink / (last - first + 1) < 0.85;
        }
        var lab = p.lab, stop = H, dashY = null;
        if (lab.cutY != null) {
          // the widest blank band between the product table and the invoice is where the label ends
          var from = py(lab.lastY != null ? lab.lastY - 2 : lab.cutY + 40), to = py(lab.cutY), best = null, run = null;
          // (Flipkart: the first gap under the label's box, before the dashed line to the invoice)
          var take = function (r) { return lab.firstGap ? !best && r.b - r.a >= 2 : !best || r.b - r.a > best.b - best.a; };
          for (var y = from; y < to; y++) {
            if (!inkRow(y)) { if (!run) run = { a: y, b: y }; run.b = y; }
            else if (run) { if (take(run)) best = run; run = null; }
          }
          if (run && take(run)) best = run;
          stop = best ? best.a + Math.min(3, Math.floor((best.b - best.a) / 2)) : to;
          // Flipkart: a dashed line across the page between the label and its invoice; the label ends above it
          if (lab.firstGap) for (var yd = from; yd < to; yd++) if (dashRow(yd)) { stop = Math.min(stop, yd); dashY = yd; break; }
        }
        var x0 = W, x1 = -1, y0 = H, y1 = -1;
        for (var yy = 0; yy < stop; yy++) {
          for (var x = 0, o = yy * W * 4; x < W; x++, o += 4) {
            if (d[o] < 225 || d[o + 1] < 225 || d[o + 2] < 225) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (yy < y0) y0 = yy; y1 = yy; }
          }
        }
        var pad = 6, box;
        if (x1 < 0) box = { x0: v[0], y0: v[1], x1: v[2], y1: v[3] };
        else box = { x0: Math.max(v[0], v[0] + x0 / SC - pad), x1: Math.min(v[2], v[0] + (x1 + 1) / SC + pad),
          y1: Math.min(v[3], v[3] - y0 / SC + pad), y0: Math.max(v[1], v[3] - (y1 + 1) / SC - pad) };
        if (lab.cutY != null) box.y0 = Math.max(box.y0, lab.cutY + 1);
        if (dashY != null) box.y0 = Math.min(box.y1 - 10, Math.max(box.y0, v[3] - dashY / SC + 1)); // the margin stops above the dashed line
        p.box = box; return box;
      });
    });
  }
  // "Cut empty space": where the page's ink ends (PDF rectangle [x, y, w, h]), cut along the bottom as the page is
  // shown (rotated pages too), with a small gap. Same method as the Label cropper (cropper.js). null: leave the page.
  function inkRect(p) {
    if (p.ink !== undefined) return Promise.resolve(p.ink);
    var f = fileOf(p.fid), v = p.view, rot = (((p.rot || 0) % 360) + 360) % 360;
    return f.doc.getPage(p.pi + 1).then(function (page) {
      var v1 = page.getViewport({ scale: 1 }), SC = Math.max(0.5, Math.min(2, 1800 / Math.max(v1.width, v1.height)));
      var vp = page.getViewport({ scale: SC });
      var cv = inkRect.cv || (inkRect.cv = document.createElement('canvas'));
      cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
      var ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      return page.render({ canvasContext: ctx, viewport: vp }).promise.then(function () {
        var W = cv.width, H = cv.height, d = ctx.getImageData(0, 0, W, H).data, bottom = -1;
        for (var y = H - 1; y >= 0 && bottom < 0; y--) {
          for (var x = 0, o = y * W * 4, n = 0; x < W; x++, o += 4) if (d[o] < 235 || d[o + 1] < 235 || d[o + 2] < 235) { if (++n >= 2) { bottom = y; break; } }
        }
        cv.width = cv.height = 1;
        if (bottom < 0) return (p.ink = null);
        var vw = v1.width, vh = v1.height, cut = Math.max(18, Math.min(vh, (bottom + 1) / SC + 8));
        if (vh - cut < 2) return (p.ink = null);
        var a = v[0], b = v[1], PW = v[2] - v[0], PH = v[3] - v[1];
        function pt(x, y) { return rot === 90 ? [a + y, b + x] : rot === 180 ? [a + PW - x, b + y] : rot === 270 ? [a + PW - y, b + PH - x] : [a + x, b + PH - y]; }
        var p0 = pt(0, 0), p1 = pt(vw, cut);
        var x0 = Math.max(v[0], Math.min(p0[0], p1[0])), x1 = Math.min(v[2], Math.max(p0[0], p1[0]));
        var y0 = Math.max(v[1], Math.min(p0[1], p1[1])), y1 = Math.min(v[3], Math.max(p0[1], p1[1]));
        return (p.ink = [x0, y0, x1 - x0, y1 - y0]);
      });
    }).catch(function (e) { console.warn('label sorter: could not check page for empty space', e); return (p.ink = null); });
  }
  function cropPage(P, pg, r) {
    if (!r) return;
    ['TrimBox', 'BleedBox', 'ArtBox'].forEach(function (k) { pg.node.delete(P.PDFName.of(k)); });
    pg.setMediaBox(r[0], r[1], r[2], r[3]); pg.setCropBox(r[0], r[1], r[2], r[3]);
  }
  // Shrink a copied page to the label and fit it on a 4x6 inch page (turned sideways when that is bigger).
  // strip: leave room under the label for the thank-you strip (the label is made up to 15% smaller when it needs
  // to be); returns where the strip goes, or null when there is no room.
  function fitPage(P, pg, box, strip) {
    var w = box.x1 - box.x0, h = box.y1 - box.y0, room = null;
    var s1 = Math.min(LW / w, LH / h), s2 = Math.min(LW / h, LH / w), m;
    if (s2 > s1 * 1.08) { var s = s2; m = [0, s, -s, 0, s * box.y0 + (LW + h * s) / 2, -s * box.x0 + (LH - w * s) / 2]; }
    else { var r = s1; m = [r, 0, 0, r, (LW - w * r) / 2 - box.x0 * r, (LH - h * r) / 2 - box.y0 * r]; }
    if (strip) {
      // V: the page's height the way the label is read (sideways labels: the page's width)
      var side = s2 > s1 * 1.08, k0 = side ? s2 : s1, V = side ? LW : LH, U = side ? LH : LW;
      var sh = Math.min(84, Math.max(STRIP_SMALL, V - h * k0 - 8)), k = Math.min(k0, (V - sh - 8) / h);
      if (k >= k0 * 0.85) {
        m = side ? [0, k, -k, 0, k * box.y1, -k * box.x0 + (U - w * k) / 2] : [k, 0, 0, k, (U - w * k) / 2 - box.x0 * k, V - box.y1 * k];
        room = { m: side ? [0, 1, -1, 0, V, 0] : [1, 0, 0, 1, 0, 0], x: 8, y: Math.max(4, V - h * k - sh - 4), w: U - 16, h: sh };
      }
    }
    pg.setRotation(P.degrees(0));
    pg.node.normalize();
    var ctx = pg.doc.context;
    var a = ctx.register(pg.createContentStream(P.pushGraphicsState(), P.concatTransformationMatrix(m[0], m[1], m[2], m[3], m[4], m[5]), P.rectangle(box.x0, box.y0, w, h), P.clip(), P.endPath()));
    var b = ctx.register(pg.createContentStream(P.popGraphicsState()));
    pg.node.wrapContentStreams(a, b);
    ['Annots', 'TrimBox', 'BleedBox', 'ArtBox'].forEach(function (k) { pg.node.delete(P.PDFName.of(k)); });
    pg.setMediaBox(0, 0, LW, LH); pg.setCropBox(0, 0, LW, LH);
    return room;
  }

  /* ---------------- the thank-you strip ---------------- */
  var STRIP_MIN = 46, STRIP_SMALL = 42; // points (16 and 15 mm): the smallest strip on a page, and on a label-only page
  // From the page as it is read (0,0 bottom left, y up) to PDF points, for a page box [x, y, w, h] and its rotation
  function readM(b, rot) {
    return rot === 90 ? [0, 1, -1, 0, b[0] + b[2], b[1]] : rot === 180 ? [-1, 0, 0, -1, b[0] + b[2], b[1] + b[3]] : rot === 270 ? [0, -1, 1, 0, b[0], b[1] + b[3]] : [1, 0, 0, 1, b[0], b[1]];
  }
  // Full page and "Cut empty space": the empty part under the page's ink. A full page is never changed, so it
  // needs enough empty paper; a cut page is cut lower. Returns { room, crop } (room null: no space).
  function stripRoom(p, cut) {
    return inkRect(p).then(function (r) {
      var v = p.view, rot = (((p.rot || 0) % 360) + 360) % 360, turn = rot % 180 !== 0, full = [v[0], v[1], v[2] - v[0], v[3] - v[1]];
      var vw = turn ? full[3] : full[2], vh = turn ? full[2] : full[3], ink = r ? (turn ? r[2] : r[3]) : vh, w = Math.min(vw - 40, 520), x = (vw - w) / 2;
      if (!cut) {
        var sh = Math.min(84, vh - ink - 14);
        return { room: r && sh >= STRIP_MIN ? { m: readM(full, rot), x: x, y: vh - ink - sh, w: w, h: sh } : null };
      }
      var ext = 80, b = (r || full).slice();
      if (rot === 0) b[1] -= ext; else if (rot === 270) b[0] -= ext;
      b[turn ? 2 : 3] += ext;
      return { crop: b, room: { m: readM(b, rot), x: x, y: 6, w: w, h: 72 } };
    });
  }
  // Prints the strip in PDF fonts; text they cannot write (Hindi, ₹) is drawn by the browser and added as a picture.
  function stripPainter(P, out, fonts) {
    var pics = {}, cv = document.createElement('canvas').getContext('2d'), link = stripLink(), qr = null;
    function plain(s) { return s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-'); }
    function latin(s) { return /^[\x20-\x7E]*$/.test(s); }
    function css(size, bold) { return (bold ? '700 ' : '400 ') + size + 'px "PB Hind", "Noto Sans Devanagari", Hind, sans-serif'; }
    function width(s, size, bold) { if (latin(s)) return (bold ? fonts.b : fonts.r).widthOfTextAtSize(s, size); cv.font = css(100, bold); return cv.measureText(s).width * size / 100; }
    function wrap(s, size, max) {
      var ls = [], cur = '';
      s.split(/\s+/).forEach(function (w) { var nx = cur ? cur + ' ' + w : w; if (cur && width(nx, size) > max) { ls.push(cur); cur = w; } else cur = nx; });
      if (cur) ls.push(cur); return ls;
    }
    function pic(s, bold) {
      var k = (bold ? 'b' : 'r') + s; if (pics[k]) return pics[k];
      var c = document.createElement('canvas'), g = c.getContext('2d'); g.font = css(64, bold);
      c.width = Math.ceil(g.measureText(s).width) + 4; c.height = 96; g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000'; g.font = css(64, bold); g.textBaseline = 'alphabetic'; g.fillText(s, 0, 68);
      return (pics[k] = out.embedPng(c.toDataURL('image/png')));
    }
    if (link) qr = out.embedPng(qrCanvas(link, 8).toDataURL('image/png'));
    return function (pg, room, name) {
      var ink = P.rgb(0, 0, 0), q = link ? Math.min(room.h - 4, 80) : 0, tx = room.x + 9, max = room.w - q - (q ? 22 : 18), f = Math.min(1.25, room.h / 58), title, rows, H;
      do {
        title = 13 * f; rows = [[plain(stripTitle(name)), title, true]];
        var msg = plain(ST.msg.trim()), foot = plain(stripFoot());
        if (msg) wrap(msg, 8.6 * f, max).forEach(function (l) { rows.push([l, 8.6 * f, false]); });
        if (foot) wrap(foot, 8.6 * f, max).forEach(function (l) { rows.push([l, 8.6 * f, true]); });
        H = rows.reduce(function (t, r) { return t + r[1] * 1.28; }, 0);
        f *= 0.94;
      } while ((H > room.h - 8 || rows.some(function (r) { return width(r[0], r[1], r[2]) > max; })) && f > 0.4);
      pg.node.normalize();
      var ctx = pg.doc.context;
      pg.node.wrapContentStreams(ctx.register(pg.createContentStream(P.pushGraphicsState())), ctx.register(pg.createContentStream(P.popGraphicsState())));
      return Promise.all([qr].concat(rows.map(function (r) { return latin(r[0]) ? null : pic(r[0], r[2]); }))).then(function (im) {
        pg.resetPosition();
        pg.pushOperators(P.pushGraphicsState(), P.concatTransformationMatrix.apply(null, room.m));
        pg.drawRectangle({ x: room.x, y: room.y, width: room.w, height: room.h, borderColor: ink, borderWidth: 0.7 });
        var y = room.y + (room.h + H) / 2;
        rows.forEach(function (r, i) {
          y -= r[1] * 1.28; var base = y + r[1] * 0.3, k = r[1] / 64;
          if (im[i + 1]) pg.drawImage(im[i + 1], { x: tx, y: base - 28 * k, width: im[i + 1].width * k, height: 96 * k });
          else pg.drawText(r[0], { x: tx, y: base, size: r[1], font: r[2] ? fonts.b : fonts.r, color: ink });
        });
        if (im[0]) pg.drawImage(im[0], { x: room.x + room.w - q - 2, y: room.y + (room.h - q) / 2, width: q, height: q });
        pg.pushOperators(P.popGraphicsState());
      });
    };
  }
  function fileOf(id) { for (var i = 0; i < S.files.length; i++) if (S.files[i].id === id) return S.files[i]; return null; }

  // Text for the standard PDF fonts: keep what they can print.
  function pdfText(s) { return String(s == null ? '' : s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/×/g, 'x').replace(/·/g, '-').replace(/[^\x20-\x7E]/g, '?'); }
  function fitText(font, s, size, max) {
    s = pdfText(s); if (font.widthOfTextAtSize(s, size) <= max) return s;
    while (s.length > 1 && font.widthOfTextAtSize(s + '...', size) > max) s = s.slice(0, -1);
    return s + '...';
  }
  function drawPick(P, out, fonts, W, H, labs, chk, blouse) {
    var F = fonts.r, B = fonts.b, small = W < 400;
    var M = small ? 14 : 40, fs = small ? 8 : 10, rh = small ? 13 : 18, ink = P.rgb(0.13, 0.11, 0.25), mute = P.rgb(0.42, 0.40, 0.52), brand = P.rgb(0.357, 0.247, 0.902);
    var tint = P.rgb(0.93, 0.91, 1), rule = P.rgb(0.84, 0.81, 0.93);
    var list = pickList(labs, 'sku', blouse);
    var pcs = list.reduce(function (s, r) { return s + r.pcs; }, 0), skus = {};
    list.forEach(function (r) { skus[skuKey(r.sku)] = 1; });
    var co = courierOrder(labs), today = new Date();
    var page, y, pageNo = 0, pagesMade = [];
    var cols = small ? [{ k: 'sku', w: 0.52 }, { k: 'size', w: 0.2 }, { k: 'pcs', w: 0.14, r: 1 }, { k: 'tick', w: 0.14 }]
      : [{ k: 'sku', w: 0.46 }, { k: 'size', w: 0.18 }, { k: 'pcs', w: 0.11, r: 1 }, { k: 'orders', w: 0.11, r: 1 }, { k: 'tick', w: 0.14 }];
    var TW = W - 2 * M, x = M; cols.forEach(function (c) { c.x = x; c.wd = TW * c.w; x += c.wd; });
    var HEAD = { sku: 'SKU', size: 'Size', pcs: 'Pcs', orders: 'Orders', tick: 'Packed' };
    function newPage() {
      page = out.addPage([W, H]); pageNo++; pagesMade.push(page);
      page.drawRectangle({ x: 0, y: H - (small ? 34 : 56), width: W, height: small ? 34 : 56, color: brand });
      page.drawText('Pick list' + (pageNo > 1 ? ' (continued)' : ''), { x: M, y: H - (small ? 23 : 36), size: small ? 13 : 20, font: B, color: P.rgb(1, 1, 1) });
      var dt = pdfText(fmtDateEn(today)); page.drawText(dt, { x: W - M - F.widthOfTextAtSize(dt, fs), y: H - (small ? 22 : 34), size: fs, font: F, color: P.rgb(1, 1, 1) });
      y = H - (small ? 34 : 56) - (small ? 16 : 26);
      if (pageNo === 1) {
        var sum = labs.length + (labs.length === 1 ? ' order' : ' orders') + '  -  ' + pcs + (pcs === 1 ? ' piece' : ' pieces') + '  -  ' + Object.keys(skus).length + ' SKU' + (Object.keys(skus).length === 1 ? '' : 's');
        page.drawText(sum, { x: M, y: y, size: fs + (small ? 1 : 2), font: B, color: ink }); y -= rh;
        var cl = co.names.map(function (c) { return c + ' ' + co.count[c]; }).join('   ');
        page.drawText(fitText(F, 'Couriers: ' + cl, fs, TW), { x: M, y: y, size: fs, font: F, color: mute }); y -= rh;
        if (chk) {
          var mt = chk.off.length || chk.extra.length ? 'Manifest: ' + chk.on.length + ' of ' + labs.length + ' labels found' + (chk.extra.length ? ', ' + chk.extra.length + ' listed without a label' : '') : 'Manifest: all ' + labs.length + ' labels are on it';
          page.drawText(fitText(F, mt, fs, TW), { x: M, y: y, size: fs, font: B, color: chk.off.length || chk.extra.length ? P.rgb(0.6, 0.2, 0.1) : P.rgb(0.07, 0.44, 0.29) }); y -= rh;
        }
        y -= rh * 0.4;
      }
      page.drawRectangle({ x: M, y: y - rh * 0.3, width: TW, height: rh, color: tint });
      cols.forEach(function (c) { var s = HEAD[c.k], tw = B.widthOfTextAtSize(s, fs - 1); page.drawText(s, { x: c.r ? c.x + c.wd - tw - 4 : c.x + 4, y: y, size: fs - 1, font: B, color: mute }); });
      y -= rh;
    }
    function footer() {
      pagesMade.forEach(function (pg, i) {
        var s = 'PakkaBill label sorter  -  page ' + (i + 1) + ' of ' + pagesMade.length;
        pg.drawText(s, { x: M, y: small ? 8 : 22, size: small ? 6 : 8, font: F, color: mute });
      });
    }
    newPage();
    var groups = [], g = null;
    list.forEach(function (r) { if (!g || g.key !== skuKey(r.sku)) { g = { key: skuKey(r.sku), rows: [] }; groups.push(g); } g.rows.push(r); });
    var bottom = small ? 22 : 44;
    groups.forEach(function (gr) {
      var need = (gr.rows.length + (gr.rows.length > 1 ? 1 : 0)) * rh;
      if (y - Math.min(need, rh * 3) < bottom) newPage();
      var shownOn = pageNo;
      gr.rows.forEach(function (r, i) {
        // keep the last size and the SKU total on the same page
        if (y - rh * (i === gr.rows.length - 1 && gr.rows.length > 1 ? 2 : 1) < bottom) newPage();
        var showSku = i === 0 || shownOn !== pageNo; shownOn = pageNo;
        cols.forEach(function (c) {
          var s = c.k === 'sku' ? (showSku ? r.sku : '') : c.k === 'size' ? (r.size || '-') : c.k === 'pcs' ? String(r.pcs) : c.k === 'orders' ? String(r.orders) : '';
          if (c.k === 'tick') { page.drawRectangle({ x: c.x + 6, y: y - 2, width: fs + 1, height: fs + 1, borderColor: ink, borderWidth: 0.8 }); return; }
          var font = c.k === 'sku' || c.k === 'pcs' ? B : F, sz = c.k === 'pcs' ? fs + 1 : fs;
          s = fitText(font, s, sz, c.wd - 8);
          var tw = font.widthOfTextAtSize(s, sz);
          page.drawText(s, { x: c.r ? c.x + c.wd - tw - 4 : c.x + 4, y: y, size: sz, font: font, color: ink });
        });
        y -= rh;
        page.drawLine({ start: { x: M, y: y + rh * 0.62 }, end: { x: M + TW, y: y + rh * 0.62 }, thickness: 0.4, color: rule });
      });
      if (gr.rows.length > 1) {
        if (y - rh < bottom) newPage();
        var tot = gr.rows.reduce(function (s, r) { return s + r.pcs; }, 0), pc = cols[2], ts = String(tot);
        page.drawText(fitText(F, 'Total ' + gr.rows[0].sku, fs - 1, cols[0].wd + cols[1].wd - 8), { x: cols[0].x + 4, y: y, size: fs - 1, font: F, color: mute });
        page.drawText(ts, { x: pc.x + pc.wd - B.widthOfTextAtSize(ts, fs) - 4, y: y, size: fs, font: B, color: mute });
        y -= rh;
        page.drawLine({ start: { x: M, y: y + rh * 0.62 }, end: { x: M + TW, y: y + rh * 0.62 }, thickness: 0.8, color: rule });
      }
    });
    if (y - rh * 1.5 >= bottom) {
      y -= rh * 0.5;
      page.drawText('Total pieces', { x: cols[0].x + 4, y: y, size: fs, font: B, color: ink });
      var ps = String(pcs); page.drawText(ps, { x: cols[2].x + cols[2].wd - B.widthOfTextAtSize(ps, fs + 1) - 4, y: y, size: fs + 1, font: B, color: ink });
    }
    footer();
  }
  function fmtDateEn(d) { var M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return d.getDate() + ' ' + M[d.getMonth()] + ' ' + d.getFullYear(); }
  function stamp() { var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }

  // Packing chart pages: one row per SKU, one column per size, totals. For the chart PDF and the first page of the sorted PDF.
  function chartWriter(P, out, fonts, W, H, head) {
    var F = fonts.r, B = fonts.b, small = W < 400;
    var M = small ? 14 : 36, fs = small ? 8 : 10, rh = small ? 14 : 21, bandH = small ? 34 : 58, bottom = small ? 22 : 44, TW = W - 2 * M;
    var ink = P.rgb(0.13, 0.11, 0.25), mute = P.rgb(0.42, 0.40, 0.52), faint = P.rgb(0.74, 0.72, 0.82), brand = P.rgb(0.357, 0.247, 0.902), white = P.rgb(1, 1, 1);
    var tint = P.rgb(0.925, 0.905, 1), zebra = P.rgb(0.976, 0.97, 1), rule = P.rgb(0.86, 0.83, 0.94);
    var pages = [], page = null, y = 0;
    function newPage() {
      page = out.addPage([W, H]); pages.push(page);
      page.drawRectangle({ x: 0, y: H - bandH, width: W, height: bandH, color: brand });
      var r = pdfText(head.right || ''), rw = r ? F.widthOfTextAtSize(r, fs) + 12 : 0;
      page.drawText(fitText(B, pages.length > 1 ? (head.short || head.title) + ' (continued)' : head.title, small ? 13 : 20, TW - rw), { x: M, y: H - bandH + (small ? 12 : 21), size: small ? 13 : 20, font: B, color: white });
      if (r) page.drawText(r, { x: W - M - F.widthOfTextAtSize(r, fs), y: H - bandH + (small ? 13 : 23), size: fs, font: F, color: white });
      y = H - bandH - (small ? 16 : 28);
    }
    function line(text, o) {
      o = o || {};
      var font = o.bold ? B : F, sz = o.size || fs, ws = pdfText(text).split(' '), cur = '', parts = [];
      ws.forEach(function (w) { var nx = cur ? cur + ' ' + w : w; if (cur && font.widthOfTextAtSize(nx, sz) > TW) { parts.push(cur); cur = w; } else cur = nx; });
      if (cur) parts.push(cur);
      parts.forEach(function (q) { if (!page || y - sz < bottom) newPage(); page.drawText(q, { x: M, y: y, size: sz, font: font, color: o.color || ink }); y -= sz * 1.45; });
    }
    function gap(k) { y -= (k == null ? 0.5 : k) * rh; }
    // keep: start on a new page rather than split, when the whole table fits on one page
    function table(ch, title, sub, keep) {
      var n = ch.cols.length, numW = Math.min(small ? 36 : 64, (TW * 0.64) / (n + 1)), skuW = TW - numW * (n + 1);
      var whole = rh * ((title ? 0.85 : 0) + (sub ? 0.8 : 0) + ch.rows.length + 2.7), room = H - bandH - (small ? 16 : 28) - bottom;
      if (!page || y - rh * ((title ? 1 : 0) + (sub ? 0.8 : 0) + 1 + Math.min(3, ch.rows.length + 1)) < bottom || (keep && whole <= room && y - whole < bottom)) newPage();
      if (title) { page.drawText(fitText(B, title, fs + 2, TW), { x: M, y: y, size: fs + 2, font: B, color: ink }); y -= rh * 0.85; }
      if (sub) { page.drawText(fitText(F, sub, fs - 1, TW), { x: M, y: y, size: fs - 1, font: F, color: mute }); y -= rh * 0.8; }
      function cellX(i, w) { return M + skuW + numW * i + (numW - w) / 2; }
      function headRow() {
        page.drawRectangle({ x: M, y: y - rh * 0.32, width: TW, height: rh, color: tint });
        page.drawText('SKU', { x: M + 6, y: y, size: fs - 1, font: B, color: mute });
        ch.cols.concat(['Total']).forEach(function (c, i) { var q = fitText(B, c === 'Free Size' && B.widthOfTextAtSize(c, fs - 1) > numW - 4 ? 'Free' : c, fs - 1, numW - 4); page.drawText(q, { x: cellX(i, B.widthOfTextAtSize(q, fs - 1)), y: y, size: fs - 1, font: B, color: mute }); });
        y -= rh;
      }
      function row(label, cells, total, i, grand) {
        if (y - rh < bottom) { newPage(); headRow(); }
        if (grand) page.drawRectangle({ x: M, y: y - rh * 0.32, width: TW, height: rh, color: tint });
        else if (i % 2) page.drawRectangle({ x: M, y: y - rh * 0.32, width: TW, height: rh, color: zebra });
        page.drawText(fitText(B, label, fs, skuW - 10), { x: M + 6, y: y, size: fs, font: B, color: ink });
        cells.concat([total]).forEach(function (v, k) {
          var last = k === cells.length, q = String(v), font = last || grand ? B : F;
          page.drawText(q, { x: cellX(k, font.widthOfTextAtSize(q, fs)), y: y, size: fs, font: font, color: v ? ink : faint });
        });
        y -= rh;
        page.drawLine({ start: { x: M, y: y + rh * 0.68 }, end: { x: M + TW, y: y + rh * 0.68 }, thickness: grand ? 0.9 : 0.4, color: rule });
      }
      headRow();
      ch.rows.forEach(function (r, i) { row(r.sku, ch.cols.map(function (c) { return r.cells[c] || 0; }), r.total, i, false); });
      row('GRAND TOTAL', ch.cols.map(function (c) { return ch.totals[c] || 0; }), ch.grand, 0, true);
      y -= rh * 0.7;
    }
    function done(foot) {
      pages.forEach(function (pg, i) { pg.drawText(pdfText(foot) + '  -  page ' + (i + 1) + ' of ' + pages.length, { x: M, y: small ? 8 : 22, size: small ? 6 : 8, font: F, color: mute }); });
    }
    return { newPage: newPage, line: line, gap: gap, table: table, done: done, colors: { mute: mute, ok: P.rgb(0.07, 0.44, 0.29), warn: P.rgb(0.6, 0.2, 0.1) } };
  }
  /* The designed PDF pages (packingPdf.js) and PakkaBill's fonts (pnl-pdf-fonts.js through pdf-fontkit.js) load
     only when a PDF is made. Without them (offline before first use) the plain pages above are used. */
  var assetsP = null;
  function loadScript(src) { return new Promise(function (res) { var el = document.createElement('script'); el.src = src; el.onload = res; el.onerror = res; document.head.appendChild(el); }); }
  function pdfAssets() {
    return assetsP || (assetsP = Promise.all([window.PBPDF ? 0 : import('./packingPdf').catch(function () {}), window.HPF ? 0 : loadScript('/pnl-pdf-fonts.js'), window.fontkit ? 0 : loadScript('/pdf-fontkit.js')]));
  }
  // what the designed chart pages show: from the manifest (with each courier) or from the labels in the sorted PDF
  function chartDoc(src, forLabels, chk) {
    var man = src.man, bl = src.blouse != null ? src.blouse : blouseOn(src.items), all = chartFor(src, 'all'), cs = couriersOf(src.items), pc = !forLabels && src.from === 'man' ? pickCheck(man) : null;
    var pct = function (v) { return all.grand ? Math.round(1000 * v / all.grand) / 10 + '%' : '0%'; };
    var gs = L.sizes(), range = {}, pb = isPB();
    gs.forEach(function (g) { if (g.from != null) range[g.size] = rangeOf(g, '-'); });
    var kp = [{ label: 'PIECES TO PACK', value: all.grand, note: (all.parcels != null ? all.parcels + (forLabels ? ' labels' : ' parcels') + '  ·  ' : '') + all.rows.length + ' SKUs' }];
    // a card for each size, when they fit in one row (up to 4 sizes; more go in the split bar and the table)
    if (bl && gs.length <= 4) gs.forEach(function (g) { var k = g.size; kp.push({ label: 'SIZE ' + k.toUpperCase(), value: all.totals[k] || 0, note: pct(all.totals[k] || 0) + (range[k] ? '  ·  ' + range[k] + (pb ? ' in' : '') : ''), size: k }); });
    else kp.push({ label: forLabels ? 'LABELS' : 'PARCELS', value: all.parcels != null ? all.parcels : '-', icon: 'box' }, { label: 'SKUS', value: all.rows.length, icon: 'tag' }, { label: 'COURIERS', value: cs.names.length || '-', icon: 'truck' });
    var notes = [];
    if (bl && all.mapped.length) notes.push({ text: 'Sizes counted as  -  ' + mappedText(all, '   ') + '. A size range counts by its middle.', kind: 'muted' });
    if (pc) notes.push(pc.same ? { text: 'Checked: every SKU and size matches Meesho\'s own picklist in the manifest (' + pc.pieces + ' pieces).', kind: 'ok' }
      : { text: 'Not the same as Meesho\'s picklist in the manifest: ' + pc.diffs.length + ' differences. See them in PakkaBill before packing.', kind: 'warn' });
    if (chk) notes.push(chk.off.length || chk.extra.length ? { text: 'Manifest: ' + chk.on.length + ' of ' + chk.on.concat(chk.off).length + ' labels found' + (chk.extra.length ? ', ' + chk.extra.length + ' listed without a label' : '') + '. Check them before handing over.', kind: 'warn' }
      : { text: src.other ? 'Every Meesho label is on the Meesho manifest.' : 'Every label is on the Meesho manifest.', kind: 'ok' });
    var date = (man && man.date) || fmtDateEn(new Date());
    return {
      kicker: 'Ready to pack,', title: 'Packing chart', pill: forLabels ? 'LABELS IN ORDER' : 'PACKING CHART', date: date, blouse: bl,
      sizes: gs.map(function (g) { return g.size; }), ranges: range, sizeIcon: pb ? 'blouse' : 'tag',
      tagline: forLabels ? (src.other ? 'Packing chart for your sorted labels' : 'Packing chart for your sorted Meesho labels') : 'Packing chart from your Meesho manifest',
      sub: (bl ? (pb ? 'Blouse sizes as ' : 'Size groups: ') + gs.map(function (g) { return g.size; }).join(' / ') : 'Every size as written') + '  ·  ' + date,
      forName: (man && man.supplier) || '', forLine: forLabels ? all.parcels + ' labels sorted by SKU and size' + (src.only != null && src.only !== 'all' ? ' (size ' + (src.only || 'mixed') + ' only)' : '') + '  ·  ' + cs.names.length + (cs.names.length === 1 ? ' courier' : ' couriers')
        : (src.from === 'man' ? 'From the Meesho manifest' : src.from === 'labels' ? 'From the labels' : 'From the picklist') + (all.parcels != null ? '  ·  ' + all.parcels + ' parcels' : '') + (cs.names.length ? '  ·  ' + cs.names.length + (cs.names.length === 1 ? ' courier' : ' couriers') : ''),
      main: all, kpis: kp, notes: notes, tableSub: 'Most pieces first' + (forLabels ? '. The labels follow in SKU and size order.' : '. One table for each courier follows.'),
      sections: forLabels || cs.names.length < 2 ? [] : cs.names.map(function (c) { var ch = chartFor(src, c); return { title: c, sub: ch.parcels + ' parcels  ·  ' + ch.grand + ' pieces', chart: ch }; }),
      stamp: pc && pc.same ? { top: 'MATCHED WITH MEESHO', bottom: 'PICKLIST  ' + pc.pieces + ' PCS' } : chk && !chk.off.length && !chk.extra.length ? { top: 'EVERY LABEL ON THE', bottom: 'MEESHO MANIFEST' } : null,
      footer: forLabels && src.other ? 'Made with PakkaBill from your labels  ·  not a platform document' : 'Made with PakkaBill from your Meesho ' + (forLabels ? 'labels' : 'manifest') + '  ·  not a Meesho document',
      end: forLabels ? '' : 'Pack pakka, ship fast!'
    };
  }
  // The packing chart as its own PDF: all parcels, then one table per courier.
  function chartPdf() {
    var src = chartSource(), P = window.PDFLib; if (!src || !P) return Promise.resolve(null);
    return pdfAssets().then(function () { return P.PDFDocument.create(); }).then(function (out) {
      out.setTitle('Packing chart'); out.setProducer('PakkaBill'); out.setCreator('PakkaBill label sorter');
      var drawn = window.PBPDF ? window.PBPDF.draw(P, out, chartDoc(src, false), 595.28, 841.89) : plainChart(P, out, src);
      return drawn.then(function () { return out.save({ useObjectStreams: true }); });
    }).then(function (bytes) { return { blob: new Blob([bytes], { type: 'application/pdf' }), name: 'packing-chart-' + stamp() + '.pdf' }; });
  }
  // the same chart with plain pages, when the designed pages could not load
  function plainChart(P, out, src) {
    var man = src.man, bl = blouseOn(src.items);
    return Promise.all([out.embedFont(P.StandardFonts.Helvetica), out.embedFont(P.StandardFonts.HelveticaBold)]).then(function (fx) {
      var cw = chartWriter(P, out, { r: fx[0], b: fx[1] }, 595.28, 841.89, { title: 'Packing chart' + (bl ? '  -  ' + sizeList().join(' / ') : ''), short: 'Packing chart', right: (man && man.date) || fmtDateEn(new Date()) });
      var all = chartFor(src, 'all'), cs = couriersOf(src.items);
      cw.newPage();
      if (man && man.supplier) cw.line('Supplier: ' + man.supplier, { bold: true });
      cw.line((src.from === 'man' ? 'From the Meesho manifest: ' : src.from === 'labels' ? 'From the labels: ' : 'From the picklist: ') +
        (all.parcels != null ? all.parcels + ' parcels  -  ' : '') + all.grand + ' pieces  -  ' + all.rows.length + ' SKUs', { color: cw.colors.mute });
      if (cs.names.length > 1) cw.line('Couriers: ' + cs.names.map(function (c) { return c + ' ' + cs.count[c]; }).join('   '), { color: cw.colors.mute });
      cw.gap(0.3);
      cw.table(all);
      if (bl) cw.line('Sizes counted as  -  ' + (mappedText(all, '   ') || sizeList().join(', ') + ' as written') + '. A size range counts by its middle.', { color: cw.colors.mute, size: 8 });
      var pc = src.from === 'man' ? pickCheck(man) : null;
      if (pc) cw.line(pc.same ? 'Checked: same as Meesho\'s picklist in the manifest (' + pc.pieces + ' pieces).' : 'Not the same as Meesho\'s picklist in the manifest: ' + pc.diffs.length + ' differences, see PakkaBill.', { bold: true, size: 8, color: pc.same ? cw.colors.ok : cw.colors.warn });
      if (cs.names.length > 1) { cw.gap(0.6); cs.names.forEach(function (c) { var ch = chartFor(src, c); cw.table(ch, c, ch.parcels + ' parcels  -  ' + ch.grand + ' pieces', true); }); }
      cw.done('PakkaBill packing chart');
    });
  }
  function chartCsv() {
    var src = chartSource(); if (!src) return null;
    var ch = chartFor(src, S.opts.chartCourier), q = function (v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var rows = [['SKU'].concat(ch.cols, ['Total'])];
    ch.rows.forEach(function (r) { rows.push([r.sku].concat(ch.cols.map(function (c) { return r.cells[c] || 0; }), [r.total])); });
    rows.push(['GRAND TOTAL'].concat(ch.cols.map(function (c) { return ch.totals[c] || 0; }), [ch.grand]));
    var txt = String.fromCharCode(0xFEFF) + rows.map(function (r) { return r.map(q).join(','); }).join('\r\n') + '\r\n';
    var cur = S.opts.chartCourier !== 'all' && couriersOf(src.items).count[S.opts.chartCourier] ? '-' + S.opts.chartCourier.toLowerCase().replace(/[^a-z0-9]+/g, '-') : '';
    return { blob: new Blob([txt], { type: 'text/csv' }), name: 'packing-chart' + cur + '-' + stamp() + '.csv' };
  }
  function chartText() {
    var src = chartSource(); if (!src) return '';
    var ch = chartFor(src, S.opts.chartCourier), man = src.man, cur = S.opts.chartCourier !== 'all' && couriersOf(src.items).count[S.opts.chartCourier] ? S.opts.chartCourier : '';
    var cell = function (cells, total) { return ch.cols.filter(function (c) { return cells[c]; }).map(function (c) { return c + ' ' + cells[c]; }).join(' · ') + ' = *' + total + '*'; };
    return '*' + t('Packing chart') + '*' + (cur ? ' · ' + cur : '') + ' · ' + ((man && man.date) || fmtDate(new Date())) + '\n\n' +
      ch.rows.map(function (r) { return r.sku + ': ' + cell(r.cells, r.total); }).join('\n') + '\n\n*' + t('Total') + '*: ' + cell(ch.totals, ch.grand);
  }

  function build() {
    var P = window.PDFLib, allLabs = ordered(), only = onlySize(allLabs), labs = picked(allLabs), man = manPages(), o = S.opts, labelOnly = o.mode === 'label' || o.mode === 'label4';
    LH = o.mode === 'label4' ? 288 : 432;
    // one size only: just those labels (pages that could not be read have no size, so they stay out)
    var bad = only === 'all' ? badPages() : [];
    if (!labs.length) { toast(t('No labels found yet. Add the label PDF from Meesho, Flipkart, Amazon or your courier.')); return Promise.resolve(null); }
    var other = anyOther(allLabs);
    S.busy = { msg: t('Making your PDF…'), done: 0, of: 1 }; render();
    var out, fonts, copied = {}, stripped = { yes: 0, no: 0 };
    return pdfAssets().then(function () { return P.PDFDocument.create(); }).then(function (d) {
      out = d;
      out.setTitle(other ? 'Labels sorted by SKU and size' : 'Meesho labels sorted by SKU and size'); out.setProducer('PakkaBill'); out.setCreator('PakkaBill label sorter');
      return Promise.all([out.embedFont(P.StandardFonts.Helvetica), out.embedFont(P.StandardFonts.HelveticaBold)]);
    }).then(function (fx) {
      fonts = { r: fx[0], b: fx[1] };
      // copy every page needed from each file in one go, so shared fonts are copied once
      var need = {};
      labs.concat(bad).concat(o.man === 'none' ? [] : man).forEach(function (p) { (need[p.fid] = need[p.fid] || []).push(p.pi); });
      if (!labelOnly) labs.forEach(function (p) { (p.att || []).forEach(function (a) { (need[a.fid] = need[a.fid] || []).push(a.pi); }); });
      var chain = Promise.resolve();
      Object.keys(need).forEach(function (fid) {
        chain = chain.then(function () {
          var f = fileOf(+fid);
          return (f.lib ? Promise.resolve(f.lib) : P.PDFDocument.load(f.bytes, { ignoreEncryption: true, updateMetadata: false }).then(function (l) { f.lib = l; return l; }))
            .then(function (lib) { return out.copyPages(lib, need[fid]); })
            .then(function (pgs) { pgs.forEach(function (pg, i) { copied[fid + ':' + need[fid][i]] = pg; }); });
        });
      });
      return chain;
    }).then(function () {
      var first = labs[0], W = labelOnly ? LW : first.view[2] - first.view[0], H = labelOnly ? LH : first.view[3] - first.view[1];
      if (first.rot % 180) { var tmp = W; W = H; H = tmp; }
      if (o.pick) {
        // the manifest check is for all labels; with one size only the rest would show as missing
        var items = labItems(labs), chk = manPages().length && only === 'all' ? checkManifest(meeshoLabs(labs), manInfo()) : null;
        var bl = labBlouse(), ch = packChart(items, { blouse: bl, sort: o.chartSort }), small = W < 400;
        // the designed chart (packingPdf.js); plain pages when it did not load, a plain list when there are very many sizes
        if (window.PBPDF && ch.cols.length <= (small ? 9 : 12)) return window.PBPDF.draw(P, out, chartDoc({ from: 'labels', items: items, man: manInfo(), parcels: labs.length, blouse: bl, only: only, other: anyOther(labs) }, true, chk), W, H);
        if (ch.cols.length > (small ? 5 : 9)) drawPick(P, out, fonts, W, H, labs, chk, bl);
        else {
          var cw = chartWriter(P, out, fonts, W, H, { title: 'Packing chart', right: fmtDateEn(new Date()) }), co = courierOrder(labs);
          cw.newPage();
          cw.line(labs.length + (labs.length === 1 ? ' order' : ' orders') + (only === 'all' ? '' : ' (size ' + (only || 'mixed') + ' only)') + '  -  ' + ch.grand + ' pieces  -  ' + ch.rows.length + ' SKUs', { bold: true });
          cw.line('Couriers: ' + co.names.map(function (c) { return c + ' ' + co.count[c]; }).join('   '), { color: cw.colors.mute });
          if (chk) cw.line(chk.off.length || chk.extra.length ? 'Manifest: ' + chk.on.length + ' of ' + labs.length + ' labels found' + (chk.extra.length ? ', ' + chk.extra.length + ' listed without a label' : '') : 'Manifest: all ' + labs.length + ' labels are on it', { bold: true, color: chk.off.length || chk.extra.length ? cw.colors.warn : cw.colors.ok });
          cw.gap(0.3);
          cw.table(ch);
          if (bl && ch.mapped.length) cw.line('Sizes counted as  -  ' + mappedText(ch, '   '), { color: cw.colors.mute, size: small ? 6 : 8 });
          cw.done('PakkaBill label sorter');
        }
      }
    }).then(function () {
      if (o.man === 'start') man.forEach(function (p) { out.addPage(copied[p.fid + ':' + p.pi]); });
      var seq = labs.concat(bad), chain = Promise.resolve();
      var strip = ST.on ? stripPainter(P, out, fonts) : null;
      // the strip goes on labels only, never on a page that could not be read
      var addStrip = function (p, pg, room) { if (!room) { stripped.no++; return null; } stripped.yes++; return strip(pg, room, p.lab.buyer); };
      // an Amazon label's invoice pages, right after it (cut like the label in "Cut empty space")
      var withAtt = function (p, crop) {
        var c = Promise.resolve();
        (p.att || []).forEach(function (a) {
          c = c.then(function () {
            var ap = copied[a.fid + ':' + a.pi];
            if (!crop) { out.addPage(ap); return; }
            return inkRect(a).then(function (r) { cropPage(P, ap, r); out.addPage(ap); });
          });
        });
        return c;
      };
      seq.forEach(function (p, i) {
        chain = chain.then(function () {
          var pg = copied[p.fid + ':' + p.pi];
          if (strip && !labelOnly && p.kind === 'label') {
            return stripRoom(p, o.mode === 'crop').then(function (x) {
              if (x.crop) cropPage(P, pg, x.crop);
              out.addPage(pg);
              if (i % 5 === 0) { S.busy = { msg: t('Adding the thank-you message {n} of {n}…', i + 1, seq.length), done: i + 1, of: seq.length }; paintBusy(); }
              return Promise.resolve(addStrip(p, pg, x.room)).then(function () { return withAtt(p, o.mode === 'crop'); });
            });
          }
          if (o.mode === 'crop') {
            return inkRect(p).then(function (r) {
              cropPage(P, pg, r); out.addPage(pg);
              if (i % 5 === 0) { S.busy = { msg: t('Cutting empty space {n} of {n}…', i + 1, seq.length), done: i + 1, of: seq.length }; paintBusy(); }
              return withAtt(p, true);
            });
          }
          if (!labelOnly) { out.addPage(pg); return withAtt(p, false); }
          var box = p.kind === 'label' ? labelBox(p) : Promise.resolve({ x0: p.view[0], y0: p.view[1], x1: p.view[2], y1: p.view[3] });
          return box.then(function (b) {
            var on = strip && p.kind === 'label', room = fitPage(P, pg, b, on); out.addPage(pg);
            if (i % 5 === 0) { S.busy = { msg: t('Cutting label {n} of {n}…', i + 1, seq.length), done: i + 1, of: seq.length }; paintBusy(); }
            return on ? addStrip(p, pg, room) : null;
          });
        });
      });
      return chain;
    }).then(function () {
      if (o.man === 'end') man.forEach(function (p) { out.addPage(copied[p.fid + ':' + p.pi]); });
      return out.save({ useObjectStreams: true });
    }).then(function (bytes) {
      var d = new Date(), pad = function (n) { return (n < 10 ? '0' : '') + n; };
      var name = (other ? 'labels-sorted-' : 'meesho-labels-sorted-') + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + (only === 'all' ? '' : '-size-' + (only || 'mixed').toLowerCase().replace(/[^a-z0-9]+/g, '-')) + (labelOnly ? (o.mode === 'label4' ? '-4x4' : '-4x6') : o.mode === 'crop' ? '-cropped' : '') + '.pdf';
      S.out = { bytes: bytes, blob: new Blob([bytes], { type: 'application/pdf' }), name: name, pages: out.getPageCount(), labels: labs.length, only: only, strip: ST.on ? stripped : null };
      S.busy = null; return S.out;
    }).catch(function (e) {
      console.error('label sorter: build failed', e);
      S.busy = null; render(); toast(t('Could not make the PDF: {x}', (e && e.message) || e)); return null;
    });
  }
  function download(o) {
    var url = URL.createObjectURL(o.blob), a = document.createElement('a');
    a.href = url; a.download = o.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    try { var P = window.parent !== window ? window.parent : window; if (P.pbNudge) P.pbNudge('labels'); } catch (e) { /* ignore */ }
  }
  function canShare() { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] })); } catch (e) { return false; } }
  function previews(o) {
    var box = $('#thumbs'); if (!box || !o) return;
    window.pdfjsLib.getDocument({ data: o.bytes.slice(), isEvalSupported: false }).promise.then(function (doc) {
      var n = Math.min(doc.numPages, 6), chain = Promise.resolve();
      for (var i = 1; i <= n; i++) (function (i) {
        chain = chain.then(function () { return doc.getPage(i); }).then(function (pg) {
          var v0 = pg.getViewport({ scale: 1 }), sc = 150 / v0.height, vp = pg.getViewport({ scale: sc * (window.devicePixelRatio || 1) });
          var fig = document.createElement('figure'), cv = document.createElement('canvas');
          cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height); cv.style.width = Math.round(v0.width * sc) + 'px'; cv.style.height = '150px';
          fig.appendChild(cv); var cap = document.createElement('figcaption'); cap.textContent = String(i); fig.appendChild(cap); box.appendChild(fig);
          return pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
        });
      })(i);
      return chain.then(function () { doc.destroy(); });
    }).catch(function (e) { console.warn('preview', e); });
  }


  /* ---------------- views ---------------- */
  var ICO = {
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M12 18v-6M9 15l3-3 3 3"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>',
    dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
  };
  function seg(name, val, items) {
    return '<div class="seg" role="group">' + items.map(function (it) {
      return '<button type="button" data-act="opt" data-k="' + name + '" data-v="' + esc(it[0]) + '" aria-pressed="' + (String(val) === String(it[0])) + '"' + (it[3] ? ' disabled' : '') + '>' + esc(t(it[1])) + (it[2] ? '<small>' + esc(t(it[2])) + '</small>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function chk(name, val, label, help) {
    return '<label class="chk"><input type="checkbox" data-act="chk" data-k="' + name + '"' + (val ? ' checked' : '') + '><span>' + esc(t(label)) + (help ? '<small>' + esc(t(help)) + '</small>' : '') + '</span></label>';
  }
  // "Count sizes in groups: L / XL / XXL" with the groups in use, and the button that changes them
  function sizesChk(val, where) {
    var st = sizesState(), txt = sizesText();
    return '<div class="opt"><label class="chk"><input type="checkbox" data-act="chk" data-k="blouse"' + (val ? ' checked' : '') + '><span>' + esc(t('Count sizes in groups: {x}', sizeList().join(' / '))) +
      '<small>' + esc(isPB() ? t('{x} (PakkaBill’s blouse sizes; Free Size counts by the range in its SKU, like BLOUSE-26-30). Selling something else? Change the groups.', txt) : t('{x}. A size like 30-34 or 2-3 Years counts by its middle.', txt)) + '</small></span></label>' +
      '<div class="szline"><button type="button" class="btn sm" data-act="sizes" data-where="' + where + '">' + ICO.edit + esc(t('Change size groups')) + '</button>' +
      (st === 'saved' ? '<span class="pill ok">' + esc(t('Your saved groups')) + '</span>' : st === 'now' ? '<span class="pill w">' + esc(t('For now, not saved')) + '</span>' : '') + '</div></div>';
  }
  function heroHtml() {
    return '<section class="hero"><div class="hero-top"><div><p class="hero-k" style="margin:0 0 8px"><i></i>' + esc(t('Free · your files stay on your device')) + '</p><h1>' + esc(t('Labels & packing chart')) + '</h1></div>' +
      '<div class="lang" role="group" aria-label="Language"><button type="button" data-act="lang" data-v="en" aria-pressed="' + (LANG === 'en') + '">EN</button><button type="button" data-act="lang" data-v="hi" aria-pressed="' + (LANG === 'hi') + '" lang="hi">हिं</button></div></div>' +
      '<p>' + esc(t('Put Meesho, Flipkart, Amazon and other labels in SKU and size order, make a packing chart, and print everything as one PDF.')) + '</p>' +
      '<ol class="steps"><li><b>1</b>' + esc(t('Add PDFs')) + '</li><li><b>2</b>' + esc(t('Check')) + '</li><li><b>3</b>' + esc(t('Download')) + '</li></ol></section>';
  }
  function filesHtml() {
    var h = '<section class="card"><label class="drop" id="drop"><input type="file" class="sr" data-act="file" accept="application/pdf,.pdf" multiple>' + ICO.up +
      '<b>' + esc(t('Add label PDF and manifest PDF')) + '</b><span>' + esc(t('Tap to choose, or drop files here. You can add many files at once.')) + '</span></label>';
    if (S.files.length) {
      h += '<ul class="files">' + S.files.map(function (f) {
        var nl = 0, nm = 0, nb = 0, na = 0; f.pages.forEach(function (p) { if (p.kind === 'label') nl++; else if (p.kind === 'man') nm++; else if (p.kind === 'att') na++; else nb++; });
        var bits = [plural(f.n, '1 page', '{n} pages')], pls = {};
        f.pages.forEach(function (p) { if (p.kind === 'label' && isOtherPlat(p)) pls[p.plat === 'flipkart' ? 'Flipkart' : 'Amazon'] = 1; });
        if (nl) bits.push(plural(nl, '1 label', '{n} labels') + (Object.keys(pls).length ? ' (' + Object.keys(pls).join(', ') + ')' : ''));
        if (na) bits.push(plural(na, '1 invoice page with its label', '{n} invoice pages with their labels'));
        if (nm) bits.push(plural(nm, '1 manifest page', '{n} manifest pages'));
        if (nb) bits.push(plural(nb, '1 page not read', '{n} pages not read'));
        return '<li><span class="fi">' + ICO.file + '</span><span class="fn"><b>' + esc(f.name) + '</b><span>' + esc(bits.join(' · ')) + '</span></span><button type="button" class="x" data-act="rm" data-id="' + f.id + '" aria-label="' + esc(t('Remove')) + ' ' + esc(f.name) + '">×</button></li>';
      }).join('') + '</ul>';
    }
    return h + '<div id="busy"></div></section>';
  }
  function busyHtml() {
    if (!S.busy) return '';
    var pc = S.busy.of ? Math.round(100 * S.busy.done / S.busy.of) : 0;
    return '<div class="busy" role="status" aria-live="polite" style="margin-top:12px"><span>' + esc(S.busy.msg) + '</span><div class="bar"><i style="width:' + pc + '%"></i></div></div>';
  }
  function paintBusy() { var b = $('#busy'); if (b) b.innerHTML = busyHtml(); }
  function resultHtml() {
    var labs = ordered(), bad = badPages(), man = manInfo(), o = S.opts;
    if (!labs.length && !bad.length && !man) return '';
    var co = courierOrder(labs), tiles;
    if (labs.length || !man) {
      var pcs = 0, skus = {};
      labs.forEach(function (p) { p.lab.rows.forEach(function (r) { pcs += r.qty; skus[skuKey(r.sku)] = 1; }); });
      tiles = [['Labels', labs.length], ['Pieces', pcs], ['SKUs', Object.keys(skus).length], ['Couriers', co.names.length]];
    } else {
      var src = man.structured ? man.rows : man.pick, mp = 0, ms = {};
      src.forEach(function (r) { mp += r.qty; ms[skuKey(r.sku)] = 1; });
      tiles = [['Parcels', man.structured ? man.rows.length : '–'], ['Pieces', mp], ['SKUs', Object.keys(ms).length], ['Couriers', man.couriers.length]];
    }
    var h = '<section class="card"><div class="tiles">' + tiles.map(function (x) { return '<div class="tile"><span>' + esc(t(x[0])) + '</span><b>' + x[1] + '</b></div>'; }).join('') + '</div>';
    if (!labs.length) h += man ? '<div class="note info">' + esc(t('Add the label PDF too, to print the labels in SKU and size order.')) + '</div>' : '<div class="note"><b>' + esc(t('No labels found yet. Add the label PDF from Meesho, Flipkart, Amazon or your courier.')) + '</b></div>';
    // manifest
    if (labs.length) {
      var ml = meeshoLabs(labs);
      if (!man) { if (ml.length) h += '<div class="note info"><b>' + esc(t('Manifest check')) + '</b>' + esc(t('Add the manifest PDF to check that every label is on it, and to print it with your labels.')) + '</div>'; }
      else {
        var c = checkManifest(ml, man), good = !c.off.length && !c.extra.length;
        h += '<div class="note ' + (good ? 'ok' : '') + '"><b>' + esc(t('Manifest check')) + ': ' + esc(c.off.length ? t('{n} of {n} labels are on the manifest.', c.on.length, ml.length) : t('All {n} labels are on the manifest.', ml.length)) + '</b>';
        if (ml.length < labs.length) h += '<span class="fine">' + esc(t('Flipkart and Amazon labels are not on Meesho’s manifest, so they are not checked.')) + '</span>';
        if (c.rows) h += '<span class="fine">' + esc(t('The manifest lists {n} shipments.', c.rows)) + '</span>';
        if (c.off.length) h += '<p style="margin:8px 0 0">' + esc(t('Not on the manifest — check these before handing over:')) + '</p><ul>' + c.off.slice(0, 30).map(function (p) { return '<li>' + esc(p.lab.rows[0].sku) + ' · ' + esc(showSize(canonSize(p.lab.rows[0].size)) || '-') + ' · ' + esc(p.lab.orders[0] || p.lab.ids[0] || '') + ' (' + esc(fileOf(p.fid).name) + ', ' + esc(t('page {n}', p.pi + 1)) + ')</li>'; }).join('') + '</ul>';
        if (c.extra.length) h += '<p style="margin:8px 0 0">' + esc(t('On the manifest but no label was added:')) + '</p><ul>' + c.extra.slice(0, 30).map(function (r) { return '<li>' + (r.sku ? esc(r.sku) + ' · ' + esc(r.size || '-') + ' · ' : '') + esc(r.ids.join(' · ')) + (r.courier ? ' (' + esc(r.courier) + ')' : '') + '</li>'; }).join('') + (c.extra.length > 30 ? '<li>' + esc(t('and {n} more', c.extra.length - 30)) + '</li>' : '') + '</ul>';
        h += '</div>';
      }
    }
    if (bad.length) {
      h += '<div class="note"><b>' + esc(t('Pages that could not be read')) + '</b>' + esc(t('They stay at the end of the PDF in their original order, so nothing is lost.')) + '<ul>' + bad.slice(0, 30).map(function (p) {
        return '<li>' + esc(fileOf(p.fid).name) + ', ' + esc(t('page {n}', p.pi + 1)) + ': ' + esc(t(p.lab.why === 'image' ? 'this page is a picture, so its text cannot be read' : p.lab.why === 'amz' ? 'an Amazon label: add its invoice page too, the products are on it' : 'no SKU table found on this page')) + '</li>';
      }).join('') + (bad.length > 30 ? '<li>' + esc(t('and {n} more', bad.length - 30)) + '</li>' : '') + '</ul></div>';
    }
    h += '</section>' + chartHtml();
    if (!labs.length) return h;
    // options and download
    h += '<section class="card"><h2>' + esc(t('How to arrange')) + '</h2><div class="opts">' +
      '<div class="opt"><span class="lbl">' + esc(t('Order labels by')) + '</span>' + seg('by', o.by, [['sku', 'SKU, then size', 'All sizes of a product together'], ['size', 'Size, then SKU', 'All S together, then all M…']]) + '</div>' +
      sizesChk(labBlouse(), 'arrange') +
      onlyHtml(labs) +
      (co.names.length > 1 ? chk('courier', o.courier, 'Keep each courier’s labels together', 'Handy when couriers pick up at different times.') : '') +
      chk('mixedLast', o.mixedLast, 'Orders with 2 or more products at the end', 'These need a bigger packet and more checking.') +
      '<div class="opt"><span class="lbl">' + esc(t('Page')) + '</span>' + seg('mode', o.mode, [['full', 'Full page', 'Label and invoice, as the platform gives them'], ['label', 'Label only, 4×6 inch', 'For thermal label printers'], ['label4', 'Label only, 4×4 inch', 'For 4×4 thermal labels, exact size'], ['crop', 'Cut empty space', 'Label and invoice, blank white area at the bottom cut off']]) + '</div>' +
      chk('pick', o.pick, 'Add the packing chart at the start', 'Pieces of each SKU in every size, with totals, for packing.') +
      stripHtml() +
      '<div class="opt"><span class="lbl">' + esc(t('Manifest in the PDF')) + '</span>' + seg('man', o.man, [['end', 'At the end', '', !man], ['start', 'At the start', '', !man], ['none', 'Leave out', '', !man]]) +
      (man && (o.mode === 'label' || o.mode === 'label4') && o.man !== 'none' ? '<p class="fine" style="margin:6px 0 0">' + esc(t('Manifest pages keep their own page size.')) + '</p>' : '') + '</div>' +
      '</div><div class="acts"><button type="button" class="btn pri big" data-act="make"' + (S.busy ? ' disabled' : '') + '>' + ICO.dl + esc(t('Download sorted PDF')) + '</button>' +
      (canShare() ? '<button type="button" class="btn big" data-act="share"' + (S.busy ? ' disabled' : '') + '>' + ICO.share + esc(t('Share PDF')) + '</button>' : '') + '</div>';
    if (S.out) h += '<div class="note ok done" role="status"><b>' + esc(t('Your PDF is ready: {n} pages.', S.out.pages)) + '</b>' +
      (S.out.only !== 'all' ? '<span class="fine" style="display:block">' + esc(t('Only size {x}: {n} labels.', sizeName(S.out.only), S.out.labels)) + '</span>' : '') +
      (S.out.strip && S.out.strip.yes ? '<span class="fine" style="display:block">' + esc(plural(S.out.strip.yes, 'Thank-you message printed on 1 label.', 'Thank-you message printed on {n} labels.')) + '</span>' : '') +
      (S.out.strip && S.out.strip.no ? '<span class="fine" style="display:block">' + esc(plural(S.out.strip.no, '1 label had no empty space for the thank-you message, so it is unchanged.', '{n} labels had no empty space for the thank-you message, so they are unchanged.') + ' ' + t('“Cut empty space” always has room for it.')) + '</span>' : '') + '<button type="button" class="btn" style="margin-top:8px" data-act="again">' + ICO.dl + esc(t('Download again')) + '</button><div class="thumbs" id="thumbs" aria-label="' + esc(t('Preview')) + '"></div></div>';
    h += '</section>';
    var pk = picked(labs);
    h += '<section class="card"><h2>' + esc(t('Print order')) + '</h2>' + (pk.length < labs.length ? '<p class="sub">' + esc(t('Only size {x}: {n} labels.', sizeName(onlySize(labs)), pk.length)) + '</p>' : '') + orderHtml(pk) + '</section>';
    return h;
  }
  // "Thank-you message and store QR on each label": the tick, its boxes and how it will look
  function stripHtml() {
    var h = '<div class="opt" id="strip"><label class="chk"><input type="checkbox" data-act="strip"' + (ST.on ? ' checked' : '') + '><span>' + esc(t('Print a thank-you message and your store QR')) +
      '<small>' + esc(t('Goes in the empty space under each label. Nothing on the label is covered.') + (S.opts.mode === 'label' || S.opts.mode === 'label4' ? ' ' + t('On label-only pages the label may print up to 15% smaller to make room.') : '')) + '</small></span></label>';
    if (!ST.on) return h + '</div>';
    function box(k, label, max, ph, extra) { return '<label class="st-f"><span>' + esc(t(label)) + '</span><input data-st="' + k + '" maxlength="' + max + '" value="' + esc(ST[k]) + '" placeholder="' + esc(ph) + '" ' + (extra || '') + '></label>'; }
    return h + '<div class="st">' + box('store', 'Store name', 40, '', 'autocomplete="organization"') +
      box('link', 'Store link for the QR code', 300, 'https://', 'type="url" inputmode="url" autocapitalize="none" autocomplete="off" spellcheck="false" aria-describedby="st-err"') +
      '<p class="st-err" id="st-err" role="alert"></p>' + box('msg', 'Message', 120, '', 'autocomplete="off"') +
      '<label class="chk"><input type="checkbox" data-st="greet"' + (ST.greet ? ' checked' : '') + '><span>' + esc(t('Use the buyer’s first name')) + '<small>' + esc(t('Read from Meesho labels. Other labels say “Thank you for your order!”')) + '</small></span></label>' +
      '<div class="st-prev" id="st-prev" aria-label="' + esc(t('Preview')) + '"></div>' +
      '<p class="fine" style="margin:0">' + esc(t('Copy the link from your store page: open it on your phone and tap Share. Check your marketplace’s packaging rules before you print this on every parcel.')) + '</p></div></div>';
  }
  function paintStrip(check) {
    var el = $('#st-prev'); if (!el) return;
    var link = stripLink(), who = '', err = $('#st-err'), inp = $('[data-st="link"]');
    labelPages().some(function (p) { return (who = p.lab.buyer || ''); });
    el.innerHTML = '<div><b>' + esc(stripTitle(who)) + '</b>' + (ST.msg.trim() ? '<span>' + esc(ST.msg.trim()) + '</span>' : '') + (stripFoot() ? '<strong>' + esc(stripFoot()) + '</strong>' : '') + '</div>';
    if (link) { var q = qrCanvas(link, 3); q.setAttribute('role', 'img'); q.setAttribute('aria-label', 'QR'); el.appendChild(q); }
    // a link still being typed is not called wrong until the box is left
    if (link !== null || check) { err.textContent = link === null ? t('This does not look like a web link. The QR code is left out until it is fixed.') : ''; if (link === null) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); }
  }
  // SKU x size table like a packing sheet: L / XL / XXL for blouses, totals per SKU and size
  function chartHtml() {
    var src = chartSource(); if (!src) return '';
    var o = S.opts, cs = couriersOf(src.items), cur = o.chartCourier !== 'all' && cs.count[o.chartCourier] ? o.chartCourier : 'all';
    var ch = chartFor(src, cur), man = src.man, bl = blouseOn(src.items);
    var from = src.from === 'man' ? t('From the manifest: {n} parcels · {n} pieces', ch.parcels, ch.grand) : src.from === 'labels' ? t('From the labels: {n} labels · {n} pieces', ch.parcels, ch.grand) : t('From the picklist in the manifest: {n} pieces', ch.grand);
    var h = '<section class="card" id="chart"><h2>' + esc(t('Packing chart')) + '</h2><p class="sub">' + esc(from) + (man && man.supplier ? ' · ' + esc(man.supplier) : '') + (man && man.date ? ' · ' + esc(man.date) : '') + '</p>';
    if (cs.names.length > 1) h += '<div class="tabs chips" role="group" aria-label="' + esc(t('Courier')) + '" style="margin-top:12px">' + [['all', t('All'), cs.all]].concat(cs.names.map(function (c) { return [c, c, cs.count[c]]; })).map(function (x) {
      return '<button type="button" data-act="ccur" data-v="' + esc(x[0]) + '" aria-pressed="' + (cur === x[0]) + '">' + esc(x[1]) + ' <small>' + x[2] + '</small></button>';
    }).join('') + '</div>';
    h += '<div class="opts" style="margin:12px 0">' + sizesChk(bl, 'chart') +
      '<div class="opt">' + seg('chartSort', o.chartSort, [['most', 'Most pieces first'], ['az', 'SKU A to Z']]) + '</div></div>';
    h += '<div class="tw"><table class="t chart"><thead><tr><th>SKU</th>' + ch.cols.map(function (c) { return '<th class="n">' + esc(c) + '</th>'; }).join('') + '<th class="n">' + esc(t('Total')) + '</th></tr></thead><tbody>' +
      ch.rows.map(function (r) { return '<tr><td class="sku">' + esc(r.sku) + '</td>' + ch.cols.map(function (c) { var v = r.cells[c] || 0; return '<td class="n' + (v ? '' : ' z') + '">' + v + '</td>'; }).join('') + '<td class="n"><b>' + r.total + '</b></td></tr>'; }).join('') +
      '<tr class="grand"><td>' + esc(t('GRAND TOTAL')) + '</td>' + ch.cols.map(function (c) { return '<td class="n">' + (ch.totals[c] || 0) + '</td>'; }).join('') + '<td class="n">' + ch.grand + '</td></tr></tbody></table></div>';
    if (bl && ch.mapped.length) h += '<p class="fine" style="margin:8px 0 0">' + esc(t('Sizes counted as:')) + ' ' + esc(mappedText(ch)) + '</p>';
    var pc = src.from === 'man' ? pickCheck(man) : null;
    if (pc) h += pc.same ? '<div class="note ok">' + esc(t('Matches Meesho’s picklist in the same file: {n} pieces.', pc.pieces)) + '</div>'
      : '<div class="note"><b>' + esc(t('Does not match Meesho’s picklist in the same file. Check these:')) + '</b><ul>' + pc.diffs.slice(0, 20).map(function (d) { return '<li>' + esc(t('{x}: manifest {n}, picklist {n}', d.sku + ' ' + d.size, d.rows, d.pick)) + '</li>'; }).join('') + '</ul></div>';
    h += '<div class="acts"><button type="button" class="btn pri" data-act="chartpdf">' + ICO.dl + esc(t('Download packing chart (PDF)')) + '</button>' +
      '<button type="button" class="btn" data-act="chartcsv">' + ICO.file + esc(t('Excel (CSV)')) + '</button>' +
      '<button type="button" class="btn" data-act="chartcopy">' + ICO.copy + esc(t('Copy for WhatsApp')) + '</button></div>';
    return h + '</section>';
  }
  // "Labels to download": all, or only one size (L / XL / XXL for blouses), to print each size on its own
  function onlyHtml(labs) {
    var zs = labelSizes(labs); if (zs.length < 2) return '';
    var bl = labBlouse(), items = [['all', 'All sizes', plural(labs.length, '1 label', '{n} labels')]].concat(zs.map(function (x) {
      return [x[0], sizeName(x[0]), plural(x[1], '1 label', '{n} labels')];
    }));
    return '<div class="opt"><span class="lbl">' + esc(t('Labels to download')) + '</span>' + seg('only', onlySize(labs), items) +
      '<p class="fine" style="margin:6px 0 0">' + esc(t('Pick a size to download only those labels.') + (bl ? ' ' + t('Size groups: {x}.', sizesText()) : '')) + '</p></div>';
  }
  function orderHtml(labs) {
    var o = S.opts, MAX = 400, h = '<div class="tw"><table class="t ord"><thead><tr><th class="n">#</th><th>SKU</th><th>' + esc(t('Size')) + '</th><th class="n">' + esc(t('Qty')) + '</th></tr></thead><tbody>';
    var bl = labBlouse(), lastC = null, n = 0, ic = itemCmp(o.by, bl), many = courierOrder(labs).names.length > 1;
    labs.slice(0, MAX).forEach(function (p) {
      var c = p.lab.courier || 'Other', mixed = isMixed(p.lab, bl);
      if (o.courier && many && c !== lastC) { h += '<tr class="grp"><td colspan="4">' + esc(c === 'Other' ? t('Other') : c) + '</td></tr>'; lastC = c; }
      var rows = p.lab.rows.slice().sort(ic);
      n++;
      h += '<tr><td class="n">' + n + '</td><td class="sku">' + rows.map(function (r) { return esc(r.sku); }).join('<br>') + (mixed ? ' <span class="pill w">' + esc(t('2+ products')) + '</span>' : '') + '<span class="on">' + esc(c === 'Other' ? t('Other') : c) + (p.lab.orders[0] ? ' · ' + esc(p.lab.orders[0]) : '') + '</span></td><td>' + rows.map(function (r) { var z = showSize(canonSize(r.size)) || r.size || '-', g = bl && L.blouseSize(r.size, r.sku); return esc(z) + (g && g !== canonSize(r.size) ? ' <span class="pill">' + esc(g) + '</span>' : ''); }).join('<br>') +
        '</td><td class="n">' + rows.map(function (r) { return r.qty > 1 ? '<b>×' + r.qty + '</b>' : '1'; }).join('<br>') + '</td></tr>';
    });
    h += '</tbody></table>';
    if (labs.length > MAX) h += '<div class="more">' + esc(t('and {n} more', labs.length - MAX)) + '</div>';
    return h + '</div>';
  }
  function howHtml() {
    return '<section class="card how"><h2>' + esc(t('How it works')) + '</h2><ol>' +
      '<li>' + esc(t('In the Meesho Supplier Panel, open Orders → Ready to Ship, select the orders and download the labels. Download the manifest from the same page.')) + '</li>' +
      '<li>' + esc(t('Flipkart: download the shipping labels of your orders from Seller Hub (the label and its Tax Invoice on one page). Amazon: download the label and invoice PDF of your Easy Ship orders and add it as it is; PakkaBill reads the products from each invoice page and keeps it with its label. Labels from Shiprocket and other couriers are read when they show the SKU.')) + '</li>' +
      '<li>' + esc(t('Add both PDFs here. With only the manifest you still get the packing chart. PakkaBill reads the SKU, size, quantity and courier of every parcel.')) + '</li>' +
      '<li>' + esc(t('Pick how to arrange them and download one PDF: packing chart, labels in order, then the manifest.')) + '</li></ol>' +
      '<div class="priv">' + ICO.lock + '<span>' + esc(t('Your labels never leave this phone or computer. Nothing is uploaded.')) + '</span></div>' +
      (S.files.length ? '<div class="acts"><button type="button" class="btn" data-act="reset">' + esc(t('Start again')) + '</button></div>' : '') + '</section>';
  }
  /* ---------------- size groups: "Change size groups" ---------------- */
  /* A dialog outside #app (render() does not touch it, so typing keeps its place). SZ while it is open:
     rows [{size, from, to, also}] as typed, where = the card it was opened from, shown = problems are shown,
     preset = the ready-made groups last picked. */
  var SZ = null;
  function one(size, n) { return { size: size, from: n, to: n }; }
  // ready-made groups to start from: a starting point the seller checks against their own size chart
  var PRESETS = [
    ['blouse', 'Blouse (bust inches) · PakkaBill’s', function () { return L.defaultSizes(); }],
    ['kurti', 'Kurti, top or dress (bust inches)', function () { return [one('S', 36), one('M', 38), one('L', 40), one('XL', 42), one('XXL', 44), one('XXXL', 46)]; }],
    ['jeans', 'Jeans or trousers (waist inches)', function () { return [one('S', 28), one('M', 30), one('L', 32), one('XL', 34), one('XXL', 36), one('XXXL', 38)]; }],
    ['kids', 'Kids (age in years)', function () { return [{ size: '0-2 Y', from: 0, to: 2 }, { size: '3-5 Y', from: 3, to: 5 }, { size: '6-8 Y', from: 6, to: 8 }, { size: '9-12 Y', from: 9, to: 12 }, { size: '13-16 Y', from: 13, to: 16 }]; }],
    ['letters', 'Letter sizes: 3XL and bigger as 3XL+', function () { return [{ size: '3XL+', also: ['3XL', '4XL', '5XL', '6XL', '7XL', '8XL'] }]; }],
    ['empty', 'Empty', function () { return [{ size: '' }]; }]
  ];
  function rowsOf(gs) { return gs.map(function (g) { return { size: g.size || '', from: g.from != null ? String(g.from) : '', to: g.to != null ? String(g.to) : '', also: (g.also || []).join(', ') }; }); }
  function sizeRows() { return SZ.rows.map(function (r) { return { size: r.size, from: r.from, to: r.to, also: r.also }; }); }
  // the chart these groups would give for the files added now (the groups in use are put back)
  function sizesTry(gs) {
    var src = chartSource(); if (!src || !src.items.length) return null;
    var keep = L.sizes();
    try { L.setSizes(gs); return packChart(src.items, { blouse: true }); } finally { L.setSizes(keep); }
  }
  function rowName(i) { var r = SZ.rows[i]; return (r && L.groupName(r.size)) || t('Group {n}', i + 1); }
  function sizesErr(c) {
    if (c.why === 'empty') return t('Add at least one group.');
    if (c.why === 'many') return t('Up to {n} groups.', L.MAX_SIZES);
    if (c.why === 'name') return t('Give group {n} a name, up to {n} letters.', c.at + 1, L.MAX_NAME);
    if (c.why === 'same') return t('{x} is there twice. Keep each group once.', rowName(c.at));
    if (c.why === 'num') return t('{x}: type both numbers (0 to 999), or leave both empty.', rowName(c.at));
    if (c.why === 'range') return t('{x}: the first number is more than the second.', rowName(c.at));
    if (c.why === 'nothing') return t('{x}: add its numbers, or the sizes it counts.', rowName(c.at));
    if (c.why === 'taken') return t('{x} is the name of another group.', c.size);
    if (c.why === 'twice') return t('{x} is in two groups.', c.size);
    if (c.why === 'overlap') return t('{x} and {x} share numbers. Each number can count in one group only.', rowName(c.to), rowName(c.at));
    if (c.why === 'order') return t('{x} has smaller numbers than {x}. Bigger numbers should be a bigger size.', rowName(c.to), rowName(c.at));
    return '';
  }
  // the boxes a problem is in: [data-sz, row]
  function sizesBad(c) {
    if (c.why === 'num') return [[c.field, c.at]];
    if (c.why === 'range') return [['from', c.at], ['to', c.at]];
    if (c.why === 'nothing') return [['from', c.at], ['to', c.at], ['also', c.at]];
    if (c.why === 'overlap') return [['to', c.to], ['from', c.at]];
    if (c.why === 'order') return [['size', c.to], ['size', c.at]];
    if (c.why === 'same' || c.why === 'name') return [['size', c.at]];
    if (c.why === 'taken' || c.why === 'twice') return [['also', c.at]];
    return [];
  }
  function sizesHtml() {
    var n = SZ.rows.length;
    var h = '<div class="sz-in"><div class="sz-top"><h2 id="sz-h">' + esc(t('Size groups')) + '</h2><button type="button" class="x" data-act="sz-close" aria-label="' + esc(t('Close')) + '">×</button></div>' +
      '<p class="sub">' + esc(t('Count sizes together, for any product. Give each group a name, the numbers it covers (bust or waist inches, age, shoe size…) and any sizes written another way (like XS or Free Size). A number between two groups goes up to the next one.')) + '</p>' +
      '<label class="sz-pre"><span>' + esc(t('Start from')) + '</span><select data-sz-preset="1"><option value="">' + esc(t('Ready-made groups…')) + '</option>' +
      PRESETS.map(function (p) { return '<option value="' + p[0] + '">' + esc(t(p[1])) + '</option>'; }).join('') + '</select></label>' +
      (SZ.preset && SZ.preset !== 'blouse' && SZ.preset !== 'empty' ? '<p class="fine sz-note">' + esc(t('A starting point: check it against your own size chart.')) + '</p>' : '') +
      '<div class="sz-grid"><span class="hd">' + esc(t('Group')) + '</span><span class="hd">' + esc(t('Numbers')) + '</span><span class="hd n">' + esc(t('Pcs')) + '</span><span></span>';
    SZ.rows.forEach(function (r, i) {
      var name = rowName(i);
      h += '<input data-sz="size" data-i="' + i + '" list="sz-names" maxlength="' + L.MAX_NAME + '" autocomplete="off" autocapitalize="characters" spellcheck="false" value="' + esc(r.size) + '" aria-label="' + esc(t('{x}: name', t('Group {n}', i + 1))) + '">' +
        '<span class="sz-rg"><input data-sz="from" data-i="' + i + '" inputmode="decimal" autocomplete="off" maxlength="6" value="' + esc(r.from) + '" aria-label="' + esc(t('{x}: from', name)) + '"><span aria-hidden="true">–</span>' +
        '<input data-sz="to" data-i="' + i + '" inputmode="decimal" autocomplete="off" maxlength="6" value="' + esc(r.to) + '" aria-label="' + esc(t('{x}: to', name)) + '"></span>' +
        '<span class="n pc" data-pc="' + i + '"></span>' +
        '<button type="button" class="x" data-act="sz-rm" data-i="' + i + '" aria-label="' + esc(t('Remove {x}', name)) + '"' + (n < 2 ? ' disabled' : '') + '>×</button>' +
        '<label class="sz-also"><span>' + esc(t('Also count')) + '</span><input data-sz="also" data-i="' + i + '" maxlength="120" autocomplete="off" spellcheck="false" placeholder="' + (i ? '' : 'XS, Free Size') + '" value="' + esc(r.also) + '" aria-label="' + esc(t('{x}: other sizes', name)) + '"></label>';
    });
    return h + '</div><datalist id="sz-names">' + L.LETTERS.map(function (z) { return '<option value="' + z + '">'; }).join('') + '</datalist>' +
      '<div class="sz-more"><button type="button" class="btn sm" data-act="sz-add"' + (n >= L.MAX_SIZES ? ' disabled' : '') + '>' + ICO.plus + esc(t('Add a group')) + '</button></div>' +
      '<p class="sz-err" id="sz-err" role="alert"></p><div class="sz-prev" id="sz-prev" aria-live="polite"></div>' +
      '<div class="acts sz-acts"><button type="button" class="btn pri" data-act="sz-save">' + esc(t('Save as my default')) + '</button>' +
      '<button type="button" class="btn" data-act="sz-use">' + esc(t('Use for now')) + '</button></div></div>';
  }
  // pieces per group, how the sizes in these files count, and the problem (when shown); returns the check
  function sizesInfo() {
    var d = $('#szdlg'), c = L.checkSizes(sizeRows()), ch = c.ok ? sizesTry(c.sizes) : null, mine = {};
    if (!d) return c;
    [].forEach.call(d.querySelectorAll('[data-sz]'), function (el) { el.removeAttribute('aria-invalid'); });
    $('#sz-err', d).textContent = !c.ok && SZ.shown ? sizesErr(c) : '';
    if (!c.ok && SZ.shown) sizesBad(c).forEach(function (b) { var el = d.querySelector('[data-sz="' + b[0] + '"][data-i="' + b[1] + '"]'); if (el) el.setAttribute('aria-invalid', 'true'); });
    [].forEach.call(d.querySelectorAll('[data-pc]'), function (el) { var r = SZ.rows[+el.getAttribute('data-pc')]; el.textContent = ch ? String(ch.totals[L.groupName(r.size)] || 0) : '–'; });
    var pv = $('#sz-prev', d);
    if (!ch) { pv.innerHTML = ''; return c; }
    c.sizes.forEach(function (g) { mine[g.size] = 1; });
    var n = 0, other = [];
    ch.cols.forEach(function (k) { if (mine[k]) n += ch.totals[k] || 0; else if (ch.totals[k]) other.push(k + ' (' + ch.totals[k] + ')'); });
    pv.innerHTML = '<b>' + esc(t('{n} of {n} pieces in these files are counted in these groups.', n, ch.grand)) + '</b>' +
      (ch.mapped.length ? '<span>' + esc(t('Sizes counted as:')) + ' ' + esc(mappedText(ch)) + '</span>' : '') +
      (other.length ? '<span>' + esc(t('Other sizes stay as written: {x}.', other.join(', '))) + '</span>' : '');
    return c;
  }
  function paintSizes(focus) {
    var d = $('#szdlg'); if (!d || !SZ) return;
    d.innerHTML = sizesHtml(); sizesInfo();
    var el = focus && d.querySelector(focus); if (el) el.focus();
  }
  // a group's new name: the names read out with its boxes follow (without drawing the rows again)
  function relabel(i) {
    var d = $('#szdlg'), name = rowName(i), set = function (sel, s) { var el = d && d.querySelector(sel + '[data-i="' + i + '"]'); if (el) el.setAttribute('aria-label', s); };
    set('[data-sz="from"]', t('{x}: from', name)); set('[data-sz="to"]', t('{x}: to', name));
    set('[data-sz="also"]', t('{x}: other sizes', name)); set('[data-act="sz-rm"]', t('Remove {x}', name));
  }
  function openSizes(where) {
    SZ = { rows: rowsOf(L.sizes()), where: where || '', shown: false, preset: '' };
    var d = $('#szdlg');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'szdlg'; d.className = 'sz'; d.setAttribute('aria-labelledby', 'sz-h');
      d.addEventListener('close', closedSizes);
      document.body.appendChild(d);
    }
    paintSizes();
    // browsers without <dialog>: shown as a panel at the top
    var modal = false;
    if (typeof d.showModal === 'function') { try { d.showModal(); modal = true; } catch (e) { /* below */ } }
    if (!modal) { d.setAttribute('open', ''); d.classList.add('fb'); }
    var f = d.querySelector('[data-sz="size"]'); if (f) f.focus();
  }
  function closeSizes() {
    var d = $('#szdlg'); if (!d || !SZ) return;
    if (typeof d.close === 'function' && d.open && !d.classList.contains('fb')) d.close(); else { d.removeAttribute('open'); d.classList.remove('fb'); closedSizes(); }
  }
  // back to the "Change size groups" button it was opened from (the page may have been drawn again)
  function closedSizes() {
    if (!SZ) return;
    var b = $('[data-act="sizes"][data-where="' + SZ.where + '"]') || $('[data-act="sizes"]'); SZ = null;
    if (b) { try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); } }
  }
  function addSizeRow() {
    var rows = SZ.rows, LS = L.LETTERS, used = {}, last = rows[rows.length - 1], z = '', from = '', to = '';
    rows.forEach(function (r) { used[canonSize(r.size)] = 1; });
    // after a letter size, the next letter size not used yet
    var at = last ? LS.indexOf(canonSize(last.size)) : -1;
    for (var i = at + 1; at >= 0 && i < LS.length && !z; i++) if (!used[LS[i]]) z = LS[i];
    // after numbers, the same width with the same gap (blouses: 36-40, then 42-46)
    var nums = rows.filter(function (r) { return r.from !== '' && r.to !== '' && isFinite(+r.from) && isFinite(+r.to); });
    if (nums.length) {
      var a = nums[nums.length - 1], b = nums[nums.length - 2], gap = b ? +a.from - +b.to : 2;
      if (!(gap > 0)) gap = 1;
      from = String(+a.to + gap); to = String(+a.to + gap + (+a.to - +a.from));
    }
    rows.push({ size: z, from: from, to: to, also: '' });
    paintSizes('[data-sz="size"][data-i="' + (rows.length - 1) + '"]');
  }
  // "Use for now" (save: false) or "Save as my default" (save: true)
  function applySizes(save) {
    SZ.shown = true;
    var c = sizesInfo();
    if (!c.ok) { var bad = $('#szdlg [aria-invalid="true"]'); if (bad) bad.focus(); return; }
    L.setSizes(c.sizes);
    var msg = sizesState() === 'now' ? t('Using these groups for now. Save them to use them next time too.') : '';
    if (save) {
      var pb = JSON.stringify(c.sizes) === JSON.stringify(L.defaultSizes());
      try {
        if (pb) localStorage.removeItem(SIZES_KEY); else localStorage.setItem(SIZES_KEY, JSON.stringify(c.sizes));
        mySizes = pb ? null : c.sizes;
        msg = t(pb ? 'Back to PakkaBill’s blouse groups, saved for next time too.' : 'Saved. These groups will be used every time.');
      } catch (e) { msg = t('Could not save on this device. The groups are used for now.'); }
    }
    // the seller set groups to count sizes in: count these files that way
    var src = chartSource(); if (src && !blouseOn(src.items)) { S.opts.blouse = true; saveOpts(); }
    S.out = null; render(); closeSizes();
    if (msg) toast(msg);
  }

  function render() {
    var app = $('#app'), y = window.scrollY;
    document.documentElement.lang = LANG === 'hi' ? 'hi' : 'en-IN';
    app.innerHTML = heroHtml() + filesHtml() + resultHtml() + howHtml();
    paintBusy(); paintStrip(true);
    if (S.out) previews(S.out);
    window.scrollTo(0, y);
  }

  /* ---------------- events ---------------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT') return;
    var a = b.getAttribute('data-act');
    if (a === 'lang') { LANG = b.getAttribute('data-v'); try { localStorage.setItem('hisaab:lang', LANG); } catch (x) { /* ignore */ } render(); }
    else if (a === 'rm') removeFile(+b.getAttribute('data-id'));
    else if (a === 'opt') { var k = b.getAttribute('data-k'), v = b.getAttribute('data-v'); if (S.opts[k] !== v) { S.opts[k] = v; saveOpts(); S.out = null; render(); } }
    else if (a === 'ccur') { S.opts.chartCourier = b.getAttribute('data-v'); saveOpts(); render(); }
    else if (a === 'chartpdf') {
      b.disabled = true;
      chartPdf().then(function (f) { b.disabled = false; if (f) download(f); }, function (e) { b.disabled = false; console.error(e); toast(t('Could not make the PDF: {x}', (e && e.message) || e)); });
    }
    else if (a === 'chartcsv') { var f = chartCsv(); if (f) download(f); }
    else if (a === 'make' || a === 'share') {
      build().then(function (o) {
        render(); if (!o) return;
        if (a === 'share' && canShare()) navigator.share({ files: [new File([o.blob], o.name, { type: 'application/pdf' })], title: o.name }).catch(function () { /* closed */ });
        else download(o);
        var d = $('.done'); if (d && d.scrollIntoView) d.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
    }
    else if (a === 'again') { if (S.out) download(S.out); }
    else if (a === 'chartcopy') {
      var txt = chartText(), done = function () { toast(t('Packing chart copied. Paste it in WhatsApp.')); };
      (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(txt) : Promise.reject()).then(done, function () {
        var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (x) { /* ignore */ } ta.remove();
      });
    }
    else if (a === 'reset') { S.files.forEach(function (f) { if (f.doc) f.doc.destroy(); }); S.files = []; S.out = null; render(); }
    // the seller's sizes
    else if (a === 'sizes') openSizes(b.getAttribute('data-where'));
    else if (!SZ) return;
    else if (a === 'sz-close') closeSizes();
    else if (a === 'sz-add') addSizeRow();
    else if (a === 'sz-rm') { SZ.rows.splice(+b.getAttribute('data-i'), 1); paintSizes('[data-act="sz-add"]'); }
    else if (a === 'sz-use' || a === 'sz-save') applySizes(a === 'sz-save');
  });
  // typing in "Change sizes": the counts follow at once; a problem shows once a box is left (or Save is pressed)
  document.addEventListener('input', function (e) {
    var el = e.target, k = el.getAttribute && el.getAttribute('data-sz'), r = k && SZ && SZ.rows[+el.getAttribute('data-i')];
    if (r) { r[k] = el.value; sizesInfo(); }
    var s = el.getAttribute && el.getAttribute('data-st');
    if (s) {
      ST[s] = el.type === 'checkbox' ? el.checked : el.value; saveStrip(); paintStrip(false);
      // the PDF made before this change is out of date
      if (S.out) { S.out = null; var d = $('.done'); if (d) d.remove(); }
    }
  });
  document.addEventListener('change', function (e) {
    var el = e.target, a = el.getAttribute && el.getAttribute('data-act'), k = el.getAttribute && el.getAttribute('data-sz');
    if (a === 'file') { addFiles(el.files); el.value = ''; }
    else if (a === 'strip') { ST.on = el.checked; saveStrip(); S.out = null; render(); var tick = $('[data-act="strip"]'); if (tick) tick.focus({ preventScroll: true }); }
    else if (el.getAttribute && el.getAttribute('data-st')) paintStrip(true);
    else if (a === 'chk') { S.opts[el.getAttribute('data-k')] = el.checked; saveOpts(); S.out = null; render(); var c = el.getAttribute('data-k') === 'blouse' && $('#chart'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest' }); }
    else if (k && SZ && SZ.rows[+el.getAttribute('data-i')]) {
      var i = +el.getAttribute('data-i');
      SZ.rows[i][k] = el.value; SZ.shown = true;
      if (k === 'size') relabel(i);
      sizesInfo();
    }
    // ready-made groups: they replace the rows (nothing changes until Use or Save)
    else if (el.hasAttribute && el.hasAttribute('data-sz-preset') && SZ) {
      var p = PRESETS.filter(function (x) { return x[0] === el.value; })[0];
      if (p) { SZ.rows = rowsOf(p[2]()); SZ.preset = p[0]; SZ.shown = false; paintSizes('[data-sz-preset]'); }
    }
  });
  // files dropped anywhere on the page are added (and never open in the browser instead)
  ['dragenter', 'dragover'].forEach(function (ev) { document.addEventListener(ev, function (e) { e.preventDefault(); var d = $('#drop'); if (d) d.classList.add('over'); }); });
  document.addEventListener('dragleave', function (e) { if (!e.relatedTarget) { var d = $('#drop'); if (d) d.classList.remove('over'); } });
  document.addEventListener('drop', function (e) { e.preventDefault(); var d = $('#drop'); if (d) d.classList.remove('over'); addFiles(e.dataTransfer && e.dataTransfer.files); });

  /* ---------------- inside PakkaBill: follow its colours and fonts ---------------- */
  (function () {
    var pd = null; try { pd = window.parent && window.parent !== window ? window.parent.document : null; } catch (e) { pd = null; }
    if (!pd) return;
    var sync = function () { var th = pd.documentElement.getAttribute('data-theme'); if (th === 'light' || th === 'dark') document.documentElement.setAttribute('data-theme', th); else document.documentElement.removeAttribute('data-theme'); };
    sync(); try { new MutationObserver(sync).observe(pd.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); } catch (e) { /* ignore */ }
    try {
      var css = '';
      for (var i = 0; i < pd.styleSheets.length; i++) { var rs; try { rs = pd.styleSheets[i].cssRules; } catch (e) { continue; } for (var j = 0; j < rs.length; j++) if (rs[j].type === 5 && /PB Hind/.test(rs[j].cssText)) css += rs[j].cssText + '\n'; }
      if (css) { var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); document.documentElement.classList.add('pbfonts'); }
    } catch (e) { /* ignore */ }
  })();
  if (!document.documentElement.classList.contains('embed')) { try { var th = localStorage.getItem('pb-theme'); if (th === 'light' || th === 'dark') document.documentElement.setAttribute('data-theme', th); } catch (e) { /* ignore */ } }

  render();
}
