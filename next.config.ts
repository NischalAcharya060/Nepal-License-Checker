import type { NextConfig } from 'next'

// Maintenance mode is handled in src/middleware.ts, which verifies the signed
// admin cookie BEFORE routing. Doing it here with a beforeFiles rewrite would
// run after middleware and could only test for cookie presence, not validity.

const STATIC_ASSET_CACHE_HEADERS = [
    {
        key: 'Cache-Control',
        value: 'public, max-age=604800, stale-while-revalidate=2592000',
    },
]

const STATIC_ASSET_SOURCES = [
    '/screenshot/:path*',
    '/tutorial/:path*',
    '/wallet/:path*',
    '/Nepal-flag.gif',
    '/License-Checker-Nepal-logo.png',
    '/og-image.png',
    '/license-sample2.png',
    '/apple-touch-icon.png',
    '/favicon-16x16.png',
    '/favicon-32x32.png',
    '/maskable-icon.svg',
    '/nepal-flag-waving-realistic.svg',
    '/user_icon.png',
    '/android-chrome-192x192.png',
    '/android-chrome-512x512.png',
    '/maskable-icon-192x192.png',
    '/maskable-icon-512x512.png',
    '/maskable-icon-dark-192x192.png',
    '/maskable-icon-dark-512x512.png',
    '/monochrome-icon-192x192.png',
    '/monochrome-icon-512x512.png',
]

const nextConfig: NextConfig = {
    devIndicators: false,
    images: {
        minimumCacheTTL: 2678400, // 31 days for optimized images
    },
    async headers() {
        return [
            {
                source: '/api/license',
                headers: [
                    { key: 'Access-Control-Allow-Origin', value: '*' },
                    { key: 'Access-Control-Allow-Methods', value: 'GET,OPTIONS' },
                    { key: 'Access-Control-Allow-Headers', value: 'Content-Type' },
                ],
            },
            {
                source: '/api/meta',
                headers: [
                    { key: 'Access-Control-Allow-Origin', value: '*' },
                    { key: 'Access-Control-Allow-Methods', value: 'GET,OPTIONS' },
                    { key: 'Access-Control-Allow-Headers', value: 'Content-Type' },
                ],
            },
            {
                source: '/:path*',
                headers: [
                    {
                        key: 'X-Content-Type-Options',
                        value: 'nosniff',
                    },
                    {
                        key: 'X-Frame-Options',
                        value: 'SAMEORIGIN',
                    },
                    {
                        key: 'X-XSS-Protection',
                        value: '1; mode=block',
                    },
                    {
                        key: 'Referrer-Policy',
                        value: 'strict-origin-when-cross-origin',
                    },
                    {
                        key: 'Permissions-Policy',
                        value: 'geolocation=(), microphone=(), camera=(self)',
                    },
                ],
            },
            {
                source: '/sitemap.xml',
                headers: [
                    {
                        key: 'Content-Type',
                        value: 'application/xml',
                    },
                ],
            },
            {
                source: '/sw.js',
                headers: [
                    {
                        key: 'Content-Type',
                        value: 'application/javascript; charset=utf-8',
                    },
                    {
                        key: 'Cache-Control',
                        value: 'no-cache, no-store, must-revalidate',
                    },
                    {
                        key: 'Service-Worker-Allowed',
                        value: '/',
                    },
                ],
            },
            {
                source: '/offline.html',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'no-cache, no-store, must-revalidate',
                    },
                ],
            },
            {
                source: '/site.webmanifest',
                headers: [
                    {
                        key: 'Content-Type',
                        value: 'application/manifest+json; charset=utf-8',
                    },
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=86400, stale-while-revalidate=604800',
                    },
                ],
            },
            {
                source: '/site-dark.webmanifest',
                headers: [
                    {
                        key: 'Content-Type',
                        value: 'application/manifest+json; charset=utf-8',
                    },
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=86400, stale-while-revalidate=604800',
                    },
                ],
            },
            {
                source: '/.well-known/assetlinks.json',
                headers: [
                    {
                        key: 'Content-Type',
                        value: 'application/json; charset=utf-8',
                    },
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=3600',
                    },
                ],
            },
            {
                source: '/favicon.ico',
                headers: [
                    {
                        key: 'Content-Type',
                        value: 'image/x-icon',
                    },
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=86400, stale-while-revalidate=604800',
                    },
                ],
            },
            ...STATIC_ASSET_SOURCES.map((source) => ({
                source,
                headers: STATIC_ASSET_CACHE_HEADERS,
            })),
        ];
    },
    async rewrites() {
        return [
            {
                source: '/notifications/cancel',
                destination: '/unsubscribe',
            },
        ];
    },
}

export default nextConfig;
