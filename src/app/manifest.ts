import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: 'VeparSutra',
        short_name: 'VeparSutra',
        description: 'The Formula for Smart Business.',
        id: '/',
        start_url: '/admin',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#1E3A8A',
        lang: 'en',
        icons: [192, 512].map((size) => ({
            src: '/icon-' + size + '.png',
            sizes: size + 'x' + size,
            type: 'image/png',
        })),
    };
}
