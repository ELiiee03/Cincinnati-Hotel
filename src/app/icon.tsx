import { ImageResponse } from 'next/og';

export const size = { width: 32, height: 32 };
export const contentType = 'image/png';

/** Tab icon — replaces default Firebase Studio / template favicon. */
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
          background: 'hsl(30, 15%, 8%)',
          borderRadius: 6,
          border: '1px solid hsl(45 40% 35% / 0.55)',
          color: 'hsl(45 54% 54%)',
          fontSize: 15,
          fontWeight: 600,
          letterSpacing: '-0.05em',
          fontFamily: 'Georgia, ui-serif, serif',
        }}
      >
        CH
      </div>
    ),
    { ...size },
  );
}
