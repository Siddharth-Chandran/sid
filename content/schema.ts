/**
 * Strict i18n-ready TypeScript content schema for Karthic Chandran's portfolio.
 * Zero-fabrication rule: unknown fields use `[[NEEDS: ...]]` markers or explicit
 * placeholder types rather than invented data.
 */

export type LocaleCode = 'en' | 'hi' | 'ml' | 'ta';

export type LocaleStatus = 'active' | 'planned';

export interface LocaleMeta {
  code: LocaleCode;
  name: string;
  nativeName: string;
  direction: 'ltr' | 'rtl';
  status: LocaleStatus;
  fallback: LocaleCode;
}

export interface LocalesConfig {
  defaultLocale: LocaleCode;
  activeLocales: LocaleCode[];
  locales: LocaleMeta[];
}

export type NeedsMarker = `[[NEEDS: ${string}]]`;

export type MaybeNeeds<T> = T | NeedsMarker;

export type ProjectTrack = 'Client' | 'Personal' | 'Jam';

export type LinkActionType = 'Play' | 'Watch' | 'Read' | NeedsMarker;

export type DesignXrayMode = 'Final' | 'Blockout' | 'Systems' | 'Numbers';

export interface ProjectLink {
  label: string;
  url: string;
  actionType: LinkActionType;
  platform?: string;
  ownershipNote?: string;
  needsConfirmation?: boolean;
}

export interface ProjectMediaSlot {
  id: string;
  kind: 'image' | 'gif' | 'video' | 'youtube' | 'model-glb';
  src: MaybeNeeds<string>;
  alt: string;
  caption?: string;
  xrayMode?: DesignXrayMode;
  youtubeId?: string;
}

export interface ProjectSnapshot {
  role: MaybeNeeds<string>;
  teamSize: MaybeNeeds<string>;
  duration: MaybeNeeds<string>;
  engine: MaybeNeeds<string>;
  platforms: string[];
  status: MaybeNeeds<string>;
  releaseDate: MaybeNeeds<string>;
  links: ProjectLink[];
}

export interface ProjectCoreLoop {
  summary: string;
  diagramType: 'animated-drawn';
  nodes: string[];
  edges: Array<{
    from: string;
    to: string;
    label?: string;
  }>;
  notes?: string;
}

export interface ProjectSystemEntry {
  name: string;
  summary: string;
  instrumentId?: string;
  details: MaybeNeeds<string>;
}

export interface ProjectLevelsModule {
  summary: MaybeNeeds<string>;
  supportsXray: boolean;
  xrayModes: DesignXrayMode[];
  blockoutMedia: ProjectMediaSlot[];
  finalMedia: ProjectMediaSlot[];
}

export interface ProjectNumbersModule {
  approved: boolean;
  illustrativeOnly: boolean;
  note: string;
  tables: Array<{
    title: string;
    columns: string[];
    rows: Array<Array<string | number>>;
  }>;
}

export interface ProjectIterationEntry {
  stage: string;
  observation: MaybeNeeds<string>;
  change: MaybeNeeds<string>;
}

export interface ProjectOutcomeModule {
  outcome: MaybeNeeds<string>;
  whatIdChange: MaybeNeeds<string>;
}

export interface ProjectCreditsModule {
  credits: Array<{
    name: string;
    role: MaybeNeeds<string>;
  }>;
  links: ProjectLink[];
}

export interface ProjectToySpec {
  id: string;
  title: string;
  concept: string;
  illustrative: boolean;
  controlsHint: string;
  designNote: string;
  unconfirmedRules?: NeedsMarker[];
}

export interface ProjectCaseStudy {
  slug: string;
  order: number;
  title: string;
  titleNote?: string;
  track: ProjectTrack;
  award?: string;
  shortSummary: string;
  disciplines: string[];
  tagFixesApplied: string[];
  toy: ProjectToySpec;
  mediaSlots: ProjectMediaSlot[];
  modules: {
    snapshot: ProjectSnapshot;
    problem: MaybeNeeds<string>;
    pillars: MaybeNeeds<string[]>;
    coreLoop: ProjectCoreLoop;
    systems: ProjectSystemEntry[];
    levels: ProjectLevelsModule;
    numbers: ProjectNumbersModule;
    iterationLog: ProjectIterationEntry[];
    outcome: ProjectOutcomeModule;
    creditsAndLinks: ProjectCreditsModule;
  };
}

export interface ProjectIndexItem {
  slug: string;
  order: number;
  title: string;
  track: ProjectTrack;
  award?: string;
  disciplines: string[];
  platforms: string[];
  illustrativeToy: boolean;
  shortSummary: string;
  file: string;
}

export interface ProjectsIndex {
  locale: LocaleCode;
  orderBasis: string;
  projects: ProjectIndexItem[];
}

export interface ExperienceEntry {
  id: string;
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  highlights: string[];
  metricsNote: string;
}

export interface EducationEntry {
  id: string;
  degree: string;
  institution: string;
  startYear: string;
  endYear: string;
  graduationProjectTitle: string;
}

export interface AwardEntry {
  id: string;
  title: string;
  organization: string;
  year?: string;
  projectSlug?: string;
  description: string;
}

export interface ContactChannel {
  type: 'email' | 'phone' | 'itch' | 'linkedin' | 'old-portfolio';
  label: string;
  value: string;
  href?: string;
  pdfOnly?: boolean;
  note?: string;
}

