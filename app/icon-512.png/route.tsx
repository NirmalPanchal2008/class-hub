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
          borderRadius: '96px',
          border: '24px solid #2563eb',
          color: '#ffffff',
          fontSize: 200,
          fontWeight: 800,
          fontFamily: 'sans-serif',
        }}
      >
        CH
      </div>
    ),
    { width: 512, height: 512 }
  );
}
