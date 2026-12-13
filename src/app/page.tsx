import type { Metadata } from 'next';
import { getAllProjects, getCopy, getProfile } from '@/lib/content';
import { HomeExperience } from '@/components/home/HomeExperience';

const copy = getCopy();

export const metadata: Metadata = {
  title: copy.meta.siteTitle,
  description: copy.meta.siteDescription,
  alternates: { canonical: '/' },
};

export default function HomePage() {
  const profile = getProfile();
  const projects = getAllProjects();

  const personJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    jobTitle: profile.role,
    description: profile.taglines.oldSiteVerbatim,
    address: {
      '@type': 'PostalAddress',
      addressLocality: profile.location,
      addressCountry: 'IN',
    },
    email: `mailto:${profile.contact.email}`,
    sameAs: [
      'https://www.linkedin.com/in/karthic-chandran',
      'https://karthicc.itch.io',
    ],
    alumniOf: profile.education.map((edu) => ({
      '@type': 'CollegeOrUniversity',
      name: edu.institution,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
      />
      <HomeExperience copy={copy} profile={profile} projects={projects} />
    </>
  );
}
