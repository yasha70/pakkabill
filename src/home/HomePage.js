// PakkaBill's website home page (about PakkaBill, pricing, questions), shown at / to everyone.
// Texts are in English and Hindi side by side; home.css shows one of them. HomeBehaviour fills in the
// prices and business details and runs the buttons.
import HomeBehaviour from './HomeBehaviour';
import { Calculator } from './Calculator';
import { Compare, Steps } from './Compare';
import { Day } from './Day';
import { Hero } from './Hero';
import { Statement } from './Statement';

export default function HomePage() {
  return (
    <>
      <div id="pb-home" lang="en-IN">
        <a className="ph-announce" href="#/pnl">
          <span className="ph-announce__tag">New</span>
          <span data-l="en">Now for Amazon, Flipkart, Shopify and more: profit, labels, GSTR-1 and product photos</span>
          <span data-l="hi">अब Amazon, Flipkart, Shopify और बाकी के लिए भी: मुनाफ़ा, लेबल, GSTR-1 और प्रोडक्ट फ़ोटो</span>
          <span aria-hidden="true">→</span>
        </a>
        <header className="ph-top">
          <div className="ph-wrap">
            <a className="ph-brand" href="#/home" aria-label="PakkaBill home">
              <img src="icon-192.png" alt="" width="34" height="34" />
              <b>PakkaBill</b>
            </a>
            <nav className="ph-nav" aria-label="On this page">
              <a href="#ph-tools" data-go="ph-tools">
                <span data-l="en">Tools</span>
                <span data-l="hi">टूल्स</span>
              </a>
              <a href="#ph-calc" data-go="ph-calc">
                <span data-l="en">Calculator</span>
                <span data-l="hi">कैलकुलेटर</span>
              </a>
              <a href="#ph-how" data-go="ph-how">
                <span data-l="en">How it works</span>
                <span data-l="hi">कैसे चलता है</span>
              </a>
              <a href="#ph-price" data-go="ph-price">
                <span data-l="en">Pricing</span>
                <span data-l="hi">कीमत</span>
              </a>
              <a href="#ph-faq" data-go="ph-faq">
                <span data-l="en">Questions</span>
                <span data-l="hi">सवाल</span>
              </a>
            </nav>
            <div className="ph-lang" role="group" aria-label="Language">
              <button type="button" data-lang="en" aria-pressed="true">
                EN
              </button>
              <button type="button" data-lang="hi" aria-pressed="false" lang="hi">
                हिंदी
              </button>
            </div>
            <button type="button" className="ph-btn ph-btn--ghost ph-btn--sm" data-auth="login">
              <span data-l="en">Log in</span>
              <span data-l="hi">लॉग इन</span>
            </button>
            <button type="button" className="ph-btn ph-btn--sm ph-signup" data-auth="signup">
              <span data-l="en">Sign up free</span>
              <span data-l="hi">फ़्री साइन अप</span>
            </button>
            <a className="ph-btn ph-btn--sm" href="#/dashboard" data-if="in">
              <span data-l="en">Open app</span>
              <span data-l="hi">ऐप खोलें</span>
            </a>
          </div>
        </header>
        <main>
          <Hero />
          <section className="ph-strip" aria-label="Works with">
            <div className="ph-wrap">
              <p className="ph-strip__h">
                <span data-l="en">Reads reports from</span>
                <span data-l="hi">इनकी रिपोर्ट पढ़ता है</span>
              </p>
              <ul className="ph-marks">
                <li>Meesho</li>
                <li>Amazon</li>
                <li>Flipkart</li>
                <li>Shopify</li>
                <li>
                  <span data-l="en">GST portal</span>
                  <span data-l="hi">GST पोर्टल</span>
                </li>
                <li>
                  <span data-l="en">+ any platform</span>
                  <span data-l="hi">+ कोई भी प्लेटफ़ॉर्म</span>
                </li>
              </ul>
              <p className="ph-strip__also">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
                  <path d="M11 18.5h2" />
                </svg>
                <span data-l="en">Phone, laptop and the Android app</span>
                <span data-l="hi">फ़ोन, लैपटॉप और Android ऐप</span>
              </p>
            </div>
          </section>
          <Statement />
          <Calculator />
          <Day />
          <section className="ph-sec ph-sec--tint" id="ph-tools" aria-labelledby="ph-tools-h">
            <div className="ph-wrap">
              <div className="ph-head ph-head--split ph-rv">
                <div>
                  <h2 id="ph-tools-h">
                    <span data-l="en">Every tool an online seller needs, in one app</span>
                    <span data-l="hi">ऑनलाइन सेलर के सारे टूल, एक ही ऐप में</span>
                  </h2>
                </div>
                <div>
                  <p className="ph-sub">
                    <span data-l="en">One free account opens them all.</span>
                    <span data-l="hi">एक फ़्री अकाउंट से सब खुलते हैं।</span>
                  </p>
                  <ul className="ph-facts">
                    <li>
                      <b>9</b>
                      <span data-l="en">tools</span>
                      <span data-l="hi">टूल</span>
                    </li>
                    <li>
                      <b>20</b>
                      <span data-l="en">bill designs</span>
                      <span data-l="hi">बिल डिज़ाइन</span>
                    </li>
                    <li>
                      <b>₹0</b>
                      <span data-l="en">to start</span>
                      <span data-l="hi">में शुरुआत</span>
                    </li>
                    <li>
                      <b>2</b>
                      <span data-l="en">languages</span>
                      <span data-l="hi">भाषाएँ</span>
                    </li>
                  </ul>
                </div>
              </div>
              <div className="ph-bento">
                <a className="ph-tile ph-tile--wide ph-rv" href="#/pnl">
                  <div className="ph-tile__txt">
                    <span className="ph-ico">
                      <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M6 3h12M6 8h12M6 13h3c6.7 0 6.7-10 0-10M6 13l8.5 8" />
                      </svg>
                    </span>
                    <h3>
                      <span data-l="en">Profit &amp; Loss</span>
                      <span data-l="hi">प्रॉफ़िट और लॉस</span>
                      <span className="ph-tag">
                        <span data-l="en">Start here</span>
                        <span data-l="hi">यहाँ से शुरू करें</span>
                      </span>
                    </h3>
                    <p data-l="en">
                      Upload the payment reports from Meesho, Amazon, Flipkart, Shopify or any other platform and see
                      your real profit by month, product, category and platform, with RTO, returns and claims shown
                      apart. PDF and Excel for your CA.
                    </p>
                    <p data-l="hi">
                      Meesho, Amazon, Flipkart, Shopify या किसी भी प्लेटफ़ॉर्म की पेमेंट रिपोर्ट डालें और महीने, प्रोडक्ट, कैटेगरी और
                      प्लेटफ़ॉर्म के हिसाब से असली मुनाफ़ा देखें। RTO, रिटर्न और क्लेम अलग दिखते हैं। CA के लिए PDF और Excel।
                    </p>
                    <span className="ph-go">
                      <span data-l="en">Check my profit</span>
                      <span data-l="hi">मुनाफ़ा देखें</span> <span aria-hidden="true">→</span>
                    </span>
                  </div>
                  <div className="ph-tile__art ph-ins" aria-hidden="true">
                    <div className="ph-ins__top">
                      <small>
                        <span data-l="en">Real profit</span>
                        <span data-l="hi">असली मुनाफ़ा</span>
                      </small>
                      <b>₹18,061</b>
                      <em>
                        <span data-l="en">Sample</span>
                        <span data-l="hi">सैंपल</span>
                      </em>
                    </div>
                    <ul>
                      <li>
                        <i className="ph-i ph-i--star">★</i>
                        <span>
                          <span data-l="en">
                            Best SKU: <b>BPYG05</b>, ₹6,472 profit
                          </span>
                          <span data-l="hi">
                            सबसे अच्छा SKU: <b>BPYG05</b>, ₹6,472 मुनाफ़ा
                          </span>
                        </span>
                      </li>
                      <li>
                        <i className="ph-i ph-i--back">↩</i>
                        <span>
                          <span data-l="en">26 of every 100 parcels came back</span>
                          <span data-l="hi">हर 100 में से 26 पार्सल वापस आए</span>
                        </span>
                      </li>
                      <li>
                        <i className="ph-i ph-i--ok">✓</i>
                        <span>
                          <span data-l="en">Profit ties to the money each platform paid</span>
                          <span data-l="hi">मुनाफ़ा हर प्लेटफ़ॉर्म के भेजे पैसे से मिलता है</span>
                        </span>
                      </li>
                    </ul>
                  </div>
                </a>
                <a className="ph-tile ph-tile--wide ph-rv" href="#/labels">
                  <div className="ph-tile__txt">
                    <span className="ph-ico">
                      <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" />
                        <circle cx="7.5" cy="7.5" r="1.5" />
                      </svg>
                    </span>
                    <h3>
                      <span data-l="en">Labels &amp; packing chart</span>
                      <span data-l="hi">लेबल और पैकिंग चार्ट, धन्यवाद संदेश और स्टोर QR के साथ</span>
                      <span className="ph-tag ph-tag--free">
                        <span data-l="en">Free</span>
                        <span data-l="hi">फ़्री</span>
                      </span>
                    </h3>
                    <p data-l="en">
                      Put Meesho, Flipkart, Amazon and courier labels in SKU and size order, make a packing chart and
                      print everything as one PDF. Add Meesho's manifest to check every label is there.
                    </p>
                    <p data-l="hi">
                      Meesho, Flipkart, Amazon और कूरियर के लेबल SKU और साइज़ के क्रम में लगाएँ, पैकिंग चार्ट बनाएँ और सब एक PDF में
                      प्रिंट करें। Meesho का मैनिफ़ेस्ट डालें तो हर लेबल की जाँच भी।
                    </p>
                    <span className="ph-go">
                      <span data-l="en">Sort my labels</span>
                      <span data-l="hi">लेबल छाँटें</span> <span aria-hidden="true">→</span>
                    </span>
                  </div>
                  <div className="ph-tile__art" aria-hidden="true">
                    <table className="ph-pack">
                      <thead>
                        <tr>
                          <th>SKU</th>
                          <th>L</th>
                          <th>XL</th>
                          <th>XXL</th>
                          <th>
                            <span data-l="en">Total</span>
                            <span data-l="hi">कुल</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>BG32</td>
                          <td>3</td>
                          <td>1</td>
                          <td>1</td>
                          <td>5</td>
                        </tr>
                        <tr>
                          <td>BG34</td>
                          <td>1</td>
                          <td>3</td>
                          <td>1</td>
                          <td>5</td>
                        </tr>
                        <tr>
                          <td>BPYG05</td>
                          <td>1</td>
                          <td>2</td>
                          <td>2</td>
                          <td>5</td>
                        </tr>
                        <tr>
                          <td>MN08</td>
                          <td>1</td>
                          <td>1</td>
                          <td>2</td>
                          <td>4</td>
                        </tr>
                        <tr>
                          <td>TP11</td>
                          <td>2</td>
                          <td>1</td>
                          <td>1</td>
                          <td>4</td>
                        </tr>
                      </tbody>
                      <tfoot>
                        <tr>
                          <td>
                            <span data-l="en">Total</span>
                            <span data-l="hi">कुल</span>
                          </td>
                          <td>8</td>
                          <td>8</td>
                          <td>7</td>
                          <td>23</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </a>
                <a className="ph-tile ph-rv" href="#/lowship">
                  <div className="ph-tile__txt">
                    <span className="ph-ico ph-ico--s">
                      <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect x="3" y="3" width="18" height="18" rx="3" />
                        <circle cx="9" cy="9" r="2" />
                        <path d="m21 15-4.5-4.5L8 19" />
                      </svg>
                    </span>
                    <h3>
                      <span data-l="en">Product photos</span>
                      <span data-l="hi">प्रोडक्ट फ़ोटो</span>
                    </h3>
                    <p data-l="en">
                      One photo made to fit Amazon, Flipkart, Myntra, AJIO, Nykaa and your website: size, shape, white
                      background. On Meesho, find the version with the lowest shipping.
                    </p>
                    <p data-l="hi">
                      एक फ़ोटो से Amazon, Flipkart, Myntra, AJIO, Nykaa और आपकी वेबसाइट के लिए सही फ़ोटो: साइज़, आकार, सफ़ेद
                      बैकग्राउंड। Meesho पर सबसे कम शिपिंग वाला वर्ज़न ढूँढें।
                    </p>
                  </div>
                  <div className="ph-tile__art ph-ship" aria-hidden="true">
                    <span className="ph-ship__p">
                      <svg viewBox="0 0 40 48">
                        <path d="M14 4h12l8 6-4 7-3-2v29H13V15l-3 2-4-7z" />
                      </svg>
                      <small>
                        <span data-l="en">Original</span>
                        <span data-l="hi">असली</span>
                      </small>
                    </span>
                    <span className="ph-ship__p ph-ship__p--frame">
                      <svg viewBox="0 0 40 48">
                        <path d="M14 4h12l8 6-4 7-3-2v29H13V15l-3 2-4-7z" />
                      </svg>
                      <small>
                        <span data-l="en">Framed</span>
                        <span data-l="hi">फ़्रेम</span>
                      </small>
                    </span>
                    <span className="ph-ship__p ph-ship__p--best">
                      <svg viewBox="0 0 40 48">
                        <path d="M14 4h12l8 6-4 7-3-2v29H13V15l-3 2-4-7z" />
                      </svg>
                      <small>
                        <span data-l="en">Sticker</span>
                        <span data-l="hi">स्टिकर</span>
                      </small>
                      <em>
                        <span data-l="en">Lowest</span>
                        <span data-l="hi">सबसे कम</span>
                      </em>
                    </span>
                  </div>
                </a>
                <a className="ph-tile ph-rv" href="#/autolist">
                  <div className="ph-tile__txt">
                    <span className="ph-ico ph-ico--v">
                      <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect x="3" y="3" width="13" height="18" rx="2" />
                        <path d="M7 8h5M7 12h5M7 16h3" />
                        <path d="m20 3-2.5 4.5h3L18 12" />
                      </svg>
                    </span>
                    <h3>
                      <span data-l="en">Auto listing</span>
                      <span data-l="hi">ऑटो लिस्टिंग</span>
                    </h3>
                    <p data-l="en">
                      Fill Meesho's catalogue form in one click from a template you save once: details, sizes, prices,
                      stock and photos.
                    </p>
                    <p data-l="hi">
                      एक बार सेव किए टेम्पलेट से Meesho का कैटलॉग फ़ॉर्म एक क्लिक में भरें: डिटेल, साइज़, कीमत, स्टॉक और फ़ोटो।
                    </p>
                  </div>
                  <div className="ph-tile__art ph-form" aria-hidden="true">
                    <span>
                      <small>
                        <span data-l="en">Product name</span>
                        <span data-l="hi">प्रोडक्ट का नाम</span>
                      </small>
                      Knitted stretch blouse<i>✓</i>
                    </span>
                    <span>
                      <small>
                        <span data-l="en">Colour</span>
                        <span data-l="hi">रंग</span>
                      </small>
                      Maroon<i>✓</i>
                    </span>
                    <span>
                      <small>
                        <span data-l="en">Sizes</span>
                        <span data-l="hi">साइज़</span>
                      </small>
                      L · XL · XXL<i>✓</i>
                    </span>
                  </div>
                </a>
                <a className="ph-tile ph-rv" href="#/new">
                  <div className="ph-tile__txt">
                    <span className="ph-ico ph-ico--p">
                      <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M5 3h14v18l-2.3-1.5-2.4 1.5-2.3-1.5-2.4 1.5-2.3-1.5L5 21z" />
                        <path d="M9 8h6M9 12h6M9 16h3" />
                      </svg>
                    </span>
                    <h3>
                      <span data-l="en">GST bills</span>
                      <span data-l="hi">GST बिल</span>
                    </h3>
                    <p data-l="en">
                      Tax invoices and estimates with CGST, SGST and IGST worked out. Share on WhatsApp or print. Works
                      without internet.
                    </p>
                    <p data-l="hi">
                      CGST, SGST और IGST के हिसाब के साथ टैक्स इनवॉइस और एस्टिमेट। WhatsApp पर भेजें या प्रिंट करें। बिना इंटरनेट भी
                      चलता है।
                    </p>
                  </div>
                  <div className="ph-tile__art ph-minis" aria-hidden="true">
                    <img
                      src="img/home-design-utsav.webp"
                      width="520"
                      height="736"
                      loading="lazy"
                      decoding="async"
                      alt=""
                    />
                    <img
                      src="img/home-design-zari.webp"
                      width="520"
                      height="736"
                      loading="lazy"
                      decoding="async"
                      alt=""
                    />
                  </div>
                </a>
                <a className="ph-tile ph-rv" href="#/gstr1">
                  <div className="ph-tile__txt">
                    <span className="ph-ico ph-ico--t">
                      <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <path d="M14 2v6h6M10 13l-2 2 2 2M14 13l2 2-2 2" />
                      </svg>
                    </span>
                    <h3>GSTR-1 JSON</h3>
                    <p data-l="en">
                      Make your GSTR-1 file from Meesho, Amazon, Flipkart, Myntra, Shopify or any other platform's
                      reports, checked and ready to upload on the GST portal.
                    </p>
                    <p data-l="hi">
                      Meesho, Amazon, Flipkart, Myntra, Shopify या किसी भी प्लेटफ़ॉर्म की रिपोर्ट से GSTR-1 फ़ाइल बनाएँ, जाँची हुई
                      और GST पोर्टल पर अपलोड के लिए तैयार।
                    </p>
                  </div>
                  <div className="ph-tile__art ph-json" aria-hidden="true">
                    <span>
                      <i>✓</i>
                      <span data-l="en">Table 7 · B2C sales</span>
                      <span data-l="hi">टेबल 7 · B2C बिक्री</span>
                    </span>
                    <span>
                      <i>✓</i>
                      <span data-l="en">Table 12 · HSN</span>
                      <span data-l="hi">टेबल 12 · HSN</span>
                    </span>
                    <span>
                      <i>✓</i>
                      <span data-l="en">Table 14 · E-commerce</span>
                      <span data-l="hi">टेबल 14 · ई-कॉमर्स</span>
                    </span>
                  </div>
                </a>
              </div>
            </div>
          </section>
          <Compare />
          <section className="ph-sec ph-bills" id="ph-bills" aria-labelledby="ph-bills-h">
            <div className="ph-wrap ph-bills__grid">
              <div className="ph-bills__copy ph-rv">
                <h2 id="ph-bills-h">
                  <span data-l="en">
                    20 bill designs. <em>Your shop, your look.</em>
                  </span>
                  <span data-l="hi">
                    20 बिल डिज़ाइन। <em>आपकी दुकान, आपका अंदाज़।</em>
                  </span>
                </h2>
                <p className="ph-sub">
                  <span data-l="en">
                    Proper GST tax invoices that look like your brand, from a plain bill book to festive Utsav and Zari.
                  </span>
                  <span data-l="hi">
                    आपके ब्रांड जैसे दिखने वाले पक्के GST टैक्स इनवॉइस, सादी बिल बुक से लेकर त्योहार वाले उत्सव और ज़री तक।
                  </span>
                </p>
                <ul className="ph-checks">
                  <li>
                    <span data-l="en">CGST and SGST, or IGST, by place of supply</span>
                    <span data-l="hi">सप्लाई की जगह के हिसाब से CGST और SGST, या IGST</span>
                  </li>
                  <li>
                    <span data-l="en">UPI QR code on the bill</span>
                    <span data-l="hi">बिल पर UPI QR कोड</span>
                  </li>
                  <li>
                    <span data-l="en">Original, Duplicate and Triplicate copies</span>
                    <span data-l="hi">Original, Duplicate और Triplicate कॉपी</span>
                  </li>
                  <li>
                    <span data-l="en">Send on WhatsApp, print or save as PDF</span>
                    <span data-l="hi">WhatsApp पर भेजें, प्रिंट करें या PDF सेव करें</span>
                  </li>
                </ul>
                <div className="ph-designs">
                  <p>
                    <b>11</b> <span data-l="en">free designs</span>
                    <span data-l="hi">फ़्री डिज़ाइन</span>
                  </p>
                  <ul>
                    <li>Carbon</li>
                    <li>Modern</li>
                    <li>Classic</li>
                    <li>Ledger</li>
                    <li>Plain</li>
                    <li>Trader</li>
                    <li>Compact</li>
                    <li>Bill book</li>
                    <li>Minimal</li>
                    <li>Corporate</li>
                    <li>Bold</li>
                  </ul>
                  <p>
                    <b>9</b> <span data-l="en">Pro designs</span>
                    <span data-l="hi">Pro डिज़ाइन</span>
                  </p>
                  <ul className="ph-designs--pro">
                    <li>Royal</li>
                    <li>Elegant</li>
                    <li>Boutique</li>
                    <li>Studio</li>
                    <li>Utsav</li>
                    <li>Prism</li>
                    <li>Sapphire</li>
                    <li>Rangoli</li>
                    <li>Zari</li>
                  </ul>
                </div>
                <a className="ph-btn ph-btn--lg" href="#/new">
                  <span data-l="en">Make a bill</span>
                  <span data-l="hi">बिल बनाएँ</span>
                  <span className="ph-arr" aria-hidden="true">
                    →
                  </span>
                </a>
              </div>
              <div className="ph-fan ph-rv">
                <figure className="ph-fan__b f1">
                  <img
                    src="img/home-design-billbook.webp"
                    width="520"
                    height="736"
                    loading="lazy"
                    decoding="async"
                    alt="Sample GST invoice in the Bill book design"
                  />
                </figure>
                <figure className="ph-fan__b f2">
                  <img
                    src="img/home-design-sapphire.webp"
                    width="520"
                    height="736"
                    loading="lazy"
                    decoding="async"
                    alt="Sample GST invoice in the Sapphire design"
                  />
                </figure>
                <figure className="ph-fan__b f3">
                  <img
                    src="img/home-design-utsav.webp"
                    width="520"
                    height="736"
                    loading="lazy"
                    decoding="async"
                    alt="Sample GST invoice in the Utsav design"
                  />
                </figure>
                <figure className="ph-fan__b f4">
                  <img
                    src="img/home-design-zari.webp"
                    width="520"
                    height="736"
                    loading="lazy"
                    decoding="async"
                    alt="Sample GST invoice in the Zari design"
                  />
                </figure>
                <p className="ph-fan__cap">
                  <span data-l="en">Sample bills in Bill book, Sapphire, Utsav and Zari</span>
                  <span data-l="hi">बिल बुक, सफ़ायर, उत्सव और ज़री में सैंपल बिल</span>
                </p>
              </div>
            </div>
          </section>
          <Steps />
          <section className="ph-sec" id="ph-trust" aria-labelledby="ph-trust-h">
            <div className="ph-wrap ph-trust">
              <div className="ph-lock ph-rv" aria-hidden="true">
                <span className="ph-lock__r r1" />
                <span className="ph-lock__r r2" />
                <span className="ph-lock__r r3" />
                <span className="ph-lock__c">
                  <svg
                    width="54"
                    height="54"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="5" y="11" width="14" height="10" rx="2.5" />
                    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                    <path d="M12 15v2" />
                  </svg>
                </span>
                <span className="ph-lock__f f1">Payments.xlsx</span>
                <span className="ph-lock__f f2">Orders.csv</span>
                <span className="ph-lock__f f3">Labels.pdf</span>
              </div>
              <div className="ph-rv">
                <h2 id="ph-trust-h">
                  <span data-l="en">
                    Your reports <em>stay on your phone.</em>
                  </span>
                  <span data-l="hi">
                    आपकी रिपोर्ट <em>आपके फ़ोन पर ही रहती हैं।</em>
                  </span>
                </h2>
                <p className="ph-sub">
                  <span data-l="en">
                    PakkaBill reads your files in your own browser. Nothing is uploaded to us to work out your profit.
                  </span>
                  <span data-l="hi">
                    PakkaBill आपकी फ़ाइलें आपके अपने ब्राउज़र में ही पढ़ता है। मुनाफ़ा निकालने के लिए हमें कुछ भी अपलोड नहीं होता।
                  </span>
                </p>
                <ul className="ph-safe">
                  <li>
                    <span className="ph-ico">
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect x="3" y="4" width="18" height="12" rx="2" />
                        <path d="M8 20h8M12 16v4" />
                      </svg>
                    </span>
                    <div>
                      <b>
                        <span data-l="en">Read on your device</span>
                        <span data-l="hi">आपके डिवाइस पर ही</span>
                      </b>
                      <span data-l="en">Payment, order and label files open in your browser, not on our servers.</span>
                      <span data-l="hi">पेमेंट, ऑर्डर और लेबल फ़ाइलें आपके ब्राउज़र में खुलती हैं, हमारे सर्वर पर नहीं।</span>
                    </div>
                  </li>
                  <li>
                    <span className="ph-ico">
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="12" r="9" />
                        <path d="m5.6 5.6 12.8 12.8" />
                      </svg>
                    </span>
                    <div>
                      <b>
                        <span data-l="en">No ads. Never sold.</span>
                        <span data-l="hi">कोई ऐड नहीं। डेटा कभी नहीं बिकता।</span>
                      </b>
                      <span data-l="en">We never sell your data, show no ads and use no outside tracking.</span>
                      <span data-l="hi">हम आपका डेटा कभी नहीं बेचते, कोई ऐड नहीं दिखाते और बाहरी ट्रैकिंग नहीं करते।</span>
                    </div>
                  </li>
                  <li>
                    <span className="ph-ico">
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M7 18a5 5 0 1 1 .9-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z" />
                      </svg>
                    </span>
                    <div>
                      <b>
                        <span data-l="en">Backup only if you want it</span>
                        <span data-l="hi">बैकअप सिर्फ़ आपकी मर्ज़ी से</span>
                      </b>
                      <span data-l="en">Bills stay on your device unless you turn on cloud backup.</span>
                      <span data-l="hi">बिल आपके डिवाइस पर रहते हैं, जब तक आप क्लाउड बैकअप चालू न करें।</span>
                    </div>
                  </li>
                  <li>
                    <span className="ph-ico">
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                      </svg>
                    </span>
                    <div>
                      <b>
                        <span data-l="en">Delete any time</span>
                        <span data-l="hi">जब चाहें हटाएँ</span>
                      </b>
                      <span data-l="en">Delete your account and its data yourself, whenever you like.</span>
                      <span data-l="hi">अपना अकाउंट और उसका डेटा जब चाहें ख़ुद हटाएँ।</span>{' '}
                      <a href="/delete-account">
                        <span data-l="en">How</span>
                        <span data-l="hi">कैसे</span>
                      </a>
                    </div>
                  </li>
                </ul>
                <div className="ph-maker">
                  <p className="ph-maker__h">
                    <span data-l="en">Who makes PakkaBill</span>
                    <span data-l="hi">PakkaBill कौन बनाता है</span>
                  </p>
                  <address className="ph-foot__biz">
                    <b data-biz="name">PakkaBill</b>
                    <span data-biz="address" hidden />
                    <a data-biz="email" href="/contact" hidden />
                    <a data-biz="phone" href="/contact" hidden />
                  </address>
                  <p className="ph-maker__links">
                    <span data-l="en">Made in India for small sellers.</span>
                    <span data-l="hi">छोटे सेलर्स के लिए, भारत में बना।</span>{' '}
                    <a href="/about">
                      <span data-l="en">About us</span>
                      <span data-l="hi">हमारे बारे में</span>
                    </a>{' '}
                    ·{' '}
                    <a href="/contact">
                      <span data-l="en">Contact</span>
                      <span data-l="hi">संपर्क</span>
                    </a>
                  </p>
                </div>
              </div>
            </div>
          </section>
          <section className="ph-sec ph-sec--tint" id="ph-price" aria-labelledby="ph-price-h">
            <div className="ph-wrap">
              <div className="ph-head ph-head--c ph-rv">
                <h2 id="ph-price-h">
                  <span data-l="en">Free to start. Pro when you grow.</span>
                  <span data-l="hi">शुरुआत फ़्री। बढ़ें तो Pro।</span>
                </h2>
                <p className="ph-sub" data-if="paid">
                  <span data-l="en">No auto-debit: you pay only when you choose to.</span>
                  <span data-l="hi">कोई ऑटो-डेबिट नहीं: आप जब चाहें तभी पेमेंट करें।</span>
                </p>
              </div>
              <div className="ph-cycle" role="group" aria-label="Pay monthly or yearly" data-if="paid">
                <button type="button" data-cycle="monthly" aria-pressed="true">
                  <span data-l="en">Monthly</span>
                  <span data-l="hi">हर महीने</span>
                </button>
                <button type="button" data-cycle="yearly" aria-pressed="false">
                  <span data-l="en">Yearly</span>
                  <span data-l="hi">हर साल</span>
                  <i data-save="" hidden>
                    <span data-l="en">
                      Save ₹<span data-v="save">…</span>
                    </span>
                    <span data-l="hi">
                      ₹<span data-v="save">…</span> बचाएँ
                    </span>
                  </i>
                </button>
              </div>
              <div className="ph-plans">
                <div className="ph-plan ph-rv">
                  <h3>
                    <span data-l="en">Free</span>
                    <span data-l="hi">फ़्री</span>
                  </h3>
                  <div className="ph-price">
                    <b>₹0</b>
                    <span>
                      <span data-l="en">for good</span>
                      <span data-l="hi">हमेशा</span>
                    </span>
                  </div>
                  <p className="ph-or" data-if="paid">
                    <span data-l="en">For small sellers and trying things out.</span>
                    <span data-l="hi">छोटे सेलर और आज़माने के लिए।</span>
                  </p>
                  <ul className="ph-list">
                    <li>
                      <span data-l="en">P&amp;L for every platform: your real profit summary</span>
                      <span data-l="hi">हर प्लेटफ़ॉर्म का P&amp;L: असली मुनाफ़े का सारांश</span>
                    </li>
                    <li>
                      <span data-l="en">Labels and packing chart, with thank-you message and store QR</span>
                      <span data-l="hi">लेबल और पैकिंग चार्ट</span>
                    </li>
                    <li>
                      <span data-l="en">Product photos and low shipping image</span>
                      <span data-l="hi">प्रोडक्ट फ़ोटो और कम शिपिंग वाली फ़ोटो</span>
                    </li>
                    <li data-if="paid">
                      <span data-l="en">
                        <span data-v="free">15</span> GST bills a month, 11 designs, print
                      </span>
                      <span data-l="hi">
                        हर महीने <span data-v="free">15</span> GST बिल, 11 डिज़ाइन, प्रिंट
                      </span>
                    </li>
                    <li data-if="paid">
                      <span data-l="en">Auto listing: 1 template, 5 products at a time</span>
                      <span data-l="hi">ऑटो लिस्टिंग: 1 टेम्पलेट, एक बार में 5 प्रोडक्ट</span>
                    </li>
                    <li>
                      <span data-l="en">GST summary, parties, items and estimates</span>
                      <span data-l="hi">GST सारांश, पार्टी, आइटम और एस्टिमेट</span>
                    </li>
                  </ul>
                  <a className="ph-btn ph-btn--ghost" href="#/pnl">
                    <span data-l="en">Start free</span>
                    <span data-l="hi">फ़्री शुरू करें</span>
                  </a>
                </div>
                <div className="ph-plan ph-plan--pro ph-rv" data-if="paid">
                  <span className="ph-ribbon" data-if="trial">
                    <span data-l="en">
                      <span data-v="trial">7</span> days free
                    </span>
                    <span data-l="hi">
                      <span data-v="trial">7</span> दिन फ़्री
                    </span>
                  </span>
                  <h3>Pro</h3>
                  <div className="ph-price" data-on="monthly">
                    <b>
                      ₹<span data-v="monthly">…</span>
                    </b>
                    <span>
                      <span data-l="en">a month</span>
                      <span data-l="hi">महीना</span>
                    </span>
                  </div>
                  <p className="ph-or" data-on="monthly">
                    <span data-l="en">30 days of Pro. Renew only if you want to.</span>
                    <span data-l="hi">30 दिन का Pro। मन हो तभी रिन्यू करें।</span>
                  </p>
                  <div className="ph-price" data-on="yearly">
                    <b>
                      ₹<span data-v="yearly">…</span>
                    </b>
                    <span>
                      <span data-l="en">a year</span>
                      <span data-l="hi">साल</span>
                    </span>
                  </div>
                  <p className="ph-or" data-on="yearly">
                    <span data-l="en">
                      365 days of Pro. Works out to ₹<span data-v="ym">…</span> a month.
                    </span>
                    <span data-l="hi">
                      365 दिन का Pro। यानी ₹<span data-v="ym">…</span> महीना।
                    </span>
                  </p>
                  <p className="ph-plus">
                    <span data-l="en">Everything in Free, plus:</span>
                    <span data-l="hi">फ़्री वाला सब कुछ, और साथ में:</span>
                  </p>
                  <ul className="ph-list">
                    <li>
                      <span data-l="en">Full P&amp;L report, reconcile, PDF and Excel</span>
                      <span data-l="hi">पूरी P&amp;L रिपोर्ट, मिलान, PDF और Excel</span>
                    </li>
                    <li>
                      <span data-l="en">Ads profit by product</span>
                      <span data-l="hi">प्रोडक्ट के हिसाब से विज्ञापन का मुनाफ़ा</span>
                    </li>
                    <li>
                      <span data-l="en">Unlimited bills, all 20 designs, your logo and signature</span>
                      <span data-l="hi">अनलिमिटेड बिल, सभी 20 डिज़ाइन, आपका लोगो और साइन</span>
                    </li>
                    <li>
                      <span data-l="en">PDF download, share and WhatsApp</span>
                      <span data-l="hi">PDF डाउनलोड, शेयर और WhatsApp</span>
                    </li>
                    <li>
                      <span data-l="en">Up to 10 shops (GSTINs) and cloud backup</span>
                      <span data-l="hi">10 दुकानें (GSTIN) तक और क्लाउड बैकअप</span>
                    </li>
                    <li>
                      <span data-l="en">GSTR-1 JSON from Meesho, Amazon, Flipkart and any other platform</span>
                      <span data-l="hi">Meesho, Amazon, Flipkart और किसी भी प्लेटफ़ॉर्म से GSTR-1 JSON</span>
                    </li>
                    <li>
                      <span data-l="en">Auto listing: unlimited templates and products</span>
                      <span data-l="hi">ऑटो लिस्टिंग: अनलिमिटेड टेम्पलेट और प्रोडक्ट</span>
                    </li>
                  </ul>
                  <button type="button" className="ph-btn" data-pro="">
                    <span data-if="trial">
                      <span data-l="en">
                        Try Pro free for <span data-v="trial">7</span> days
                      </span>
                      <span data-l="hi">
                        <span data-v="trial">7</span> दिन Pro फ़्री आज़माएँ
                      </span>
                    </span>
                    <span data-if="notrial">
                      <span data-l="en">Get Pro</span>
                      <span data-l="hi">Pro लें</span>
                    </span>
                  </button>
                  <p className="ph-pay" data-razorpay="" hidden>
                    <span data-l="en">Pay by UPI, card or net banking, secured by Razorpay</span>
                    <span data-l="hi">UPI, कार्ड या नेट बैंकिंग से पेमेंट, Razorpay से सुरक्षित</span>
                  </p>
                </div>
              </div>
              <p className="ph-free-all" data-if="allfree">
                <span data-l="en">Right now everything in PakkaBill is free.</span>
                <span data-l="hi">अभी PakkaBill में सब कुछ फ़्री है।</span>
              </p>
            </div>
          </section>
          <section className="ph-sec" id="ph-faq" aria-labelledby="ph-faq-h">
            <div className="ph-wrap ph-faqs">
              <div className="ph-faqs__side ph-rv">
                <h2 id="ph-faq-h">
                  <span data-l="en">Good to know</span>
                  <span data-l="hi">जानने लायक बातें</span>
                </h2>
                <p className="ph-sub">
                  <span data-l="en">Still have a question? Our assistant answers in English and Hindi.</span>
                  <span data-l="hi">और कोई सवाल? हमारा असिस्टेंट हिंदी और English में जवाब देता है।</span>
                </p>
                <p className="ph-faqs__help">
                  <a className="ph-btn ph-btn--ghost" href="#/support">
                    <span data-l="en">Ask our assistant</span>
                    <span data-l="hi">असिस्टेंट से पूछें</span>
                  </a>
                  <a className="ph-link" href="/contact">
                    <span data-l="en">Contact us</span>
                    <span data-l="hi">संपर्क करें</span>
                  </a>
                </p>
              </div>
              <div className="ph-faq">
                <details>
                  <summary>
                    <span data-l="en">Are my reports safe?</span>
                    <span data-l="hi">क्या मेरी रिपोर्ट सुरक्षित हैं?</span>
                  </summary>
                  <p data-l="en">
                    Yes. Your reports are read on your own phone or computer and are not uploaded to us. Bills stay on
                    your device unless you turn on cloud backup. No ads, and we never sell your data.
                  </p>
                  <p data-l="hi">
                    हाँ। आपकी रिपोर्ट आपके अपने फ़ोन या कंप्यूटर पर ही पढ़ी जाती हैं, हमें अपलोड नहीं होतीं। बिल आपके डिवाइस पर रहते हैं,
                    जब तक आप क्लाउड बैकअप चालू न करें। कोई ऐड नहीं, और हम आपका डेटा कभी नहीं बेचते।
                  </p>
                </details>
                <details>
                  <summary>
                    <span data-l="en">Do I need to sign up?</span>
                    <span data-l="hi">क्या साइन अप ज़रूरी है?</span>
                  </summary>
                  <p data-l="en">
                    Yes, a free account with your mobile number. It takes a minute, and your plan and backups follow you to
                    every phone and laptop you log in on.
                    <span data-if="trial">
                      New accounts also get <span data-v="trial">7</span> days of Pro free.
                    </span>
                  </p>
                  <p data-l="hi">
                    हाँ, आपके मोबाइल नंबर से एक फ़्री अकाउंट। एक मिनट लगता है, और आपका प्लान और बैकअप हर उस फ़ोन और लैपटॉप पर साथ रहता है जिस
                    पर आप लॉग इन करें।
                    <span data-if="trial">
                      नए अकाउंट को <span data-v="trial">7</span> दिन Pro भी फ़्री मिलता है।
                    </span>
                  </p>
                </details>
                <details>
                  <summary>
                    <span data-l="en">Which reports do I need?</span>
                    <span data-l="hi">कौन सी रिपोर्ट चाहिए?</span>
                  </summary>
                  <p data-l="en">
                    For profit: Meesho's payment report (Payments → Download in the Supplier Panel; the orders report is
                    optional and adds orders not paid yet), Amazon's settlement report (Payments → All Statements → Flat
                    File V2), Flipkart's settlement report, or Shopify's orders export. Any other platform's sales or
                    payment report works too: you say once which columns are which. For labels: the label PDF from
                    Meesho, Flipkart, Amazon or your courier, and Meesho's manifest PDF if you want every label checked.
                  </p>
                  <p data-l="hi">
                    मुनाफ़े के लिए: Meesho की पेमेंट रिपोर्ट (Supplier Panel में Payments → Download; ऑर्डर रिपोर्ट ज़रूरी नहीं, इससे वे
                    ऑर्डर भी जुड़ते हैं जिनका पेमेंट अभी नहीं आया), Amazon की सेटलमेंट रिपोर्ट (Payments → All Statements → Flat File
                    V2), Flipkart की सेटलमेंट रिपोर्ट, या Shopify का ऑर्डर एक्सपोर्ट। किसी और प्लेटफ़ॉर्म की बिक्री या पेमेंट रिपोर्ट भी
                    चलती है: बस एक बार बताएँ कि कौन सा कॉलम क्या है। लेबल के लिए: Meesho, Flipkart, Amazon या कूरियर की लेबल
                    PDF, और हर लेबल की जाँच चाहिए तो Meesho की मैनिफ़ेस्ट PDF।
                  </p>
                </details>
                <details>
                  <summary>
                    <span data-l="en">How do I know the profit is right?</span>
                    <span data-l="hi">मुनाफ़ा सही है, कैसे पता चले?</span>
                  </summary>
                  <p data-l="en">
                    PakkaBill matches every order to the platform's payment report. Its accuracy check shows whether the
                    money it counts equals what the platform paid you, to the paisa, and lists anything you should look
                    at.
                  </p>
                  <p data-l="hi">
                    PakkaBill हर ऑर्डर को प्लेटफ़ॉर्म की पेमेंट रिपोर्ट से मिलाता है। इसकी सटीकता जाँच दिखाती है कि गिना गया पैसा
                    प्लेटफ़ॉर्म के भेजे पैसे से पैसे-पैसे तक मिलता है या नहीं, और जो देखना हो उसकी लिस्ट देती है।
                  </p>
                </details>
                <details>
                  <summary>
                    <span data-l="en">Does it work in Hindi?</span>
                    <span data-l="hi">क्या यह हिंदी में चलता है?</span>
                  </summary>
                  <p data-l="en">
                    Yes. Profit &amp; Loss and Labels work fully in Hindi: tap हिंदी at the top of the tool. The help
                    assistant understands Hindi too.
                  </p>
                  <p data-l="hi">
                    हाँ। प्रॉफ़िट और लॉस और लेबल पूरी तरह हिंदी में चलते हैं: टूल में ऊपर हिंदी दबाएँ। हेल्प असिस्टेंट भी हिंदी समझता है।
                  </p>
                </details>
                <details>
                  <summary>
                    <span data-l="en">Can I use it on my phone?</span>
                    <span data-l="hi">क्या फ़ोन पर चलेगा?</span>
                  </summary>
                  <p data-l="en">
                    Yes. It works in any phone browser, and there is an Android app. Bills keep working without
                    internet.
                  </p>
                  <p data-l="hi">
                    हाँ। किसी भी फ़ोन के ब्राउज़र में चलता है, और Android ऐप भी है। बिल बिना इंटरनेट के भी बनते रहते हैं।
                  </p>
                </details>
                <details data-if="paid">
                  <summary>
                    <span data-l="en">How do I pay for Pro?</span>
                    <span data-l="hi">Pro का पेमेंट कैसे करें?</span>
                  </summary>
                  <p data-l="en">
                    ₹<span data-v="monthly">…</span> a month or ₹<span data-v="yearly">…</span> a year, by UPI from
                    any app (PhonePe, Google Pay, Paytm). There is no auto-debit: when your plan ends, you choose
                    whether to renew.
                  </p>
                  <p data-l="hi">
                    ₹<span data-v="monthly">…</span> महीना या ₹<span data-v="yearly">…</span> साल, किसी भी ऐप से UPI
                    (PhonePe, Google Pay, Paytm)। कोई ऑटो-डेबिट नहीं: प्लान ख़त्म होने पर आप तय करें कि आगे लेना है या नहीं।
                  </p>
                </details>
              </div>
            </div>
          </section>
          <section className="ph-sec ph-sec--end" aria-labelledby="ph-end-h">
            <div className="ph-wrap">
              <div className="ph-band" data-end="">
                <h2 id="ph-end-h">
                  <span data-l="en">
                    Stop guessing. Know your <em>real profit</em> today.
                  </span>
                  <span data-l="hi">
                    अंदाज़ा छोड़िए। आज ही <em>असली मुनाफ़ा</em> जानिए।
                  </span>
                </h2>
                <p>
                  <span data-l="en">Free to start, in English and हिंदी.</span>
                  <span data-l="hi">फ़्री शुरुआत, हिंदी और English में।</span>
                </p>
                <div className="ph-cta">
                  <a className="ph-btn ph-btn--light ph-btn--lg" href="#/pnl">
                    <span data-l="en">Check my profit, free</span>
                    <span data-l="hi">मेरा मुनाफ़ा देखें, फ़्री</span>
                    <span className="ph-arr" aria-hidden="true">
                      →
                    </span>
                  </a>
                  <a className="ph-btn ph-btn--line ph-btn--lg" href="/download/PakkaBill.apk" download="PakkaBill.apk">
                    <span data-l="en">Get the Android app</span>
                    <span data-l="hi">Android ऐप लें</span>
                  </a>
                </div>
                <p className="ph-band__app" data-app="" hidden>
                  <span data-l="en">
                    Android app <span data-a="version" /> · <span data-a="size" /> · Android <span data-a="min" /> or
                    newer
                  </span>
                  <span data-l="hi">
                    Android ऐप <span data-a="version" /> · <span data-a="size" /> · Android <span data-a="min" /> या नया
                  </span>
                </p>
              </div>
            </div>
          </section>
        </main>
        <footer className="ph-foot">
          <div className="ph-wrap">
            <div className="ph-foot__grid">
              <div className="ph-foot__about">
                <a className="ph-brand" href="#/home" aria-label="PakkaBill home">
                  <img src="icon-192.png" alt="" width="34" height="34" />
                  <b>PakkaBill</b>
                </a>
                <p>
                  <span data-l="en">Know your real profit. Made in India for small sellers.</span>
                  <span data-l="hi">अपना असली मुनाफ़ा जानिए। छोटे सेलर्स के लिए, भारत में बना।</span>
                </p>
                <address className="ph-foot__biz">
                  <b data-biz="name" hidden>
                    PakkaBill
                  </b>
                  <span data-biz="address" hidden />
                  <a data-biz="email" href="/contact" hidden />
                  <a data-biz="phone" href="/contact" hidden />
                </address>
              </div>
              <div>
                <h3>
                  <span data-l="en">Tools</span>
                  <span data-l="hi">टूल्स</span>
                </h3>
                <nav aria-label="Tools">
                  <a href="#/pnl">
                    <span data-l="en">Profit &amp; Loss</span>
                    <span data-l="hi">प्रॉफ़िट और लॉस</span>
                  </a>
                  <a href="#/labels">
                    <span data-l="en">Labels &amp; packing chart</span>
                    <span data-l="hi">लेबल और पैकिंग चार्ट</span>
                  </a>
                  <a href="#/lowship">
                    <span data-l="en">Product photos</span>
                    <span data-l="hi">प्रोडक्ट फ़ोटो</span>
                  </a>
                  <a href="#/autolist">
                    <span data-l="en">Auto listing</span>
                    <span data-l="hi">ऑटो लिस्टिंग</span>
                  </a>
                  <a href="#/new">
                    <span data-l="en">GST bills</span>
                    <span data-l="hi">GST बिल</span>
                  </a>
                  <a href="#/gstr1">GSTR-1 JSON</a>
                </nav>
              </div>
              <div>
                <h3>
                  <span data-l="en">Company</span>
                  <span data-l="hi">कंपनी</span>
                </h3>
                <nav aria-label="Company">
                  <a href="/about">
                    <span data-l="en">About us</span>
                    <span data-l="hi">हमारे बारे में</span>
                  </a>
                  <a href="/contact">
                    <span data-l="en">Contact</span>
                    <span data-l="hi">संपर्क</span>
                  </a>
                  <a href="#/support">
                    <span data-l="en">Help &amp; support</span>
                    <span data-l="hi">मदद</span>
                  </a>
                  <a href="/download/PakkaBill.apk" download="PakkaBill.apk">
                    <span data-l="en">Android app</span>
                    <span data-l="hi">Android ऐप</span>
                  </a>
                </nav>
              </div>
              <div>
                <h3>
                  <span data-l="en">Legal</span>
                  <span data-l="hi">क़ानूनी</span>
                </h3>
                <nav aria-label="Legal">
                  <a href="/terms">
                    <span data-l="en">Terms</span>
                    <span data-l="hi">शर्तें</span>
                  </a>
                  <a href="/privacy">
                    <span data-l="en">Privacy</span>
                    <span data-l="hi">प्राइवेसी</span>
                  </a>
                  <a href="/refund">
                    <span data-l="en">Refunds</span>
                    <span data-l="hi">रिफ़ंड</span>
                  </a>
                  <a href="/delete-account">
                    <span data-l="en">Delete account</span>
                    <span data-l="hi">अकाउंट हटाएँ</span>
                  </a>
                </nav>
              </div>
            </div>
            <div className="ph-foot__end">
              <span>
                © <span data-year="">2026</span> <span data-biz="name">PakkaBill</span>
              </span>
              <span>
                <span data-l="en">Made in India</span>
                <span data-l="hi">भारत में बना</span>
              </span>
            </div>
          </div>
        </footer>
        <div className="ph-sticky" data-sticky="">
          <a className="ph-btn ph-btn--lg" href="#/pnl">
            <span data-l="en">Check my profit, free</span>
            <span data-l="hi">मेरा मुनाफ़ा देखें, फ़्री</span>
            <span className="ph-arr" aria-hidden="true">
              →
            </span>
          </a>
        </div>
      </div>
      <HomeBehaviour />
    </>
  );
}
