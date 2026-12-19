// apps/web/src/app/layout.js
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import Header from '@/components/Header';

export const metadata = {
  title: { default: 'Qup Market – buy and sell safely', template: '%s · Qup Market' },
  description:
    'Buy and sell second-hand with safe payments. Your money is held until the item arrives, then the seller is paid.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Header />
          <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
          <footer className="mt-16 border-t border-slate-200 py-8 text-center text-sm text-slate-500">
            Qup Market by <a href="https://www.qupda.com" className="font-medium hover:text-ink">Qup DA</a> ·
            Test mode – no real payments
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
