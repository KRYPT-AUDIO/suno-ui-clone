export default function manifest() {
  return {
    name: 'Onus',
    short_name: 'Onus',
    start_url: '/',
    display: 'standalone',
    background_color: '#141416',
    theme_color: '#141416',
    icons: [{ src: '/apple-icon', sizes: '180x180', type: 'image/png' }],
  };
}
