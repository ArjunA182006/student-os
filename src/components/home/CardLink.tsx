import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

/** Text link for card headers and prompts, 44px tall. */
export function CardLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="-my-2 inline-flex min-h-11 shrink-0 items-center gap-1 -me-1.5 rounded-lg ps-1 text-sm font-medium text-int hover:underline">
      {children}
      <ChevronRight size={16} aria-hidden />
    </Link>
  );
}
