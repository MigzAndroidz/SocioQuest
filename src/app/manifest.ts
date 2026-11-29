import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'SocioQuest',
    short_name: 'SocioQuest',
    description:
      'An educational timeline card game for learning the Philippine Revolution (1869–1901).',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAF6EE',
    theme_color: '#FAF6EE',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/assets/branding/archival-seal.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
      {
        src: '/assets/branding/socioquest-logo.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  }
}
