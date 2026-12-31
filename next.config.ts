import type { NextConfig } from 'next';

const section =
    '/:section(customers|invoices|users|settings|backup|login|signin|signup|forgot-password|verify-otp)';

const config: NextConfig = {
    distDir: process.env.ERP_LOCAL_DEMO === '1' ? '.next-demo' : '.next',
    reactStrictMode: true,
    devIndicators: false,
    serverExternalPackages: ['@netlify/database'],
    async redirects() {
        return [
            { source: section, destination: '/admin/:section', permanent: false },
            { source: '/user-tracking', destination: '/admin/users', permanent: false },
            { source: '/admin/user-tracking', destination: '/admin/users', permanent: false },
        ];
    },
    async rewrites() {
        return {
            beforeFiles:
                process.env.NODE_ENV === 'development'
                    ? [{ source: '/sw.js', destination: '/dev-worker.js' }]
                    : [],
            afterFiles: [
                {
                    source: '/admin' + section,
                    destination: '/admin',
                },
            ],
            fallback: [],
        };
    },
    async headers() {
        return [{ source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] }];
    },
};

export default config;
