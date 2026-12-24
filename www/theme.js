/* Runs before the first paint: the lantern's choice, or the phone's own light/dark setting until someone taps it. */
(() => {
  const root = document.documentElement, phone = matchMedia('(prefers-color-scheme: dark)');
  window.isNight = () => { let saved = null; try { saved = localStorage.getItem('shitolpati.light'); } catch { } return saved ? saved !== 'moon' : phone.matches; };
  window.paintTheme = () => {
    const night = window.isNight(), set = (name, value) => { const meta = document.querySelector(`meta[name="${name}"]`); if (meta && meta.content !== value) meta.content = value; };
    if (root.dataset.period !== (night ? 'night' : 'day')) root.dataset.period = night ? 'night' : 'day';
    if (root.dataset.light !== (night ? 'lamp' : 'moon')) root.dataset.light = night ? 'lamp' : 'moon';
    set('theme-color', night ? '#000000' : '#f7efe3'); set('color-scheme', night ? 'dark' : 'only light');
    window.Android?.setPalette?.(night ? '#000000' : '#f7efe3', !night);
    return night;
  };
  window.paintTheme();
  phone.addEventListener('change', () => { window.paintTheme(); dispatchEvent(new Event('app-light-change')); });
})();
