'use client';

// One working day with the app, on a phone that changes as the reader scrolls. On small screens each
// moment simply shows its own screen. The pictures are the real app with sample data (public/img/day-*).
import { useEffect, useRef, useState } from 'react';
import { T } from './T';

const MOMENTS = [
  {
    time: ['8 AM', 'सुबह 8'],
    title: ['Pack faster.', 'पैकिंग जल्दी।'],
    text: [
      'Add the label PDFs from Meesho, Flipkart and Amazon. They come out in SKU and size order, with a packing chart that says how many of each to pull.',
      'Meesho, Flipkart और Amazon के लेबल PDF डालें। वे SKU और साइज़ के क्रम में निकलते हैं, साथ में चार्ट कि कौन सा माल कितना निकालना है।',
    ],
    link: ['Sort my labels', 'मेरे लेबल लगाएँ', '#/labels'],
    image: 'day-labels',
    alt: 'Packing chart in PakkaBill: each SKU with how many pieces of every size',
  },
  {
    time: ['11 AM', 'सुबह 11'],
    title: ['List the new design.', 'नया डिज़ाइन लिस्ट करें।'],
    text: [
      'One photo becomes the right size, shape and background for Amazon, Flipkart, Myntra and Meesho. Auto listing then fills the Meesho form for you.',
      'एक फ़ोटो Amazon, Flipkart, Myntra और Meesho के लिए सही साइज़, आकार और बैकग्राउंड में बन जाती है। फिर ऑटो लिस्टिंग Meesho का फ़ॉर्म भर देती है।',
    ],
    link: ['Make product photos', 'प्रोडक्ट फ़ोटो बनाएँ', '#/lowship'],
    image: 'day-photos',
    alt: 'Product photos in PakkaBill: choosing Amazon, Flipkart, Meesho and other platforms',
  },
  {
    time: ['2 PM', 'दोपहर 2'],
    title: ['A shop orders in bulk.', 'दुकान से थोक ऑर्डर।'],
    text: [
      'Make a proper GST bill in a minute, with CGST, SGST or IGST worked out and a UPI QR on it. Send it on WhatsApp. It works without internet too.',
      'एक मिनट में पक्का GST बिल बनाएँ: CGST, SGST या IGST अपने आप, और UPI QR भी। WhatsApp पर भेजें। बिना इंटरनेट भी चलता है।',
    ],
    link: ['Make a bill', 'बिल बनाएँ', '#/new'],
    image: 'day-bill',
    alt: 'A GST tax invoice open in PakkaBill',
  },
  {
    time: ['6 PM', 'शाम 6'],
    title: ['The payment report is here.', 'पेमेंट रिपोर्ट आ गई।'],
    text: [
      'Add the file. See what you really kept, which products earned it, which ones keep coming back, and what the platform still owes you.',
      'फ़ाइल डालें। देखें असल में कितना बचा, किस प्रोडक्ट ने कमाया, कौन सा बार-बार वापस आता है, और प्लेटफ़ॉर्म से कितना आना बाकी है।',
    ],
    link: ['Check my profit', 'मेरा मुनाफ़ा देखें', '#/pnl'],
    image: 'day-profit',
    alt: 'Profit and Loss in PakkaBill: a profit of 18,061 rupees for the sample shop',
  },
  {
    time: ['Month end', 'महीने का अंत'],
    title: ['GST without the worry.', 'GST, बिना टेंशन।'],
    text: [
      'The same reports become your GSTR-1 file, checked table by table and ready to upload on the GST portal.',
      'उन्हीं रिपोर्ट से आपकी GSTR-1 फ़ाइल बनती है, हर टेबल जाँची हुई, GST पोर्टल पर अपलोड के लिए तैयार।',
    ],
    link: ['Make my GSTR-1', 'मेरी GSTR-1 बनाएँ', '#/gstr1'],
    image: 'day-gst',
    alt: 'The GSTR-1 tool in PakkaBill, ready to import platform reports',
  },
];

const Screen = ({ moment, ...rest }) => (
  <img src={`img/${moment.image}.webp`} width="640" height="1385" loading="lazy" decoding="async" {...rest} />
);

export function Day() {
  const [now, setNow] = useState(0);
  const list = useRef(null);
  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setNow(Number(e.target.dataset.i))),
      { rootMargin: '-45% 0px -45% 0px' },
    );
    [...list.current.children].forEach((li) => seen.observe(li));
    return () => seen.disconnect();
  }, []);
  return (
    <section className="day" id="ph-day" aria-labelledby="ph-day-h">
      <div className="ph-wrap">
        <h2 id="ph-day-h">
          <T
            en={
              <>
                Your whole selling day, <em>in one app.</em>
              </>
            }
            hi={
              <>
                आपका पूरा दिन, <em>एक ही ऐप में।</em>
              </>
            }
          />
        </h2>
        <div className="day__grid">
          <ol className="day__list" ref={list}>
            {MOMENTS.map((m, i) => (
              <li key={m.image} data-i={i} className={i === now ? 'is-now' : undefined}>
                <div>
                  <span className="day__time">
                    <T en={m.time[0]} hi={m.time[1]} />
                  </span>
                  <h3>
                    <T en={m.title[0]} hi={m.title[1]} />
                  </h3>
                  <p>
                    <T en={m.text[0]} hi={m.text[1]} />
                  </p>
                  <a href={m.link[2]}>
                    <T en={m.link[0]} hi={m.link[1]} />
                    <span aria-hidden="true"> →</span>
                  </a>
                </div>
                <Screen moment={m} alt={m.alt} className="day__own" />
              </li>
            ))}
          </ol>
          <div className="day__stage" aria-hidden="true">
            <div className="day__phone">
              {MOMENTS.map((m, i) => (
                <Screen key={m.image} moment={m} alt="" className={i === now ? 'is-now' : undefined} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
