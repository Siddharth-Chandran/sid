import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const apiDir = path.join(root, 'src', 'app', 'api');
const backupRoot = path.join(root, '.tmp-api-backup');
const backupApiDir = path.join(backupRoot, 'api');
const outDir = path.join(root, 'out');
const nextDir = path.join(root, '.next');

let movedApi = false;

try {
  // Next.js output: 'export' rejects dynamic/POST Route Handlers; move temporarily during static export.
  if (fs.existsSync(apiDir)) {
    fs.mkdirSync(backupRoot, { recursive: true });
    if (fs.existsSync(backupApiDir)) {
      fs.rmSync(backupApiDir, { recursive: true, force: true });
    }
    fs.renameSync(apiDir, backupApiDir);
    movedApi = true;
  }

  // Clear .next types cache so Next doesn't reference removed /api route types during build.
  if (fs.existsSync(nextDir)) {
    fs.rmSync(nextDir, { recursive: true, force: true });
  }

  const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  execFileSync(npxCmd, ['next', 'build'], {
    cwd: root,
    stdio: 'inherit',
    env: {
      ...process.env,
      GITHUB_PAGES: 'true',
      NEXT_PUBLIC_SITE_URL:
        process.env.NEXT_PUBLIC_SITE_URL || 'https://siddharth-chandran.github.io/sid',
    },
  });

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, '.nojekyll'), '');
  console.log('Static GitHub Pages export ready at ./out (with .nojekyll).');
} finally {
  if (movedApi && fs.existsSync(backupApiDir)) {
    fs.mkdirSync(path.dirname(apiDir), { recursive: true });
    fs.renameSync(backupApiDir, apiDir);
  }
  if (fs.existsSync(backupRoot)) {
    fs.rmSync(backupRoot, { recursive: true, force: true });
  }
}
