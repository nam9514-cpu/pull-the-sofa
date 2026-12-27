// 방 하나. 계산: 평소 거리에서 16:9 화면이 보이던 높이만큼 보이는 거리 = 평소 거리 × (16/9 ÷ 영화 비율)
(() => {
  const room = document.querySelector('.room'); if (!room) return;
  const $ = s => room.querySelector(s), TV = 16 / 9, MIN = 60, MAX = 450;
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('sofa.' + k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem('sofa.' + k, JSON.stringify(v)) } catch { } } };
  const url = new URLSearchParams(location.search);
  const num = (v, lo, hi, d) => { v = Number(v); return v >= lo && v <= hi ? v : d };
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
    room.classList.toggle('match', done && need > 3);
    $('.pull').textContent = need <= 3 ? '소파는 그대로 두세요' : done ? `소파를 ${need}cm 앞으로` : left > 0 ? (pos === base ? '소파를 끌어 보세요' : `${left}cm 더 앞으로`) : `${-left}cm 뒤로`;
    const wcm = inch * 2.54 * 16 / Math.hypot(16, 9), pw = film.r >= TV ? wcm : wcm / TV * film.r, ph = pw / film.r;
    const real = Math.round(Math.hypot(pw, ph) / 2.54), side = Math.round((1 - film.r / TV) * 100);
    $('.why').textContent = film.r < TV - .02 ? `이 영화는 높이가 꽉 차고 양옆 ${side}%가 검습니다. ${inch}인치 TV에서 그림은 ${real}인치입니다.`
      : pct < 2 ? '이 영화는 TV를 꽉 채웁니다. 검은 띠가 없습니다.'
      : done ? `TV에서 ${goal()}cm. A4 종이 긴 쪽으로 ${(need / 29.7).toFixed(1)}장만큼 당긴 자리입니다. 이제 평소 보던 높이로 보입니다.`
      : `위아래 합쳐 ${pct}%가 검은 띠입니다. ${inch}인치 TV인데 그림은 ${real}인치입니다. 그림이 점선에 닿을 때까지 당기세요.`;
    $('#auto').hidden = done; $('#keep').hidden = !(done && need > 3);
    $('#film').textContent = film.t;
    $('#where').href = 'https://www.justwatch.com/kr/검색?q=' + encodeURIComponent(film.t);
    $('#where').hidden = film.s === '';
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
  mSel.onchange = () => { base = Number(mSel.value); store.set('m', base); reset() };
  const line = () => `「${film.t}」 볼 때는 소파를 ${base - goal()}cm 앞으로. TV에서 ${goal()}cm.`;
  const mine = document.querySelector('.mine');
  function log() {
    const l = store.get('log', []); if (!mine || !l.length) return;
    mine.replaceChildren(Object.assign(document.createElement('h2'), { textContent: '우리 집 소파 자리' }));
    const ul = Object.assign(document.createElement('ul'), { className: 'said' });
    for (const x of l) ul.append(Object.assign(document.createElement('li'), { textContent: x }));
    mine.append(ul);
  }
  $('#keep').onclick = async e => {
    const b = e.currentTarget, text = line(), link = location.origin + (film.s ? `/film/${film.s}/` : '/') + `?tv=${inch}&m=${base}`;
    store.set('log', [text, ...store.get('log', []).filter(x => x !== text)].slice(0, 12)); log();
    try {
      if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ text, url: link });
      else { await navigator.clipboard.writeText(text + ' ' + link); b.textContent = '적어 두고 복사했습니다' }
    } catch (err) { b.textContent = '아래에 적어 뒀습니다' }
    setTimeout(() => b.textContent = '적어 두고 보내기', 2600);
  };
  // 영화 고르기
  const dlg = document.querySelector('dialog'), q = dlg.querySelector('input'), list = dlg.querySelector('ul'), norm = s => s.toLowerCase().replace(/[\s:·.,!?'’-]/g, '');
  const choose = (f) => { film = f; dlg.close(); document.title = f.t + ' 볼 때 소파 자리'; reset(); $('#film').focus() };
  const mini = r => { const m = document.createElement('span'), i = document.createElement('i'); m.className = 'mini'; m.style.setProperty('--a', Math.min(1, r / TV) * 100 + '%'); m.style.setProperty('--b', Math.min(1, TV / r) * 100 + '%'); m.append(i); return m };
  function fill() {
    const k = norm(q.value), hit = FILMS.filter(f => !k || norm(f.t).includes(k));
    list.replaceChildren(...hit.map(f => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.append(mini(f.r), f.t, Object.assign(document.createElement('small'), { textContent: f.y })); b.onclick = () => choose(f); li.append(b); return li }));
    dlg.querySelector('.none').hidden = hit.length > 0;
  }
  $('#film').onclick = () => { q.value = ''; fill(); dlg.showModal(); if (matchMedia('(pointer:fine)').matches) q.focus() };
  q.oninput = fill;
  dlg.querySelector('.close').onclick = () => dlg.close();
  dlg.querySelectorAll('.shape button').forEach(b => { b.prepend(mini(Number(b.dataset.r))); b.onclick = () => choose({ t: q.value.trim() || '이 영화', r: Number(b.dataset.r), s: '' }) });
  ensure(tvSel, inch, inch + '인치'); ensure(mSel, base, base + 'cm');
  log(); draw(); addEventListener('resize', draw);
})();
