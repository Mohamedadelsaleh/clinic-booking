'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const items = [
  { href: '/', label: 'Services' },
  { href: '/my-bookings', label: 'My bookings' },
  { href: '/admin', label: 'Reception' },
];

export default function NavLinks() {
  const pathname = usePathname();
  return (
    <nav className="flex items-center gap-0.5 text-[13px] sm:gap-1 sm:text-sm" aria-label="Main">
      {items.map((item) => {
        const current = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch
            aria-current={current ? 'page' : undefined}
            className={cn(
              'whitespace-nowrap rounded-md px-2 py-2 hover:bg-muted sm:px-3',
              current && 'bg-muted font-medium'
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
