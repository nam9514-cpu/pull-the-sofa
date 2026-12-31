// 방 하나. 계산: 평소 거리에서 16:9 화면이 보이던 높이만큼 보이는 거리 = 평소 거리 × (16/9 ÷ 영화 비율)
(() => {
  const room = document.querySelector('.room'); if (!room) return;
  const $ = s => room.querySelector(s), TV = 16 / 9, MIN = 60, MAX = 450;
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('sofa.' + k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem('sofa.' + k, JSON.stringify(v)) } catch { } } };
  const url = new URLSearchParams(location.search);
  const num = (v, lo, hi, d) => { v = Number(v); return v >= lo && v <= hi ? v : d };
  const root = document.body.dataset.root, GR = 'https://www.genrank.com/ko-kr/';
  let FILMS = null, QUEST = {};
  let film = { t: room.dataset.title, r: Number(room.dataset.ratio), s: room.dataset.slug };
  let inch = num(url.get('tv') ?? store.get('tv'), 24, 120, 65), base = num(url.get('m') ?? store.get('m'), 100, 400, 300), pos = base;
  const range = $('#seat'), tvSel = $('#tv'), mSel = $('#m');
  const frac = () => Math.min(1, TV / film.r), goal = () => Math.round(base * frac());
  const like = (r = film.r) => Math.round(inch * Math.max(1, r / TV));
  const ensure = (sel, v, label) => { if (![...sel.options].some(o => Number(o.value) === v)) sel.add(new Option(label, v)); sel.value = v };

  function draw() {
    const stage = $('.wall').clientWidth, high = $('.wall').clientHeight;
    const w0 = Math.min(stage * .6, high * .66 * TV), w = w0 * base / pos, f = frac();
    room.style.setProperty('--w', w + 'px');
    room.style.setProperty('--uh', w0 / TV + 'px');
    room.style.setProperty('--pw', film.r >= TV ? '100%' : film.r / TV * 100 + '%');
    room.style.setProperty('--ph', f * 100 + '%');
    const track = $('.track').clientWidth, sofa = 92, x = cm => 40 + (track - sofa - 46) * cm / MAX;
    $('.seat.live').style.left = x(pos) + 'px'; $('.ghost').style.left = x(base) + 'px';
    $('.dist').style.width = x(pos) + 14 - 27 + 'px'; $('.dist span').textContent = pos + 'cm';
    // 손잡이 자리와 소파 그림의 가운데가 겹치게 눈금을 맞춘다
    const per = MAX / (track - sofa - 46); range.min = Math.round(-78 * per); range.max = Math.round((track - 94) * per);
    range.value = pos; range.setAttribute('aria-valuetext', `TV에서 ${pos}cm`);
    room.classList.toggle('moved', base - pos > 8);
    const need = base - goal(), left = pos - goal(), pct = Math.round((1 - f) * 100), done = Math.abs(left) <= 3;
    const hit = done && need > 3; if (hit && !room.classList.contains('match') && pos !== base) navigator.vibrate?.(18);
    room.classList.toggle('match', hit);
    $('.pull').textContent = need <= 3 ? '소파는 그대로 두세요' : done ? `소파를 ${need}cm 앞으로` : left > 0 ? (pos === base ? '소파를 끌어 보세요' : `${left}cm 더 앞으로`) : `${-left}cm 뒤로`;
    const wcm = inch * 2.54 * 16 / Math.hypot(16, 9), pw = film.r >= TV ? wcm : wcm / TV * film.r, ph = pw / film.r;
    const real = Math.round(Math.hypot(pw, ph) / 2.54), side = Math.round((1 - film.r / TV) * 100);
    $('.why').textContent = film.r < TV - .02 ? `이 영화는 높이가 꽉 차고 양옆 ${side}%가 검습니다. ${inch}인치 TV에서 그림은 ${real}인치입니다.`
      : pct < 2 ? '이 영화는 TV를 꽉 채웁니다. 검은 띠가 없습니다.'
      : done ? `TV에서 ${goal()}cm. 평소 자리에서 ${like()}인치 TV로 보는 것과 같은 크기입니다. 줄자가 없으면 A4 종이 긴 쪽으로 ${(need / 29.7).toFixed(1)}장만큼 당기세요.`
      : `위아래 합쳐 ${pct}%가 검은 띠입니다. ${inch}인치 TV인데 그림은 ${real}인치입니다. 그림이 점선에 닿을 때까지 당기세요.`;
    $('#auto').hidden = done; $('#keep').hidden = $('#send').hidden = !done;
    $('#film').textContent = film.t;
    $('#where').href = 'https://www.justwatch.com/kr/검색?q=' + encodeURIComponent(film.t);
    $('#where').hidden = film.s === '';
  }
  function house() { // 평소 거리에 딸린 숫자들
    document.querySelectorAll('[data-frac]').forEach(x => x.textContent = base - Math.round(base * x.dataset.frac) + 'cm');
    document.querySelectorAll('.tape [data-r]').forEach(x => x.textContent = Math.round(base * TV / x.dataset.r) + 'cm');
    document.querySelectorAll('.inch').forEach(x => x.textContent = inch);
    document.querySelectorAll('.like').forEach(x => x.textContent = like(Number(x.dataset.r)));
    document.querySelectorAll('.base').forEach(x => x.textContent = base + 'cm');
  }
  function reset() { pos = base; draw() }
  let raf;
  function slide(to) {
    cancelAnimationFrame(raf);
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) { pos = to; return draw() }
    const from = pos, t0 = performance.now(), ms = 1400;
    (function go(t) { const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; pos = Math.round(from + (to - from) * e); draw(); if (k < 1) raf = requestAnimationFrame(go) })(t0);
  }
  range.addEventListener('input', () => { cancelAnimationFrame(raf); pos = Math.max(MIN, Math.min(base, Number(range.value))); if (Math.abs(pos - goal()) <= 3) pos = goal(); draw() });
  $('#auto').onclick = () => slide(goal());
  tvSel.onchange = () => { inch = Number(tvSel.value); store.set('tv', inch); house(); draw() };
  mSel.onchange = () => { base = Number(mSel.value); store.set('m', base); house(); reset(); tonight() };
  const el = (tag, props = {}, ...kids) => { const x = Object.assign(document.createElement(tag), props); x.append(...kids); return x };
  const line = () => base - goal() > 3 ? `「${film.t}」 볼 때는 소파를 ${base - goal()}cm 앞으로. TV에서 ${goal()}cm.` : `「${film.t}」 볼 때 소파는 그대로.`;
  const say = (b, text) => { const old = b.dataset.t ??= b.textContent; b.textContent = text; setTimeout(() => b.textContent = old, 2400) };
  // 볼 영화 목록: 이 기기에만 남는다
  const mine = document.querySelector('.mine'), saved = () => store.get('list', []);
  function list_() {
    const l = saved(); if (!mine) return; mine.replaceChildren(); if (!l.length) return;
    const left = l.filter(x => !x.seen).length;
    mine.append(el('h2', { textContent: left ? `볼 영화 ${left}편` : '적어 둔 영화를 다 봤습니다' }), el('ul', { className: 'watch' }, ...l.map((x, i) => {
      const box = el('input', { type: 'checkbox', checked: x.seen }); box.onchange = () => { l[i].seen = box.checked; store.set('list', l); list_() };
      const cm = base - Math.round(base * Math.min(1, TV / x.r));
      const name = x.s ? el('a', { href: `${root}film/${x.s}/`, textContent: x.t }) : x.t;
      const del = el('button', { type: 'button', className: 'plain', textContent: '지우기' }); del.setAttribute('aria-label', x.t + ' 지우기'); del.onclick = () => { l.splice(i, 1); store.set('list', l); list_() };
      return el('li', { className: x.seen ? 'seen' : '' }, el('label', {}, box, '봤어요'), el('b', {}, name), el('span', { textContent: cm > 3 ? cm + 'cm 앞으로' : '그대로' }), del);
    })));
  }
  $('#keep').onclick = e => { store.set('list', [{ ...film, seen: false }, ...saved().filter(x => x.t !== film.t)].slice(0, 30)); list_(); say(e.currentTarget, '아래 목록에 적었습니다') };
  // 좌석표: 화면에서 바로 그리는 그림 한 장. 서버로 보내지 않는다
  const card = document.querySelector('.ticket'), tstate = card.querySelector('.tstate'), img = card.querySelector('img');
  const link = () => location.origin + (film.s ? `/film/${film.s}/` : '/') + `?tv=${inch}&m=${base}`;
  let file = null, shot = '';
  async function ticket() {
    const c = el('canvas', { width: 1080, height: 1350 }), g = c.getContext('2d'), F = '"Bagel Fat One",sans-serif', K = '"IBM Plex Sans KR",sans-serif', need = base - goal(), css = getComputedStyle(room);
    await Promise.all([document.fonts.load('90px "Bagel Fat One"', film.t), document.fonts.load('600 34px "IBM Plex Sans KR"', film.t + '좌석')]).catch(() => { });
    const box = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h) }, words = (t, x, y, font, color, align = 'left') => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(t, x, y) };
    box(0, 0, 1080, 1350, '#1a2b2a'); box(60, 60, 960, 1230, '#f2efe2');
    // TV 와 영화 그림
    const tw = 720, th = 405, tx = 180, ty = 130, pw = film.r >= TV ? tw : tw * film.r / TV, ph = pw / film.r, px = tx + (tw - pw) / 2, py = ty + (th - ph) / 2;
    box(tx - 8, ty - 8, tw + 16, th + 16, '#16211f'); box(tx, ty, tw, th, '#000');
    g.save(); g.beginPath(); g.rect(px, py, pw, ph); g.clip(); const col = n => css.getPropertyValue('--s' + n);
    box(px, py, pw, ph, col(1)); g.fillStyle = col(2); g.beginPath(); g.arc(tx + 490, ty + 185, 52, 0, 7); g.fill();
    g.fillStyle = col(3); g.beginPath(); g.moveTo(tx, ty + 255); [[210, 190], [365, 250], [505, 170], [680, 255], [720, 240], [720, 405], [0, 405]].forEach(p => g.lineTo(tx + p[0], ty + p[1])); g.fill(); box(tx, ty + 300, tw, 105, col(4)); g.restore();
    // 제목은 두 줄까지
    let size = 84; g.font = size + 'px ' + F; while (g.measureText(film.t).width > 1640 && size > 40) g.font = (size -= 4) + 'px ' + F;
    const rows = ['']; for (const ch of film.t) { if (g.measureText(rows.at(-1) + ch).width > 840 && rows.length < 2) rows.push(''); rows[rows.length - 1] += ch }
    rows.forEach((t, i) => words(t.trim(), 540, (rows.length > 1 ? 640 : 680) + i * size * 1.12, size + 'px ' + F, '#1c2b29', 'center'));
    g.strokeStyle = '#1c2b29'; g.lineWidth = 3; g.setLineDash([12, 12]); g.beginPath(); g.moveTo(100, 800); g.lineTo(980, 800); g.stroke(); g.setLineDash([]);
    for (const x of [60, 1020]) { g.fillStyle = '#1a2b2a'; g.beginPath(); g.arc(x, 800, 28, 0, 7); g.fill() }
    words('좌석', 120, 875, '600 34px ' + K, '#56655f'); words(`TV에서 ${goal()}cm`, 120, 985, '104px ' + F, '#1c2b29');
    words(need > 3 ? `평소 자리에서 ${need}cm 앞으로` : '평소 자리 그대로', 120, 1055, '600 40px ' + K, '#1c2b29');
    if (like() > inch) words(`${inch}인치 TV를 ${like()}인치처럼 봅니다`, 120, 1115, '600 40px ' + K, '#1c2b29');
    box(120, 1165, 840, 14, '#9c6638'); const at = 130 + 720 * goal() / base; box(120, 1125 + 16, 10, 24, '#16211f'); box(at, 1141, 84, 24, '#dca43c'); box(at + 66, 1125, 18, 40, '#b9832a');
    words('pull-the-sofa.pages.dev', 120, 1240, '600 30px ' + K, '#56655f'); words('영화 출처: GenRank.com', 960, 1240, '600 30px ' + K, '#56655f', 'right');
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('그림 없음')), 'image/png'));
  }
  $('#send').onclick = async () => {
    file = null; img.hidden = true; tstate.textContent = '좌석표를 그리는 중입니다.'; card.querySelector('#save').hidden = true; card.showModal();
    try {
      const blob = await ticket(); URL.revokeObjectURL(shot); shot = URL.createObjectURL(blob);
      file = new File([blob], `좌석표-${film.t}.png`, { type: 'image/png' }); img.src = shot; img.alt = line(); img.hidden = false;
      Object.assign(card.querySelector('#save'), { href: shot, download: file.name, hidden: false }); tstate.textContent = '';
    } catch { tstate.textContent = '그림을 만들지 못했습니다. 아래에서 문장으로 보낼 수 있습니다.' }
  };
  const copy = async b => { try { await navigator.clipboard.writeText(line() + ' ' + link()); say(b, '문장을 복사했습니다') } catch { tstate.textContent = line() + ' ' + link() } };
  card.querySelector('#copy').onclick = e => copy(e.currentTarget);
  card.querySelector('#share').onclick = async e => {
    const b = e.currentTarget, data = { text: line(), url: link() };
    if (!navigator.share) return copy(b);
    try { await navigator.share(file && navigator.canShare?.({ ...data, files: [file] }) ? { ...data, files: [file] } : data) } catch (err) { if (err.name !== 'AbortError') copy(b) }
  };
  card.querySelector('.close').onclick = () => card.close();
  // 날짜로 정해지는 오늘의 한 편
  // 오늘의 한 편과 앞으로 엿새. 날짜로 정해지므로 누가 봐도 같은 날엔 같은 영화다
  function tonight() {
    const box = document.querySelector('.tonight'); if (!box || !FILMS) return;
    const day = Math.floor((Date.now() + 324e5) / 864e5), pool = FILMS.filter(f => f.c >= 2 && f.r > 1.8);
    const on = d => pool[d * 37 % pool.length], cm = f => base - Math.round(base * Math.min(1, TV / f.r)), f = on(day);
    const b = el('button', { type: 'button', className: 'plain', textContent: '이 영화로 맞추기' }); b.onclick = () => { choose(f); scrollTo({ top: 0, behavior: 'smooth' }) };
    const week = [1, 2, 3, 4, 5, 6].map(i => el('li', {}, el('b', { textContent: i === 1 ? '내일' : '일월화수목금토'[(day + i + 4) % 7] + '요일' }), el('a', { href: `${root}film/${on(day + i).s}/`, textContent: on(day + i).t }), el('span', { textContent: cm(on(day + i)) + 'cm 앞으로' })));
    box.replaceChildren(el('h2', { textContent: `오늘의 한 편, ${f.t}` }), el('p', {}, '“', el('a', { href: `${GR}q/${f.q}`, textContent: QUEST[f.q].t }), `”에 AI 서비스 ${f.c}곳이 말했습니다. 소파는 ${cm(f)}cm 앞으로.`), b,
      el('h3', { textContent: '앞으로 엿새, 우리 집 상영표' }), el('ul', { className: 'week' }, ...week));
    box.hidden = false;
  }
  function from() {
    const p = room.querySelector('.from'); p.hidden = !film.q; if (!film.q) return;
    p.replaceChildren('“', el('a', { href: `${GR}q/${film.q}`, textContent: QUEST[film.q].t }), `”에 AI 서비스 ${film.c}곳이 말한 영화입니다(${QUEST[film.q].w} 주). `, el('a', { href: `${GR}e/${encodeURIComponent(film.g)}`, textContent: 'GenRank.com에서 이 영화 보기' }));
  }
  // 영화 고르기
  const dlg = document.querySelector('dialog.choose'), q = dlg.querySelector('input'), list = dlg.querySelector('ul'), norm = s => s.toLowerCase().replace(/[\s:·.,!?'’-]/g, '');
  const choose = (f) => { film = f; room.dataset.look = f.y ? f.y % 5 : 0; from(); dlg.close(); document.title = f.t + ' 볼 때 소파 자리'; reset(); $('#film').focus() };
  const mini = r => { const m = document.createElement('span'), i = document.createElement('i'); m.className = 'mini'; m.style.setProperty('--a', Math.min(1, r / TV) * 100 + '%'); m.style.setProperty('--b', Math.min(1, TV / r) * 100 + '%'); m.append(i); return m };
  const state = dlg.querySelector('.state');
  function fill() {
    state.hidden = !!FILMS; dlg.querySelector('.none').hidden = true; if (!FILMS) return list.replaceChildren();
    const k = norm(q.value), hit = FILMS.filter(f => !k || norm(f.t).includes(k));
    list.replaceChildren(...hit.map(f => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.append(mini(f.r), f.t, Object.assign(document.createElement('small'), { textContent: f.y })); b.onclick = () => choose(f); li.append(b); return li }));
    dlg.querySelector('.none').hidden = hit.length > 0;
  }
  $('#film').onclick = () => { q.value = ''; fill(); dlg.showModal(); if (matchMedia('(pointer:fine)').matches) q.focus() };
  q.oninput = fill;
  dlg.querySelector('.close').onclick = () => dlg.close();
  dlg.querySelectorAll('.shape button').forEach(b => { b.prepend(mini(Number(b.dataset.r))); b.onclick = () => choose({ t: q.value.trim() || '이 영화', r: Number(b.dataset.r), s: '' }) });
  // 영화 목록 받기: 실패 처리는 films-load.js. 여기서는 안내와 「다시 불러오기」만 붙인다
  const trouble = document.querySelector('.trouble');
  async function load() {
    trouble.hidden = true; state.hidden = false; state.textContent = '영화 목록을 불러오는 중입니다.';
    const { data, error } = await loadFilms(root + 'films.json', text => state.textContent = text);
    if (data) { FILMS = data.films; QUEST = data.questions; tonight(); fill() }
    if (!error) return;
    const again = () => { const b = el('button', { type: 'button', className: 'plain', textContent: '다시 불러오기' }); b.onclick = load; return b };
    state.hidden = false; state.replaceChildren(error, again());
    trouble.hidden = false; trouble.replaceChildren(error, again());
  }
  ensure(tvSel, inch, inch + '인치'); ensure(mSel, base, base + 'cm');
  house(); list_(); draw(); load(); addEventListener('resize', draw);
})();
