import '../../src/styles/admin.css';
import AdminPage from '../../src/admin/AdminPage';

export const metadata = { title: 'PakkaBill Admin', robots: { index: false, follow: false } };
export const viewport = { width: 'device-width', initialScale: 1 };

export default function Page() {
  return <AdminPage />;
}
