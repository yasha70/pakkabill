import InfoPage from './_info/InfoPage';

export const metadata = { title: 'Page not found · PakkaBill', description: 'This page does not exist.' };

export default function NotFound() {
  return (
    <InfoPage>
      <h1>Page not found</h1>
      <p>This page does not exist or has moved.</p>
      <a className="cta" href="/#/dashboard">Open PakkaBill</a>
    </InfoPage>
  );
}
