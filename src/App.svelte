<script lang="ts">
  import Menu from './screens/Menu.svelte';
  import RideSetup from './screens/RideSetup.svelte';
  import Garage from './screens/Garage.svelte';
  import Board from './screens/Board.svelte';
  import Play from './screens/Play.svelte';
  import Teach from './screens/Teach.svelte';
  import About from './screens/About.svelte';
  import GhostLight from './lib/ui/GhostLight.svelte';
  import SettingsDialog from './lib/ui/SettingsDialog.svelte';
  import { settings } from './lib/settings.svelte';

  function parse(): { name: string; params: URLSearchParams } {
    const h = location.hash.replace(/^#\/?/, '');
    const [name = '', q = ''] = h.split('?');
    return { name: name || 'menu', params: new URLSearchParams(q) };
  }
  let route = $state(parse());
  $effect(() => {
    const on = () => (route = parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  });
  $effect(() => {
    document.documentElement.dataset.theme = settings.theme;
  });
</script>

<GhostLight />
{#if route.name === 'play'}
  {#key route.params.toString()}
    <Play levelId={Number(route.params.get('level') ?? 2)} daily={route.params.get('daily') === '1'} />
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
  <Teach />
{:else if route.name === 'about'}
  <About />
{:else}
  <Menu />
{/if}
<SettingsDialog />
