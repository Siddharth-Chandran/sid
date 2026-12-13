import type { ComponentType } from 'react';
import type { DesignXrayMode, ProjectCaseStudy } from '@content/schema';
import type { ResolvedQualityTier } from '@/lib/quality/adaptiveQualityManager';

export interface InteractiveToyProps {
  project: ProjectCaseStudy;
  xrayMode: DesignXrayMode;
  qualityTier: ResolvedQualityTier;
  calmMode: boolean;
  onInteract: () => void;
}

const toyRegistry = new Map<string, ComponentType<InteractiveToyProps>>();

/**
 * Phase 4 Extension Seam:
 * Register each of the 8 interactive toys by project slug.
 * ToySlot renders the registered toy automatically when WebGL/interactive mode is active.
 */
export function registerProjectToy(
  slug: string,
  component: ComponentType<InteractiveToyProps>
): void {
  toyRegistry.set(slug, component);
}

export function getRegisteredProjectToy(
  slug: string
): ComponentType<InteractiveToyProps> | null {
  return toyRegistry.get(slug) ?? null;
}
