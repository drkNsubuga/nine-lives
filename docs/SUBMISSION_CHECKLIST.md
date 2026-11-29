# Submission checklist (from https://kiroween.devpost.com)
**Hard deadline:** Fri 4 Dec 2026, 22:00 UTC = Sat 5 Dec 01:00 EAT (Devpost key dates). Aim to submit by Thu 3 Dec 18:00 EAT.
Items marked **you** cannot be done by the agent.

## Eligibility
- [ ] **you** Of age of majority where you live; Kiro available in your country; not an AWS employee
- [ ] **you** Country is not on the excluded list (Devpost "Submitter Country" field)
- [ ] Project is new for 2026; pre-existing code disclosed (`reference/prototype.html`, standard libraries, CC0 assets in `CREDITS.md`)

## Repository (judges test this)
- [ ] Public GitHub repo (not GitLab or Bitbucket) with all source, assets and setup instructions (`README.md`)
- [ ] Open-source licence detected in the About box (MIT in `LICENSE`)
- [ ] `/.kiro` at the root and **not** in `.gitignore` (hook "Keep .kiro committed" guards this)
- [ ] `CREDITS.md` complete, no NC, GPL or ShareAlike assets (`npm run assets` is green)
- [ ] CI green on `main` (`npm run lint`, `check`, `test`, `build`)
- [ ] GitHub Pages deploy live (Settings > Pages > Source: GitHub Actions)

## Devpost form (fill from `docs/DEVPOST.md`)
- [ ] Category: Costume Contest
- [ ] Working app URL and testing instructions
- [ ] Text description of features
- [ ] Explanation of how it uses Kiro (`docs/KIRO_USAGE.md`, short version in `DEVPOST.md`)
- [ ] Disclose pre-existing work
- [ ] Bonus prizes you qualify for (see below)
- [ ] Demo video URL

## Demo video (`docs/DEMO_SCRIPT.md`)
- [ ] **you** Under 3 minutes, public on YouTube
- [ ] **you** Shows the game running on a real device
- [ ] No third-party trademarks and no copyrighted music
- [ ] Shows the Kiro workflow (specs, hooks, agents, property tests)

## Bonus prizes
- [ ] **you** Bonus Blog (`docs/BLOG.md`): public post on a third-party platform during the period, mentions Kiroween 2026, URL in the form
- [ ] **you** Social Blitz (`docs/SOCIAL.md`): post starts with `#KiroweenHackathon26`, URL in the form
- [ ] Best Demo: no extra steps
- [ ] Startup, Student, Ghost of Kiroween Past, Kiro Crew: only if they are true for you

## Quality gates (run before submitting)
- [ ] `npm run lint && npm run check && npm run test && npm run build`
- [ ] `npm run assets` and `npm run docs`
- [ ] Open the live URL on a phone in a private window; ride one level with sound and voice
- [ ] `?debug=1` numbers from the phone added to `docs/REVIEW.md`
- [ ] Ugandan reviewer feedback added to `docs/KIRO_USAGE_LOG.md` (visuals, signs, music, Luganda "Mpola")

## Final hour
- [ ] Repo in a private window: licence and `.kiro` visible, README runs
- [ ] Video plays logged out
- [ ] Press **Submit** on Devpost (not Save draft)
