import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: 'ડિજિટલ રોજમેળ અને ખાતાવહી',
        short_name: 'રોજમેળ',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#3449c5',
        lang: 'gu',
        icons: [192, 512].map((size) => ({
            src: '/icon-' + size + '.png',
            sizes: size + 'x' + size,
            type: 'image/png',
        })),
    };
}
