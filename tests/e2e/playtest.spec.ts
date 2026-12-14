import { test, expect, type Page } from '@playwright/test';
import * as fs from 'node:fs';
import * as path from 'node:path';

const BRAIN_DIR =
  '/Users/sidchan/.gemini/antigravity/brain/48755875-c4c7-4b66-b99d-5cb0e9f08222';
const SCRATCH_DIR = path.join(BRAIN_DIR, 'scratch');

const ALL_SLUGS = [
  'thunder-warrior',
  'soccer-super-striker',
  'teli-x-pot',
  'root-in-love',
  'bone-voyage',
  'press-start-to-play',
  'top-of-tetris',
  'moon-is-cheese',
] as const;

const CORE_ROUTES = [
  '/',
  '/work',
  '/lab',
  '/about',
  '/art',
  '/playing',
  '/contact',
] as const;

const JSON_LD_ROUTES = new Set<string>([
  '/',
  '/about',
  ...ALL_SLUGS.map((s) => `/work/${s}`),
]);

const VIEWPORTS = [
  { name: 'desktop-1440', width: 1440, height: 900, hasTouch: false },
  { name: 'laptop-1024', width: 1024, height: 768, hasTouch: false },
  { name: 'tablet-768', width: 768, height: 1024, hasTouch: false },
  { name: 'mobile-390', width: 390, height: 844, hasTouch: true },
  { name: 'mobile-320', width: 320, height: 568, hasTouch: true },
] as const;

const OVERFLOW_ROUTES = [
  '/',
  '/?mode=fast',
  '/work/thunder-warrior',
  '/lab',
  '/about',
  '/contact',
] as const;

function attachErrorCollectors(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  return { consoleErrors, pageErrors };
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * p));
  return sorted[idx] ?? 0;
}

