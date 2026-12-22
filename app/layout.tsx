import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { DemoStoreProvider } from '@/lib/store';
import { LangProvider } from '@/lib/i18n';
import { FactoryProvider } from '@/lib/factory';
import { OfflineReady } from '@/components/shell/OfflineReady';
import { AppShell } from '@/components/shell/AppShell';
import BrandBar from '@/components/brand/BrandBar';

// Same brand typefaces, bundled so the Pages build does not depend on a font service.
const fontDisplay = localFont({ src: [
  { path: './fonts/chakra-500.ttf', weight: '500' },
  { path: './fonts/chakra-600.ttf', weight: '600' },
  { path: './fonts/chakra-700.ttf', weight: '700' },
], variable: '--font-chakra', display: 'swap' });
const fontBody = localFont({ src: [
  { path: './fonts/plex-400.ttf', weight: '400' },
  { path: './fonts/plex-500.ttf', weight: '500' },
  { path: './fonts/plex-600.ttf', weight: '600' },
], variable: '--font-plex', display: 'swap' });
const fontMono = localFont({ src: [
  { path: './fonts/jetbrains-400.ttf', weight: '400' },
  { path: './fonts/jetbrains-500.ttf', weight: '500' },
  { path: './fonts/jetbrains-700.ttf', weight: '700' },
], variable: '--font-jetbrains', display: 'swap' });
const fontVariables = `${fontDisplay.variable} ${fontBody.variable} ${fontMono.variable}`;

export const metadata: Metadata = {
  metadataBase: new URL('https://techmines.github.io'),
  openGraph: {
    type: 'website', siteName: 'Nexora', url: '/Nexora',
    title: 'Nexora: know what a disaster would cost your factory',
    description: 'Free disaster planning for small factories in India: estimated losses, insurance gaps, fixes, emergency plans and live weather.',
    images: [{ url: '/Nexora/og.png', width: 1200, height: 630 }],
  },
  twitter: { card: 'summary_large_image' },
  title: 'Nexora: know what a disaster would cost your factory',
  description: 'Estimate factory disaster losses, find what insurance would not pay, and rank the fixes that save the most.',
  icons: {
    icon: [
      { url: '/Nexora/techmines-logo.jpg?v=20261115', type: 'image/jpeg' },
      { url: '/Nexora/favicon.ico?v=20261115', sizes: 'any', type: 'image/x-icon' },
    ],
    apple: [{ url: '/Nexora/apple-touch-icon.png?v=20261115', sizes: '180x180', type: 'image/png' }],
  },
  manifest: '/Nexora/site.webmanifest?v=20261115',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${fontVariables}`}>
      <body className="antialiased min-h-screen text-white">
        <BrandBar project="Nexora — Resilience Intelligence" />

        <DemoStoreProvider>
          <FactoryProvider><LangProvider><AppShell>{children}</AppShell></LangProvider></FactoryProvider>
          <OfflineReady />
        </DemoStoreProvider>
      </body>
    </html>
  );
}
