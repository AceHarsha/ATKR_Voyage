import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ATKR Voyage',
    short_name: 'Voyage',
    description:
      'Build Skills. Stay Consistent. Personal engineering learning and consistency tracker.',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    background_color: '#080D17',
    theme_color: '#080D17',
    orientation: 'any',
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
