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
          background: 'linear-gradient(135deg, #e0187a, #f59e0b)',
        }}
      >
        <div
          style={{
            width: 96,
            height: 96,
            borderRadius: 96,
            border: '22px solid white',
          }}
        />
      </div>
    ),
    size,
  );
}
