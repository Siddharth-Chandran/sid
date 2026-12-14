'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { CopyContent, ProfileContent, ProjectCaseStudy } from '@content/schema';
import { usePlaytestStore, type AppMode } from '@/lib/store';
import type { QualityTierSetting } from '@/lib/quality/adaptiveQualityManager';
import { getWorldPalette } from '@/lib/content';
import { InputGlyph } from '@/components/icons';
import { NeedsNote } from '@/components/chrome/NeedsNote';

interface HomeExperienceProps {
  copy: CopyContent;
  profile: ProfileContent;
  projects: ProjectCaseStudy[];
  initialMode?: AppMode;
}

export function HomeExperience({
  copy,
  profile,
  projects,
  initialMode = 'experience',
}: HomeExperienceProps) {
  const router = useRouter();
  const mode = usePlaytestStore((s) => s.mode);
  const setMode = usePlaytestStore((s) => s.setMode);
  const bootPhase = usePlaytestStore((s) => s.bootPhase);
  const setBootPhase = usePlaytestStore((s) => s.setBootPhase);
  const qualityTier = usePlaytestStore((s) => s.qualityTier);
  const setQualityTier = usePlaytestStore((s) => s.setQualityTier);
  const resolvedTier = usePlaytestStore((s) => s.resolvedTier);
  const motionMode = usePlaytestStore((s) => s.motionMode);
  const setMotionMode = usePlaytestStore((s) => s.setMotionMode);
  const inputDevice = usePlaytestStore((s) => s.inputDevice);
  const paintedWorlds = usePlaytestStore((s) => s.telemetry.paintedWorlds);
  const recordPaintedWorld = usePlaytestStore((s) => s.recordPaintedWorld);
  const unlockAchievement = usePlaytestStore((s) => s.unlockAchievement);
  const setFastTravelOpen = usePlaytestStore((s) => s.setFastTravelOpen);

  const [copiedEmail, setCopiedEmail] = useState(false);
  const [titleWinkStage, setTitleWinkStage] = useState<0 | 1>(0);
  const [missingTexFound, setMissingTexFound] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const isFast =
      initialMode === 'recruiter' ||
      (typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('mode') === 'fast');
    if (isFast && usePlaytestStore.getState().mode !== 'recruiter') {
      setMode('recruiter');
    }
    setHydrated(true);
  }, [initialMode, setMode]);

  const effectiveMode = hydrated ? mode : initialMode;

  const topThree = projects.slice(0, 3);
  const isReducedOrCalm = motionMode !== 'normal';

  const handlePressStartHomage = () => {
    // Playful 1-beat Press Start to Play obey-then-subvert homage (non-blocking, instant on 2nd press)
    if (titleWinkStage === 0) {
      setTitleWinkStage(1);
      unlockAchievement('third-place-first-try');
      return;
    }
    setBootPhase('overworld');
  };

  const handleMissingTextureEgg = () => {
    setMissingTexFound(true);
    unlockAchievement('missing-texture');
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.contact.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2400);
    } catch {
      // Fallback: mailto link is directly beside it
    }
  };

  const showRecruiter = !hydrated || effectiveMode === 'recruiter';
  const showExperience = !hydrated || effectiveMode !== 'recruiter';

  return (
    <>
      {/* RECRUITER MODE (?mode=fast) — Zero WebGL, High-Contrast Light Drafting, <30s scan */}
      {showRecruiter && (
        <div key="recruiter-root" className="recruiter-mode-root">
          <div className="recruiter-banner">
          <div className="recruiter-banner-inner">
            <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-accent)', fontWeight: 600 }}>
              {copy.recruiterMode.bannerLabel}
            </span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setMode('experience');
                router.replace('/');
              }}
            >
              {copy.recruiterMode.exitLabel}
            </button>
          </div>
        </div>

        <div className="container" style={{ paddingBlock: 'var(--space-12)', display: 'flex', flexDirection: 'column', gap: 'var(--space-12)' }}>
          {/* Hero Summary + Instant Actions */}
          <section
            aria-labelledby="recruiter-hero-heading"
            style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              <span className="badge badge-accent">{profile.role}</span>
              <span className="badge">{profile.location}</span>
              <span className="badge">10+ 3D Games Shipped</span>
            </div>
            <h1 id="recruiter-hero-heading">{copy.recruiterMode.headline}</h1>
            <p style={{ fontSize: 'var(--text-body-lg)', color: 'var(--color-text-muted)' }}>
              {copy.recruiterMode.summary}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', marginTop: 'var(--space-2)' }}>
              <Link href="/about" className="btn btn-primary">
                View Résumé & Save File
              </Link>
              <Link href="/work" className="btn">
                All 8 Case Studies
              </Link>
              <Link href="/contact" className="btn">
                {copy.recruiterMode.contactCtaLabel}
              </Link>
              <button type="button" className="btn" onClick={handleCopyEmail}>
                {copiedEmail ? copy.contact.emailCopiedFeedback : `Copy ${profile.contact.email}`}
              </button>
            </div>
            <div>
              <NeedsNote value={profile.resume.gapMarker} label="HOSTED PDF" />
            </div>
          </section>

          {/* Top 3 Selected Projects */}
          <section aria-labelledby="top-projects-heading" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              <h2 id="top-projects-heading">{copy.recruiterMode.topProjectsHeading}</h2>
              <Link href="/work" className="mono" style={{ fontSize: 'var(--text-mono-xs)' }}>
                View all 8 projects →
              </Link>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
                gap: 'var(--space-6)',
              }}
            >
              {topThree.map((project) => {
                const palette = getWorldPalette(project.slug);
                return (
                  <article
                    key={project.slug}
                    className="bracket-frame"
                    style={{
                      padding: 'var(--space-6)',
                      borderLeft: `4px solid ${palette.surface}`,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 'var(--space-4)',
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                        <span
                          className="badge"
                          style={{ backgroundColor: palette.surface, color: palette.ink, borderColor: palette.surface }}
                        >
                          0{project.order} · {project.track}
                        </span>
                        {project.toy.illustrative && (
                          <span className="badge badge-accent">Illustrative Toy</span>
                        )}
                      </div>
                      <h3 style={{ marginTop: 4 }}>{project.title}</h3>
                      <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-ui-sm)' }}>
                        {project.shortSummary}
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                        {project.disciplines.map((d) => (
                          <span key={d} className="badge">
                            {d}
                          </span>
                        ))}
                      </div>
                    </div>

                    <Link href={`/work/${project.slug}`} className="btn btn-sm" style={{ alignSelf: 'flex-start' }}>
                      {copy.overworld.openCaseStudyCta} →
                    </Link>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Experience & Education Snapshot */}
          <section aria-labelledby="recruiter-exp-heading" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 'var(--space-6)' }}>
            <div className="bracket-frame" style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <h2 id="recruiter-exp-heading" style={{ fontSize: 'var(--text-heading-sm)' }}>
                Experience
              </h2>
              {profile.experience.map((exp) => (
                <div key={exp.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ fontWeight: 600 }}>
                    {exp.role} · {exp.company}
                  </div>
                  <div className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
                    {exp.startDate} – {exp.endDate} · {exp.location}
                  </div>
                  <p style={{ fontSize: 'var(--text-ui-sm)', color: 'var(--color-text-muted)' }}>
                    {exp.highlights[0]}
                  </p>
                </div>
              ))}
            </div>

            <div className="bracket-frame" style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <h2 style={{ fontSize: 'var(--text-heading-sm)' }}>Education & Awards</h2>
              {profile.education.map((edu) => (
                <div key={edu.id} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <div style={{ fontWeight: 600 }}>{edu.degree}</div>
                  <div className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
                    {edu.institution} · {edu.startYear}–{edu.endYear}
                  </div>
                </div>
              ))}
              <div style={{ borderTop: '1px solid var(--color-border-hairline)', paddingTop: 'var(--space-3)' }}>
                {profile.awards.map((award) => (
                  <div key={award.id} style={{ fontSize: 'var(--text-ui-sm)', marginBottom: 4 }}>
                    <strong>{award.title}</strong> ({award.organization})
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
      )}

      {/* EXPERIENCE MODE — Boot Calibration -> PRESS START -> Overworld Blockout */}
      {showExperience && (
      <div key="experience-root" className="container experience-boot-root" style={{ paddingBlock: 'var(--space-12)', display: 'flex', flexDirection: 'column', gap: 'var(--space-12)' }}>
      {/* Stage 1: Boot Calibration & Title */}
      {bootPhase === 'boot' && (
        <section
          aria-labelledby="boot-heading"
          className="bracket-frame drafting-grid"
          style={{
            padding: 'var(--space-8)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-6)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-3)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-2)' }}>
              <span className="badge badge-accent">BOOT // CALIBRATION</span>
              <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
                TIER: {resolvedTier.toUpperCase()}
              </span>
            </div>

            {/* Figma §5.4 #5: Top-right Recruiter Mode exit uses --color-accent-tint bordered pill */}
            <button
              type="button"
              className="btn btn-sm btn-tint"
              onClick={() => {
                setMode('recruiter');
                unlockAchievement('skipped-the-tutorial');
                router.replace('/?mode=fast');
              }}
            >
              Recruiter mode (?mode=fast)
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            <h1 id="boot-heading" style={{ fontSize: 'var(--text-display-xl)' }}>
              Karthic Chandran
            </h1>
            <p className="mono" style={{ color: 'var(--color-accent)', fontSize: 'var(--text-mono-md)' }}>
              {copy.boot.lines.join(' ')}
            </p>
            <p style={{ color: 'var(--color-text-muted)' }}>{copy.titleScreen.subtitle}</p>
          </div>

          {/* Upfront Graphics, Calm Mode, and Recruiter Mode controls */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
              gap: 'var(--space-4)',
            }}
          >
            <div style={{ padding: 'var(--space-4)', backgroundColor: 'var(--color-bg-ground)', border: '1px solid var(--color-border-hairline)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <div className="field-label">{copy.boot.graphicsLabel}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-1)' }}>
                {(['auto', 'high', 'medium', 'low', 'off'] as QualityTierSetting[]).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    className={`btn btn-sm ${qualityTier === tier ? 'btn-tint' : ''}`}
                    aria-pressed={qualityTier === tier}
                    onClick={() => setQualityTier(tier)}
                  >
                    {tier.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ padding: 'var(--space-4)', backgroundColor: 'var(--color-bg-ground)', border: '1px solid var(--color-border-hairline)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
              <div>
                <div className="field-label">{copy.boot.calmModeLabel}</div>
                <p style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)', marginTop: 4 }}>
                  {copy.boot.calmModeDescription}
                </p>
              </div>
              <button
                type="button"
                className={`btn btn-sm ${motionMode === 'calm' ? 'btn-tint' : ''}`}
                aria-pressed={motionMode === 'calm'}
                onClick={() => setMotionMode(motionMode === 'calm' ? 'normal' : 'calm')}
              >
                {motionMode === 'calm' ? 'Calm Mode Active' : 'Enable Calm Mode'}
              </button>
            </div>

            <div style={{ padding: 'var(--space-4)', backgroundColor: 'var(--color-bg-ground)', border: '1px solid var(--color-border-hairline)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
              <div>
                <div className="field-label">{copy.boot.recruiterModeLabel}</div>
                <p style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)', marginTop: 4 }}>
                  {copy.boot.recruiterModeDescription}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-tint"
                onClick={() => {
                  setMode('recruiter');
                  unlockAchievement('skipped-the-tutorial');
                  router.replace('/?mode=fast');
                }}
              >
                Open Recruiter Mode (?mode=fast)
              </button>
            </div>
          </div>

          <p className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
            {copy.boot.photosensitivityNote}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-3)' }}>
            {/* Figma §5.4 #5: Solid --color-accent fill reserved exclusively for Enter playtest -> */}
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setTitleWinkStage(0);
                setBootPhase('title');
              }}
            >
              <span>Enter playtest →</span>
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setBootPhase('overworld')}
            >
              Enter Overworld Grid
            </button>
            <Link
              href="/work"
              className="btn btn-ghost"
              onClick={() => unlockAchievement('skipped-the-tutorial')}
            >
              {copy.titleScreen.skipToPortfolio} →
            </Link>
          </div>
        </section>
      )}

      {/* Stage 2: PRESS START Title — Obey-then-Subvert 1-beat homage (non-blocking) */}
      {bootPhase === 'title' && (
        <section
          aria-labelledby="title-screen-heading"
          className="bracket-frame drafting-grid"
          style={{
            padding: 'var(--space-12) var(--space-8)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: 'var(--space-6)',
          }}
        >
          <span className="badge badge-accent">THE PLAYTEST // BUILD 01</span>
          <h1 id="title-screen-heading" style={{ fontSize: 'var(--text-display-xl)' }}>
            <span className="pixel-accent">{copy.titleScreen.pressStart}</span>
          </h1>
          <p style={{ fontSize: 'var(--text-body-lg)', color: 'var(--color-text-muted)' }}>
            {copy.titleScreen.subtitle}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', color: 'var(--color-accent)' }}>
            <InputGlyph device={inputDevice} size={20} />
            <span className="mono" style={{ fontSize: 'var(--text-mono-xs)' }}>
              {titleWinkStage === 1
                ? 'Obeyed the prompt? Good instinct — press once more to enter the grid.'
                : inputDevice === 'touch'
                  ? copy.titleScreen.inputPromptTouch
                  : inputDevice === 'gamepad'
                    ? copy.titleScreen.inputPromptGamepad
                    : copy.titleScreen.inputPromptKeyboardMouse}
            </span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-3)' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handlePressStartHomage}
              style={{
                transform:
                  titleWinkStage === 1 && !isReducedOrCalm
                    ? 'translateX(12px)'
                    : undefined,
                transition: 'transform var(--dur-ui) var(--ease-out-strong), opacity var(--dur-ui) var(--ease-out-strong)',
              }}
            >
              <span className="pixel-accent">
                {titleWinkStage === 1 ? 'START PLAYTEST →' : copy.titleScreen.pressStart}
              </span>
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setBootPhase('overworld')}
            >
              Start Playtest
            </button>
            <Link
              href="/work"
              className="btn btn-ghost"
              onClick={() => unlockAchievement('skipped-the-tutorial')}
            >
              {copy.titleScreen.skipToPortfolio} →
            </Link>
            <Link
              href="/?mode=fast"
              className="btn btn-tint btn-sm"
              onClick={() => unlockAchievement('skipped-the-tutorial')}
            >
              Recruiter mode
            </Link>
          </div>
        </section>
      )}

      {/* Stage 3: Overworld — Gray-Box Blockout with Spatial Paint Reveal + Parallel Semantic DOM List */}
      <section
        aria-labelledby="overworld-heading"
        style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 'var(--space-4)' }}>
          <div style={{ minWidth: 0, flex: '1 1 300px' }}>
            <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-accent)', textTransform: 'uppercase' }}>
              OVERWORLD // {paintedWorlds.length}/8 WORLDS TEXTURED
            </span>
            <h2 id="overworld-heading" style={{ marginTop: 4 }}>
              {copy.overworld.parallelDomListHeading}
            </h2>
            <p style={{ color: 'var(--color-text-muted)', marginTop: 6 }}>
              {copy.overworld.hint}
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-2)' }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setFastTravelOpen(true, 'pointer')}
            >
              Fast Travel (/)
            </button>
            <Link href="/lab" className="btn btn-sm">
              Systems Lab
            </Link>
            <Link href="/about" className="btn btn-sm">
              Save File & Résumé
            </Link>
            {/* Hidden Missing-Texture Easter Egg (< 0.02% viewport magenta checker inside 44x44 hit target) */}
            <button
              type="button"
              className="btn btn-ghost btn-sm missing-texture-trigger"
              onClick={handleMissingTextureEgg}
              aria-label="Inspect hidden missing-texture corner pixel"
              title={missingTexFound ? 'Missing texture corner logged' : 'Unpainted corner pixel'}
              style={{ padding: 0, minWidth: 44, minHeight: 44 }}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 12 12"
                aria-hidden="true"
                style={{ display: 'block', flexShrink: 0 }}
              >
                <rect x="0" y="0" width="6" height="6" fill="var(--color-rare)" />
                <rect x="6" y="0" width="6" height="6" fill="#0C0D10" />
                <rect x="0" y="6" width="6" height="6" fill="#0C0D10" />
                <rect x="6" y="6" width="6" height="6" fill="var(--color-rare)" />
              </svg>
            </button>
          </div>
        </div>

        {missingTexFound && (
          <p
            role="status"
            className="mono"
            style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-rare)' }}
          >
            MISSING TEXTURE CORNER INSPECTED // ACHIEVEMENT UNLOCKED
          </p>
        )}

        {/* Mandatory parallel semantic DOM destination list of all 8 worlds */}
        <nav aria-label="Overworld project destinations">
          <ol
            style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
              gap: 'var(--space-4)',
            }}
          >
            {projects.map((project, idx) => {
              const palette = getWorldPalette(project.slug);
              const isPainted = paintedWorlds.includes(project.slug);

              return (
                <li key={project.slug} className="world-tile-item" data-stagger={Math.min(idx, 7)}>
                  <article
                    className="bracket-frame world-tile"
                    onMouseEnter={() => recordPaintedWorld(project.slug)}
                    onFocus={() => recordPaintedWorld(project.slug)}
                    style={{
                      height: '100%',
                      padding: 'var(--space-6)',
                      backgroundColor: isPainted ? palette.surface : 'var(--color-bg-surface)',
                      color: isPainted ? palette.ink : 'var(--color-text-primary)',
                      borderTop: `3px solid ${isPainted ? palette.primary : 'var(--color-border-interactive)'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 'var(--space-4)',
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <span
                          className="mono"
                          style={{
                            fontSize: 'var(--text-mono-xs)',
                            color: isPainted ? palette.primary : 'var(--color-text-muted)',
                          }}
                        >
                          WORLD 0{project.order} · {project.track.toUpperCase()}
                        </span>
                        <span className="badge">
                          {isPainted ? 'TEXTURED' : 'GRAY-BOX'}
                        </span>
                      </div>

                      <h3 style={{ color: isPainted ? palette.ink : 'var(--color-text-primary)' }}>
                        {project.title}
                      </h3>

                      {project.award && (
                        <span className="badge badge-accent" style={{ alignSelf: 'flex-start' }}>
                          {project.award}
                        </span>
                      )}

                      <p
                        style={{
                          fontSize: 'var(--text-ui-sm)',
                          color: isPainted ? palette.ink : 'var(--color-text-muted)',
                          opacity: isPainted ? 0.9 : 1,
                        }}
                      >
                        {project.shortSummary}
                      </p>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)' }}>
                      {project.toy.illustrative && (
                        <span className="badge badge-accent">{copy.overworld.illustrativeBadge}</span>
                      )}
                      <Link
                        href={`/work/${project.slug}`}
                        className="btn btn-sm"
                        onClick={() => recordPaintedWorld(project.slug)}
                      >
                        {copy.overworld.openCaseStudyCta} →
                      </Link>
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </nav>
      </section>
    </div>
      )}
    </>
  );
}