test.describe('THE PLAYTEST — Phase 6 Real-Browser E2E Suite', () => {
  test.beforeAll(() => {
    fs.mkdirSync(BRAIN_DIR, { recursive: true });
    fs.mkdirSync(SCRATCH_DIR, { recursive: true });
  });

  test('1. All 9 routes + 8 case studies + 404 metadata, JSON-LD, and zero errors', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);
    const seenTitles = new Map<string, string>();
    const seenDescriptions = new Map<string, string>();

    const routesToCheck = [
      ...CORE_ROUTES,
      ...ALL_SLUGS.map((slug) => `/work/${slug}`),
    ];

    for (const route of routesToCheck) {
      const response = await page.goto(route, { waitUntil: 'networkidle' });
      expect(response?.status(), `HTTP 200 on ${route}`).toBe(200);

      const title = await page.title();
      expect(title.trim().length, `Non-empty <title> on ${route}`).toBeGreaterThan(0);
      expect(title.toLowerCase(), `No "Porfolio" typo on ${route}`).not.toContain('porfolio');
      expect(seenTitles.has(title), `Unique <title> on ${route} (dup of ${seenTitles.get(title)})`).toBe(false);
      seenTitles.set(title, route);

      const description = await page
        .locator('meta[name="description"]')
        .first()
        .getAttribute('content');
      expect(description?.trim().length ?? 0, `Meta description on ${route}`).toBeGreaterThan(10);
      expect(
        seenDescriptions.has(description!),
        `Unique meta description on ${route} (dup of ${seenDescriptions.get(description!)})`
      ).toBe(false);
      seenDescriptions.set(description!, route);

      if (JSON_LD_ROUTES.has(route)) {
        const jsonLdScripts = await page.locator('script[type="application/ld+json"]').all();
        expect(jsonLdScripts.length, `JSON-LD present on ${route}`).toBeGreaterThanOrEqual(1);
        const rawJson = await jsonLdScripts[0]!.textContent();
        const parsed = JSON.parse(rawJson || '{}') as Record<string, unknown>;
        expect(['Person', 'VideoGame']).toContain(parsed['@type']);
      }
    }

    // 404 check (detach console error listener for intentional 404 network response)
    expect(consoleErrors, `Console errors on valid routes: ${consoleErrors.join('; ')}`).toEqual([]);
    expect(pageErrors, `Page errors on valid routes: ${pageErrors.join('; ')}`).toEqual([]);

    const notFoundResp = await page.goto('/nonexistent-route', { waitUntil: 'networkidle' });
    expect(notFoundResp?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: /Level not found/i })).toBeVisible();
  });

  test('2. Responsive overflow (0px) and >=44px touch targets across 5 viewports', async ({
    browser,
  }) => {
    const touchTargetReport: Array<{
      viewport: string;
      route: string;
      checked: number;
      failures: string[];
    }> = [];

    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        hasTouch: vp.hasTouch,
      });
      const page = await context.newPage();
      const { consoleErrors, pageErrors } = attachErrorCollectors(page);

      for (const route of OVERFLOW_ROUTES) {
        await page.goto(route, { waitUntil: 'networkidle' });

        const metrics = await page.evaluate(() => {
          const docEl = document.documentElement;
          const scrollW = docEl.scrollWidth;
          const innerW = window.innerWidth;

          // Primary buttons & nav controls visible on screen
          const controls = Array.from(
            document.querySelectorAll<HTMLElement>(
              '.hud-bar .btn, .hud-link, main .btn-primary, main .btn, .xray-switch-btn'
            )
          ).filter((el) => {
            const rect = el.getBoundingClientRect();
            const style = window.getComputedStyle(el);
            return (
              style.display !== 'none' &&
              style.visibility !== 'hidden' &&
              rect.width > 0 &&
              rect.height > 0
            );
          });

          const smallTargets: string[] = [];
          for (const el of controls) {
            const rect = el.getBoundingClientRect();
            if (rect.width < 43.5 || rect.height < 43.5) {
              smallTargets.push(
                `${el.tagName.toLowerCase()}("${(el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 24)}") ${rect.width.toFixed(1)}x${rect.height.toFixed(1)}`
              );
            }
          }

          return {
            scrollW,
            innerW,
            checkedCount: controls.length,
            smallTargets,
          };
        });

        expect(
          metrics.scrollW,
          `Horizontal overflow on ${route} @ ${vp.name}: scrollWidth=${metrics.scrollW} > innerWidth=${metrics.innerW}`
        ).toBeLessThanOrEqual(metrics.innerW);

        expect(
          metrics.smallTargets,
          `Touch targets <44px on ${route} @ ${vp.name}: ${metrics.smallTargets.join(', ')}`
        ).toEqual([]);

        touchTargetReport.push({
          viewport: vp.name,
          route,
          checked: metrics.checkedCount,
          failures: metrics.smallTargets,
        });
      }

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
      await context.close();
    }

    fs.writeFileSync(
      path.join(SCRATCH_DIR, 'e2e-responsive.json'),
      JSON.stringify(touchTargetReport, null, 2)
    );
  });

  test('3. Recruiter Mode (/?mode=fast): zero WebGL, light theme, top 3 projects, resume & contact', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    await page.goto('/?mode=fast', { waitUntil: 'networkidle' });

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'recruiter');
    expect(await page.locator('canvas').count()).toBe(0);

    // Top 3 projects, Resume link, and Contact link immediately visible
    await expect(page.getByRole('link', { name: /View Résumé & Save File/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Contact Karthic/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Thunder Warrior' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Soccer Super Striker' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Teli x Pot' })).toBeVisible();

    await page.screenshot({
      path: path.join(BRAIN_DIR, 'shot-2-recruiter-fast.png'),
      fullPage: false,
    });

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('4. Experience Mode (/): Boot -> PRESS START -> Overworld WebGL, 120-frame FPS, 8 worlds & context-loss recovery', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    let lazyTransferBytes = 0;
    page.on('response', async (resp) => {
      try {
        const headers = resp.headers();
        const len = Number(headers['content-length'] || 0);
        if (len > 0) {
          lazyTransferBytes += len;
        }
      } catch {
        // ignore
      }
    });

    await page.goto('/', { waitUntil: 'networkidle' });

    // Boot -> Title
    await page.getByRole('button', { name: /Enter playtest/i }).click();
    await expect(page.getByRole('heading', { name: 'PRESS START', exact: true })).toBeVisible();

    // PRESS START 1-beat Press Start to Play homage -> Overworld
    const pressStartBtn = page.getByRole('button', { name: /PRESS START/i });
    await pressStartBtn.click();
    await expect(page.getByText(/Obeyed the prompt\?/i)).toBeVisible();
    await page.getByRole('button', { name: 'START PLAYTEST →' }).click();

    // Verify WebGL canvas inside aria-hidden host and parallel 8-world DOM list
    const canvasHost = page.locator('.persistent-canvas-host[aria-hidden="true"]');
    await expect(canvasHost).toBeVisible();
    const canvas = canvasHost.locator('canvas');
    await expect(canvas).toBeVisible();

    const worldItems = page.locator('nav[aria-label="Overworld project destinations"] ol li');
    await expect(worldItems).toHaveCount(8);

    // Wait for window.__PLAYTEST_RENDERER_INFO__ to populate (>=15 frames)
    await page.waitForFunction(
      () => Boolean((window as unknown as { __PLAYTEST_RENDERER_INFO__?: unknown }).__PLAYTEST_RENDERER_INFO__),
      undefined,
      { timeout: 15_000 }
    );

    // Measure 120 real animation frames via requestAnimationFrame
    const frameTelemetry = await page.evaluate(async () => {
      const deltas: number[] = await new Promise((resolve) => {
        const samples: number[] = [];
        let last = performance.now();
        let count = 0;
        const step = (now: number) => {
          samples.push(now - last);
          last = now;
          count += 1;
          if (count >= 120) {
            resolve(samples.slice(1));
          } else {
            requestAnimationFrame(step);
          }
        };
        requestAnimationFrame(step);
      });

      const info = (window as unknown as { __PLAYTEST_RENDERER_INFO__?: Record<string, unknown> })
        .__PLAYTEST_RENDERER_INFO__;

      return { deltas, info };
    });

    const sorted = [...frameTelemetry.deltas].sort((a, b) => a - b);
    const avgMs =
      frameTelemetry.deltas.reduce((sum, v) => sum + v, 0) /
      Math.max(1, frameTelemetry.deltas.length);
    const p50Ms = percentile(sorted, 0.5);
    const p95Ms = percentile(sorted, 0.95);
    const p99Ms = percentile(sorted, 0.99);
    const measuredFps = avgMs > 0 ? 1000 / avgMs : 0;

    expect(frameTelemetry.info).toBeTruthy();
    expect(Number(frameTelemetry.info?.drawCalls ?? 0)).toBeGreaterThan(0);

    // Paint one world tile to show spatial texture reveal in screenshot
    await page.locator('.world-tile').first().hover();
    await page.waitForTimeout(250);

    await page.screenshot({
      path: path.join(BRAIN_DIR, 'shot-1-overworld.png'),
      fullPage: false,
    });

    // Test webglcontextlost recovery fallback cleanly
    await page.evaluate(() => {
      const c = document.querySelector('.persistent-canvas-host canvas');
      if (c) {
        c.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
      }
    });
    await expect(page.locator('.persistent-canvas-host')).toHaveCount(0);
    await expect(worldItems).toHaveCount(8);

    fs.writeFileSync(
      path.join(SCRATCH_DIR, 'e2e-webgl-telemetry.json'),
      JSON.stringify(
        {
          measuredFrames: frameTelemetry.deltas.length,
          avgMs: Number(avgMs.toFixed(2)),
          p50Ms: Number(p50Ms.toFixed(2)),
          p95Ms: Number(p95Ms.toFixed(2)),
          p99Ms: Number(p99Ms.toFixed(2)),
          measuredFps: Number(measuredFps.toFixed(1)),
          rendererInfo: frameTelemetry.info,
          lazyTransferBytes,
        },
        null,
        2
      )
    );

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('5. All 8 Interactive Toys: real registration, 1-4 Design X-ray, Design note, Illustrative badges', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    for (const slug of ALL_SLUGS) {
      await page.goto(`/work/${slug}`, { waitUntil: 'networkidle' });

      // Wait for dynamically imported toy batch to mount (never INTERACTIVE SHELL READY)
      await expect(page.getByText('INTERACTIVE SHELL READY')).toHaveCount(0);

      // Verify Design X-ray 1-4 keyboard switching
      const xrayGroup = page.getByRole('group', { name: 'Design X-ray layer switch' });
      await expect(xrayGroup).toBeVisible();

      await page.keyboard.press('2');
      await expect(xrayGroup.getByRole('button', { name: /2\s*Blockout/i })).toHaveAttribute(
        'aria-pressed',
        'true'
      );
      await expect(page.getByText('ACTIVE X-RAY: Blockout')).toBeVisible();

      await page.keyboard.press('3');
      await expect(xrayGroup.getByRole('button', { name: /3\s*Systems/i })).toHaveAttribute(
        'aria-pressed',
        'true'
      );

      await page.keyboard.press('4');
      await expect(xrayGroup.getByRole('button', { name: /4\s*Numbers/i })).toHaveAttribute(
        'aria-pressed',
        'true'
      );

      await page.keyboard.press('1');
      await expect(xrayGroup.getByRole('button', { name: /1\s*Final/i })).toHaveAttribute(
        'aria-pressed',
        'true'
      );

      // Design note toggle
      const noteBtn = page.getByRole('button', { name: 'Design note' });
      await noteBtn.click();
      await expect(page.getByRole('region', { name: 'Designer note' })).toBeVisible();
      await noteBtn.click();
      await expect(page.getByRole('region', { name: 'Designer note' })).toHaveCount(0);

      // Client IP Illustrative badge check
      const isClientIp = slug === 'thunder-warrior' || slug === 'soccer-super-striker';
      if (isClientIp) {
        await expect(page.getByText('Client IP — Illustrative Toy')).toBeVisible();
        await expect(
          page.locator('.toy-slot-header').getByText('Illustrative', { exact: true })
        ).toBeVisible();
      }
    }

    // Capture mobile case study screenshot (390x844) on thunder-warrior
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/work/thunder-warrior', { waitUntil: 'networkidle' });
    await page.keyboard.press('1');
    await page.screenshot({
      path: path.join(BRAIN_DIR, 'shot-3-case-study-mobile.png'),
      fullPage: false,
    });

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('6. Systems Lab (/lab): 5 visualizers mount, sliders update, JSON export & Playtest Report', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    await page.goto('/lab', { waitUntil: 'networkidle' });

    // Confirm all 5 registered visualizers rendered their interactive DOM/SVG/canvas
    await expect(page.getByLabel(/Rubber-band Racer interactive track/i)).toBeVisible();
    await expect(page.getByLabel(/Economy Faucet and Sink animated flow/i)).toBeVisible();
    await expect(page.getByLabel(/Difficulty versus Skill Flow Channel/i)).toBeVisible();
    await expect(page.getByLabel(/Spline Track Builder interactive canvas/i)).toBeVisible();
    await expect(page.getByLabel(/Formation and Intent Sandbox 22-agent/i)).toBeVisible();

    // Update first slider and confirm live readout updates
    const firstSlider = page.locator('input[type="range"]').first();
    await firstSlider.fill('34');
    await expect(page.getByText('34 %').first()).toBeVisible();

    // Trigger JSON export download
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export JSON' }).first().click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('rubber-band-racer-preset.json');
    await expect(page.getByRole('button', { name: 'JSON Exported' }).first()).toBeVisible();

    // Playtest Report archetype rendered
    await expect(
      page.getByRole('heading', {
        name: /Playtest Report:\s*(Mapper|Tinkerer|Speedrunner|Completionist|Reader)/i,
      })
    ).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('7. Contact (/contact): public email present, no phone in DOM, honeypot & valid POST /api/contact', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    await page.goto('/contact', { waitUntil: 'networkidle' });

    await expect(page.getByText('karthicchandran33@gmail.com').first()).toBeVisible();
    const html = await page.content();
    expect(html).not.toContain('94005');
    expect(html).not.toContain('49107');

    // Honeypot check: direct POST with non-empty website field returns discarded_honeypot
    const botRes = await page.request.post('/api/contact', {
      headers: { 'x-forwarded-for': '198.51.100.11' },
      data: {
        name: 'Bot Tester',
        email: 'bot@example.com',
        message: 'Automated spam test payload.',
        website: 'https://spam.example.com',
      },
    });
    expect(botRes.status()).toBe(200);
    const botJson = (await botRes.json()) as { ok: boolean; deliveryStatus?: string };
    expect(botJson.ok).toBe(true);
    expect(botJson.deliveryStatus).toBe('discarded_honeypot');

    // Valid UI form submission
    await page.getByLabel('Name').fill('Playtest Reviewer');
    await page.getByLabel('Email').fill('reviewer@studio.example');
    await page
      .getByLabel('Message')
      .fill('Testing the contact pipeline for Karthic Chandran portfolio.');

    const responsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/contact') && res.request().method() === 'POST'
    );
    await page.getByRole('button', { name: 'Send message' }).click();
    const postRes = await responsePromise;
    expect(postRes.status()).toBe(200);
    const postJson = (await postRes.json()) as { ok: boolean; deliveryStatus?: string };
    expect(postJson.ok).toBe(true);
    expect(['validated_not_sent_no_smtp', 'queued_for_relay']).toContain(
      postJson.deliveryStatus
    );

    await expect(page.locator('form [role="status"]')).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('8. Accessibility & Motion Modes: Esc Pause, / Fast Travel, reduced-motion, Calm mode, ARIA live toast without focus theft', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'networkidle' });

    // prefers-reduced-motion respected on hydration
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');

    // Toggle Calm mode on Boot panel without stealing focus from button
    const calmBtn = page.getByRole('button', { name: /Enable Calm Mode/i });
    await calmBtn.focus();
    await calmBtn.click();
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'calm');
    await expect(page.getByRole('button', { name: /Calm Mode Active/i })).toBeFocused();

    // Polite ARIA live region displays unlocked achievement without stealing focus
    const liveRegion = page.locator('[role="status"][aria-live="polite"][aria-label="Playtest achievements"]');
    await expect(liveRegion).toBeVisible();
    await expect(liveRegion.locator('.toast-card')).toHaveCount(1);
    const activeInsideToast = await page.evaluate(() =>
      Boolean(document.activeElement?.closest('.toast-region'))
    );
    expect(activeInsideToast).toBe(false);

    // Esc opens Pause Menu
    await page.keyboard.press('Escape');
    const pauseDialog = page.locator('dialog.playtest-dialog[open]');
    await expect(pauseDialog).toBeVisible();
    await expect(pauseDialog.getByRole('heading', { name: 'Pause' })).toBeVisible();
    await expect(pauseDialog.getByRole('tab')).toHaveCount(7);

    // Esc closes Pause Menu
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog.playtest-dialog[open]')).toHaveCount(0);

    // `/` opens Fast Travel
    await page.keyboard.press('/');
    const fastTravelDialog = page.locator('dialog.playtest-dialog[open]');
    await expect(fastTravelDialog).toBeVisible();
    await expect(
      fastTravelDialog.getByRole('heading', { name: /Jump to any route or world/i })
    ).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.locator('dialog.playtest-dialog[open]')).toHaveCount(0);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
