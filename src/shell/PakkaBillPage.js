// The page every app address serves: the website home page, and the app with its tools.
import { preload } from 'react-dom';
import HomePage from '../home/HomePage';
import AppRoot from './AppRoot';
import { HOME_SCRIPT, START_SCRIPT, STRUCTURED_DATA, THEME_SCRIPT } from './headScripts';

const inline = (code) => ({ dangerouslySetInnerHTML: { __html: code } });

export default function PakkaBillPage() {
  preload('/fonts/figtree.woff2', { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  return (
    <>
      <script {...inline(THEME_SCRIPT)} />
      <script {...inline(HOME_SCRIPT)} />
      <script type="application/ld+json" {...inline(JSON.stringify(STRUCTURED_DATA).replace(/</g, '\\u003c'))} />
      <noscript>
        <style>{'#pb-home{display:block!important}'}</style>
      </noscript>
      <HomePage />
      <AppRoot />
      <script {...inline(START_SCRIPT)} />
    </>
  );
}
