import { ImageResponse } from 'next/og';

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#09090b',
          borderRadius: '36px',
          border: '10px solid #2563eb',
          color: '#ffffff',
          fontSize: 76,
          fontWeight: 800,
          fontFamily: 'sans-serif',
        }}
      >
        CH
      </div>
    ),
    { width: 192, height: 192 }
  );
}
