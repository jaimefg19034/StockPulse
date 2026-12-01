# PLAYLOOP — Day 1 kickoff (2 Dec 2026)

**Goal:** validate a specific differentiator before writing product code. **Budget: €0. No launch, selling, spending, paid API, domain, ads or payment setup.**

## Order of work

### 1. Competitor teardown (first; don't build yet)
Review these products/formats with actual product pages, app store listings, walkthroughs and recent coverage:
- dubdub — short-form interactive trivia/puzzle feed (closest overlap)
- Gizmo — interactive learning/game content and creator/community loop
- TikTok — interactive video/challenge formats, distribution mechanics
- Kahoot — quizzes, live/group play and creation
- Quizlet — study games, social/creator features
- BFF/friend quiz apps — friend comparison, share/invite flows
- Mini-game creation platforms — templates, remixing, creator-to-player loop

For every competitor, record: core use case; audience; first-session friction; content formats; creation/remix; friend/invite flow; result/reveal; progression/retention; monetization; what's excellent; what is weak; exact feature overlap; source + date checked.

### 2. Score the potential wedge
Score each 1–5 (write the evidence, not just a score):
- **Instant play:** can a friend play from a link with no install/account?
- **Friend challenge:** does it create a direct one-to-one/group challenge?
- **Result comparison:** is the result/reveal satisfying and naturally shareable?
- **Remix:** can users change/create a challenge in seconds?
- **Repeat loop:** fresh content + progression + return reason?
- **Distribution:** does sharing reliably lead to another play?
- **Distinctiveness:** is this meaningfully different, not a feature copy?

**Decision rule:** if the challenge-remix + link-based friend-play wedge already exists in essentially the same form with a strong product, do not build a copy. Redesign the wedge or stop.

### 3. Decide the 3 prototype formats
Initial hypotheses (not locked until competitor teardown):
1. **Beat your friend:** a short challenge link; play separately; compare scores or answers after both finish.
2. **Reveal/guess:** make a prediction or choice, then reveal a surprising explanation/result; share the result card.
3. **Remix challenge:** choose a template, replace a few prompts/options, publish a playable link.

For each, define: 15–45 seconds; instructions understood in <5 seconds; one clear interaction; instant feedback; a result worth sharing; replay/remix path; no sensitive/personal prompts.

### 4. Prototype plan — only after wedge is clear
Static mobile-first site, GitHub Pages if suitable; curated challenges, simple local interactions and shareable URLs. Start with 6–10 polished examples, not 30 filler challenges. Avoid accounts, DMs, profile pages, uploads and backend until the experiment proves they are necessary. Check privacy and link-sharing behavior carefully.

### 5. Validation experiment
Recruit a mix of people outside the founder's immediate friend group; do not rely on compliments. Observe:
- Starts → finishes first challenge
- Shares/invites after play
- Recipient actually opens and plays
- Returns unprompted within 7 days
- Which format they choose again and why

Record counts and denominators; separate observed behavior from opinions. Suggested gates in final memo are hypotheses/heuristics, not industry benchmarks.

## Tomorrow's deliverables
- Competitor teardown with sourced notes and feature matrix.
- Evidence-based decision on whether the proposed wedge is genuinely differentiated.
- 3 final challenge format specs.
- If the gap survives: precise MVP scope, screen-by-screen flow and a build checklist. Otherwise: stop/pivot before coding.

## Founder constraints and safety
- Keep the project in research/validation stage.
- €0 budget. No spend or commercial/public launch.
- No personal sensitive data; avoid accounts and public profiles initially.
- No user-uploaded photos/video or direct messages.
- Because the founder is a minor, adult involvement and legal review may be needed for public launch, accounts, contracts or monetization.
