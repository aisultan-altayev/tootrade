// Builds a static demo into dist-demo: the real pages plus demo.js, which replaces the server.
// Public site in the root, the panel in /admin/. All links are relative, so it works under any path.
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const frontend = join(here, '..');
const out = join(frontend, 'dist-demo');

rmSync(out, { recursive: true, force: true });
// config.js holds the real map key
cpSync(join(frontend, 'client'), out, { recursive: true, filter: (path) => !/config(\.example)?\.js$/.test(path) });
cpSync(join(frontend, 'admin'), join(out, 'admin'), { recursive: true });
cpSync(join(here, 'demo.js'), join(out, 'demo.js'));
// GitHub Pages: serve the files as they are, without Jekyll
writeFileSync(join(out, '.nojekyll'), '');

// Real contacts and the map key stay out of the demo. A pattern that no longer matches stops the build,
// so a change on the site can't bring them back unnoticed
const CONTACTS = [
    [/https:\/\/api\.whatsapp\.com\/send\/\?phone=\d+/g, '#contacts-office'],
    [/<a href="tel:[^"]*">[^<]*<\/a>/g, '<span>+7 (000) 000-00-00</span>'],
    [/<a href="mailto:[^"]*">[^<]*<\/a>/g, '<span>demo@example.com</span>'],
    [/<div class="oc-label">286\/7[^<]*<\/div>/g, '<div class="oc-label">1 Demo St.</div>'],
    [/Amanat rent BC/g, 'Demo Business Center'],
    [/<script src="config\.js"><\/script>\s*/g, '']
];

const files = readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile());
for (const file of files) {
    const path = join(file.parentPath, file.name);
    if (!file.name.endsWith('.html')) continue;

    let html = readFileSync(path, 'utf8');
    if (path === join(out, 'index.html')) {
        for (const [pattern, replacement] of CONTACTS) {
            if (html.search(pattern) === -1) throw new Error(`Nothing to replace in index.html: ${pattern}`);
            html = html.replace(pattern, replacement);
        }
    }
    const base = relative(dirname(path), out).split(sep).join('/');
    const src = `${base ? `${base}/` : ''}demo.js`;
    // Before every other script: the pages call the API as soon as they load
    html = html.replace(/<head>/, `<head>\n  <script src="${src}"></script>`);
    if (!html.includes(src)) throw new Error(`No <head> in ${path}`);
    writeFileSync(path, html);
}

// The office point on the map is also set in client.js
const clientPath = join(out, 'client.js');
writeFileSync(clientPath, readFileSync(clientPath, 'utf8')
    .replace(/Amanat rent BC[^']*/, 'Demo office')
    .replace(/\[43\.\d+, 76\.\d+\]/, '[0, 0]'));

const leaks = files.filter((f) => /\.(html|js)$/.test(f.name))
    .map((f) => join(f.parentPath, f.name))
    .filter((path) => /apikey=[0-9a-f]|YANDEX_MAPS_KEY = |77059900010|705 990|Amanat|info@tootrade/.test(readFileSync(path, 'utf8')));
if (leaks.length) throw new Error(`Real contacts or keys left in: ${leaks.join(', ')}`);

console.log(`Demo built: ${relative(process.cwd(), out) || out} (${files.length} files)`);
