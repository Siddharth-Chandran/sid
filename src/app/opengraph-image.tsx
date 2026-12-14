import { ImageResponse } from 'next/og';

export const dynamic = 'force-static';
export const alt = 'Karthic Chandran — Game Designer Portfolio';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: '#0C0D10',
          color: '#E9E7E1',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 64,
          border: '6px solid #2A2D36',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 22,
            color: '#C6F432',
            letterSpacing: '0.08em',
          }}
        >
          <span>THE PLAYTEST // GAME DESIGN PORTFOLIO</span>
          <span>BANGALORE</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 78, fontWeight: 700, lineHeight: 1.04 }}>
            Karthic Chandran
          </div>
          <div style={{ fontSize: 32, color: '#8A8F98', maxWidth: 960, lineHeight: 1.35 }}>
            Game Designer specialising in gameplay, systems and level design, with experience
            shipping 10+ 3D games across multiple genres.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '2px solid #2A2D36',
            paddingTop: 24,
            fontSize: 22,
            color: '#8A8F98',
          }}
        >
          <span>Terrabyte / Playshifu · NID Bengaluru · NIT Calicut</span>
          <span style={{ color: '#C6F432' }}>?mode=fast · Recruiter Ready</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
