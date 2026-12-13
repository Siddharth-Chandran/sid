import type {
  AchievementsContent,
  ArtContent,
  CopyContent,
  LabContent,
  LocalesConfig,
  PlayingContent,
  ProfileContent,
  ProjectCaseStudy,
  ProjectsIndex,
} from '@content/schema';

import localesJson from '@content/locales.json';
import copyEnJson from '@content/en/copy.json';
import profileEnJson from '@content/en/profile.json';
import labEnJson from '@content/en/lab.json';
import artEnJson from '@content/en/art.json';
import playingEnJson from '@content/en/playing.json';
import achievementsEnJson from '@content/en/achievements.json';
import projectsIndexEnJson from '@content/en/projects/index.json';

import p01 from '@content/en/projects/01-thunder-warrior.json';
import p02 from '@content/en/projects/02-soccer-super-striker.json';
import p03 from '@content/en/projects/03-teli-x-pot.json';
import p04 from '@content/en/projects/04-root-in-love.json';
import p05 from '@content/en/projects/05-bone-voyage.json';
import p06 from '@content/en/projects/06-press-start-to-play.json';
import p07 from '@content/en/projects/07-top-of-tetris.json';
import p08 from '@content/en/projects/08-moon-is-cheese.json';

const PROJECTS_LIST: ProjectCaseStudy[] = [
  p01 as ProjectCaseStudy,
  p02 as ProjectCaseStudy,
  p03 as ProjectCaseStudy,
  p04 as ProjectCaseStudy,
  p05 as ProjectCaseStudy,
  p06 as ProjectCaseStudy,
  p07 as ProjectCaseStudy,
  p08 as ProjectCaseStudy,
].sort((a, b) => a.order - b.order);

const PROJECTS_BY_SLUG = new Map<string, ProjectCaseStudy>(
  PROJECTS_LIST.map((project) => [project.slug, project])
);

export const WORLD_PALETTES: Record<
  string,
  { surface: string; primary: string; secondary: string; ink: string }
> = {
  'thunder-warrior': {
    surface: '#171C22',
    primary: '#F5A623',
    secondary: '#38A3A5',
    ink: '#F7F3E8',
  },
  'soccer-super-striker': {
    surface: '#132A1E',
    primary: '#35B558',
    secondary: '#F2B705',
    ink: '#F5F7F2',
  },
  'teli-x-pot': {
    surface: '#1F1917',
    primary: '#E85D3F',
    secondary: '#24B5B0',
    ink: '#F7EFE6',
  },
  'root-in-love': {
    surface: '#1D1712',
    primary: '#6CCB5F',
    secondary: '#4BB3E3',
    ink: '#F4EFE6',
  },
  'bone-voyage': {
    surface: '#1C1214',
    primary: '#F05945',
    secondary: '#F2C14E',
    ink: '#F2ECE1',
  },
  'press-start-to-play': {
    surface: '#141918',
    primary: '#F4D03F',
    secondary: '#F06459',
    ink: '#EDF0E6',
  },
  'top-of-tetris': {
    surface: '#151B24',
    primary: '#2EC4B6',
    secondary: '#F39237',
    ink: '#EAEFF5',
  },
  'moon-is-cheese': {
    surface: '#141A24',
    primary: '#F4C44E',
    secondary: '#E38B3B',
    ink: '#FAF3DF',
  },
};

export function getLocalesConfig(): LocalesConfig {
  return localesJson as LocalesConfig;
}

export function getCopy(): CopyContent {
  return copyEnJson as CopyContent;
}

export function getProfile(): ProfileContent {
  return profileEnJson as ProfileContent;
}

export function getLabContent(): LabContent {
  return labEnJson as LabContent;
}

export function getArtContent(): ArtContent {
  return artEnJson as ArtContent;
}

/**
 * Strictly loads production playing.json.
 * playing.dev.json is NEVER imported or exposed in production code.
 */
export function getPlayingContent(): PlayingContent {
  const data = playingEnJson as PlayingContent;
  if (data.__devOnly) {
    throw new Error('Production playing content must never load dev-only fixture.');
  }
  return data;
}

export function getAchievementsContent(): AchievementsContent {
  return achievementsEnJson as AchievementsContent;
}

export function getProjectsIndex(): ProjectsIndex {
  return projectsIndexEnJson as ProjectsIndex;
}

export function getAllProjects(): ProjectCaseStudy[] {
  return PROJECTS_LIST;
}

export function getTopProjects(count = 3): ProjectCaseStudy[] {
  return PROJECTS_LIST.slice(0, count);
}

export function getProjectBySlug(slug: string): ProjectCaseStudy | null {
  return PROJECTS_BY_SLUG.get(slug) ?? null;
}

export function getAllProjectSlugs(): string[] {
  return PROJECTS_LIST.map((p) => p.slug);
}

export function isNeedsMarker(value: unknown): value is `[[NEEDS: ${string}]]` {
  return typeof value === 'string' && value.startsWith('[[NEEDS:') && value.endsWith(']]');
}

export function extractNeedsText(value: string): string {
  return value.replace(/^\[\[NEEDS:\s*/, '').replace(/\]\]$/, '').trim();
}

export function getWorldPalette(slug: string) {
  return (
    WORLD_PALETTES[slug] ?? {
      surface: '#1A1C22',
      primary: '#C6F432',
      secondary: '#8A8F98',
      ink: '#E9E7E1',
    }
  );
}

export function getPublicContactChannels() {
  const profile = getProfile();
  return profile.contact.channels.filter(
    (ch) => !ch.pdfOnly && ch.type !== 'old-portfolio'
  );
}
