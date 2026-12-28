import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { LucideProvider } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { SwRegister } from '@/components/shell/SwRegister';
import { StoreProvider } from '@/lib/store/StoreProvider';
import './globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: { default: 'Student OS', template: '%s · Student OS' },
  description: 'Habits, academics, fitness and side projects in one place, with levels, streaks and XP.',
  applicationName: 'Student OS',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'Student OS', statusBarStyle: 'black-translucent' },
  icons: {
    icon: [
      { url: '/icons/icon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/icons/apple-touch-icon.png',
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: '#0B0D12',
  colorScheme: 'dark',
  viewportFit: 'cover',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body>
        {/* 2px strokes at any size, to match medium and semibold labels. Pass strokeWidth={1.5} beside regular text. */}
        <LucideProvider strokeWidth={2} absoluteStrokeWidth>
          <StoreProvider>
            <AppShell>{children}</AppShell>
          </StoreProvider>
        </LucideProvider>
        <SwRegister />
      </body>
    </html>
  );
}
