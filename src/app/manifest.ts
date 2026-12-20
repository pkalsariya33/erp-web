import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: 'Digital Cash Book and Ledger',
        short_name: 'Cash Book',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#3449c5',
        lang: 'en',
        icons: [192, 512].map((size) => ({
            src: '/icon-' + size + '.png',
            sizes: size + 'x' + size,
            type: 'image/png',
        })),
    };
}
