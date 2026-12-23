# Tong Atelier UI

The home redesign lives in `www/tong-atelier.css` and `www/tong-atelier.mjs`, loaded after the existing presentation files. The integration in `index.html` adds the tea-cup identity, editorial hero, library toolbar, game search and category controls. The service worker precaches both files. Gameplay modules and board geometry are untouched.

The palette is warm ivory (#f7f2e7), tea-green (#203e35), forest (#183c32), and muted brass (#c5a568). Existing local village illustrations, mama sprites and Poppins are reused, with Bengali system font fallbacks. There are no new packages or remote assets.

The browsing module filters the existing showcase wrappers, preserving each game's original link and online/offline behavior. Search accepts English aliases and Bengali names in either language. New game routes can be added to its category and alias maps; unknown games still appear in All games and remain searchable by their displayed title. Search/category controls stay hidden if the module cannot load, so every game remains accessible.

Motion uses short staggered entrances, a small card lift and gentle artwork zoom. It respects `prefers-reduced-motion`; content remains visible without IntersectionObserver. The original tea-serving and lantern interactions remain owned by `home.js` and `tea-host.mjs`.

Verified in the local browser at desktop, 390px and 320px: no horizontal overflow, Bengali/English switching, category filtering, bilingual search, empty results, Escape to clear search, online links, profile menu, tea pouring/serving and day/night switch. Browser console had no errors. Existing syntax checks pass. The full suite reports 205/207 passing with loopback access enabled. The two remaining failures are existing count assertions expecting 8 online invite routes (now 10) and 15 home games (now 17), following the concurrent addition of Pool and Tic-Tac-Toe. Those tests belong to the concurrent gameplay work and were not edited for this redesign.

## Simplified controls

Removed promotional headings, brand caption, collection kicker, hero description, decorative stamp, footer tagline and card numbers. The compact hero keeps mama and one tea action. Mode selection uses single-line labels and icons, 48px touch targets and a clear selected fill. Category controls use 44px targets with shorter labels; search uses 16px text to avoid mobile input zoom. Primary, hover, pressed, disabled, busy and keyboard focus states are explicit. The tea action forwards to the existing host and tracks pouring state without changing its behavior. Verified at 390px and 320px in both languages, including button dimensions, no horizontal overflow, tea busy state, completion, and mode links.
