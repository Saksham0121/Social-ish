# Home Card Collage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The home feature cards become an overlapping collage that keeps its shape at every screen size, with a clean "pull the card out of the pile" hover. Plus a phone menu for the navbar and a readable Interests page on phones.

**Architecture:** The cards sit on a 4:3 canvas sized to fit both the column width and the screen height. Card positions and widths are percentages of that canvas, passed in as CSS variables. Hover and focus use plain CSS transitions; z-index has a delayed transition so a card settles before dropping back. Below 640px the same cards render as a vertical overlapping deck. framer-motion is removed from this component.

**Tech Stack:** React 19, Vite 6, Tailwind 3, react-router 7. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-04-21-home-card-collage-design.md`

## Global Constraints
- No new card art, colours or fonts. Same six cards and routes: /calmzone, /icebreakers, /interests, /games, /findpeople, /mood.
- Hover lift ~12px, scale ~1.04, resting tilt within ±3°, ~250ms springy easing.
- Hover effects only under `@media (hover: hover)`. Reduced motion: no transform change on hover.
- Breakpoints: deck <640px (`sm`). Canvas from 640px. Headline beside the canvas from 1024px (`lg`). Navbar links inline from 1024px, menu button below.
- No sideways scroll at 375, 768, 1024, 1280×650 or 1920.

## Review Focus
- Short laptop screens (1280×650): the canvas must fit under the navbar without clipping. Verify with a screenshot.
- Touch devices: tapping a card navigates and leaves no stuck "lifted" state. Check under the mobile preset.
- Keyboard: Tab reaches every card in reading order and shows the lift. Check by tabbing in the browser.
- Navbar dropdown above the cards: the panel must not open underneath the collage. The canvas gets `isolation: isolate`.
- Interests page with all options selected on a phone: labels wrap and don't overlap the checkboxes.

---

### Task 1: Scaling collage on home

**Files:**
- Modify: `frontend/src/components/FeatureCard.jsx` (rewrite: card data with `{ id, label, image, route, left, top, width, z, tilt }`, `FeaturesGrid` default export unchanged)
- Modify: `frontend/src/pages/Homepage.jsx` (flex-col → lg:flex-row layout, remove translate hacks and nested background div)
- Modify: `frontend/src/index.css` (add `.collage`, `.collage-card` rules)

**Interfaces:**
- Produces: `FeaturesGrid` (default export, no props), still used by `/features` route and Homepage.

- [ ] **Step 1:** Import the six card PNGs as modules and give each a `label` used for `aria-label`.
- [ ] **Step 2:** Canvas positions (% of canvas width/height), z low→high, tilt in degrees. Starting values, tune by screenshot so every heading strip stays uncovered:
  Calm Zone 4/4 w34 z1 −3 · Icebreakers 46/0 w36 z2 +2 · Interests 0/40 w27 z3 +3 · Games 34/33 w24 z4 −2 · Find People 28/61 w33 z5 −1.5 · Music 68/19 w30 z6 +2.5
- [ ] **Step 3:** Each card is a `<Link>` with CSS vars `--l --t --w --z --r`. Below `sm` it's in-flow (deck: width ~72%, alternating left/right, negative top margin ~20vw). From `sm` it's absolutely positioned on the canvas.
- [ ] **Step 4:** Canvas: `width: min(100%, calc((100svh - 7rem) * 4 / 3)); aspect-ratio: 4/3; isolation: isolate`.
- [ ] **Step 5:** Run `npx vite build` and screenshot home at 375, 768, 1024, 1280×650 and 1920. Expected: every card heading visible, headline uncovered, no sideways scroll.
- [ ] **Step 6:** Hover each card and Tab through them. Expected: the card comes fully to the front and settles back before going behind.

### Task 2: Navbar phone menu

**Files:**
- Modify: `frontend/src/components/Navbar.jsx`

- [ ] **Step 1:** Links (`hidden lg:flex`) and auth stay inline from `lg`. Below `lg`, a menu button (`aria-expanded`, `aria-controls="mobile-nav"`, lucide `Menu`/`X`) toggles a panel with the same links plus login/signup or profile/logout. Escape or tapping a link closes it. The nav gets `relative z-40`.
- [ ] **Step 2:** Screenshot at 375 and 768 with the menu open and closed. Expected: no overflow, panel above the cards.

### Task 3: Interests page on phones

**Files:**
- Modify: `frontend/src/pages/InterestsPage.jsx:110-157`

- [ ] **Step 1:** Page `min-h-screen` with scrolling, card `w-[92%] md:w-[80%]`, sections `grid-cols-1 md:grid-cols-2`, options `grid-cols-1 sm:grid-cols-2 xl:grid-cols-3`. Each option row is a ≥40px tall label wrapping the checkbox, text `text-sm`.
- [ ] **Step 2:** Screenshot at 375 and 1280. Expected: no overlapping labels, every option tappable.
