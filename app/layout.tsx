import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { DemoStoreProvider } from '@/lib/store';
import { LangProvider } from '@/lib/i18n';
import { BuildingProvider } from '@/lib/buildings';
import { THEME_SCRIPT } from '@/lib/theme';
import { UnitProvider } from '@/lib/units';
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
    title: 'Nexora: build it safe, keep it safe',
    description: 'Plan a new building against your city’s rules, or see what a flood, storm, earthquake or fire would cost the one you have. Free, for homes, businesses and public buildings in India.',
    images: [{ url: '/Nexora/og.png?v=2', width: 1200, height: 630 }],
  },
  twitter: { card: 'summary_large_image' },
  title: 'Nexora: build it safe, keep it safe',
  description: 'Design a safer building for your plot and city, check it against the rules, and see what disasters would cost and which protections are worth it.',
  icons: {
    icon: [
      { url: '/Nexora/logo-mark-light.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/Nexora/icon-180.png', sizes: '180x180', type: 'image/png' }],
  },
  manifest: '/Nexora/site.webmanifest?v=20261222',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`light ${fontVariables}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
      <body className="antialiased min-h-screen text-white">
        <BrandBar project="Nexora — Resilience Intelligence" />

        <DemoStoreProvider>
          <BuildingProvider><LangProvider><UnitProvider><AppShell>{children}</AppShell></UnitProvider></LangProvider></BuildingProvider>
          <OfflineReady />
        </DemoStoreProvider>
      </body>
    </html>
  );
}
