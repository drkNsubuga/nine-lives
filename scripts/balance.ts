// Win rates and what costs lives, per level, for the cautious bot. Run: npx tsx scripts/balance.ts
import { ride } from './sim';
for (const l of [1, 2, 3]) {
  let w = 0; const hits: Record<string, number> = {}; const vio: Record<string, number> = {};
  for (let i = 0; i < 40; i++) { const r = ride(500 + i, l, (process.argv[2] ?? 'cautious') as any); if (r.won) w++; for (const [k, v] of Object.entries(r.hits)) hits[k] = (hits[k] ?? 0) + v; for (const [k, v] of Object.entries(r.violations)) vio[k] = (vio[k] ?? 0) + v; }
  console.log(l, (w / 40 * 100).toFixed(0) + '%', JSON.stringify(hits), JSON.stringify(vio));
}

