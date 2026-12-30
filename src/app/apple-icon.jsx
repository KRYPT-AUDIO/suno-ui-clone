import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(110deg, #8b5cf6, #4f46e5)',
          color: 'white',
          fontSize: 38,
          fontWeight: 800,
          letterSpacing: 6,
          paddingLeft: 6,
        }}
      >
        ONUS
      </div>
    ),
    size,
  );
}
