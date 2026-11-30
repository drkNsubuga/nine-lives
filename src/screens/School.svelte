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

<main class="page">
  <a class="back" href="#/">← Menu</a>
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
      {#if q.topic !== 'general'}<RuleIcon kind={q.topic as PenaltyKind} size={56} />{/if}
      <h2>{q.q}</h2>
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
</main>

<style>
  .page { position: fixed; inset: 0; overflow-y: auto; padding: 24px 18px 48px; max-width: 36rem; margin: 0 auto; }
  .back { color: var(--ghost); display: inline-flex; align-items: center; min-height: 48px; }
  h1 { color: var(--lantern); margin: 8px 0; }
  .intro, .count { opacity: .85; }
  .card { margin-top: 10px; padding: 16px; border-radius: 16px; border: 1px solid #ffffff22; background: color-mix(in srgb, var(--ink2) 82%, transparent); display: grid; gap: 10px; justify-items: start; }
  h2 { font-size: 1.15rem; margin: 0; }
  .opts { display: grid; gap: 8px; width: 100%; }
  .opt { text-align: left; min-height: 48px; padding: 10px 14px; border-radius: 12px; border: 1px solid #ffffff33; background: #161a28; color: var(--bone); font: inherit; }
  .opt.right { border-color: var(--ghost); box-shadow: 0 0 14px #7fe0d055; }
  .opt.wrong { border-color: var(--ember); }
  .why { color: var(--ghost); font-family: var(--font-display); font-style: italic; margin: 0; }
  .score { font: 600 1.2rem var(--font-title); }
  .big { display: inline-grid; place-items: center; min-height: 56px; padding: 14px 28px; text-decoration: none; }
</style>
