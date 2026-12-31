export const metadata = { icons: { icon: '/icon-192.png' } };

// The app's scripts set the colours and page on <html> before React starts.
export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
