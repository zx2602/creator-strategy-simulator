import { spawnSync } from 'node:child_process';
import { readdir } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
async function modules(directory, suffix = '.js') {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = new URL(entry.name + (entry.isDirectory() ? '/' : ''), directory);
    if (entry.isDirectory()) result.push(...await modules(file, suffix));
    else if (entry.name.endsWith(suffix)) result.push(file);
  }
  return result;
}
const files = await modules(new URL('js/', root));
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file.pathname], { encoding: 'utf8' });
  if (result.status !== 0) { console.error(result.stderr); process.exit(1); }
}
console.log(`All ${files.length} JavaScript modules pass syntax checks.`);
const tests = [];
for (const file of await modules(new URL('js/', root), '.test.mjs')) tests.push(file.pathname);
const unit = spawnSync(process.execPath, ['--test', ...tests], { encoding: 'utf8' });
if (unit.status !== 0) { console.error(unit.stdout, unit.stderr); process.exit(1); }
console.log(`All ${tests.length} feature test files pass (node --test).`);
await import('./smoke.mjs');
await import('./render-smoke.mjs');
