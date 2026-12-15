import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const html = fs.readFileSync('index.html', 'utf8');
const scripts = [...html.matchAll(/<script(?![^>]*\\bsrc=)[^>]*>([\\s\\S]*?)<\\/script>/gi)];
if (!scripts.length) throw new Error('No inline scripts found');
let failed = false;
for (let i = 0; i < scripts.length; i++) {
  const file = `/tmp/pigeon-inline-${i}.js`;
  fs.writeFileSync(file, scripts[i][1]);
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    failed = true;
    process.stderr.write(`Inline script ${i + 1} syntax error:\\n${result.stderr}`);
  }
}
if (failed) process.exit(1);
console.log(`Validated ${scripts.length} inline script(s).`);
