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
      : done ? `TV에서 ${goal()}cm. A4 종이 긴 쪽으로 ${(need / 29.7).toFixed(1)}장만큼 당긴 자리입니다. 이제 평소 보던 높이로 보입니다.`
      : `위아래 합쳐 ${pct}%가 검은 띠입니다. ${inch}인치 TV인데 그림은 ${real}인치입니다. 그림이 점선에 닿을 때까지 당기세요.`;
    $('#auto').hidden = done; $('#keep').hidden = $('#send').hidden = !done;
    $('#film').textContent = film.t;
    $('#where').href = 'https://www.justwatch.com/kr/검색?q=' + encodeURIComponent(film.t);
    $('#where').hidden = film.s === '';
  }
  function house() { // 평소 거리에 딸린 숫자들
    document.querySelectorAll('[data-frac]').forEach(x => x.textContent = base - Math.round(base * x.dataset.frac) + 'cm');
    document.querySelectorAll('.tape [data-r]').forEach(x => x.textContent = Math.round(base * TV / x.dataset.r) + 'cm');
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
  tvSel.onchange = () => { inch = Number(tvSel.value); store.set('tv', inch); draw() };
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
  $('#send').onclick = async e => {
    const b = e.currentTarget, text = line(), link = location.origin + (film.s ? `/film/${film.s}/` : '/') + `?tv=${inch}&m=${base}`;
    try {
      if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ text, url: link });
      else { await navigator.clipboard.writeText(text + ' ' + link); say(b, '문장을 복사했습니다') }
    } catch (err) { if (err.name !== 'AbortError') say(b, '복사하지 못했습니다') }
  };
  // 날짜로 정해지는 오늘의 한 편
  function tonight() {
    const box = document.querySelector('.tonight'); if (!box || !FILMS) return;
    const day = Math.floor((Date.now() + 324e5) / 864e5), pool = FILMS.filter(f => f.c >= 2 && f.r > 1.8), f = pool[day * 37 % pool.length], cm = base - Math.round(base * Math.min(1, TV / f.r));
    const b = el('button', { type: 'button', className: 'plain', textContent: '이 영화로 맞추기' }); b.onclick = () => { choose(f); scrollTo({ top: 0, behavior: 'smooth' }) };
    box.replaceChildren(el('h2', { textContent: `오늘의 한 편, ${f.t}` }), el('p', {}, '“', el('a', { href: `${GR}q/${f.q}`, textContent: QUEST[f.q].t }), `”에 AI 서비스 ${f.c}곳이 말했습니다. 소파는 ${cm}cm 앞으로. 내일은 다른 영화가 나옵니다.`), b);
    box.hidden = false;
  }
  function from() {
    const p = room.querySelector('.from'); p.hidden = !film.q; if (!film.q) return;
    p.replaceChildren('“', el('a', { href: `${GR}q/${film.q}`, textContent: QUEST[film.q].t }), `”에 AI 서비스 ${film.c}곳이 말한 영화입니다(${QUEST[film.q].w} 주). `, el('a', { href: `${GR}e/${encodeURIComponent(film.g)}`, textContent: 'GenRank.com에서 이 영화 보기' }));
  }
  // 영화 고르기
  const dlg = document.querySelector('dialog'), q = dlg.querySelector('input'), list = dlg.querySelector('ul'), norm = s => s.toLowerCase().replace(/[\s:·.,!?'’-]/g, '');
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
  // 영화 목록 받기: 늦거나 실패하면 화면에서 알리고, 모양으로 고르는 길은 늘 열어 둔다
  async function load() {
    state.textContent = '영화 목록을 불러오는 중입니다.';
    const slow = setTimeout(() => state.textContent = '목록이 늦어지고 있습니다. 아래에서 검은 띠 모양을 골라도 됩니다.', 2500), stop = new AbortController(), cut = setTimeout(() => stop.abort(), 12000);
    try {
      const r = await fetch(root + 'films.json', { signal: stop.signal }); if (!r.ok) throw new Error(r.status);
      const d = await r.json(); if (!d.films?.length) throw new Error('빈 목록');
      FILMS = d.films; QUEST = d.questions; tonight(); fill();
    } catch (err) {
      const again = el('button', { type: 'button', textContent: '다시 불러오기' }); again.onclick = load;
      state.replaceChildren('영화 목록을 불러오지 못했습니다. 아래에서 검은 띠 모양을 고르거나 ', again);
    } finally { clearTimeout(slow); clearTimeout(cut) }
  }
  ensure(tvSel, inch, inch + '인치'); ensure(mSel, base, base + 'cm');
  house(); list_(); draw(); load(); addEventListener('resize', draw);
})();
