import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const output = 'dist';
const template = await readFile(new URL('./service-worker.js', import.meta.url), 'utf8');
const paths = (await readdir(output, { recursive: true, withFileTypes: true }))
  .filter(entry => entry.isFile())
  .map(entry => join(entry.parentPath, entry.name).slice(output.length + 1))
  .filter(path => path !== 'sw.js')
  .sort();
const hash = createHash('sha256').update(template);
const media = {};
for (const path of paths) {
  const digest = createHash('sha256').update(await readFile(join(output, path))).digest('hex');
  hash.update(path).update(digest);
  if (path.endsWith('.mp4')) media[path] = digest.slice(0, 20);
}
// The source statue is downloadable. Only its web edition is used in the scene.
const precache = paths.filter(path => !Object.hasOwn(media, path) && path !== 'assets/luffy-gear-5.glb');
const version = hash.digest('hex').slice(0, 20);
const html = await readFile(join(output, 'index.html'), 'utf8');
await writeFile(join(output, 'index.html'), html.replace('name="app-build" content=""', `name="app-build" content="${version}"`));
await writeFile(join(output, 'sw.js'), template
  .replace('__BUILD_VERSION__', JSON.stringify(version))
  .replace('__PRECACHE_FILES__', JSON.stringify(precache))
  .replace('__MEDIA_VERSIONS__', JSON.stringify(media)));
console.log(`PWA · ${precache.length} ressources précachées.`);
