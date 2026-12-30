import localFont from 'next/font/local';
import AppProvider from 'components/AppProvider';
import AppShell from 'components/AppShell';
import BootScreen from 'components/BootScreen';
import './globals.css';

export const metadata = {
  title: 'Onus',
  description: 'AI powered music creation',
  appleWebApp: {
    capable: true,
    title: 'Onus',
    statusBarStyle: 'black-translucent',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#141416',
};

const satoshi = localFont({
  src: './Satoshi-Variable.woff2',
  display: 'swap',
});

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={satoshi.className}>
      <body className="overflow-hidden">
        <AppProvider>
          <AppShell>{children}</AppShell>
          <BootScreen />
        </AppProvider>
      </body>
    </html>
  );
}
