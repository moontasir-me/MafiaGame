import { t, number } from './locale.mjs';

// Browsing and decorative entrances only. Existing links and play modes remain
// owned by home.js, and every game stays usable without this enhancement.
const browse = document.querySelector('.tong-browse');
const search = document.querySelector('#tong-search');
const results = document.querySelector('.tong-results');
const empty = document.querySelector('.tong-empty');
const slots = [...document.querySelectorAll('.showcase-slot')];
const filters = [...document.querySelectorAll('[data-tong-filter]')];
const groups = {
  table: new Set(['pen', 'shotoronji', 'ludo', 'carrom', 'dots', 'tinguti', 'dhoni', 'baghaduli', 'poker', 'pool', 'katakuti']),
  adda: new Set(['mafia', 'spy', 'chor', 'rush']),
  mind: new Set(['kalidas', 'fib'])
};
const aliases = {
  mafia: 'mafia মাফিয়া', spy: 'spy গুপ্তচর', kalidas: 'kalidas riddle ধাঁধা কালিদাস',
  pen: 'pen fight পেন ফাইট', fib: 'fibonacci ফিবোনাচ্চি', shotoronji: 'chess চতুরঙ্গ দাবা',
  chor: 'chor thief চোর ডাকাত পুলিশ বাবু', ludo: 'ludo লুডু', carrom: 'carrom ক্যারম',
  dots: 'dots boxes জায়গা দখল', tinguti: 'tinguti তিন গুটি', rush: 'colour color rush রং',
  dhoni: 'dhoni monopoly ধনী হবার মজার খেলা', baghaduli: 'baghaduli বাঘাডুলি', poker: 'poker পোকার',
  pool: 'pool billiards পুল', katakuti: 'katakuti tic tac toe কাটাকুটি'
};
let category = 'all';
const slugOf = slot => new URL(slot.querySelector('a').href, location.href).pathname.split('/').pop().replace('.html', '');

const teaButton = document.querySelector('.tong-tea-button');
const teaHost = document.querySelector('#tea-mama');
const teaHero = document.querySelector('.tong-hero');
if (teaButton && teaHost && teaHero) {
  teaButton.addEventListener('click', () => teaHost.click());
  const syncTeaButton = () => {
    teaButton.disabled = teaHero.dataset.tea === 'pouring';
    teaButton.setAttribute('aria-busy', String(teaButton.disabled));
    teaButton.textContent = teaButton.disabled ? t('ঢালছি…', 'Pouring…') : t('চা নিন', 'Get tea');
  };
  new MutationObserver(syncTeaButton).observe(teaHero, { attributes: true, attributeFilter: ['data-tea'] });
  addEventListener('app-language-change', syncTeaButton);
  syncTeaButton();
}

function filterGames() {
  const query = search.value.trim().normalize('NFKC').toLocaleLowerCase();
  const online = document.body.dataset.play === 'online';
  // A kind with no online game (riddles) is not offered while online.
  for (const button of filters) button.hidden = online && button.dataset.tongFilter !== 'all' && !slots.some(slot => slot.querySelector('a').dataset.online && groups[button.dataset.tongFilter]?.has(slugOf(slot).replace(/^room$/, 'mafia')));
  if (filters.find(button => button.dataset.tongFilter === category)?.hidden) category = 'all';
  let count = 0;
  for (const slot of slots) {
    const slug = slugOf(slot).replace(/^room$/, 'mafia'); // online Mafia lives at room.html
    const title = slot.querySelector('h2')?.textContent || '';
    const matches = (!online || Boolean(slot.querySelector('a').dataset.online)) && (category === 'all' || groups[category]?.has(slug)) &&
      `${title} ${aliases[slug] || slug}`.normalize('NFKC').toLocaleLowerCase().includes(query);
    slot.hidden = !matches;
    if (matches) count++;
  }
  filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.tongFilter === category)));
  results.textContent = online ? t(`অনলাইনে ${number(count)}টি খেলা`, `${number(count)} online ${count === 1 ? 'game' : 'games'}`) : query || category !== 'all' ? t(`${number(count)}টি খেলা`, `${number(count)} games`) : '';
  empty.hidden = count > 0;
}

function localize() {
  document.querySelectorAll('[data-tong-bn][data-tong-en]').forEach(element => {
    element.textContent = t(element.dataset.tongBn, element.dataset.tongEn);
  });
  search.placeholder = t('আপনার খেলা খুঁজুন…', 'Find your game…');
  search.setAttribute('aria-label', t('খেলার নাম দিয়ে খুঁজুন', 'Search games by name'));
  filterGames();
}

if (browse && search && results && empty) {
  browse.hidden = false;
  filters.forEach(button => button.addEventListener('click', () => {
    category = button.dataset.tongFilter;
    filterGames();
  }));
  search.addEventListener('input', filterGames);
  search.addEventListener('keydown', event => {
    if (event.key === 'Escape') { search.value = ''; filterGames(); }
  });
  addEventListener('app-language-change', localize);
  addEventListener('app-play-change', filterGames);
  localize();
}

const motion = matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window && !motion.matches) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const index = slots.indexOf(entry.target);
      entry.target.style.setProperty('--tong-delay', `${(index % 4) * 45}ms`);
      entry.target.classList.add('tong-reveal');
      observer.unobserve(entry.target);
    });
  }, { threshold: .08 });
  slots.forEach(slot => observer.observe(slot));
  motion.addEventListener('change', () => {
    if (motion.matches) { observer.disconnect(); slots.forEach(slot => slot.classList.remove('tong-reveal')); }
  });
}
