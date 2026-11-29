<script lang="ts">
  interface Props { progress: number; label?: string }
  let { progress, label = 'Lighting the lanterns' }: Props = $props();
  const lit = $derived(Math.round(progress * 9));
</script>

<div class="load" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(progress * 100)} aria-label={label}>
  <div class="row">
    {#each Array(9) as _, i}<span class="l" class:on={i < lit}></span>{/each}
  </div>
  <p>{label}…</p>
</div>

<style>
  .load { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; background: var(--ink); }
  .row { display: flex; gap: 10px; justify-content: center; }
  .l { width: 14px; height: 22px; border-radius: 4px 4px 7px 7px; background: #2a2a30; transition: background .3s, box-shadow .3s; }
  .l.on { background: var(--lantern); box-shadow: 0 0 14px var(--lantern); }
  p { font: italic 1.1rem var(--font-display); color: var(--ghost); }
</style>
