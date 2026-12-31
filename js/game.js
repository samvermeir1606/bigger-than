const nf = new Intl.NumberFormat('en-US');
const dec = d => v => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const people = v => nf.format(v) + ' people';
const km = v => nf.format(v) + ' km²';

// more(ratio) finishes the sentence "<winner> ..." after an answer.
const CATEGORIES = {
  population: { title: 'Country population', q: 'Which has more people?', note: 'countries', show: people, more: r => `has ${r} as many people`, flag: true },
  area: { title: 'Country size', q: 'Which country is larger?', note: 'countries', show: km, more: r => `is ${r} as large`, flag: true },
  movies: { title: 'Movie box office', q: 'Which movie earned more?', note: 'hits since 1990, worldwide gross', show: v => '$' + nf.format(v), more: r => `earned ${r} as much` },
  cities: { title: 'Flemish cities', q: 'Which city has more people?', note: 'official cities, by population', show: people, more: r => `has ${r} as many people` },
  towns: { title: 'All Flemish municipalities', q: 'Which has more people?', note: 'municipalities, by population', show: people, more: r => `has ${r} as many people` },
  townArea: { title: 'Flemish municipality size', q: 'Which covers more land?', note: 'municipalities, by area', show: v => dec(1)(v) + ' km²', more: r => `is ${r} as large` },
  buildings: { title: 'Skyscrapers', q: 'Which building is taller?', note: 'towers of 300 m and up', show: v => dec(1)(v) + ' m', more: r => `is ${r} as tall` },
};
const ROUND = 10;
const $ = id => document.getElementById(id);

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('bigger-than:' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('bigger-than:' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

let mode = store.get('mode', 'ten');
let game = null;

const ratioOf = (x, y) => Math.max(x[1], y[1]) / Math.min(x[1], y[1]);

// Pairs start far apart and get closer. Near-ties are never asked: sources differ by a percent or so.
function pickPair(list, turn, recent) {
  const ease = Math.max(0, 1 - turn / 12);
  const max = 1.6 + 6 * ease;
  const min = list === DATA.buildings ? 1.01 : 1.03 + 0.25 * ease;
  let fallback = null;
  for (let i = 0; i < 600; i++) {
    const x = list[Math.floor(Math.random() * list.length)];
    const y = list[Math.floor(Math.random() * list.length)];
    if (x === y || x[0] === y[0] || recent.includes(x) || recent.includes(y)) continue;
    const r = ratioOf(x, y);
    if (r < (list === DATA.buildings ? 1.01 : 1.03)) continue;
    if (r >= min && r <= max) return [x, y];
    fallback = fallback || [x, y];
  }
  return fallback;
}

function screen(id) {
  for (const s of ['home', 'game', 'end']) $(s).hidden = s !== id;
  window.scrollTo(0, 0);
}

function showHome() {
  game = null;
  screen('home');
  document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
  $('categories').innerHTML = [...Object.keys(CATEGORIES), 'mix'].map(k => {
    const c = CATEGORIES[k];
    const best = store.get(`best:${mode}:${k}`, null);
    return `<button class="cat" data-cat="${k}"><b>${c ? c.title : 'Mix'}</b>
      <small>${c ? DATA[k].length + ' ' + c.note : 'a bit of everything'}</small>
      ${best === null ? '' : `<span class="best">Best<strong>${best}${mode === 'ten' ? '/' + ROUND : ''}</strong></span>`}</button>`;
  }).join('');
}

function start(cat) {
  game = { cat, turn: 0, score: 0, recent: [], log: [] };
  screen('game');
  ask();
}

function ask() {
  const keys = Object.keys(CATEGORIES);
  const cat = game.cat === 'mix' ? keys[Math.floor(Math.random() * keys.length)] : game.cat;
  const c = CATEGORIES[cat];
  const pair = pickPair(DATA[cat], game.turn, game.recent);
  game.recent = [...game.recent, ...pair].slice(-24);
  Object.assign(game, { c, pair, answered: false });
  $('game').className = '';
  $('question').textContent = c.q;
  $('verdict').textContent = '';
  $('badge').style.left = $('badge').style.top = '';
  showScore();
  document.querySelectorAll('.side').forEach((el, i) => {
    const [name, , detail] = pair[i];
    el.disabled = false;
    el.style.flexBasis = '';
    el.replaceChildren();
    if (c.flag) {
      const img = new Image();
      img.src = `flags/${detail}.svg`;
      img.alt = '';
      el.append(img);
    }
    add(el, 'name', name);
    if (!c.flag) add(el, 'detail', detail);
  });
}

function add(el, cls, text) {
  const s = document.createElement('span');
  s.className = cls;
  s.textContent = text;
  el.append(s);
  return s;
}

function showScore() {
  $('score').textContent = mode === 'ten'
    ? `${Math.min(game.turn + 1, ROUND)}/${ROUND} · ${game.score} right`
    : `Streak ${game.score}`;
}

function answer(side) {
  if (!game || game.answered) return;
  game.answered = true;
  const { pair, c } = game;
  const win = pair[0][1] > pair[1][1] ? 0 : 1;
  const ok = side === win;
  if (ok) game.score++;
  game.log.push({ pair, win, ok, c });
  showScore();

  // The halves take their true proportions, within what still fits the text.
  const share = Math.min(.65, Math.max(.35, pair[0][1] / (pair[0][1] + pair[1][1])));
  const sides = document.querySelectorAll('.side');
  sides[0].style.flexBasis = share * 100 + '%';
  sides[1].style.flexBasis = (1 - share) * 100 + '%';
  const portrait = matchMedia('(orientation: portrait)').matches;
  $('badge').style[portrait ? 'top' : 'left'] = share * 100 + '%';
  $('game').className = `done ${ok ? 'ok' : ''} big-${win ? 'b' : 'a'}`;
  sides.forEach((el, i) => {
    el.disabled = true;
    countUp(add(el, 'value', ''), pair[i][1], c.show);
    if (i === side) add(el, 'pick', 'Your pick');
  });

  const r = ratioOf(...pair);
  const times = r >= 10 ? nf.format(Math.round(r)) : dec(r < 1.1 ? 2 : 1)(r);
  $('verdict').textContent = `${ok ? 'Right!' : 'Wrong.'} ${pair[win][0]} ${c.more(times + '×')}.`;
  $('next').textContent = isOver() ? 'See result' : 'Next';
  $('next').focus({ preventScroll: true });
}

function countUp(el, value, show) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) { el.textContent = show(value); return; }
  const whole = Number.isInteger(value);
  const t0 = performance.now();
  (function step(t) {
    const p = Math.min(1, Math.max(0, (t - t0) / 700));
    const v = value * (1 - (1 - p) ** 3);
    el.textContent = show(p === 1 ? value : whole ? Math.round(v) : v);
    if (p < 1) requestAnimationFrame(step);
  })(t0);
}

