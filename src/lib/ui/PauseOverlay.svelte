<script lang="ts">
  interface Props { onresume: () => void; onrestart: () => void; onsettings?: () => void }
  let { onresume, onrestart, onsettings }: Props = $props();
</script>

<section class="pause fadein" aria-labelledby="pt">
  <div class="card">
    <h2 id="pt">The lanterns wait</h2>
    <div class="actions">
      <button class="btn primary" onclick={onresume}>Resume</button>
      <button class="btn ghost" onclick={onrestart}>Restart</button>
      {#if onsettings}<button class="btn ghost" onclick={onsettings}>Settings</button>{/if}
      <a class="btn" href="#/">Menu</a>
    </div>
  </div>
</section>

<style>
  .pause { position: absolute; inset: 0; display: grid; place-items: center; background: #0b0d14cc; }
  .card { text-align: center; padding: 24px; }
  h2 { color: var(--lantern); margin-bottom: 16px; }
  .actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }
  a.btn { text-decoration: none; display: inline-grid; place-items: center; }
</style>
