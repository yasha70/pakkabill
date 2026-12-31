'use client';

import { useEffect, useState } from 'react';

// The app and its tools read this browser's storage as they load, so they start only in the browser.
export default function AppRoot() {
  const [App, setApp] = useState(null);
  useEffect(() => {
    let live = true;
    import('../App').then((m) => { if (live) setApp(() => m.App); });
    return () => { live = false; };
  }, []);
  return <div id="root">{App ? <App /> : null}</div>;
}
