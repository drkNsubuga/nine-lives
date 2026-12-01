// Generates the game's recorded-feeling sounds with the ElevenLabs sound-effects API.
// You run this; the key never enters the repo:   $env:ELEVENLABS_API_KEY="..."; $env:ELEVENLABS_PLAN="free|starter|creator|pro"; npm run gen:sfx
// Options: --force (regenerate existing files)   --only=ui-start,actor-bus (just these ids)   --dry (print prompts only)
// Output: public/audio/<id>.mp3 and src/lib/assets/manifest.generated.ts (licence "generated-elevenlabs" with plan and prompt).
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';

const KEY = process.env.ELEVENLABS_API_KEY;
// free plan: ElevenLabs requires attribution to elevenlabs.io (shown on the About screen and in CREDITS.md)
const RAW_PLAN = process.env.ELEVENLABS_PLAN ?? 'free';
const PLAN = RAW_PLAN === 'free' ? 'free (attribution to elevenlabs.io required)' : RAW_PLAN;
const args = process.argv.slice(2);
const force = args.includes('--force');
const dry = args.includes('--dry');
const only = args.find((a) => a.startsWith('--only='))?.slice(7).split(',');

/** id, prompt, seconds, loop. Ids match what the game loads: ui-* (menu), actor-* (positional loops), sfx-* (one-shots). */
const SOUNDS = [
  // menu and interface (short, lantern and night themed, no jump scares)
  ['ui-hover', 'Very short soft glass tick, quiet, like a tiny lantern bell touched once, dry', 0.5],
  ['ui-select', 'Short warm wooden pluck with a soft bell overtone, calm confirm sound, quick decay', 0.8],
  ['ui-back', 'Short soft descending two-note wooden tap, gentle cancel sound, quiet', 0.8],
  ['ui-tab', 'Tiny dry wooden click, like a bead on a string, very short', 0.5],
  ['ui-buy', 'Three soft rising metallic chimes like small brass coins, warm, short tail', 1.2],
  ['ui-equip', 'Soft leather strap and buckle click with a muted thump, short', 0.6],
  ['ui-open', 'Airy soft whoosh of a lantern door opening with a faint low hum, short', 1.0],
  ['ui-close', 'Airy soft reverse whoosh of a lantern door closing, short, low', 0.8],
  ['ui-start', 'A small 125cc motorcycle kick-starting, coughing twice then catching and idling, close microphone, outdoors at night', 2.5],
  ['ui-error', 'Short muted soft double buzz, gentle error tone, not harsh', 0.6],
  // actors (seamless loops, heard from the road at night, passing speed)
  ['actor-matatu', 'A white Toyota minibus matatu engine at moderate speed on a road at night, diesel-petrol rumble, steady, seamless loop', 5, true],
  ['actor-taxi', 'A small saloon taxi car engine cruising at moderate speed on a road at night, steady hum, seamless loop', 5, true],
  ['actor-bus', 'A big diesel passenger bus engine rumbling at moderate speed on a road at night, deep and heavy, seamless loop', 5, true],
  ['actor-truck', 'A heavy diesel lorry engine labouring at moderate speed on a road at night, very deep rumble with turbo whistle, seamless loop', 5, true],
  ['actor-tractor', 'An old farm tractor diesel engine chugging slowly, low irregular thump, seamless loop', 5, true],
  ['actor-overloaded', 'A small 125cc motorcycle taxi engine straining under heavy load, high buzzy two-stroke-like drone, steady, seamless loop', 5, true],
  ['actor-wrongway', 'A motorcycle approaching fast head-on, engine screaming at high revs, steady, seamless loop', 5, true],
  ['actor-snatcher', 'A rattling motorcycle engine with a loose exhaust, aggressive buzz, and slow heavy breathing underneath, steady, seamless loop', 5, true],
  ['actor-police', 'A police patrol pickup engine idling and cruising, low steady rumble with a very faint distant radio hiss, seamless loop', 5, true],
  ['actor-ghost', 'A soft eerie whispering chorus and a low hollow hum, calm and sad rather than scary, no screams, seamless loop', 6, true],
  // ride sounds and the haunting (el-*: preferred over the CC0 recordings and the synthesiser)
  ['el-engine', 'A small 125cc boda boda motorcycle engine running steadily at medium revs, recorded from the rider seat, no wind, seamless loop', 6, true],
  ['el-rain', 'Steady heavy tropical rain falling on a tarmac road and tin roofs at night, no thunder, seamless loop', 8, true],
  ['el-night', 'African countryside at night: crickets, frogs, a distant dog, faint wind in banana leaves, calm, seamless loop', 10, true],
  ['el-thunder', 'A deep rolling thunderclap far away over hills, rumbling for a few seconds', 4],
  ['el-heartbeat', 'A single human heartbeat, two deep thumps, close and muffled, very dry', 1],
  ['el-whisper', 'Several ghostly voices whispering indistinctly close to the ear, breathy, sad, no words, short', 2.5],
  ['el-howl', 'A mournful ghost wailing far away on the wind at night, long and falling, sorrowful, not a scream', 4],
  ['el-scream', 'A sudden ghostly shriek rushing past the listener, breathy and inhuman, short', 1.5],
  ['el-crash', 'A motorcycle crashing onto a road: hard metal impact, plastic shattering, then scraping metal sliding on tarmac', 3],
  ['el-hit', 'A heavy dull thud of a motorcycle hitting something soft, short', 0.8],
  ['el-bump', 'A motorcycle bouncing hard over a speed bump, suspension clunk and rattle, short', 0.8],
  ['el-skid', 'Motorcycle tyre skidding on a wet road, short screech', 1.2],
  ['el-horn', 'A minibus taxi horn honking twice behind the listener on a road at night', 1.2],
  ['el-passby', 'A car passing close by a motorcycle at speed on a road at night, quick doppler whoosh', 2],
  ['el-bell', 'A single low church bell toll, distant and sad, long decay', 3],
  ['el-cough', 'A small motorcycle engine coughing and spluttering, running out of fuel', 1.5],
  ['el-stall', 'A small motorcycle engine dying and stalling to silence', 1.5],
  ['el-drone', 'A low ominous droning hum swelling slowly, dark ambient, short', 3],
  ['el-flash', 'A motorcycle headlight switch flicked twice, crisp clicks', 0.6],
  ['el-sos', 'A mobile phone dialling a short number, a few keypad tones then a ringing tone', 2],
  ['el-robbed', 'A quick scuffle and a bag being snatched, footsteps running off on gravel', 2],
  ['el-gate', 'A metal police barrier boom swinging up, creaking hinge and a clank', 2],
  // animals
  ['sfx-dog', 'A medium dog barking twice, outdoors at night, close, natural', 1.5],
  ['sfx-goat', 'A goat bleating once, outdoors, close, natural', 1.5],
  ['sfx-cow', 'A cow mooing once, long and low, outdoors, natural', 2.5],
];

