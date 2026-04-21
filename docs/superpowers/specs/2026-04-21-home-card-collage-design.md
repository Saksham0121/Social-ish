# Home card collage: design

## Why
The home page's overlapping illustrated feature cards are the part of Socialish's look the owner likes most. Today they only look right on one laptop size, and a hovered card can't come out from behind the cards in front of it. Goal: keep the collage, make it hold together on every screen, and make hover feel like pulling a card out of a pile.

## Goals
- Cards overlap a little, but every card's heading (drawn at the top of each PNG) and most of its art stay visible, at every screen size.
- Hover or keyboard focus: the card comes to the front, rises ~12px, straightens from its slight tilt, scales ~1.04 and gets a deeper shadow. The other cards stay put and dim very slightly.
- When the pointer leaves, the card settles back first and only then drops behind the others (no snapping under mid-animation).
- Works on phones, tablets, short laptops and wide monitors.

## Non-goals
- No new card art, colours or fonts. Same six cards, same routes.
- Other pages' layouts (login, mood, chat, snake) are not part of this change.

## Anti-goals
- A headline covered by cards, or a card you can't reach or read on some screen.
- Hover effects that stick on touch screens.
- Motion for people who have asked their device to reduce it.

## Approaches considered
- **A. Collage on a canvas that scales as one piece** (picked). Card positions and widths are percentages of a fixed-shape canvas, not of the screen, so the overlap looks the same at every size.
- B. Fanned "hand of cards" in a row. Neater, but it loses the scattered collage feel the owner likes.
- C. Keep today's screen-percentage positions and only fix hover layering. Smallest change, but it doesn't fix the burying and clipping on tablets and short laptops.

## Design
**Layout**
- **≥1024px:** headline on the left (~40%), collage canvas on the right, as today. The canvas has a fixed aspect ratio and is sized to fit both the column width and the screen height under the navbar, so nothing is clipped on short laptops.
- **640–1023px:** headline on top, canvas full width below it. The page scrolls instead of clipping.
- **<640px:** the collage becomes a vertical deck. Cards are stacked down the page, each overlapping the one above so its heading strip and top ~40% show, with alternating slight tilts. Tap opens the card's page.

**Cards**
- Each card is a real link with a name (e.g. "Calm Zone"), so it works with Tab and screen readers. Focus shows the same lift as hover.
- Each card has a base stacking order and a small resting tilt (±3°).
- Hover/focus brings it to the top immediately. On leave, it moves back down first and then returns to its own layer.
- Hover lift only applies on devices that really hover, so it never sticks on phones. Tapping on touch screens navigates straight away.
- With reduced motion on: no lift, scale or tilt change, just bring-to-front and shadow.
- Card images are imported as modules instead of `src/Assets/...` strings, so they also work in a production build.
- The six Tailwind classes that don't exist are removed.

**Navbar** (done right after the cards, same change)
- Below 768px, the links collapse behind a menu button that opens a panel with the same links. The logo and login/logout stay visible.

**Interests page** (done right after the navbar)
- One column of options on phones and two on tablets, with bigger tap targets, so options and checkboxes no longer overlap.

## Left to the builder
- Exact percentage positions, widths and tilts of the six cards on the canvas. Verify with screenshots at 375, 768, 1280×650 and 1920 that every heading is visible.
- Animation easing and duration. Short (~250ms) and springy, matching the current feel.
- Whether this needs framer-motion (already installed) or plain CSS transitions, whichever is simpler.

## Verification
- Screenshots of home at 375, 768, 1024, 1280×650 and 1920: no clipped or buried card, headline never covered, no sideways scroll.
- Hover each card on desktop: it comes fully to the front and settles back cleanly.
- Tab through the cards: the focus lift is visible.
- Navbar menu opens and closes on a phone. Interests is readable on a phone.