const isOver = () => mode === 'ten' ? game.turn + 1 >= ROUND : !game.log.at(-1).ok;

function next() {
  if (!game || !game.answered) return;
  if (isOver()) return finish();
  game.turn++;
  ask();
}

function finish() {
  const { cat, score, log } = game;
  const key = `best:${mode}:${cat}`;
  const old = store.get(key, null);
  if (old === null || score > old) store.set(key, score);
  $('endCategory').textContent = CATEGORIES[cat]?.title || 'Mix';
  $('endScore').textContent = mode === 'ten' ? `${score}/${ROUND}` : score;
  const note = score === ROUND && mode === 'ten' ? 'A perfect round.'
    : old === null ? 'Your first score here.'
    : score > old ? `New best. It was ${old}.`
    : `Your best is ${old}.`;
  $('endNote').textContent = (mode === 'endless' ? 'in a row. ' : '') + note;
  $('recap').replaceChildren(...log.slice(-ROUND).map(({ pair, win, ok, c }) => {
    const li = document.createElement('li');
    add(li, ok ? 'r' : 'w', ok ? 'Right' : 'Wrong');
    const d = document.createElement('div');
    const big = pair[win], small = pair[1 - win];
    d.append(`${big[0]} > ${small[0]}`);
    const s = document.createElement('small');
    s.textContent = `${c.show(big[1])} vs ${c.show(small[1])}`;
    d.append(s);
    li.append(d);
    return li;
  }));
  screen('end');
}

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.mode) { mode = b.dataset.mode; store.set('mode', mode); showHome(); }
  else if (b.dataset.cat) start(b.dataset.cat);
  else if (b.dataset.side) answer(+b.dataset.side);
  else if (b.id === 'next') next();
  else if (b.id === 'again') start(game.cat);
  else if (b.id === 'quit' || b.id === 'home2') showHome();
});
document.addEventListener('keydown', e => {
  if ($('game').hidden || e.repeat) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') answer(0);
  else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') answer(1);
  else if (e.key === 'Escape') showHome();
});
addEventListener('resize', () => {
  if (!game?.answered || $('game').hidden) return;
  const share = document.querySelector('.side').style.flexBasis;
  const portrait = matchMedia('(orientation: portrait)').matches;
  $('badge').style.left = portrait ? '' : share;
  $('badge').style.top = portrait ? share : '';
});

showHome();
