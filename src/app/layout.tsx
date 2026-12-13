import type { Metadata, Viewport } from 'next';
import { Suspense, type ReactNode } from 'react';

import '@fontsource-variable/bricolage-grotesque';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/fragment-mono/400.css';
import '@fontsource/silkscreen/400.css';

import '@/styles/tokens.css';
import '@/styles/globals.css';

import { AppShell } from '@/components/chrome/AppShell';
import { getCopy } from '@/lib/content';

const copy = getCopy();

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://karthicchandran.com';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: copy.meta.siteTitle,
    template: '%s · Karthic Chandran',
  },
  description: copy.meta.siteDescription,
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: 'Karthic Chandran — Game Designer',
    title: copy.meta.siteTitle,
    description: copy.meta.siteDescription,
  },
  twitter: {
    card: 'summary_large_image',
    title: copy.meta.siteTitle,
    description: copy.meta.siteDescription,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0C0D10' },
    { media: '(prefers-color-scheme: light)', color: '#F4F3EE' },
  ],
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-mode="experience" data-theme="dark">
      <body>
        <Suspense fallback={null}>
          <AppShell>{children}</AppShell>
        </Suspense>
      </body>
    </html>
  );
}
