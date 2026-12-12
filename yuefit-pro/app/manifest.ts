import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'YueFit',
    short_name: 'YueFit',
    description: 'Registre seus treinos, evolua suas cargas e mantenha a consistência.',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#030407',
    theme_color: '#030407',
    icons: [
      {
        src: '/icon.png',
        sizes: '564x574',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  }
}