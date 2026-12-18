// content/*.md + static/ -> docs/ (plain HTML, no client framework)
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { marked } from 'marked';
import katex from 'katex';

const SITE = 'https://jorgemunozl.github.io';
const NAME = 'Jorge Munoz';
const BIO = 'I explore machine learning, physics and programming, and write down what I learn.';
const LINKS = [
  ['LinkedIn', 'https://www.linkedin.com/in/jorgemunozlar/'],
  ['GitHub', 'https://github.com/jorgemunozl'],
  ['Hugging Face', 'https://huggingface.co/jorgemunozl'],
  ['X', 'https://x.com/jorgemunozla'],
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const math = (name, level, re, displayMode) => ({
  name,
  level,
  // a block rule must only interrupt a paragraph at the start of a line
  start: (src) => (level === 'block' ? src.match(/(?<=\n)\$\$/)?.index : src.match(/\$/)?.index),
  tokenizer(src) {
    const m = re.exec(src);
    if (m) return { type: name, raw: m[0], tex: m[1] };
  },
  renderer: (t) => katex.renderToString(t.tex.replace(/\{multline\*?\}/g, '{gathered}'), { displayMode, throwOnError: false }),
});
marked.use({
  extensions: [
    math('mathBlock', 'block', /^\$\$((?:(?!\$\$)[\s\S])+?)\$\$[ \t]*(?:\n|$)/, true),
    math('mathDisplay', 'inline', /^\$\$([\s\S]+?)\$\$/, true),
    math('mathInline', 'inline', /^\$((?:\\.|[^$\\\n])+?)\$/, false),
  ],
});

const notes = readdirSync('content')
  .filter((f) => f.endsWith('.md'))
  .map((f) => {
    let body = readFileSync(`content/${f}`, 'utf8');
    let date = '';
    const fm = body.match(/^---\n([\s\S]*?)\n---\n/);
    if (fm) {
      date = fm[1].match(/^date:\s*["']?(\d{4}-\d{2}-\d{2})/m)?.[1] ?? '';
      body = body.slice(fm[0].length);
    }
    // [[Note|label]] has no page to point at, so keep only the text
    body = body.replace(/(?<!!)\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, label) => label ?? target);
    body = body.replace(/^\s*# .*\n/, ''); // the page already prints the title
    const first = body.split('\n').map((l) => l.replace(/^\s*[-*>]\s+/, '').replace(/\*\*|`|\[([^\]]*)\]\([^)]*\)/g, '$1')).find((l) => /^[A-Za-z]/.test(l) && l.length > 40);
    const excerpt = (first ?? BIO).slice(0, 150).trim();
    const title = f.slice(0, -3);
    return { title, slug: slugify(title), date, excerpt, html: marked.parse(body) };
  })
  .sort((a, b) => b.date.localeCompare(a.date));

const hasCv = existsSync('content/cv.pdf');

function page(path, title, description, main, type = 'website') {
  const url = SITE + path;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<link rel="icon" href="/logo.png">
<link rel="stylesheet" href="/style.css">
${main.includes('class="katex') ? '<link rel="stylesheet" href="/katex/katex.min.css">\n' : ''}<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="${type}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-PQPD71NTXH"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','G-PQPD71NTXH')</script>
</head>
<body>
<nav><a href="/">${NAME}</a><span><a href="/notes/">Notes</a> <a href="/about/">About</a></span></nav>
<main>
${main}
</main>
</body>
</html>
`;
  const dir = `docs${path}`.replace(/\/$/, '');
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/index.html`, html);
}

const list = `<ul class="notes">${notes
  .map((n) => `<li><a href="/notes/${n.slug}/">${esc(n.title)}</a> <time>${n.date}</time></li>`)
  .join('')}</ul>`;
const links = `<p>${LINKS.map(([l, h]) => `<a href="${h}">${l}</a>`).join(' · ')}</p>`;

rmSync('docs', { recursive: true, force: true });
mkdirSync('docs/katex/fonts', { recursive: true });
cpSync('static', 'docs', { recursive: true });
if (existsSync('content/images')) cpSync('content/images', 'docs/images', { recursive: true });
if (hasCv) cpSync('content/cv.pdf', 'docs/cv.pdf');
cpSync('node_modules/katex/dist/katex.min.css', 'docs/katex/katex.min.css');
for (const f of readdirSync('node_modules/katex/dist/fonts').filter((f) => f.endsWith('.woff2')))
  cpSync(`node_modules/katex/dist/fonts/${f}`, `docs/katex/fonts/${f}`);

page('/', NAME, BIO, `<h1>${NAME}</h1><p>${BIO}</p>${links}<h2>Notes</h2>${list}`);
page('/notes/', `Notes | ${NAME}`, BIO, `<h1>Notes</h1>${list}`);
page('/about/', `About | ${NAME}`, BIO, `<h1>About</h1><p>${BIO}</p>${hasCv ? '<p><a href="/cv.pdf">Download CV</a></p>' : ''}${links}`);
for (const n of notes)
  page(`/notes/${n.slug}/`, n.title, n.excerpt, `<article><h1>${esc(n.title)}</h1><time>${n.date}</time>${n.html}</article>`, 'article');

writeFileSync('docs/404.html', readFileSync('docs/index.html'));
writeFileSync('docs/.nojekyll', '');
writeFileSync('docs/notes.json', JSON.stringify(notes.map(({ html, ...n }) => n)));
writeFileSync('docs/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
writeFileSync('docs/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/notes/', '/about/', ...notes.map((n) => `/notes/${n.slug}/`)]
  .map((u) => `<url><loc>${SITE}${u}</loc></url>`).join('')}</urlset>\n`);
console.log(`Built ${notes.length} note(s)`);
