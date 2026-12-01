// Runs hook tasks from the repo root no matter where Kiro starts the command (the IDE workspace may be the parent folder).
// Usage: node scripts/hook-run.mjs <verify|assets|docs>
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const bin = (p) => join(root, 'node_modules', ...p);
const tsx = (script) => ['node', [bin(['tsx', 'dist', 'cli.mjs']), join(root, 'scripts', script)]];
const TASKS = {
  verify: [
    ['node', [bin(['typescript', 'bin', 'tsc']), '--noEmit', '-p', join(root, 'tsconfig.node.json')]],
    ['node', [bin(['vitest', 'vitest.mjs']), 'run']],
    tsx('docs-sync.ts'),
  ],
  assets: [tsx('credits.ts'), tsx('assets.ts'), tsx('docs-sync.ts')],
  docs: [tsx('docs-sync.ts')],
};
const plan = TASKS[process.argv[2] ?? 'docs'];
if (!plan) { console.error('unknown task'); process.exit(2); }
for (const [cmd, args] of plan) {
  const r = spawnSync(cmd, args, { cwd: root, stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
