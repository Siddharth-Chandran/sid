import type { SVGProps } from 'react';
import type { InputDevice } from '@/lib/store';

type IconProps = SVGProps<SVGSVGElement> & {
  size?: number;
};

const baseProps = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'square' as const,
  strokeLinejoin: 'miter' as const,
  'aria-hidden': true as const,
});

/**
 * Authored natively at 16x16 (viewBox="0 0 16 16", flexShrink: 0)
 * per FIGMA_HANDOFF.md §5.4 #4 so HUD crosshair ticks never clip.
 */
export function CrosshairIcon({ size = 16, style, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      style={{ flexShrink: 0, display: 'block', ...style }}
      {...props}
    >
      <circle cx="8" cy="8" r="3.5" />
      <path d="M8 1.25v2.25M8 12.5v2.25M1.25 8h2.25M12.5 8h2.25" />
    </svg>
  );
}

export function PauseIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <rect x="6" y="4" width="4" height="16" />
      <rect x="14" y="4" width="4" height="16" />
    </svg>
  );
}

export function FastTravelIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M4 12h14M13 6l6 6-6 6" />
      <path d="M4 6v12" />
    </svg>
  );
}

export function TrophyIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M7 4h10v6a5 5 0 0 1-10 0V4Z" />
      <path d="M7 6H4v3a3 3 0 0 0 3 3M17 6h3v3a3 3 0 0 1-3 3" />
      <path d="M12 15v5M8 20h8" />
    </svg>
  );
}

export function PlayIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <polygon points="7,5 19,12 7,19" />
    </svg>
  );
}

export function WatchIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <rect x="3" y="5" width="18" height="14" />
      <polygon points="10,9 15,12 10,15" />
    </svg>
  );
}

export function ReadIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M4 5h16v14H4z" />
      <path d="M8 9h8M8 13h8M8 16h5" />
    </svg>
  );
}

/**
 * Generic geometric input glyphs — never trademarked Xbox/PS/Nintendo icons.
 */
export function InputGlyph({
  device,
  size = 20,
  ...props
}: IconProps & { device: InputDevice }) {
  if (device === 'keyboard') {
    return (
      <svg {...baseProps(size)} {...props}>
        <rect x="2" y="6" width="20" height="12" />
        <path d="M6 10h2M10 10h2M14 10h4M6 14h12" />
      </svg>
    );
  }
  if (device === 'mouse') {
    return (
      <svg {...baseProps(size)} {...props}>
        <rect x="6" y="3" width="12" height="18" rx="6" />
        <path d="M12 3v7M6 10h12" />
      </svg>
    );
  }
  if (device === 'touch') {
    return (
      <svg {...baseProps(size)} {...props}>
        <circle cx="12" cy="10" r="3" />
        <path d="M12 13v7M7 10a5 5 0 0 1 10 0" />
      </svg>
    );
  }
  // Generic 4-button diamond gamepad glyph (non-trademarked)
  return (
    <svg {...baseProps(size)} {...props}>
      <circle cx="12" cy="6" r="2" />
      <circle cx="18" cy="12" r="2" />
      <circle cx="12" cy="18" r="2" fill="currentColor" />
      <circle cx="6" cy="12" r="2" />
    </svg>
  );
}
