import { describe, expect, it } from 'vitest';
import {
  getAchievementsContent,
  getAllProjects,
  getArtContent,
  getCopy,
  getLabContent,
  getPlayingContent,
  getProfile,
  getPublicContactChannels,
} from '@/lib/content';

const BANNED_WORDS = [
  'passionate',
  'seamless',
  'elevate',
  'unleash',
  'cutting-edge',
  'synergy',
];

const OLD_SITE_BUGS = ['porfolio', 'devloper', 'ai design', 'inquries', 'example@example.com', '123456789'];

describe('Content integrity & zero-fabrication guardrails', () => {
  it('loads all 8 projects in hub order with client IP illustrative flags', () => {
    const projects = getAllProjects();
    expect(projects).toHaveLength(8);
    expect(projects[0]?.slug).toBe('thunder-warrior');
    expect(projects[0]?.toy.illustrative).toBe(true);
    expect(projects[1]?.slug).toBe('soccer-super-striker');
    expect(projects[1]?.toy.illustrative).toBe(true);
  });

  it('keeps production playing.json strictly in empty state (never dev fixture)', () => {
    const playing = getPlayingContent();
    expect(playing.__devOnly).toBeUndefined();
    expect(playing.isEmptyProductionState).toBe(true);
    expect(playing.nowPlaying).toHaveLength(0);
    expect(playing.hallOfFame).toHaveLength(0);
  });

  it('keeps phone number out of public HTML contact channels per §6.10', () => {
    const channels = getPublicContactChannels();
    expect(channels.some((c) => c.type === 'phone')).toBe(false);
    expect(channels.some((c) => c.type === 'email' && c.value === 'karthicchandran33@gmail.com')).toBe(true);
  });

  it('contains zero banned buzzwords and zero old-site typos across user-facing content JSON', () => {
    const projectsUserFacing = getAllProjects().map(({ tagFixesApplied: _audit, ...rest }) => rest);
    const blob = JSON.stringify({
      copy: getCopy(),
      profile: getProfile(),
      projects: projectsUserFacing,
      lab: getLabContent(),
      art: getArtContent(),
      playing: getPlayingContent(),
      achievements: getAchievementsContent(),
    }).toLowerCase();

    for (const word of BANNED_WORDS) {
      expect(blob.includes(word), `Found banned word: ${word}`).toBe(false);
    }

    for (const bug of OLD_SITE_BUGS) {
      if (bug === 'ai design') {
        const raw = JSON.stringify(projectsUserFacing);
        expect(raw.includes('Ai Design')).toBe(false);
      } else {
        expect(blob.includes(bug), `Found old site bug string: ${bug}`).toBe(false);
      }
    }
  });
});
