import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Codebase Cartographer',
    short_name: 'Cartographer',
    description:
      'Turn any public GitHub repo into an illustrated fantasy map. Modules become continents, files become settlements, imports become roads.',
    start_url: '/',
    display: 'minimal-ui',
    background_color: '#F5E9D0',
    theme_color: '#F5E9D0',
    icons: [
      { src: '/icon.svg', type: 'image/svg+xml', sizes: 'any' },
      { src: '/apple-icon', type: 'image/png', sizes: '180x180' },
    ],
  };
}
