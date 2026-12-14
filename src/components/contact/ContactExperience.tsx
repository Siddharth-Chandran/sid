'use client';

import { useEffect, useState, type FormEvent } from 'react';
import type { ContactChannel, CopyContent } from '@content/schema';
import { usePlaytestStore } from '@/lib/store';

interface ContactExperienceProps {
  copy: CopyContent['contact'];
  email: string;
  publicChannels: ContactChannel[];
}

export function ContactExperience({
  copy,
  email,
  publicChannels,
}: ContactExperienceProps) {
  const motionMode = usePlaytestStore((s) => s.motionMode);
  const unlockAchievement = usePlaytestStore((s) => s.unlockAchievement);

  const [countdown, setCountdown] = useState(9);
  const [copied, setCopied] = useState(false);

  const [name, setName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  // Decorative non-blocking Continue? countdown
  useEffect(() => {
    if (motionMode !== 'normal') return;
    if (countdown <= 0) {
      unlockAchievement('zero-timer-bluff');
      return;
    }
    const timer = window.setTimeout(() => {
      setCountdown((prev) => Math.max(0, prev - 1));
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [countdown, motionMode, unlockAchievement]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      // mailto link is right beside it
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    setStatusMessage(null);

    try {
      const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
      const response = await fetch(`${basePath}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email: senderEmail,
          message,
          website,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json') || response.status === 404 || response.status === 405) {
        setStatusMessage({
          kind: 'success',
          text: `Static preview mode — no mail server is running here. Email Karthic directly at ${email} or use the copy button above.`,
        });
        return;
      }

      const data = (await response.json()) as {
        ok: boolean;
        message?: string;
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok || !data.ok) {
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        setStatusMessage({
          kind: 'error',
          text: data.error || 'Could not submit your message. Please email Karthic directly.',
        });
      } else {
        setStatusMessage({
          kind: 'success',
          text: data.message || 'Message received.',
        });
        setName('');
        setSenderEmail('');
        setMessage('');
      }
    } catch {
      setStatusMessage({
        kind: 'error',
        text: `Network error while sending. Please email ${email} directly.`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="container"
      style={{
        paddingBlock: 'var(--space-12)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-8)',
      }}
    >
      {/* Continue? Decorative Header */}
      <header style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-3)' }}>
          <span className="badge badge-accent">CONTACT // DIRECT</span>
          <span
            className="pixel-accent"
            aria-hidden="true"
            style={{ color: 'var(--color-accent)', fontSize: '1.25rem' }}
          >
            {countdown > 0 ? `0${countdown}` : '00'}
          </span>
        </div>
        <h1>{copy.heading}</h1>
        <p className="mono" style={{ fontSize: 'var(--text-mono-md)', color: 'var(--color-accent)' }}>
          {copy.continueCountdownLine}
        </p>
        <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-body-lg)' }}>
          {copy.promptCopy}
        </p>
      </header>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
          gap: 'var(--space-8)',
          alignItems: 'start',
        }}
      >
        {/* Contact Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="bracket-frame"
          style={{
            padding: 'var(--space-6)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-4)',
          }}
        >
          {/* Hidden Honeypot field */}
          <div style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }} aria-hidden="true">
            <label htmlFor="contact-website">Website</label>
            <input
              id="contact-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label htmlFor="contact-name" className="field-label">
              {copy.formLabels.name}
            </label>
            <input
              id="contact-name"
              name="name"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              className="field-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={fieldErrors.name ? 'true' : 'false'}
              aria-describedby={fieldErrors.name ? 'contact-name-error' : undefined}
            />
            {fieldErrors.name && (
              <span id="contact-name-error" className="field-error" role="alert">
                {fieldErrors.name}
              </span>
            )}
          </div>

          <div className="field-group">
            <label htmlFor="contact-email" className="field-label">
              {copy.formLabels.email}
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="field-input"
              value={senderEmail}
              onChange={(e) => setSenderEmail(e.target.value)}
              aria-invalid={fieldErrors.email ? 'true' : 'false'}
              aria-describedby={fieldErrors.email ? 'contact-email-error' : undefined}
            />
            {fieldErrors.email && (
              <span id="contact-email-error" className="field-error" role="alert">
                {fieldErrors.email}
              </span>
            )}
          </div>

          <div className="field-group">
            <label htmlFor="contact-message" className="field-label">
              {copy.formLabels.message}
            </label>
            <textarea
              id="contact-message"
              name="message"
              required
              minLength={10}
              className="field-textarea"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              aria-invalid={fieldErrors.message ? 'true' : 'false'}
              aria-describedby={fieldErrors.message ? 'contact-message-error' : undefined}
            />
            {fieldErrors.message && (
              <span id="contact-message-error" className="field-error" role="alert">
                {fieldErrors.message}
              </span>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
            style={{ alignSelf: 'flex-start' }}
          >
            {submitting ? 'Sending…' : copy.formLabels.submit}
          </button>

          {statusMessage && (
            <div
              role="status"
              aria-live="polite"
              style={{
                padding: 'var(--space-3) var(--space-4)',
                border: `1px solid ${statusMessage.kind === 'error' ? 'var(--color-rare)' : 'var(--color-accent)'}`,
                backgroundColor: 'var(--color-bg-elevated)',
                fontSize: 'var(--text-ui-sm)',
              }}
            >
              {statusMessage.text}
            </div>
          )}
        </form>

        {/* Direct Links & One-Click Email Copy (NO public phone per §6.10) */}
        <aside
          className="bracket-frame"
          style={{
            padding: 'var(--space-6)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-4)',
          }}
        >
          <span className="field-label">DIRECT CHANNELS</span>
          <h2 style={{ fontSize: 'var(--text-heading-sm)' }}>Reach Karthic directly</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div
              style={{
                padding: 'var(--space-4)',
                backgroundColor: 'var(--color-bg-elevated)',
                border: '1px solid var(--color-border-hairline)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-3)',
              }}
            >
              <div className="field-label">Email</div>
              <div className="mono" style={{ fontSize: 'var(--text-mono-md)', wordBreak: 'break-all' }}>
                {email}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleCopyEmail}>
                  {copied ? copy.emailCopiedFeedback : copy.copyEmailLabel}
                </button>
                <a href={`mailto:${email}`} className="btn btn-sm">
                  Open Mail App
                </a>
              </div>
            </div>

            {publicChannels
              .filter((ch) => ch.type !== 'email' && ch.href)
              .map((ch) => (
                <a
                  key={ch.type}
                  href={ch.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn"
                  style={{ justifyContent: 'space-between' }}
                >
                  <span>{ch.label}</span>
                  <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
                    {ch.value} →
                  </span>
                </a>
              ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
