# Liquid Glass layer

`www/glass.css` loads last on every page. `www/glass.mjs` (imported by `tong-motion.mjs`) adds the lens on the tab bar in Chromium only.

- Glass is for floating things: top capsules, tab bar, sheets, toasts, the wheel preview. Cards are solid; boards are never blurred.
- Each game's colour arrives as `--tint` (from `--game-color` in `tong-games.css`).
- `--dock` is the tab bar's height plus the gap below it, home indicator included. Play screens and sticky buttons are measured from it; use it instead of fixed `bottom` values.
- Dim a sheet's backdrop with colour, not opacity: an opacity animation on the parent disables the sheet's blur.
- Home gallery: `createGameWheel()` in `tong-motion.mjs`. The ring is decoration plus touch; the tiles below stay the accessible list.
