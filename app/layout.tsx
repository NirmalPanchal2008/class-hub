import type { Metadata, Viewport } from 'next';
import './globals.css';
import { BatchProvider } from '@/components/BatchContext';
import { BottomNav } from '@/components/BottomNav';
import { PwaRegister } from '@/components/PwaRegister';

export const metadata: Metadata = {
  title: 'ClassDesk',
  description: 'Timetable, announcements, and subject-wise PDFs for our class.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'ClassDesk',
  },
  icons: {
    icon: '/icon-192.png',
    apple: '/icon-192.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#09090b',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-zinc-950 text-zinc-100 antialiased min-h-screen">
        <PwaRegister />
        <BatchProvider>
          <main className="mx-auto max-w-lg px-4 pt-4 pb-24">{children}</main>
          <BottomNav />
        </BatchProvider>
      </body>
    </html>
  );
}
