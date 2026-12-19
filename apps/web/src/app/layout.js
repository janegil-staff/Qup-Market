// apps/web/src/app/layout.js
// Self-hosted fonts (no request to Google)
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://market.qupda.com'),
  title: { default: 'Qup Market – second-hand with safe payment', template: '%s – Qup Market' },
  description:
    'Buy and sell second-hand. You pay Qup Market, we hold the money until the item arrives, then the seller gets paid.',
};

export const viewport = { themeColor: '#f5f6f4' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col">
        <AuthProvider>
          <Header />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
