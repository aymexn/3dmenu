import type { Metadata, Viewport } from 'next';
import { Instrument_Serif, Inter } from 'next/font/google';
import { BRAND } from '@/data/catalog';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-inter',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-serif-display',
});

export const metadata: Metadata = {
  title: {
    default: `${BRAND.fullTitle} — Web AR Menu`,
    template: `%s | ${BRAND.fullTitle}`,
  },
  description:
    'Zero-install tabletop Augmented Reality experience for Black & White Burger, Mons, Belgium.',
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: '#050507',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${instrumentSerif.variable}`}>
      <body className="min-h-dvh bg-[#050507] font-sans text-[#FAF9F6] antialiased selection:bg-[#F5B942]/40 selection:text-white">
        <div className="page-grain" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
