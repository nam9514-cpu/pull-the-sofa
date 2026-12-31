// 영화 목록 받기와, 안 될 때 화면에 보여 줄 말. app.js 가 loadFilms() 를 부른다.
// 늦음 2.5초, 포기 12초. 한 번 받은 목록은 이 기기에 남겨 두었다가 연결이 끊기면 대신 쓴다.
const FILMS_ERROR = {
  offline: '인터넷에 연결되어 있지 않습니다.',
  timeout: '12초를 기다렸지만 목록이 오지 않았습니다.',
  server: '목록을 보내 주는 곳에 문제가 있습니다.',
  empty: '받은 목록이 비어 있습니다.',
};
const FILMS_SLOW = '목록이 늦어지고 있습니다. 아래에서 검은 띠 모양을 골라도 됩니다.';

async function loadFilms(url, onSlow) {
  const stop = new AbortController();
  const slow = setTimeout(() => onSlow(FILMS_SLOW), 2500), cut = setTimeout(() => stop.abort(), 12000);
  let why = 'server';
  try {
    const res = await fetch(url, { signal: stop.signal });
    if (res.ok) {
      const data = await res.json();
      if (data.films?.length) {
        try { localStorage.setItem('sofa.films', JSON.stringify(data)) } catch { }
        return { data };
      }
      why = 'empty';
    }
  } catch {
    why = stop.signal.aborted ? 'timeout' : navigator.onLine === false ? 'offline' : 'server';
  } finally { clearTimeout(slow); clearTimeout(cut) }
  let old = null;
  try { old = JSON.parse(localStorage.getItem('sofa.films')) } catch { }
  return old?.films?.length ? { data: old, error: FILMS_ERROR[why] + ' 지난번에 받은 목록을 보여 드립니다. ' } : { data: null, error: FILMS_ERROR[why] + ' 아래에서 검은 띠 모양을 고르면 계산할 수 있습니다. ' };
}
