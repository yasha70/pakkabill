// The first screen: the headline, and one sold order printed as a bill, down to what the seller kept.
// The figures are the app's own sample shop (Profit & Loss, "One order, step by step").
import { T } from './T';

const LINES = [
  ['Cost of goods', 'माल की लागत', '239.71'],
  ['Platform charges, after claims', 'प्लेटफ़ॉर्म चार्ज, क्लेम के बाद', '80.49'],
  ['Packing, rent and other costs', 'पैकिंग, किराया और बाकी खर्च', '48.57'],
  ['GST to the government', 'सरकार को GST', '23.06'],
  ['Ads', 'विज्ञापन', '16.87'],
];

export function Hero() {
  return (
    <section className="ph-hero">
      <div className="ph-wrap">
        <div className="hero__copy">
          <h1>
            <T
              en={
                <>
                  Know your <em>real profit</em> on every platform
                </>
              }
              hi={
                <>
                  हर प्लेटफ़ॉर्म पर अपना <em>असली मुनाफ़ा</em> जानिए
                </>
              }
            />
          </h1>
          <p className="ph-lead">
            <T
              en="PakkaBill takes every fee, return, RTO, GST and product cost out of your Meesho, Amazon, Flipkart and Shopify sales, then matches what is left to your payments."
              hi="PakkaBill आपकी Meesho, Amazon, Flipkart और Shopify की बिक्री से हर फ़ीस, रिटर्न, RTO, GST और माल की लागत घटाता है, और जो बचता है उसे पेमेंट से मिलाता है।"
            />
          </p>
          <div className="ph-cta" data-hero-cta="">
            <a className="ph-btn ph-btn--lg" href="#/pnl">
              <T en="Check my profit, free" hi="मेरा मुनाफ़ा देखें, फ़्री" />
              <span className="ph-arr" aria-hidden="true">
                →
              </span>
            </a>
            <button type="button" className="ph-btn ph-btn--ghost ph-btn--lg" data-auth="signup">
              <T en="Create free account" hi="फ़्री अकाउंट बनाएँ" />
            </button>
          </div>
          <ul className="ph-ticks">
            <li>
              <T en="Free account in a minute" hi="एक मिनट में फ़्री अकाउंट" />
            </li>
            <li>
              <T en="Files stay on your phone" hi="फ़ाइलें आपके फ़ोन में रहती हैं" />
            </li>
            <li>
              <T en="English and हिंदी" hi="हिंदी और English" />
            </li>
          </ul>
          <p className="ph-fine hero__login" data-auth-wrap="">
            <T en="Have an account? " hi="अकाउंट है? " />
            <button type="button" className="ph-link" data-auth="login">
              <T en="Log in" hi="लॉग इन करें" />
            </button>
          </p>
        </div>

        <div className="hero__stage">
          <div className="hero__side hero__side--in">
            <p>
              <T en="You sold it for" hi="आपने बेचा" />
              <b>₹484</b>
            </p>
            <small>
              <T en="This is what the platform shows you." hi="प्लेटफ़ॉर्म आपको यही दिखाता है।" />
            </small>
          </div>
          <figure className="slip-print">
            <div className="slip-print__slot" aria-hidden="true" />
            <div className="slip-print__view">
              <div className="slip-print__paper">
                <div className="slip-print__top">
                  <b>
                    <T en="One order, sold" hi="एक ऑर्डर, बिका" />
                  </b>
                  <span>₹484.27</span>
                </div>
                <dl>
                  {LINES.map(([en, hi, amount]) => (
                    <div key={en}>
                      <dt>
                        <T en={en} hi={hi} />
                      </dt>
                      <dd>−{amount}</dd>
                    </div>
                  ))}
                  <div className="slip-print__keep">
                    <dt>
                      <T en="You keep" hi="आपके पास बचा" />
                    </dt>
                    <dd>₹75.57</dd>
                  </div>
                </dl>
                <span className="slip-print__stamp" lang="hi" aria-hidden="true">
                  पक्का
                </span>
              </div>
            </div>
            <figcaption>
              <T
                en="An average kept order in the app's sample shop, with returns, ads and rent spread over it."
                hi="ऐप की सैंपल दुकान का एक औसत ऑर्डर, जिसमें रिटर्न, विज्ञापन और किराया बाँटकर जोड़ा गया है।"
              />
            </figcaption>
          </figure>
          <div className="hero__side hero__side--out">
            <p>
              <T en="You really kept" hi="असल में बचा" />
              <b>₹76</b>
            </p>
            <small>
              <T en="This is what PakkaBill shows you." hi="PakkaBill आपको यह दिखाता है।" />
            </small>
          </div>
        </div>
      </div>
    </section>
  );
}
