import { extractNeedsText, isNeedsMarker } from '@/lib/content';

export function NeedsNote({ value, label = 'PENDING OWNER INPUT' }: { value: string; label?: string }) {
  const text = isNeedsMarker(value) ? extractNeedsText(value) : value;
  return (
    <span className="needs-note" role="note">
      <span className="needs-tag">[{label}]</span>
      <span>{text}</span>
    </span>
  );
}
