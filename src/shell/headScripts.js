// Small scripts that must run before the page is painted, so the right colours, page and language show at once.
export const THEME_SCRIPT =
  "(function(){var K='pb-theme',d=document.documentElement,mq=window.matchMedia?matchMedia('(prefers-color-scheme: dark)'):null;\nfunction get(){try{var v=localStorage.getItem(K);return v==='light'||v==='dark'?v:'auto'}catch(e){return'auto'}}\nfunction dark(){var v=get();return v==='dark'||(v==='auto'&&!!(mq&&mq.matches))}\nfunction apply(){var v=get();if(v==='auto')d.removeAttribute('data-theme');else d.setAttribute('data-theme',v);var h=document.head||d,m=document.querySelector('meta[name=theme-color]');if(!m){m=document.createElement('meta');m.name='theme-color';h.appendChild(m)}m.content=dark()?'#11152b':'#ffffff'}\nwindow.pbTheme={get:get,isDark:dark,set:function(v){try{v==='light'||v==='dark'?localStorage.setItem(K,v):localStorage.removeItem(K)}catch(e){}apply();try{window.dispatchEvent(new Event('pbtheme'))}catch(e){}},toggle:function(){this.set(dark()?'light':'dark')}};\napply();if(mq&&mq.addEventListener)mq.addEventListener('change',apply);window.addEventListener('storage',function(e){if(e.key===K)apply()})})();";

// which page: / is always the website home page, for everyone; the app's screens are at #/dashboard, #/pnl...
// (the installed app, and the old Android app, open on the app). And the saved language.
export const HOME_SCRIPT =
  "(function(){var d=document.documentElement;try{var h=location.hash,app=/[?&]source=android\\b/.test(location.search)||navigator.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches);if(h==='#/home'||(!/^#\\//.test(h)&&!app))d.classList.add('pb-home-on');if((localStorage.getItem('hisaab:lang')||(/^hi\\b/i.test(navigator.language||'')?'hi':'en'))==='hi')d.classList.add('ph-hi')}catch(e){}})();";

// inside the app, no screen in the address means the dashboard
export const START_SCRIPT =
  '(function(){try{if(document.documentElement.classList.contains("pb-home-on"))return;var h=location.hash;if(!h||h==="#"||(h==="#/"&&!sessionStorage.getItem("pb-started"))){history.replaceState(null,"",location.pathname+location.search+"#/dashboard");}sessionStorage.setItem("pb-started","1");}catch(e){}})();';

export const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://pakkabill.online/#org',
      name: 'PakkaBill',
      url: 'https://pakkabill.online/',
      logo: 'https://pakkabill.online/icon-512.png',
    },
    {
      '@type': 'WebSite',
      '@id': 'https://pakkabill.online/#site',
      name: 'PakkaBill',
      url: 'https://pakkabill.online/',
      inLanguage: ['en-IN', 'hi-IN'],
      publisher: {
        '@id': 'https://pakkabill.online/#org',
      },
    },
    {
      '@type': 'SoftwareApplication',
      name: 'PakkaBill',
      url: 'https://pakkabill.online/',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web, Android',
      inLanguage: ['en-IN', 'hi-IN'],
      description:
        'Profit and loss for Meesho, Amazon, Flipkart, Shopify and other platforms, label sorter and packing chart, product photos for every platform, low-shipping photos and auto listing for Meesho, GST bills and GSTR-1 for Indian online sellers.',
      featureList: [
        'Profit and loss from Meesho, Amazon, Flipkart and Shopify reports, matched to the payments',
        'Labels from Meesho, Flipkart, Amazon and couriers in SKU and size order with a packing chart',
        "Product photos that fit each platform's rules",
        'Low shipping image for Meesho',
        "Auto listing for Meesho's catalogue form",
        'GST tax invoices in 20 designs',
        "GSTR-1 JSON from Meesho, Amazon, Flipkart and any other platform's reports",
      ],
      image: 'https://pakkabill.online/img/og.jpg',
      screenshot: 'https://pakkabill.online/img/home-pnl.webp',
      publisher: {
        '@id': 'https://pakkabill.online/#org',
      },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'INR',
      },
    },
  ],
};
