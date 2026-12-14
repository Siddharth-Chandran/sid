import { ImageResponse } from 'next/og';
import { getAllProjectSlugs, getProjectBySlug, getWorldPalette } from '@/lib/content';

export const dynamic = 'force-static';
export const alt = 'Project Case Study — Karthic Chandran';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export function generateStaticParams() {
  return getAllProjectSlugs().map((slug) => ({ slug }));
}

export default async function ProjectOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  const palette = getWorldPalette(slug);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: palette.surface,
          color: palette.ink,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 64,
          borderTop: `12px solid ${palette.primary}`,
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 22,
            color: palette.primary,
            letterSpacing: '0.08em',
          }}
        >
          <span>
            WORLD 0{project?.order ?? 0} // {(project?.track ?? 'PROJECT').toUpperCase()}
          </span>
          <span>KARTHIC CHANDRAN</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontSize: 74, fontWeight: 700, lineHeight: 1.05 }}>
            {project?.title ?? 'Case Study'}
          </div>
          <div style={{ fontSize: 30, opacity: 0.85, maxWidth: 960, lineHeight: 1.35 }}>
            {project?.shortSummary ?? 'Game design case study and interactive toy.'}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 22,
            color: palette.secondary,
          }}
        >
          <span>{(project?.disciplines ?? []).join(' · ')}</span>
          <span>Design X-ray Ready</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
