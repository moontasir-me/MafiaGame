# Liquid Glass layer

`www/glass.css` loads last on every page. `www/glass.mjs` (imported by `tong-motion.mjs`) adds the lens on the tab bar in Chromium only.

- Glass is for floating things: top capsules, tab bar, sheets, toasts. Cards are solid; boards are never blurred.
- Each game's colour arrives as `--tint` (from `--game-color` in `tong-games.css`).
- `--dock` is the tab bar's height plus the gap below it, home indicator included. Play screens and sticky buttons are measured from it; use it instead of fixed `bottom` values.
- Dim a sheet's backdrop with colour, not opacity: an opacity animation on the parent disables the sheet's blur.
- Home card fan: `game-fan.mjs`, styled in `glass.css`. Covers always face the player; the front card and Play open the game.
- Night: `theme.js` runs in the head of every page and sets `data-period` before the first paint (the lantern's saved choice, else the phone's setting). `dark.css` loads after `glass.css` and only applies to `data-period=night`. New light surfaces should use `--ios-card`, `--ios-solid`, `--ios-fill` and `--ios-1/2` so both modes work.
- The card fan moves on every 3.2 s, and rests for 7 s after a touch. It stays still for reduced motion.

## Cozy palette (v110)

- Pages are plain `#000`; cards espresso `#1e1916`, inner cards and secondary buttons `#2e2723`, text cream `#f7efe6`. Day is cream `#f7efe3` with brown ink `#2e241d`.
- Each game has one warm accent, shared by day and night, at the top of `glass.css`, all 4.5:1 or better under white text. Accent text comes from it with `oklch(from …)`.
- Never use a colour filter to darken a board: it turns paper olive. Boards have their own slate colours.

## Pool

- `strike(ball, vx, vy, {side, top})` adds spin; `trace()` draws the shot by simulating it, cushions included.
- The aiming line stops 130 units after the first cushion; only a press or drag on the table moves the cue.
- The fan rests 1.9 s between cards and 4 s after a touch.

## Neon (night only)

- `--neon` comes from the game's `--tint`; `--tube` is the quiet edge for panels, `--tube-bright` for buttons, picked choices, the player whose turn it is and boards, `--lit` for headings.
- Static shadows only: no pulsing and no filters on large areas, so phones stay smooth.