if (dry) {
  for (const [id, p, s, l] of SOUNDS) console.log(`${id} (${s}s${l ? ', loop' : ''}): ${p}`);
  process.exit(0);
}
if (!KEY) { console.error('Set ELEVENLABS_API_KEY first. Nothing was generated.'); process.exit(1); }

mkdirSync('public/audio', { recursive: true });
const today = new Date().toISOString().slice(0, 10);
const entries = [];
for (const [id, prompt, seconds, loop] of SOUNDS) {
  if (only && !only.includes(id)) continue;
  const file = `public/audio/${id}.mp3`;
  if (existsSync(file) && !force) {
    console.log(`skip ${id} (exists)`);
  } else {
    // 22.05 kHz, 32 kbps mono keeps the whole set small
    const res = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_22050_32', {
      method: 'POST',
      headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: prompt, duration_seconds: seconds, prompt_influence: loop ? 0.5 : 0.7, ...(loop ? { loop: true } : {}) }),
    });
    if (!res.ok) { console.error(`FAIL ${id}: ${res.status} ${(await res.text()).slice(0, 200)}`); continue; }
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    console.log(`ok   ${id} ${(statSync(file).size / 1024).toFixed(0)} KB`);
  }
}
for (const [id, prompt, seconds] of SOUNDS) {
  const file = `public/audio/${id}.mp3`;
  if (!existsSync(file)) continue;
  entries.push({
    id, kind: 'audio', file: `audio/${id}.mp3`,
    name: `Generated sound: ${id}`,
    author: 'ElevenLabs (generated for this project)',
    license: 'generated-elevenlabs',
    url: 'https://elevenlabs.io/sound-effects',
    note: `generated ${today}; plan: ${PLAN}; ${seconds}s; prompt: ${prompt}`,
  });
}
writeFileSync('src/lib/assets/manifest.generated.ts', `import type { AssetEntry } from './manifest.types';\n\n/** GENERATED by scripts/gen-sfx.mjs. Terms of use depend on the ElevenLabs plan recorded in each note. */\nexport const GENERATED: readonly AssetEntry[] = ${JSON.stringify(entries, null, 2)};\n`);
console.log(`${entries.length} generated sounds in the manifest. Now run: npm run credits && npm run assets`);
