/* The shared screen for two-player games: choose, play, rules, ranking, online room.
   A game gives its table, its rules and its computer; everything around them lives here. */
import { t } from './locale.mjs';
import { sound } from './sound.mjs';
import { saveMatch, readHistory, overallRanking, hallOfFame } from './history.mjs';
import { ensureAccount } from './accounts.mjs';
import { readProfile } from './profile.mjs';
import { esc, icon, appShell, pageHead, rankTable, fameTable, enterScreen, leaveScreen } from './ui-kit.mjs';
import { $, $$, bn, toast, confirmBox, openMenu, SHELL_LABELS, TABS, BACK } from './lamp.mjs';
import { onlineEntry, bindOnlineEntry, onlineLobby, bindLobby, tableApi, isOnlineMode, ONLINE_ERRORS } from './online-ui.mjs';

export const wait = ms => new Promise(r => setTimeout(r, ms));
export const LEVEL_NAMES = () => ({ easy: t('সহজ', 'Easy'), medium: t('মাঝারি', 'Medium'), hard: t('কঠিন', 'Hard') });

export function duel(cfg) {
  const KEY = cfg.slug + '.v1', ART = `assets/${cfg.slug}/cover-tile.webp`, ROOM = cfg.slug + '.online';
  const query = new URLSearchParams(location.search), ONLINE = isOnlineMode() || query.has('online') || query.has('room');
  const title = () => t(...cfg.title), BOT = () => t('কম্পিউটার', 'Computer');
  const fresh = () => ({ v: 1, phase: 'setup', mode: 'cpu', level: 'medium', pick: 0, side: 0, names: [readProfile().name || '', ''], g: null, saved: false });
  let s = fresh(), view = 'play', lastScreen = '', poll = 0, sending = false;
  const d = { online: null, busy: false };
  Object.defineProperties(d, { s: { get: () => s }, g: { get: () => s.g, set: g => { s.g = g; } }, view: { get: () => view } });
  if (!ONLINE) try { const x = JSON.parse(localStorage.getItem(KEY)); if (x?.v === 1) s = { ...fresh(), ...x }; } catch { }

  const save = d.save = () => { if (ONLINE) return; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { } };
  const button = (label, action, cls = 'primary wide', ic = 'play') => `<button type="button" class="btn ${cls}" data-action="${action}">${icon(ic)}${label}</button>`;
  const me = d.me = () => d.online ? d.online.me : s.mode === 'cpu' ? s.side || 0 : 0;
  const nameOf = d.name = side => d.online ? d.online.members[side] || '' : s.mode === 'cpu' ? (side === me() ? s.names[0] : BOT()) : s.names[side];
  const cpuTurn = d.cpuTurn = () => !d.online && s.phase === 'play' && s.mode === 'cpu' && !!s.g && s.g.winner === null && s.g.turn !== me();
  /* The person holding this phone may act now. */
  d.canAct = () => !!s.g && s.g.winner === null && view === 'play' && !d.busy && !sending && !cpuTurn() && (!d.online || s.g.turn === d.online.me);
  const inGame = d.inGame = () => !!s.g && (d.online ? d.online.started : s.phase === 'play');

  /* ---------- Screens ---------- */
  const seg = (name, map, value) => `<div class="du-seg" role="radiogroup">${Object.entries(map).map(([k, l]) => `<button type="button" role="radio" aria-checked="${String(value) === k}" data-action="${name}" data-id="${k}">${l}</button>`).join('')}</div>`;
  const cover = () => `<header class="du-cover"><img src="${ART}" srcset="${ART} 600w, assets/${cfg.slug}/cover-art.webp 1200w" sizes="(min-width:560px) 520px, 95vw" alt="" width="600" height="400"><h1>${title()}</h1></header>`;
  const input = i => `<label class="du-name">${cfg.mark(s.mode === 'cpu' && Number(s.pick) === 1 ? 1 : i)}<input data-name="${i}" maxlength="20" autocomplete="off" placeholder="${i ? t('বন্ধুর নাম', 'Friend’s name') : t('আপনার নাম', 'Your name')}" aria-label="${i ? t('বন্ধুর নাম', 'Friend’s name') : t('আপনার নাম', 'Your name')}" value="${esc(s.names[i])}"></label>`;
  function setup() {
    if (ONLINE) return d.online ? onlineLobby({ code: d.online.code, members: d.online.members, me: d.online.me, host: d.online.host, min: 2, max: 2, title: title() }) : `${cover()}${onlineEntry({ len: 5 })}`;
    return `${cover()}<section class="du-panel">${seg('mode', { cpu: t('কম্পিউটার', 'Computer'), friends: t('দুই বন্ধু', 'Two friends') }, s.mode)}${s.mode === 'cpu' ? seg('level', LEVEL_NAMES(), s.level) + (cfg.pick ? seg('pick', { 0: cfg.mark(0) + t('আগে', 'First'), 1: cfg.mark(1) + t('পরে', 'Second') }, s.pick) : '') : ''}<div class="du-names">${input(0)}${s.mode === 'friends' ? input(1) : ''}</div>${button(t('খেলা শুরু', 'Start'), 'start')}</section>`;
  }
  const seat = side => { const g = s.g, on = g.winner === null && g.turn === side, won = g.winner === side; return `<div class="du-seat side-${side}${on ? ' is-on' : ''}${won ? ' is-won' : ''}"><b data-no-translate>${esc(nameOf(side))}</b>${cfg.seat(side, g)}</div>`; };
  function over() {
    const g = s.g; if (g.winner === null) return '';
    return `<section class="du-over" role="status"><h2>${icon('trophy')}<span data-no-translate>${esc(nameOf(g.winner))}</span> ${t('জিতলেন!', 'wins!')}</h2><div class="du-actions">${d.online && !d.online.host ? `<p>${t('ঘরের মালিক আবার শুরু করবেন', 'The host can start again')}</p>` : button(t('আবার খেলি', 'Play again'), 'again', 'primary')}${button(d.online ? t('ঘর ছাড়ুন', 'Leave') : t('বদলান', 'Change'), d.online ? 'leave' : 'game-home', 'secondary', d.online ? 'close' : 'home')}</div></section>`;
  }
  const playing = () => `<div class="du-table du-${cfg.slug}"><div class="du-seats">${seat(me())}${seat(1 - me())}</div>${cfg.table(s.g)}${over()}</div>`;
  const rules = () => `${pageHead(t('নিয়ম', 'Rules'), title(), '')}<ol class="plain-rules">${cfg.rules.map(r => `<li>${t(...r)}</li>`).join('')}</ol>`;
  function ranking() {
    const list = readHistory(), labels = { caption: t('ফলাফল', 'Results'), rank: '#', player: t('খেলোয়াড় · শেষ পাঁচ খেলা', 'Player · last five'), points: t('পয়েন্ট', 'Points'), win: t('সবুজ: জয়', 'Green: win'), loss: t('লাল: হার', 'Red: loss'), order: t('নতুনটি বাঁ দিকে', 'Newest on the left'), empty: t('এখনও কোনো খেলা শেষ হয়নি।', 'No finished games yet.'), noGames: t('এখনও খেলেননি', 'No games yet'), number: bn };
    const rows = overallRanking(list, cfg.slug).map(r => ({ name: r.name, score: r.points, note: `${bn(r.matches)} ${t('খেলা', 'played')} · ${bn(r.wins)} ${t('জয়', 'won')}`, history: r.recent.map(h => ({ won: h.won, img: h.img || ART, label: h.label || '' })) }));
    return `${pageHead(t('র‍্যাঙ্কিং', 'Ranking'), title(), '')}<section class="rank-section">${rankTable(rows, labels)}</section><section class="fame-section"><h2>${icon('trophy')}${t('হল অব ফেম', 'Hall of fame')}</h2>${fameTable(hallOfFame(list, cfg.slug), { ...labels, caption: t('হল অব ফেম', 'Hall of fame'), player: t('খেলোয়াড়', 'Player'), empty: t('এখনও কেউ নেই।', 'Nobody yet.'), meta: e => new Date(e.date).toLocaleDateString(t('bn-BD', 'en-GB')) })}</section>`;
  }

  /* ---------- Shell ---------- */
  const render = d.render = () => {
    const game = view === 'play' && inGame(), key = view + game + !!d.online, changed = key !== lastScreen; lastScreen = key;
    document.body.classList.toggle('du-playing', game);
    $('#app').innerHTML = appShell({ brand: title(), brandSub: '', brandIcon: cfg.icon, brandAction: 'tab-play', crumb: '', active: view, contentClass: 'game-content du-content', labels: SHELL_LABELS, backHref: BACK, tabs: TABS, body: view === 'rules' ? rules() : view === 'ranking' ? ranking() : game ? playing() : setup() });
    $$('[data-action]').forEach(el => el.onclick = e => { e.preventDefault(); act(el.dataset.action, el.dataset.id); });
    $$('[data-name]').forEach(el => el.oninput = () => { s.names[Number(el.dataset.name)] = el.value; save(); });
    if (game) cfg.bind?.();
    if (view === 'play' && ONLINE && !d.online) bindOnlineEntry($('#screen'), { onCreate: name => enter({ op: 'create', name }), onJoin: (name, code) => enter({ op: 'join', name, code }) });
    if (view === 'play' && d.online && !d.online.started) bindLobby($('#screen'), { code: d.online.code, game: title(), onStart: () => d.send({ op: 'start' }), onLeave: () => leave() });
    if (changed) enterScreen($('#screen'));
  };
  const transition = () => leaveScreen($('#screen'), () => { render(); scrollTo({ top: 0, behavior: 'instant' }); });
  const cpu = d.cpu = () => { if (cpuTurn() && !d.busy) cfg.cpu(); };
  const begin = () => { cfg.stop?.(); s.g = cfg.newGame(); s.saved = false; s.phase = 'play'; view = 'play'; d.busy = false; save(); };

  d.finish = () => {
    if (!s.g || s.g.winner === null || s.saved) return; s.saved = true; sound('win'); save();
    const sides = d.online ? [d.online.me] : s.mode === 'cpu' ? [me()] : [0, 1];
    saveMatch({ id: crypto.randomUUID(), game: cfg.slug, players: sides.map(k => ({ name: nameOf(k), points: s.g.winner === k ? 3 : 0, recent: [{ won: s.g.winner === k, img: ART, label: `${cfg.title[0]} · ${s.g.winner === k ? 'জয়' : 'হার'}` }] })) });
  };

  async function act(action, id) {
    switch (action) {
      case 'tab-play': case 'tab-rules': case 'tab-ranking': { const next = action.slice(4); if (view === next) return; view = next; return transition(); }
      case 'app-menu': return openMenu(inGame() ? [[d.online ? t('ঘর ছাড়ুন', 'Leave room') : t('খেলা ছাড়ুন', 'Quit game'), 'edit', d.online ? 'leave' : 'quit', 'tone-danger']] : [], act);
      case 'mode': s.mode = id === 'friends' ? 'friends' : 'cpu'; save(); return render();
      case 'level': s.level = id; save(); return render();
      case 'pick': s.pick = Number(id) ? 1 : 0; save(); return render();
      case 'start': {
        const need = s.mode === 'cpu' ? [0] : [0, 1], names = s.names.map(n => n.trim().replace(/\s+/g, ' ')), empty = need.find(i => !names[i]);
        if (empty !== undefined) { $(`[data-name="${empty}"]`)?.focus(); return toast(t('নাম লিখুন', 'Enter a name')); }
        if (need.length === 2 && names[0].toLocaleLowerCase() === names[1].toLocaleLowerCase()) return toast(t('দুজনের নাম আলাদা দিন', 'Use two different names'));
        need.forEach(i => { try { s.names[i] = ensureAccount(names[i]).name; } catch { s.names[i] = names[i]; } });
        s.side = s.mode === 'cpu' && cfg.pick ? Number(s.pick) || 0 : 0; begin(); sound('notice'); transition(); return void setTimeout(cpu, 500);
      }
      case 'again': if (d.online) return d.send({ op: 'again' }); begin(); render(); return cpu();
      case 'quit': if (await confirmBox(t('খেলা ছেড়ে দেবেন?', 'Quit this game?'), '', t('হ্যাঁ', 'Yes'), t('না', 'No'))) home(); return;
      case 'leave': return leave();
      case 'game-home': return home();
    }
  }
  function home() { cfg.stop?.(); s.phase = 'setup'; s.g = null; d.busy = false; view = 'play'; save(); transition(); }

  /* ---------- Online ---------- */
  const failed = e => toast(ONLINE_ERRORS[e.message] || t('সংযোগে সমস্যা', 'Connection problem'));
  const post = body => tableApi({ game: cfg.slug, code: d.online?.code, token: d.online?.token, ...body });
  function adopt(v) {
    d.online = { ...d.online, code: v.code, token: v.token || d.online?.token, me: v.me, host: v.host, members: v.members, started: v.started };
    try { sessionStorage.setItem(ROOM, JSON.stringify({ code: v.code, token: d.online.token })); } catch { }
    return v.match ? cfg.adopt(v.match) : false;
  }
  const lobbySig = () => JSON.stringify([d.online?.members, d.online?.started]);
  async function enter(body) { try { d.online = null; adopt(await tableApi({ game: cfg.slug, ...body })); startPolling(); transition(); } catch (e) { d.online = null; failed(e); } }
  d.send = async body => { if (sending) return; sending = true; try { const was = d.online.started; adopt(await post(body)); sending = false; was ? render() : transition(); } catch (e) { sending = false; failed(e); render(); } };
  d.post = post; d.failed = failed;
  function startPolling() {
    clearInterval(poll);
    poll = setInterval(async () => {
      if (!d.online || document.hidden || sending || d.busy) return;
      try { const sig = lobbySig(), changed = adopt(await post({ op: 'state' })); if (sig !== lobbySig()) transition(); else if (changed) render(); }
      catch (e) { if (['ROOM_GONE', 'AUTH'].includes(e.message)) { drop(); toast(t('ঘরটা আর নেই', 'That room has closed')); render(); } }
    }, 1100);
  }
  function drop() { clearInterval(poll); cfg.stop?.(); d.online = null; d.busy = false; s.g = null; try { sessionStorage.removeItem(ROOM); } catch { } view = 'play'; }
  async function leave() { if (!await confirmBox(t('ঘর ছেড়ে দেবেন?', 'Leave this room?'), '', t('হ্যাঁ', 'Yes'), t('না', 'No'))) return; drop(); transition(); }

  d.launch = () => {
    if (ONLINE) try { const saved = JSON.parse(sessionStorage.getItem(ROOM)); if (saved) tableApi({ game: cfg.slug, op: 'state', ...saved }).then(v => { d.online = saved; adopt(v); startPolling(); render(); }).catch(() => { }); } catch { }
    render(); cpu();
    addEventListener('app-language-change', render);
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('./sw.js').catch(() => { });
  };
  return d;
}
