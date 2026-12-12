import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { VoyageProvider } from '@/components/providers/VoyageProvider';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'ATKR Voyage — Build Skills. Stay Consistent.',
    template: '%s | ATKR Voyage',
  },
  description:
    'A personal engineering learning and daily consistency operating system for programming, mathematics, communication, computation structures, development, and aptitude.',
  applicationName: 'ATKR Voyage',
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: '/icons/voyage-mark.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    title: 'ATKR Voyage',
    statusBarStyle: 'black-translucent',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#080D17' },
    { media: '(prefers-color-scheme: light)', color: '#F8FAFC' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN" data-theme="system" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <VoyageProvider>{children}</VoyageProvider>
      </body>
    </html>
  );
}
