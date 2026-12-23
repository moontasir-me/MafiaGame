# Colorful Tong game UI

`www/tong-games.css` is a separate presentation layer loaded after `welcome.css` on all 17 game pages, online rooms, and rankings. Its only integration is a stylesheet link in each page and an offline-cache entry. Gameplay JavaScript, existing shared styles, tests, board coordinates, canvases, secrets and turn handling were not edited.

Every game receives its own sign-paint palette: crimson, indigo, violet, blue, orange or emerald. Painted header bands and mint, mango and sky setup cards reference the color of Bangladeshi tea stalls and rickshaw art. Existing illustrations stay intact. There are no new labels, remote assets or dependencies. The home cards use the same accent families.

Primary actions are 48px high with a small raised edge; selected setup options are saturated with white labels. Secondary actions use pale game colors. Disabled, focus, hover and pressed states are explicit. Bounded gameplay screens retain compact 44px actions. Semantic right/wrong states remain green/red. Board dimensions and piece transforms are not restyled. Motion respects reduced-motion preferences.

Verified all 19 pages at 320px in Bengali and English and at 390px in Bengali: no horizontal overflow, missing stylesheet or broken artwork. Reviewed desktop setup and mobile menu screens. Started and ended local Ludo and Pool games to verify board fit and controls. No browser console errors. All 208 existing tests pass with local loopback access. White text contrast against the per-game action colors is at least 4.96:1; button gradients darken those colors rather than lighten them.
