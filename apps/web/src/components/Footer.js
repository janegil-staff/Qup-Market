// apps/web/src/components/Footer.js
import Link from 'next/link';
import Logo from './Logo';
import { serverGet } from '@/lib/serverApi';

export default async function Footer() {
  const config = await serverGet('/api/config', { revalidate: 300 });
  const testMode = config?.stripeMode !== 'live';
  return (
    <footer className="mt-20 border-t border-frost">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 text-sm text-slate sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="max-w-xs space-y-2">
          <Logo className="text-ink" />
          <p>Second-hand with safe payment. Money is held until the item arrives.</p>
        </div>
        <nav className="flex flex-wrap gap-x-10 gap-y-4">
          <ul className="space-y-1.5">
            <li><Link href="/" className="hover:text-ink">Browse</Link></li>
            <li><Link href="/sell" className="hover:text-ink">Sell an item</Link></li>
          </ul>
          <ul className="space-y-1.5">
            <li><Link href="/orders" className="hover:text-ink">My purchases</Link></li>
            <li><Link href="/sell/listings" className="hover:text-ink">My listings</Link></li>
          </ul>
          <ul className="space-y-1.5">
            <li><Link href="/buyer-protection" className="hover:text-ink">Buyer protection</Link></li>
            <li><Link href="/terms" className="hover:text-ink">Terms</Link></li>
            <li><Link href="/privacy" className="hover:text-ink">Privacy</Link></li>
          </ul>
        </nav>
        <p className="sm:text-right">
          Made by <a href="https://www.qupda.com" className="font-medium text-ink hover:underline">Qup DA</a>
          {testMode && (
            <>
              <br />
              Test mode, no real payments
            </>
          )}
        </p>
      </div>
    </footer>
  );
}
