<script lang="ts">
  import Menu from './screens/Menu.svelte';
  import RideSetup from './screens/RideSetup.svelte';
  import Garage from './screens/Garage.svelte';
  import Board from './screens/Board.svelte';
  import Play from './screens/Play.svelte';
  import GhostLight from './lib/ui/GhostLight.svelte';
    import { profile, settings, ui } from './lib/settings.svelte';
  import { untrack } from 'svelte';
  import { soundFor, uiAudio } from './lib/audio/ui';

  function parse(): { name: string; params: URLSearchParams } {
    const h = location.hash.replace(/^#\/?/, '');
    const [name = '', q = ''] = h.split('?');
    return { name: name || 'menu', params: new URLSearchParams(q) };
  }
  let route = $state(parse());
  // rider school: decided when a route is entered (not mid-ride, so the result screen stays up)
  const owes = (r: { name: string; params: URLSearchParams }) => ['play', 'daily', 'ride'].includes(r.name) && (profile.school.stage === 'quiz' || (profile.school.stage === 'learner' && !(r.name === 'play' && r.params.get('learner') === '1')));
  let gate = $state(false);
  // the settings dialog loads the first time it is opened (keeps the first-load menu small), then stays mounted
  let settingsWanted = $state(false);
  $effect(() => { if (ui.settingsOpen) settingsWanted = true; });
  $effect(() => { const r = route; gate = untrack(() => owes(r)); });
  $effect(() => {
    const on = () => (route = parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  });
  $effect(() => {
    document.documentElement.dataset.theme = settings.theme;
  });
  // menu sounds: unlock on the first tap, click and hover effects, ambience on every screen except the ride
  const INTERACTIVE = 'a, button, [role="tab"], label.card, summary';
  $effect(() => {
    const active = () => route.name !== 'play' || ui.settingsOpen;
    const unlock = () => uiAudio.unlock();
    const click = (e: Event) => {
      const el = (e.target as Element | null)?.closest(INTERACTIVE);
      if (!el || !active() || (el as HTMLButtonElement).disabled) return;
      uiAudio.play(soundFor(el));
    };
    const over = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !active()) return;
      const el = (e.target as Element | null)?.closest(INTERACTIVE);
      if (el && !(el as HTMLButtonElement).disabled && !(el.contains(e.relatedTarget as Node | null))) uiAudio.play('hover');
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('click', click, true);
    window.addEventListener('pointerover', over);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('click', click, true);
      window.removeEventListener('pointerover', over);
    };
  });
  $effect(() => {
    uiAudio.setVolumes({ sfx: settings.sfx * settings.master, music: settings.music * settings.master, enabled: settings.sound !== 'silent' });
  });
  $effect(() => {
    if (route.name === 'play') uiAudio.stopAmbience(); else uiAudio.startAmbience();
  });
</script>

<GhostLight />
{#if route.name === 'school' || gate}
  {#await import('./screens/School.svelte') then m}<m.default />{/await}
{:else if route.name === 'play'}
  {#key route.params.toString()}
    <Play levelId={Number(route.params.get('level') ?? 2)} daily={route.params.get('daily') === '1'} learner={route.params.get('learner') === '1'} />
  {/key}
{:else if route.name === 'daily'}
  {#key 'daily'}
    <Play levelId={2} daily={true} />
  {/key}
{:else if route.name === 'ride'}
  <RideSetup />
{:else if route.name === 'garage'}
  <Garage />
{:else if route.name === 'board'}
  <Board />
{:else if route.name === 'teach'}
  {#await import('./screens/Teach.svelte') then m}<m.default />{/await}
{:else if route.name === 'about'}
  {#await import('./screens/About.svelte') then m}<m.default />{/await}
{:else}
  <Menu />
{/if}
{#key route.name}<div class="fogpass" aria-hidden="true"></div>{/key}
{#if settingsWanted}{#await import('./lib/ui/SettingsDialog.svelte') then m}<m.default />{/await}{/if}
