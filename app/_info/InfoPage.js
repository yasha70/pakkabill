// Frame of the information pages (About, Contact, Terms, Privacy, Refunds, Delete account, Page not
// found): top bar, text and footer. Links are plain <a>: the app they lead to is not a Next.js page.
import Visit from './Visit';
import { Biz, BizProvider } from './biz';
import './info.css';

const TOP = [['/about', 'About'], ['/contact', 'Contact'], ['/terms', 'Terms'], ['/privacy', 'Privacy'], ['/refund', 'Refunds']];
const FOOT = [['/', 'Home'], ['/about', 'About us'], ['/contact', 'Contact'], ['/terms', 'Terms'], ['/privacy', 'Privacy'], ['/refund', 'Refunds'], ['/delete-account', 'Delete account']];

function Links({ items, here }) {
  return items.map(([href, text]) => (
    <a key={href} href={href} aria-current={here === href ? 'page' : undefined}>{text}</a>
  ));
}

export default function InfoPage({ here, children }) {
  return (
    <BizProvider>
      <div className="lg-top">
        <div className="lg-top__in">
          <header><img src="/icon-192.png" alt="" /><a href="/">PakkaBill</a></header>
          <nav aria-label="PakkaBill"><Links items={TOP} here={here} /></nav>
          <a className="lg-open" href="/#/dashboard">Open PakkaBill</a>
        </div>
      </div>
      <main>{children}</main>
      <footer className="lg-foot">
        <nav aria-label="More"><Links items={FOOT} here={here} /></nav>
        <p>© <span suppressHydrationWarning>{new Date().getFullYear()}</span> <Biz k="name" />. Made in India for GST sellers.</p>
      </footer>
      <Visit />
    </BizProvider>
  );
}
