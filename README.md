# thumpN — Card Stack Animation

A horizontally swipeable event-card stack with a card → list-mode transition. The motion is the deliverable.

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000. Drag the top card left to advance through the deck, swipe forward off the last card to reveal a list, swipe right to go back. Mobile Safari is the priority target — open DevTools at iPhone 14 Pro to approximate.

## Stack and why

- **Next.js (App Router) + React + TypeScript** — what I'm fastest in, and the thumpN job description names React/Next.js as a must-have, so it's the closest match to the role.
- **Tailwind CSS** — fast iteration on layout and color without bouncing between files.
- **`motion`** (the package formerly published as `framer-motion`) — `react-native-reanimated` was an option, but the role is web (the JD lists Framer Motion / GSAP / Lottie / Rive, not Reanimated). `motion`'s motion values, gesture handlers, and `useTransform` cover everything Reanimated would here, and the patterns port one-to-one if a future version of this is RN-leaning.

## Approach

Everything in the deck — the front card, the two peek cards behind it, the previous card sliding in, and the list rows when they appear — is driven off a single drag value. As your finger moves, all the layers reposition together; when you release, they either commit (the top exits, indices advance, the next layer takes its place) or spring back. The page-dot indicator is wired to the same gesture so its fill animates in lockstep with the cards rather than snapping after them.

The card → list transition follows the same logic. The list sits behind the last card as a peek; when you swipe forward, the rows enter from a slight right offset and settle into place together (one unit, not a per-row cascade). Backward is symmetric.

## Trade-offs

- **Backward direction**: spec describes "current view exits right, previous slides in from left" as mirrored translation. I went with a "deck rolls back" choreography — the front card recedes slightly into the peek slot rather than flying fully off-screen, while the previous card slides in from the left. It read better against the reference video and felt less hollow on screen, but it's a deviation worth flagging.
- **Indicator timing**: spec says the dot snaps the moment of commit. I have it tween in parallel with the card animation instead, so the active dot glides between positions. Strictly off-spec, but the snap looked disconnected from the card motion when tested.
- **Animation library**: not Reanimated. Reasoning above.
- **Two list entries** instead of one. The reference video shows multiple list entries at the end of the deck, and once the slot machinery handled lists in deeper peek positions it was cheap to demonstrate.

## What I'd change with more time

- **Real-device testing.** Verified on macOS Safari + Chrome DevTools mobile emulation. A real iPhone over LAN would be the right final check (`touch-action`, scroll boundaries, ProMotion feel).
- **Reduced-motion polish.** The 120ms cross-fade fallback works, but the timing across the cross-fade and the peek-content swap could be tuned tighter.
- **Tests.** None today. Playwright for the gesture flow and unit tests for the rubber-band and commit-threshold math would be the first additions.
- **Accessibility beyond reduced-motion.** Out of scope here, but `aria-roledescription="carousel"`, keyboard navigation, and a live region announcing the current item are reasonable next steps.

## File map

```
app/
  page.tsx         demo page
  layout.tsx       fonts + dark canvas
  globals.css      Tailwind theme
components/
  CardStack.tsx    orchestrator — state, gesture, choreography
  EventCard.tsx    card visual
  ListView.tsx     list-mode rows
  PageDots.tsx     indicator (circle for cards, diamond for lists)
data/
  events.ts        mock data: 5 cards + 2 list entries
```
