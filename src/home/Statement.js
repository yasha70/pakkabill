'use client';

// The problem in a few large lines. Words turn from faint to full as the reader scrolls past them;
// without scripts, or when less motion is asked for, all of it is simply there.
import { Fragment, useEffect, useRef } from 'react';

const TEXT = {
  en: 'Your sales look good. Then come the fees, the *returns* and the *RTO.* The payment lands two weeks later, and it *never matches.* So you look at the bank balance and guess. PakkaBill does the sum for you.',
  hi: 'बिक्री अच्छी दिखती है। फिर आती है फ़ीस, *रिटर्न* और *RTO.* पेमेंट दो हफ़्ते बाद आता है, और *कभी मिलता नहीं।* तो आप बैंक बैलेंस देखकर अंदाज़ा लगाते हैं। PakkaBill यह हिसाब आपके लिए करता है।',
};

function Words({ text }) {
  let red = false;
  return text.split(' ').map((raw, i) => {
    const opens = raw.startsWith('*');
    const closes = raw.endsWith('*');
    if (opens) red = true;
    const word = (
      <span className={red ? 'say__w is-red' : 'say__w'}>{raw.replace(/\*/g, '')}</span>
    );
    if (closes) red = false;
    return <Fragment key={i}>{word} </Fragment>;
  });
}

export function Statement() {
  const root = useRef(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = root.current;
    box.classList.add('is-live');
    let frame = 0;
    const paint = () => {
      frame = 0;
      const line = [...box.children].find((p) => p.offsetParent);
      if (!line) return;
      const { top, height } = line.getBoundingClientRect();
      const from = innerHeight * 0.85;
      const done = (from - top) / (height + innerHeight * 0.3);
      const words = line.querySelectorAll('.say__w');
      words.forEach((word, i) => word.classList.toggle('is-lit', i / words.length < done));
    };
    const ask = () => {
      frame = frame || requestAnimationFrame(paint);
    };
    paint();
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    return () => {
      removeEventListener('scroll', ask);
      removeEventListener('resize', ask);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <section className="say" aria-label="Why sellers need this">
      <div className="ph-wrap" ref={root}>
        <p data-l="en">
          <Words text={TEXT.en} />
        </p>
        <p data-l="hi">
          <Words text={TEXT.hi} />
        </p>
      </div>
    </section>
  );
}