export interface ProfileContent {
  locale: LocaleCode;
  name: string;
  role: string;
  location: string;
  taglines: {
    oldSiteVerbatim: string;
    draftPositioning: string;
    draftApprovalStatus: NeedsMarker;
    positioningEdgeSummary: string;
  };
  resume: {
    localPdfPath: string;
    sourceNote: string;
    gapMarker: NeedsMarker;
  };
  contact: {
    email: string;
    phone: string;
    phoneDisplayRule: {
      pdfOnly: boolean;
      reason: string;
      gapMarker: NeedsMarker;
    };
    channels: ContactChannel[];
  };
  experience: ExperienceEntry[];
  education: EducationEntry[];
  awards: AwardEntry[];
  skills: {
    gameProduction: string[];
    engines: string[];
    programming: string[];
    software: string[];
  };
  languages: string[];
}

export interface LabParameter {
  key: string;
  label: string;
  unit?: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  description: string;
}

export interface LabInstrument {
  id:
    | 'rubber-band-racer'
    | 'economy-faucet-sink'
    | 'difficulty-vs-skill'
    | 'spline-track-builder'
    | 'formation-intent-sandbox';
  priority: 'P1' | 'P2';
  title: string;
  relatedProjectSlug: string;
  illustrative: true;
  illustrativeNotice: string;
  summary: string;
  shippedWorkCaption: NeedsMarker;
  parameters: LabParameter[];
  exportableJson: true;
}

export interface LabContent {
  locale: LocaleCode;
  title: string;
  subtitle: string;
  instruments: LabInstrument[];
}

export interface PlayingGameEntry {
  title: string;
  platform?: string;
  statusNote?: string;
  hoursOrProgress?: string;
}

export interface DesignLessonEntry {
  game: string;
  lesson: string;
}

export interface PlayingContent {
  locale: LocaleCode;
  __devOnly?: boolean;
  devNotice?: string;
  isEmptyProductionState: boolean;
  emptyStateCopy: {
    heading: string;
    body: string;
    gapMarker: NeedsMarker;
  };
  nowPlayingMax: 3;
  nowPlaying: PlayingGameEntry[];
  hallOfFameMax: 10;
  hallOfFame: PlayingGameEntry[];
  genreRadar: Array<{
    genre: string;
    score: number;
  }>;
  designLessonsIStole: DesignLessonEntry[];
  controllerPreference: MaybeNeeds<string>;
  gamingTimeline: Array<{
    era: string;
    note: string;
  }>;
}

export interface ArtGalleryCollection {
  id: '3d-models' | 'stop-motion';
  title: string;
  behanceGalleryId: string;
  behanceUrl: string;
  description: string;
  viewerType: 'glb-viewer' | 'frame-sequence';
  assetSlots: Array<{
    id: string;
    title: MaybeNeeds<string>;
    src: MaybeNeeds<string>;
    poster: MaybeNeeds<string>;
  }>;
}

export interface ArtContent {
  locale: LocaleCode;
  title: string;
  subtitle: string;
  collections: ArtGalleryCollection[];
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  hidden: boolean;
  triggerHint: string;
  draftVoiceApproval: NeedsMarker;
}

export interface AchievementsContent {
  locale: LocaleCode;
  totalCount: number;
  hiddenCount: number;
  approvalStatus: NeedsMarker;
  storageRule: string;
  items: AchievementItem[];
}

export interface PlaytestArchetype {
  id: 'mapper' | 'tinkerer' | 'speedrunner' | 'completionist' | 'reader';
  name: string;
  summary: string;
  criteriaNote: string;
}

export interface CopyContent {
  locale: LocaleCode;
  draftApprovalStatus: NeedsMarker;
  meta: {
    siteTitle: string;
    siteDescription: string;
    noscriptNotice: string;
  };
  boot: {
    lines: string[];
    graphicsLabel: string;
    graphicsOptions: string[];
    calmModeLabel: string;
    calmModeDescription: string;
    recruiterModeLabel: string;
    recruiterModeDescription: string;
    photosensitivityNote: string;
  };
  titleScreen: {
    pressStart: string;
    subtitle: string;
    skipToPortfolio: string;
    inputPromptKeyboardMouse: string;
    inputPromptTouch: string;
    inputPromptGamepad: string;
  };
  overworld: {
    hint: string;
    fastTravelHint: string;
    parallelDomListHeading: string;
    illustrativeBadge: string;
    openCaseStudyCta: string;
    designNoteLabel: string;
  };
  pauseMenu: {
    title: string;
    resumeLabel: string;
    tabs: Array<{
      id:
        | 'graphics'
        | 'sound'
        | 'motion'
        | 'controls'
        | 'access'
        | 'fast-travel'
        | 'resume';
      label: string;
      description: string;
    }>;
  };
  recruiterMode: {
    bannerLabel: string;
    exitLabel: string;
    headline: string;
    summary: string;
    topProjectsHeading: string;
    downloadResumeLabel: string;
    contactCtaLabel: string;
  };
  caseStudyHeadings: {
    snapshot: string;
    problem: string;
    pillars: string;
    coreLoop: string;
    systems: string;
    levels: string;
    numbers: string;
    iterationLog: string;
    outcome: string;
    creditsAndLinks: string;
    ownedHeading: string;
    testersDidHeading: string;
    changedHeading: string;
    changeNowHeading: string;
    xrayModes: Record<DesignXrayMode, string>;
  };
  contact: {
    heading: string;
    continueCountdownLine: string;
    promptCopy: string;
    formLabels: {
      name: string;
      email: string;
      message: string;
      submit: string;
    };
    copyEmailLabel: string;
    emailCopiedFeedback: string;
  };
  notFound: {
    code: string;
    heading: string;
    body: string;
    backToOverworld: string;
    openLevelSelect: string;
  };
  footer: {
    line: string;
    privacyNote: string;
  };
  playtestReport: {
    title: string;
    subtitle: string;
    localOnlyNotice: string;
    shareImageCta: string;
    archetypes: PlaytestArchetype[];
  };
}
