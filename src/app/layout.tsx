import type { Metadata, Viewport } from 'next';
import 'bootstrap/dist/css/bootstrap.min.css';
import './globals.css';

import { Toaster } from 'sonner';

export const metadata: Metadata = {
    title: 'VeparSutra | The Formula for Smart Business.',
    description: 'VeparSutra — The Formula for Smart Business.',
    icons: { apple: '/icon-192.png' },
};
export const viewport: Viewport = {
    themeColor: '#ffffff',
    viewportFit: 'cover',
    interactiveWidget: 'resizes-content',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en">
            <head>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link
                    rel="stylesheet"
                    href="https://fonts.googleapis.com/css2?family=Inter:wght@500..900&family=Noto+Sans+Gujarati:wght@500..900&display=swap"
                />
            </head>
            <body>
                {children}
                <Toaster richColors position="top-right" />
            </body>
        </html>
    );
}
