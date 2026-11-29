---
inclusion: always
---
# Repository structure
```
.kiro/               steering, specs, hooks, agents, settings (COMMITTED, never ignored)
docs/                concept, Kiro prompt, audio guide, usage write-up, checklist; docs/optional/ (Google 3D tiles route)
CREDITS.md           every third-party asset: name, author, license, URL, where used
reference/prototype.html   look-and-feel reference only
src/
  main.ts, App.svelte, screens/ (Menu, Play, Teach, About)
  lib/
    core/        rng lives spawn collision zones sim levels (+ tests)
    world/       catalog.ts segments.ts (pure layout) palette.ts
    render/      scene road bike ghost props(instanced) camera dawn quality
    perf/        governor.ts (pure) debug.ts
    audio/       engine.ts synth.ts director.ts mixer.ts assets.ts
    input/       keyboard touch bot
    ui/          Hud Lanterns Whisper Overlay TouchPad ShareCard SoundChoice
    design/      tokens.css motion.css
    content/     lessons.ts whispers.en.ts whispers.lg.ts
public/
  models/ (*.glb meshopt)   audio/ (small mp3/m4a)   icons/
scripts/             sim.ts  assets.ts  budget-check.ts
```
Naming: kebab-case files, PascalCase components, `*.prop.test.ts` for property tests.
