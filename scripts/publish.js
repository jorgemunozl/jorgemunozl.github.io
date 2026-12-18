// Mirror ~/vaults/personal/publish into content/, build, commit and push.
// Only notes in that folder, the images they embed, and cv.pdf are copied.
//   pnpm publish-notes            build and push
//   pnpm publish-notes --dry-run  build only
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, copyFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join, basename, extname } from 'node:path';

const vault = process.env.VAULT || join(homedir(), 'vaults/personal');
const source = join(vault, 'publish');
const notes = existsSync(source) ? readdirSync(source).filter((f) => f.endsWith('.md')) : [];
if (!notes.length) {
  console.error(`No notes in ${source}. Nothing changed.`);
  process.exit(1);
}

const images = new Map();
(function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    if (e.isDirectory()) walk(join(dir, e.name));
    else if (/\.(png|jpe?g|gif|webp|svg)$/i.test(e.name)) images.set(e.name, join(dir, e.name));
  }
})(vault);

rmSync('content', { recursive: true, force: true });
mkdirSync('content/images', { recursive: true });
const used = new Set();

const embed = (match, ref, alt = '') => {
  if (/^https?:/.test(ref)) return match;
  const name = basename(decodeURIComponent(ref));
  const from = images.get(name);
  if (!from) {
    console.warn(`Skipped missing or non-image embed: ${ref}`);
    return '';
  }
  const safe = name.slice(0, -extname(name).length).replace(/[^\w-]+/g, '-') + extname(name).toLowerCase();
  copyFileSync(from, `content/images/${safe}`);
  used.add(name);
  return `![${/^\d*$/.test(alt) ? '' : alt}](/images/${safe})`;
};

for (const f of notes) {
  const text = readFileSync(join(source, f), 'utf8')
    .replace(/!\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]/g, embed)
    .replace(/!\[([^\]]*)\]\(<?([^)>]+?)>?\)/g, (m, alt, ref) => (ref.startsWith('/images/') ? m : embed(m, ref, alt)));
  writeFileSync(join('content', f), text);
}
if (existsSync(join(source, 'cv.pdf'))) copyFileSync(join(source, 'cv.pdf'), 'content/cv.pdf');

console.log(`Publishing: ${notes.join(', ')}${used.size ? ` + images: ${[...used].join(', ')}` : ''}`);
const run = (cmd, ...args) => execFileSync(cmd, args, { stdio: 'inherit' });
run('node', 'scripts/build.js');
if (process.argv.includes('--dry-run')) process.exit(0);
run('git', 'add', '-A', 'content', 'docs');
try {
  execFileSync('git', ['diff', '--cached', '--quiet']);
  console.log('Nothing new to publish.');
} catch {
  run('git', 'commit', '-m', 'publish notes');
}
run('git', 'push');
