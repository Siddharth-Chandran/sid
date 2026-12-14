import type { Metadata } from 'next';
import Link from 'next/link';
import {
  getAchievementsContent,
  getProfile,
  getPublicContactChannels,
  isNeedsMarker,
} from '@/lib/content';
import { NeedsNote } from '@/components/chrome/NeedsNote';
import { PrintResumeButton } from '@/components/about/PrintResumeButton';

export const metadata: Metadata = {
  title: 'Save File & Résumé — About Karthic Chandran',
  description:
    'Scannable game design résumé, experience at Terrabyte Technologies / Playshifu, NID Bengaluru M.Des, NIT Calicut B.Tech, awards, and skills.',
  alternates: { canonical: '/about' },
};

export default function AboutPage() {
  const profile = getProfile();
  const achievements = getAchievementsContent();
  const publicChannels = getPublicContactChannels();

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
      <div
        className="container"
        style={{
          paddingBlock: 'var(--space-12)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-12)',
        }}
      >
        {/* Save File Header */}
        <header style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
            <span className="badge badge-accent">SAVE FILE // RÉSUMÉ</span>
            <span className="badge">{profile.location}</span>
            <span className="badge">{profile.role}</span>
          </div>
          <h1>{profile.name}</h1>
          <p style={{ fontSize: 'var(--text-body-lg)', color: 'var(--color-text-muted)' }}>
            {profile.taglines.oldSiteVerbatim}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
            <PrintResumeButton />
            <Link href="/contact" className="btn no-print">
              Contact Karthic
            </Link>
            {publicChannels.map((ch) =>
              ch.href ? (
                <a
                  key={ch.type}
                  href={ch.href}
                  target={ch.type === 'email' ? undefined : '_blank'}
                  rel={ch.type === 'email' ? undefined : 'noopener noreferrer'}
                  className="btn btn-sm"
                >
                  {ch.label}: {ch.value}
                </a>
              ) : null
            )}
          </div>

          <div className="no-print">
            <NeedsNote value={profile.resume.gapMarker} label="HOSTED PDF" />
          </div>
        </header>

        {/* Quest Log — Experience */}
        <section aria-labelledby="about-exp-heading" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          <div>
            <span className="field-label">QUEST LOG // EXPERIENCE</span>
            <h2 id="about-exp-heading" style={{ marginTop: 4 }}>
              Shipped Experience
            </h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            {profile.experience.map((exp) => (
              <article
                key={exp.id}
                className="bracket-frame"
                style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
                  <div>
                    <h3>{exp.role}</h3>
                    <div style={{ color: 'var(--color-accent)', fontWeight: 500 }}>
                      {exp.company} · {exp.location}
                    </div>
                  </div>
                  <span className="badge">
                    {exp.startDate} – {exp.endDate}
                  </span>
                </div>

                <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {exp.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>

                {isNeedsMarker(exp.metricsNote) && (
                  <div className="no-print">
                    <NeedsNote value={exp.metricsNote} label="METRICS" />
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* Origin Story — Education & Awards */}
        <section
          aria-labelledby="about-edu-heading"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
            gap: 'var(--space-6)',
          }}
        >
          <div className="bracket-frame" style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <span className="field-label">ORIGIN // EDUCATION</span>
            <h2 id="about-edu-heading" style={{ fontSize: 'var(--text-heading-sm)' }}>
              Education
            </h2>
            {profile.education.map((edu) => (
              <div
                key={edu.id}
                style={{
                  paddingBottom: 'var(--space-3)',
                  borderBottom: '1px solid var(--color-border-hairline)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <div style={{ fontWeight: 600 }}>{edu.degree}</div>
                <div className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-accent)' }}>
                  {edu.institution} · {edu.startYear}–{edu.endYear}
                </div>
                <div style={{ fontSize: 'var(--text-ui-sm)', color: 'var(--color-text-muted)' }}>
                  Graduation project: <em>{edu.graduationProjectTitle}</em>
                </div>
              </div>
            ))}
          </div>

          <div className="bracket-frame" style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <span className="field-label">TROPHIES // RECOGNITION</span>
            <h2 style={{ fontSize: 'var(--text-heading-sm)' }}>Awards</h2>
            {profile.awards.map((award) => (
              <div
                key={award.id}
                style={{
                  paddingBottom: 'var(--space-3)',
                  borderBottom: '1px solid var(--color-border-hairline)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <div style={{ fontWeight: 600 }}>{award.title}</div>
                <div className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
                  {award.organization}
                  {award.year && !isNeedsMarker(award.year) ? ` · ${award.year}` : ''}
                </div>
                <p style={{ fontSize: 'var(--text-ui-sm)' }}>{award.description}</p>
                {award.year && isNeedsMarker(award.year) && (
                  <div className="no-print">
                    <NeedsNote value={award.year} label="YEAR" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Tech Tree — Skills & Languages */}
        <section aria-labelledby="about-skills-heading" className="bracket-frame" style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          <div>
            <span className="field-label">TECH TREE // CAPABILITIES</span>
            <h2 id="about-skills-heading" style={{ fontSize: 'var(--text-heading-sm)', marginTop: 4 }}>
              Skills & Languages
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 'var(--space-4)' }}>
            {(
              [
                ['Game Production', profile.skills.gameProduction],
                ['Engines', profile.skills.engines],
                ['Programming & Shaders', profile.skills.programming],
                ['Software & Tooling', profile.skills.software],
                ['Languages', profile.languages],
              ] as const
            ).map(([group, items]) => (
              <div key={group} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="field-label">{group}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {items.map((item) => (
                    <span key={item} className="badge">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Playtest Achievements Index */}
        <section aria-labelledby="about-achievements-heading" className="bracket-frame no-print" style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
            <div>
              <span className="field-label">LOCAL ACHIEVEMENTS // {achievements.totalCount} TOTAL ({achievements.hiddenCount} HIDDEN)</span>
              <h2 id="about-achievements-heading" style={{ fontSize: 'var(--text-heading-sm)', marginTop: 4 }}>
                Playtest Achievements
              </h2>
            </div>
            <Link href="/lab" className="btn btn-sm">
              Open Playtest Report →
            </Link>
          </div>
          <p className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
            {achievements.storageRule}
          </p>
        </section>
      </div>
    </>
  );
}
