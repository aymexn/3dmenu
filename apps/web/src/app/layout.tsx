import type { Metadata, Viewport } from 'next';
import { Castoro, Jost } from 'next/font/google';
import { BRAND } from '@/data/catalog';
import './globals.css';

const castoro = Castoro({
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal', 'italic'],
  display: 'block',
  variable: '--font-castoro',
});

const jost = Jost({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'block',
  variable: '--font-jost',
});

export const metadata: Metadata = {
  title: {
    default: `${BRAND.fullTitle} — Black Brisket & 3D Menu`,
    template: `%s | ${BRAND.fullTitle}`,
  },
  description:
    'Signature Black Brisket scroll story and zero-install tabletop 3D/AR menu for Black & White Burger, Mons, Belgium.',
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: '#110E09',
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
    <html lang="en" className={`${castoro.variable} ${jost.variable}`}>
      <body className="min-h-dvh bg-[#110E09] font-sans text-[#F6EEDC] antialiased selection:bg-[#D9A441]/35 selection:text-[#F6EEDC]">
        <div className="page-grain" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
