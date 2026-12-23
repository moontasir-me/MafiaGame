# Liquid Glass layer

`www/glass.css` loads last on every page. `www/glass.mjs` (imported by `tong-motion.mjs`) adds the lens on the tab bar in Chromium only.

- Glass is for floating things: top capsules, tab bar, sheets, toasts. Cards are solid; boards are never blurred.
- Each game's colour arrives as `--tint` (from `--game-color` in `tong-games.css`).
- `--dock` is the tab bar's height plus the gap below it, home indicator included. Play screens and sticky buttons are measured from it; use it instead of fixed `bottom` values.
- Dim a sheet's backdrop with colour, not opacity: an opacity animation on the parent disables the sheet's blur.
- Home card fan: `game-fan.mjs`, styled in `glass.css`. Covers always face the player; the front card and Play open the game.
- Night: `theme.js` runs in the head of every page and sets `data-period` before the first paint (the lantern's saved choice, else the phone's setting). `dark.css` loads after `glass.css` and only applies to `data-period=night`. New light surfaces should use `--ios-card`, `--ios-solid`, `--ios-fill` and `--ios-1/2` so both modes work.
- The card fan moves on every 3.2 s, and rests for 7 s after a touch. It stays still for reduced motion.
