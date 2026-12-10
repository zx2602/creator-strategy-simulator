import { spawnSync } from 'node:child_process';
import { readdir } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
for (const file of await readdir(new URL('js/', root))) {
  if (!file.endsWith('.js')) continue;
  const result = spawnSync(process.execPath, ['--check', new URL(`js/${file}`, root).pathname], { encoding: 'utf8' });
  if (result.status !== 0) { console.error(result.stderr); process.exit(1); }
}
console.log('All five JavaScript modules pass syntax checks.');
await import('./smoke.mjs');
