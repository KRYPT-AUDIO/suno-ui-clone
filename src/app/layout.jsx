import AppProvider from 'components/AppProvider';
import AppShell from 'components/AppShell';
import BootScreen from 'components/BootScreen';
import './globals.css';

export const metadata = {
  title: 'ONUS',
  description: 'AI powered music creation',
  appleWebApp: {
    capable: true,
    title: 'ONUS',
    statusBarStyle: 'black-translucent',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#090910',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="overflow-hidden">
        <AppProvider>
          <AppShell>{children}</AppShell>
          <BootScreen />
        </AppProvider>
      </body>
    </html>
  );
}
