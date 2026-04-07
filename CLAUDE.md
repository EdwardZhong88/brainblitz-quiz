# BrainBlitz Quiz App — CLAUDE.md

## Product
A premium, gamified trivia quiz web app with arcade energy and SaaS polish.
Visual theme: "Neon Arcade Dashboard" — dark navy base, violet/cyan accents.

## Stack
- Pure vanilla HTML5 + CSS3 + ES2022 JavaScript (no build tools, no npm)
- Web Audio API for sound effects (no external audio files)
- localStorage for leaderboard persistence
- CSS custom properties for full theming
- CSS @keyframes + JS for all animations
- Runs by opening index.html directly — zero server required

## File Structure
```
quiz-app/
  index.html        ← app shell, all markup, imports
  style.css         ← all styles, design tokens via CSS custom properties
  app.js            ← game engine, state machine, UI orchestration
  questions.js      ← full question bank (30+ questions, 3 categories)
  CLAUDE.md         ← this file
```

## Build & Run
```bash
# Option 1 — open directly
open index.html

# Option 2 — local server (avoids any module quirks)
python3 -m http.server 3000
# then visit: http://localhost:3000
```

## Coding Conventions
- `const`/`let` only — never `var`
- camelCase for JS variables and functions
- kebab-case for CSS class names and custom properties
- All CSS values via custom properties — no magic numbers in components
- No inline `style=""` on HTML elements — all styling via CSS classes
- ES modules: use `type="module"` on script tags
- Event delegation preferred over per-element listeners where sensible
- State lives in a single `gameState` object — never scattered globals
- All state transitions go through `setState()` — never mutate state directly
- All DOM updates go through explicit render functions

## Architecture
```
gameState (single source of truth)
  └── setState(patch) → triggers render
        └── render(screen) → updates DOM

Screens: 'start' | 'quiz' | 'results' | 'leaderboard'
State machine: idle → selecting → playing → revealing → results → leaderboard → idle
```

## NEVER
- NEVER use `alert()`, `confirm()`, or `prompt()`
- NEVER use `var`
- NEVER mutate `gameState` directly — always use `setState()`
- NEVER use external CDN links — keep fully offline-capable
- NEVER use `document.write()`
- NEVER leave `console.log()` in production code
- NEVER use `!important` in CSS unless truly unavoidable
- NEVER add placeholder "TODO" comments to committed code
- NEVER use `innerHTML` with unsanitized user input
- NEVER skip the `clearInterval`/`clearTimeout` on timer cleanup
- NEVER allow double-answer submissions — disable buttons immediately on click

## Definition of Done (per feature)
- [ ] Feature works correctly in Chrome + Safari
- [ ] No console errors or warnings
- [ ] Mobile layout correct at 375px viewport
- [ ] Reduced motion respected (`prefers-reduced-motion` media query)
- [ ] Edge cases handled (double-click, last question, corrupted storage)

## Features Implemented
1. ✅ Quiz flow (one question at a time, 4 answers, auto-advance)
2. ✅ Scoring with per-question base points + multiplier
3. ✅ Countdown timer with visual bar + auto-skip on timeout
4. ✅ Results screen (score, accuracy %, time taken, best streak)
5. ✅ Streak bonus (2x after 3 correct, 3x after 5 correct)
6. ✅ Leaderboard (top 10, localStorage, current run highlighted)
7. ✅ Difficulty levels (Easy 20s/100pts, Medium 15s/150pts, Hard 10s/200pts)
8. ✅ Progress bar (Q x/10 + animated fill)
9. ✅ Animations (correct flash, wrong shake, timeout pulse, confetti)
10. ✅ Sound effects (Web Audio API — correct chime, wrong buzz, tick, streak fanfare)
11. ✅ 30 questions across 3 categories (Technology, Science, History)
12. ✅ Category selection (+ Mixed mode)
13. ✅ Mute toggle (persisted in localStorage)
14. ✅ Personal Best detection and badge
