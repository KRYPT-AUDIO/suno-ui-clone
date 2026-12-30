export default function manifest() {
  return {
    name: 'ONUS',
    short_name: 'ONUS',
    start_url: '/',
    display: 'standalone',
    background_color: '#090910',
    theme_color: '#090910',
    icons: [{ src: '/apple-icon', sizes: '180x180', type: 'image/png' }],
  };
}
