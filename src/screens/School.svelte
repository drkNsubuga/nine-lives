<script lang="ts">
  import { buildQuiz, markQuiz, LEARNER_TOP, QUIZ_PASS, type Question } from '../lib/core/school';
  import RuleIcon from '../lib/ui/RuleIcon.svelte';
  import { passQuiz, profile } from '../lib/settings.svelte';
  import type { PenaltyKind } from '../lib/core/penalty';

  let seed = $state(Math.floor(Date.now() / 1000) % 997);
  const quiz = $derived<Question[]>(buildQuiz(profile.school.topics, seed));
  let step = $state(0);
  let answers = $state<number[]>([]);
  let picked = $state<number | null>(null);
  let result = $state<ReturnType<typeof markQuiz> | null>(null);
  const q = $derived(quiz[step]);

  function choose(i: number) {
    if (picked !== null) return;
    picked = i;
    answers = [...answers, i];
  }
  function next() {
    picked = null;
    if (step + 1 < quiz.length) { step++; return; }
    result = markQuiz(quiz, answers);
    if (result.passed) passQuiz(result.reward);
  }
  function retry() {
    seed = (seed + 13) % 997;
    step = 0; answers = []; picked = null; result = null;
  }
</script>

<main class="screen">
  <a class="back" href="#/">← Menu</a>
  <div class="body">
  {#if profile.school.stage === 'learner' && !result}
    <h1>Learner ride</h1>
    <p>You passed the rider school quiz. One calm ride on First Light, capped at {LEARNER_TOP * 2} km/h, with the narrator reminding you of the rules. Then the roads are open again.</p>
    <a class="btn primary big" href="#/play?level=1&learner=1" data-sound="start">Start the learner ride</a>
  {:else if result}
    <h1>{result.passed ? 'Passed' : 'Not yet'}</h1>
    <p class="score">{result.correct} of {quiz.length} right{#if result.passed} · ◈ +{result.reward} earned back{/if}</p>
    {#if result.passed}
      <p>Next: a learner ride on First Light, capped at {LEARNER_TOP * 2} km/h. The narrator will remind you of the rules you broke.</p>
      <a class="btn primary big" href="#/play?level=1&learner=1" data-sound="start">Start the learner ride</a>
    {:else}
      <p>You need {QUIZ_PASS} right to pass. Read the reasons again and have another go.</p>
      <button class="btn primary big" onclick={retry}>Try again</button>
    {/if}
  {:else if q}
    <h1>Rider school</h1>
    <p class="intro">Your points are very low, or the last ride broke too many rules. Answer {quiz.length} questions about what went wrong; {QUIZ_PASS} right earns points back and unlocks a learner ride.</p>
    <p class="count">Question {step + 1} of {quiz.length}</p>
    <article class="card">
      <div class="qh">{#if q.topic !== 'general'}<RuleIcon kind={q.topic as PenaltyKind} size={56} />{/if}<h2>{q.q}</h2></div>
      <div class="opts" role="group" aria-label="Answers">
        {#each q.options as o, i}
          <button class="opt" class:right={picked !== null && i === q.answer} class:wrong={picked === i && i !== q.answer} disabled={picked !== null} onclick={() => choose(i)}>{o}</button>
        {/each}
      </div>
      {#if picked !== null}
        <p class="why" role="status">{picked === q.answer ? 'Right. ' : 'Not quite. '}{q.why}</p>
        <button class="btn primary" onclick={next}>{step + 1 < quiz.length ? 'Next question' : 'See result'}</button>
      {/if}
    </article>
  {/if}
  </div>
</main>

<style>
  .screen { max-width: 44rem; }
  .back { color: var(--ghost); display: inline-flex; align-items: center; min-height: 44px; padding-top: env(safe-area-inset-top); }
  /* centred when it fits; on very short screens the question card shrinks its spacing first */
  .body { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; justify-content: safe center; overflow: hidden; }
  h1 { color: var(--lantern); margin: 0 0 4px; font-size: clamp(1.3rem, 4.5vmin, 2rem); }
  p { margin: 0 0 8px; }
  .intro, .count { opacity: .85; font-size: .92rem; }
  .card { padding: clamp(8px, 2dvh, 16px); border-radius: 16px; border: 1px solid #ffffff22; background: color-mix(in srgb, var(--ink2) 82%, transparent); display: grid; gap: clamp(6px, 1.5dvh, 10px); }
  .qh { display: flex; align-items: center; gap: 12px; }
  .qh > :global(svg) { flex: none; width: clamp(36px, 8dvh, 56px); height: auto; }
  h2 { font-size: 1.1rem; margin: 0; }
  .opts { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr)); gap: 8px; width: 100%; }
  .why { margin: 0; }
  .card > .btn { justify-self: start; }
  @media (max-height: 520px) { .intro { display: none; } }
  .opt { text-align: left; min-height: 44px; padding: 8px 14px; border-radius: 12px; border: 1px solid #ffffff33; background: #161a28; color: var(--bone); font: inherit; }
  .opt.right { border-color: var(--ghost); box-shadow: 0 0 14px #7fe0d055; }
  .opt.wrong { border-color: var(--ember); }
  .why { color: var(--ghost); font-family: var(--font-display); font-style: italic; margin: 0; }
  .score { font: 600 1.2rem var(--font-title); }
  .big { display: inline-grid; place-items: center; min-height: 52px; padding: 10px 28px; text-decoration: none; justify-self: start; }
</style>
