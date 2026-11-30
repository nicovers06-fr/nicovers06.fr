import { access, copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked, Renderer } from 'marked';
import puppeteer from 'puppeteer';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = path.join(root, 'docs');
const output = path.resolve(root, process.argv[2] ?? 'dist', 'docs');
const repo = 'https://github.com/nicovers06-fr/nicovers06.fr/blob/main/';
const require = createRequire(import.meta.url);
const escape = (value) => value.replace(/[&<>"']/g, (char) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
));

async function markdownFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map((entry) => {
    const name = path.join(directory, entry.name);
    if (entry.isDirectory()) return markdownFiles(name);
    return entry.isFile() && name.endsWith('.md') ? [name] : [];
  }));
  return files.flat().sort();
}

const documents = new Map();
for (const file of await markdownFiles(source)) {
  const relative = path.relative(source, file).split(path.sep).join('/');
  const content = await readFile(file, 'utf8');
  const route = relative.replace(/(^|\/)README\.md$/, '$1index.md').replace(/\.md$/, '.html');
  const title = content.match(/^# (.+)$/m)?.[1] ?? relative;
  documents.set(relative, { route, title, content });
}

const reportIndex = 'tests/rapports/README.md';
if (documents.has(reportIndex)) {
  documents.get('README.md').content +=
    '\n## Rapports de tests\n\n[Consulter les résultats automatisés](tests/rapports/README.md).\n';
}

function relativeUrl(from, to) {
  return path.posix.relative(path.posix.dirname(from), to) || './';
}

function resolveLink(href, from) {
  if (/^(?:[a-z][\w+.-]*:|\/|#)/i.test(href)) return href;
  const [, pathname, suffix] = href.match(/^([^#?]+)(.*)$/) ?? [];
  if (!pathname) return href;
  const target = path.posix.normalize(path.posix.join(path.posix.dirname(from), decodeURIComponent(pathname)));
  const document = documents.get(target);
  if (document) return relativeUrl(documents.get(from).route, document.route) + suffix;
  const repoPath = path.posix.normalize('docs/' + target);
  return repo + repoPath.split('/').map(encodeURIComponent).join('/') + suffix;
}

function renderNavigation(from) {
  const current = documents.get(from).route;
  const link = (name, doc) => `<a href="${escape(relativeUrl(current, doc.route))}"${name === from ? ' aria-current="page"' : ''}>${escape(doc.title)}</a>`;
  const sections = [
    ['Spécifications', 'specs/'],
    ['Décisions d’architecture', 'adrs/'],
  ];
  return link('README.md', documents.get('README.md')) + sections.map(([title, prefix]) => (
    `<section><h2>${title}</h2>${[...documents].filter(([name]) => name.startsWith(prefix))
      .map(([name, doc]) => link(name, doc)).join('')}</section>`
  )).join('');
}

async function chromiumPath() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH) return process.env.PUPPETEER_EXECUTABLE_PATH;
  for (const candidate of [puppeteer.executablePath(), '/usr/bin/chromium', '/usr/bin/google-chrome']) {
    try {
      await access(candidate);
      return candidate;
    } catch {
      // Try the next installed browser.
    }
  }
  throw new Error('Chromium introuvable. Exécuter npx puppeteer browsers install chrome ou définir PUPPETEER_EXECUTABLE_PATH.');
}

async function createDiagramRenderer() {
  const browser = await puppeteer.launch({
    executablePath: await chromiumPath(),
    args: process.env.PUPPETEER_NO_SANDBOX === '1' ? ['--no-sandbox'] : [],
  });
  try {
    const page = await browser.newPage();
    await page.setOfflineMode(true);
    await page.setContent('<!doctype html><html lang="fr"><body></body></html>');
    await page.addScriptTag({ path: require.resolve('mermaid/dist/mermaid.min.js') });
    await page.evaluate(() => globalThis.mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      htmlLabels: false,
      theme: 'neutral',
      deterministicIds: true,
    }));
    return {
      close: () => browser.close(),
      render: ({ id, content }) => page.evaluate(async ({ id, content }) => (
        (await globalThis.mermaid.render(id, content)).svg
      ), { id, content }),
    };
  } catch (error) {
    await browser.close();
    throw error;
  }
}

function figure(url, id, caption) {
  return `<figure class="diagram" data-diagram>
  <figcaption id="${id}-caption">${escape(caption)}</figcaption>
  <div class="diagram-bar" role="group" aria-label="Commandes du diagramme">
    <button type="button" data-action="out" aria-label="Dézoomer">−</button>
    <button type="button" data-action="in" aria-label="Zoomer">+</button>
    <button type="button" data-action="reset">Recentrer</button>
    <output data-zoom aria-live="polite">100 %</output>
  </div>
  <div class="diagram-viewport" tabindex="0" role="region" aria-labelledby="${id}-caption" aria-describedby="${id}-help">
    <img src="${url}" alt="${escape(caption)}" draggable="false">
  </div>
  <p class="diagram-help" id="${id}-help">Molette pour zoomer, glisser pour déplacer. Au clavier, utiliser +, − et les flèches.</p>
</figure>`;
}

let diagrams;
try {
  await mkdir(path.join(output, '_assets'), { recursive: true });
  for (const [filename, doc] of documents) {
    const renderer = new Renderer();
    const pending = [];
    let heading = 'Diagramme Mermaid';
    renderer.heading = function (token) {
      heading = this.parser.parseInline(token.tokens, this.parser.textRenderer);
      return Renderer.prototype.heading.call(this, token);
    };
    renderer.link = function (token) {
      return Renderer.prototype.link.call(this, { ...token, href: resolveLink(token.href, filename) });
    };
    renderer.code = function (token) {
      if (token.lang?.trim() !== 'mermaid') return Renderer.prototype.code.call(this, token);
      const id = `diagram-${doc.route.replace(/[^a-z0-9-]/gi, '-')}-${pending.length + 1}`;
      const target = `_assets/${id}.svg`;
      pending.push({ id, target, content: token.text });
      return figure(relativeUrl(doc.route, target), id, heading);
    };
    const body = new Marked({ renderer }).parse(doc.content);
    for (const diagram of pending) {
      diagrams ??= await createDiagramRenderer();
      let svg;
      try {
        svg = await diagrams.render({ id: diagram.id, content: diagram.content });
      } catch (error) {
        throw new Error(`Mermaid a échoué dans ${filename} (${diagram.id})`, { cause: error });
      }
      await writeFile(path.join(output, diagram.target), svg);
    }
    const css = relativeUrl(doc.route, '_assets/docs.css');
    const script = relativeUrl(doc.route, '_assets/diagrams.js');
    const app = relativeUrl('docs/' + doc.route, 'index.html');
    const template = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="icon" href="data:,">
  <title>${escape(doc.title)} · Portfolio XR</title>
  <link rel="stylesheet" href="${css}">
  ${pending.length ? `<script defer src="${script}"></script>` : ''}
</head>
<body>
  <a class="skip" href="#contenu">Aller au contenu</a>
  <header class="top">
    <a href="${relativeUrl(doc.route, 'index.html')}">Portfolio XR <span>Documentation</span></a>
    <a class="app-link" href="${app}">Ouvrir la visite ↗</a>
  </header>
  <div class="layout">
    <nav class="navigation" aria-label="Documentation">${renderNavigation(filename)}</nav>
    <main id="contenu" tabindex="-1">${body}</main>
  </div>
</body>
</html>
`;
    await mkdir(path.dirname(path.join(output, doc.route)), { recursive: true });
    await writeFile(path.join(output, doc.route), template);
  }
  for (const name of ['docs.css', 'diagrams.js']) {
    await copyFile(new URL('docs/' + name, import.meta.url), path.join(output, '_assets', name));
  }
  console.log(`Documentation statique générée · ${documents.size} pages dans ${path.relative(root, output)}/`);
} finally {
  await diagrams?.close();
}
