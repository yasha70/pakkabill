'use client';

// "What do you really keep?": the seller's own numbers for 100 orders, worked out as they move the sliders.
import { useState } from 'react';
import { T } from './T';

const FIELDS = [
  { key: 'price', en: 'Selling price', hi: 'बेचने का दाम', min: 100, max: 3000, step: 10, start: 500, money: true },
  { key: 'cost', en: 'What the product costs you', hi: 'प्रोडक्ट की लागत', min: 20, max: 2500, step: 10, start: 220, money: true },
  { key: 'fees', en: 'Platform charges per order', hi: 'हर ऑर्डर पर प्लेटफ़ॉर्म चार्ज', min: 0, max: 800, step: 5, start: 80, money: true },
  { key: 'back', en: 'Orders that come back', hi: 'वापस आने वाले ऑर्डर', min: 0, max: 60, step: 1, start: 25 },
  { key: 'loss', en: 'Cost of each return', hi: 'हर रिटर्न का खर्च', min: 0, max: 400, step: 5, start: 120, money: true },
  { key: 'other', en: 'Ads and packing per order', hi: 'हर ऑर्डर पर विज्ञापन और पैकिंग', min: 0, max: 300, step: 5, start: 25, money: true },
];
const GST = 5;
const rupees = (n) => (n < 0 ? '−' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN');

function work(v) {
  const kept = 100 - v.back;
  const sales = kept * v.price;
  const parts = {
    goods: kept * v.cost,
    fees: kept * v.fees,
    returns: v.back * v.loss,
    gst: (sales * GST) / (100 + GST),
    other: 100 * v.other,
  };
  const real = sales - Object.values(parts).reduce((a, b) => a + b, 0);
  return { sales, parts, real, looks: 100 * (v.price - v.cost), per100: sales ? (real / sales) * 100 : 0 };
}

export function Calculator() {
  const [values, setValues] = useState(() => Object.fromEntries(FIELDS.map((f) => [f.key, f.start])));
  const { parts, real, looks, per100 } = work(values);
  const rows = [
    ['Returns', 'रिटर्न', parts.returns + values.back * (values.price - values.cost)],
    ['Platform charges', 'प्लेटफ़ॉर्म चार्ज', parts.fees],
    ['GST', 'GST', parts.gst],
    ['Ads and packing', 'विज्ञापन और पैकिंग', parts.other],
  ];
  return (
    <section className="ph-sec calc" id="ph-calc" aria-labelledby="ph-calc-h">
      <div className="ph-wrap">
        <div className="ph-head ph-rv">
          <h2 id="ph-calc-h">
            <T
              en={
                <>
                  Selling price minus cost is <em>not your profit.</em>
                </>
              }
              hi={
                <>
                  दाम में से लागत घटाना <em>मुनाफ़ा नहीं है।</em>
                </>
              }
            />
          </h2>
          <p className="ph-sub">
            <T
              en="Move the sliders to match one of your products. This is for every 100 orders you ship."
              hi="अपने किसी प्रोडक्ट के हिसाब से स्लाइडर चलाएँ। यह हर 100 भेजे गए ऑर्डर का हिसाब है।"
            />
          </p>
        </div>
        <div className="calc__box ph-rv">
          <div className="calc__in">
            {FIELDS.map((f) => (
              <label key={f.key}>
                <span>
                  <T en={f.en} hi={f.hi} />
                </span>
                <output>{f.money ? rupees(values[f.key]) : `${values[f.key]}%`}</output>
                <input
                  type="range"
                  min={f.min}
                  max={f.max}
                  step={f.step}
                  value={values[f.key]}
                  aria-valuetext={f.money ? rupees(values[f.key]) : `${values[f.key]}%`}
                  style={{ '--at': `${((values[f.key] - f.min) / (f.max - f.min)) * 100}%` }}
                  onChange={(e) => setValues({ ...values, [f.key]: Number(e.target.value) })}
                />
              </label>
            ))}
          </div>
          <div className="calc__out">
            <p className="calc__looks">
              <T en="It looks like" hi="लगता है" />
              <b>{rupees(looks)}</b>
            </p>
            <dl>
              {rows.map(([en, hi, amount]) => (
                <div key={en}>
                  <dt>
                    <T en={en} hi={hi} />
                  </dt>
                  <dd>{rupees(-amount)}</dd>
                </div>
              ))}
            </dl>
            <p className="calc__real" aria-live="polite">
              {real < 0 ? <T en="You really lose" hi="असल में नुकसान" /> : <T en="You really keep" hi="असल में बचता है" />}
              <b className={real < 0 ? 'is-loss' : undefined}>{rupees(Math.abs(real))}</b>
              <small>
                {real < 0 ? (
                  <T en="These orders cost you money." hi="इन ऑर्डर पर आपका पैसा जा रहा है।" />
                ) : (
                  <T en={`₹${per100.toFixed(1)} of every ₹100 of sales`} hi={`हर ₹100 की बिक्री में से ₹${per100.toFixed(1)}`} />
                )}
              </small>
            </p>
            <a className="ph-btn ph-btn--light ph-btn--lg" href="#/pnl">
              <T en="Check it with my real report" hi="अपनी असली रिपोर्ट से देखें" />
            </a>
          </div>
        </div>
        <p className="ph-note">
          <T
            en="An estimate from the numbers you set, with 5% GST inside the price and returned goods fit to sell again. It leaves out input tax credit. The app uses your real payment files."
            hi="यह आपके डाले नंबरों से निकला अंदाज़ा है: दाम में 5% GST शामिल है और लौटा माल दोबारा बिक सकता है। इनपुट टैक्स क्रेडिट शामिल नहीं है। ऐप आपकी असली पेमेंट फ़ाइल से हिसाब करता है।"
          />
        </p>
      </div>
    </section>
  );
}
