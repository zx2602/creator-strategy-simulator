import { cp, mkdir, rm } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const file of ['index.html', 'css', 'js', 'assets', 'studio.css', 'day.png', 'sunset.png', 'night.png', 'a.png', 'b.png']) await cp(new URL(file, root), new URL(file, dist), { recursive: true });
console.log('Static site built in dist/ (no dependencies required).');
