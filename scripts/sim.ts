import { getLevel } from '../src/lib/core/levels';
import { FIXED_DT, init, step, type Hazard } from '../src/lib/core/sim';
import { makeBot, type BotName } from '../src/lib/input/bot';

export interface RideResult {
  won: boolean;
  lives: number;
  seconds: number;
  hits: Record<string, number>;
  zoneDrains: number;
  violations: Record<string, number>;
}

export function ride(seed: number, levelId: number, bot: BotName): RideResult {
  const level = getLevel(levelId);
  const policy = makeBot(bot, seed);
  let state = init(seed, level);
  let zoneDrains = 0;
  const maxTicks = 60 * 400;
  for (let i = 0; i < maxTicks && state.phase === 'playing'; i++) {
    const r = step(state, policy(state, level), FIXED_DT, level);
    state = r.state;
    zoneDrains += r.events.filter((e) => e.type === 'zone_speeding').length;
  }
  return { won: state.phase === 'win', lives: state.lives, seconds: state.t, hits: state.hitCounts, zoneDrains, violations: state.violations };
}

export type { Hazard };

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1]! : fallback;
}

// run as CLI only when invoked directly
if (process.argv[1] && /sim\.ts$/.test(process.argv[1].replace(/\\/g, '/'))) {
  const seed = Number(arg('seed', '7'));
  const levelId = Number(arg('level', '2'));
  const bot = arg('bot', 'cautious') as BotName;
  const runs = Number(arg('runs', '1'));
  let wins = 0;
  let livesSum = 0;
  for (let i = 0; i < runs; i++) {
    const r = ride(seed + i, levelId, bot);
    if (r.won) wins++;
    livesSum += r.lives;
    if (runs === 1) console.log(JSON.stringify(r, null, 2));
  }
  console.log(`level=${levelId} bot=${bot} seed=${seed} runs=${runs} winRate=${((wins / runs) * 100).toFixed(1)}% avgLives=${(livesSum / runs).toFixed(2)}`);
}
