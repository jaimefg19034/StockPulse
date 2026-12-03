# SPARK — Product definition and first validation sprint

## Working title only
The accepted direction is a practical skill challenge product. “SkillUp” is not a cleared brand: an existing Skill Up app already sells bite-sized social-skills lessons and AI role-play. SPARK is a temporary prototype label only.

## Product promise
**Practise a real-life decision in three minutes, understand the consequences, then challenge someone else to solve the same situation.**

Not a general trivia game, course catalogue, AI chatbot wrapper, habit tracker or social network with public feeds.

## First target
Spanish-speaking 16–30-year-olds who like competitive mobile experiences and want practical skills they can use in study, work and everyday life. This is a test segment, not a claim that the whole market is proven.

## First experience
1. Open a challenge without creating an account.
2. Choose a practical situation (communication, money, critical thinking, everyday decisions).
3. Work through five linked decision steps and see a concise explanation after each choice.
4. Finish with a practical takeaway to try in real life.
5. Share the category challenge link so a friend can attempt the same five-step track.
6. Compare completion informally; the prototype does not yet report a friend's result or support persistent score comparison. No public profiles, chat, photo uploads or personal-data collection in the first test.

## MVP already committed
`prototype/index.html` is a responsive, static prototype. It contains four scenario tracks with five decision steps each (20 total), immediate explanations, local progress, XP, a daily streak and category share-link routing. It uses no external API, account system or paid service. All progress stays in local browser storage.

## What it does not yet do
- No real multiplayer, account sync or cross-device leaderboard.
- No server-side analytics or reliable referral attribution.
- No dynamic AI generation.
- No proof that the content changes real-world behaviour.
- The prototype's score is a simple authored answer key, not an assessment of someone's overall skill. Some scenarios currently use one preferred answer; the next content pass will add context-sensitive trade-offs where more than one response can be reasonable.

## Seven-day zero-cost validation
### Days 1–2: test the experience
- Run the prototype on at least 10 people in the target segment, observing without coaching.
- Record completion, time to finish, confusing wording and whether they can explain the takeaway.
- Ask them to share one challenge to a friend, then confirm whether that friend completes it.

### Days 3–4: test repeat use
- Give the same people two new scenarios on separate days.
- Measure voluntary return, not just responses to reminders.
- Ask which scenario they remember and whether they used the advice.

### Days 5–7: test breadth
- Test at least three categories: communication, money, critical thinking.
- Check whether the same interaction mechanic works across categories.
- Compare practical scenario completion against a conventional quiz control if feasible.

## Initial go/no-go thresholds (internal hypotheses, not industry benchmarks)
Proceed to a more complete MVP only if:
- 7/10 testers finish a first scenario without help;
- 4/10 voluntarily return for another challenge within seven days;
- at least 3 shared links lead to a completed friend session;
- at least 6/10 can recall the practical takeaway the following day;
- feedback shows users value practising decisions, not merely tapping the correct answer.

If these fail, change the product or stop. Do not build accounts, feeds, AI generation, notifications or payments to hide weak demand.

## Business model hypotheses (not yet validated)
- Free access to a daily challenge and basic progress.
- Paid packs, premium challenge tracks or group competitions only after repeat usage is proven.
- Potential creator/educator challenge marketplace only if original creators can reliably bring users and content quality can be moderated.
Do not add ads or paywalls to the prototype.

## Safety and trust
- Use low-stakes everyday scenarios, not medical, legal, investment or crisis advice.
- Avoid collecting names, voice recordings, photos or sensitive personal data.
- Explain why an answer is stronger; do not claim one answer is universally correct where context matters.
- Founder is a minor: involve a parent/guardian before contracts, public commercial operation, payment accounts or collection of personal data from users.

## First build decision
Continue with the static prototype on a private branch. Do not publish it publicly or spend money until the user explicitly approves after the first observed tests.
