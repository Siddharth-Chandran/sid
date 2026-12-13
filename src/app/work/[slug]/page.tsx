import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getAllProjects,
  getAllProjectSlugs,
  getCopy,
  getProfile,
  getProjectBySlug,
} from '@/lib/content';
import { CaseStudyView } from '@/components/work/CaseStudyView';

export function generateStaticParams() {
  return getAllProjectSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) {
    return { title: 'Level Not Found' };
  }

  return {
    title: `${project.title} — Game Design Case Study`,
    description: project.shortSummary,
    alternates: { canonical: `/work/${project.slug}` },
    openGraph: {
      title: `${project.title} — Karthic Chandran`,
      description: project.shortSummary,
    },
  };
}

export default async function ProjectCaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) {
    notFound();
  }

  const allProjects = getAllProjects();
  const idx = allProjects.findIndex((p) => p.slug === project.slug);
  const prev = idx > 0 ? allProjects[idx - 1] ?? null : null;
  const next = idx >= 0 && idx < allProjects.length - 1 ? allProjects[idx + 1] ?? null : null;

  const copy = getCopy();
  const profile = getProfile();

  const gameJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: project.title,
    description: project.shortSummary,
    genre: project.disciplines,
    gamePlatform: project.modules.snapshot.platforms.filter(
      (p) => !p.startsWith('[[NEEDS')
    ),
    author: {
      '@type': 'Person',
      name: profile.name,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(gameJsonLd) }}
      />
      <CaseStudyView
        project={project}
        copy={copy}
        prevProject={prev ? { slug: prev.slug, title: prev.title } : null}
        nextProject={next ? { slug: next.slug, title: next.title } : null}
      />
    </>
  );
}
