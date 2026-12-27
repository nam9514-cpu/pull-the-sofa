// 페이지마다 공유 그림을 그린다 → web/og/*.png. 사용: node og.js <playwright-core 경로> <브라우저 경로>
const { chromium } = require(process.argv[2]), fs = require("fs");
const D = JSON.parse(fs.readFileSync("data/films.json")), TV = 16 / 9, css = fs.readFileSync("web/style.css", "utf8"), html = fs.readFileSync("site/index.html", "utf8");
const pic = html.match(/<svg class="pic"[\s\S]*?<\/svg>/)[0], sofa = html.match(/<svg class="seat live"[\s\S]*?<\/svg>/)[0], esc = (s) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt()};`);
const jobs = [...D.films.map((f) => ({ file: f.slug, small: f.title, frac: Math.min(1, TV / f.ratio), r: f.ratio, look: f.year % 5 })),
  ...Object.entries(D.questions).filter(([, q]) => q.films).map(([k, q], i) => ({ file: "q-" + k, small: q.text, frac: q.frac, r: TV / q.frac, look: i % 5, avg: true }))];
fs.mkdirSync("web/og", { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: process.argv[3] });
  await Promise.all([0, 1, 2, 3].map(async (k) => {
    const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
    await p.setContent(`<link href="https://fonts.googleapis.com/css2?family=Bagel+Fat+One&family=IBM+Plex+Sans+KR:wght@600&display=swap" rel="stylesheet"><style>${css}
      body{background:var(--wall)!important;height:630px;overflow:hidden}*{animation:none!important;transition:none!important}.f{position:absolute;left:0;right:0;bottom:0;height:120px;background:var(--floor)}
      .a{position:absolute;left:70px;top:70px;width:560px}.a p{font:600 38px/1.35 "IBM Plex Sans KR";margin:0 0 18px}.a h1{font-size:74px;line-height:1.15;margin:0}.t{position:absolute;right:60px;top:110px;width:480px;height:270px;background:#000;border:5px solid #16211f;display:grid;place-items:center}
      .seat{position:absolute;width:190px;height:128px;bottom:44px}</style><div class="room" id="r"></div>`, { waitUntil: "networkidle" });
    for (let i = k; i < jobs.length; i += 4) {
      const j = jobs[i], cm = 300 - Math.round(300 * j.frac), h = cm > 3 ? `소파를 ${j.avg ? "평균 " : ""}${cm}cm 앞으로` : "소파는 그대로 두세요";
      await p.evaluate(async ([h1, small, look, w, hh, svg, seat, x]) => { const r = document.getElementById("r"); r.dataset.look = look; r.innerHTML = `<div class="a"><p>${small}</p><h1>${h1}</h1></div><div class="t" style="--pw:${w}%;--ph:${hh}%">${svg}</div><div class="f"></div>${seat.replace("<svg", `<svg style="left:${x}px"`)}`; await document.fonts.load('74px "Bagel Fat One"', h1); await document.fonts.load('600 38px "IBM Plex Sans KR"', small); await document.fonts.ready },
        [h, esc(j.small), j.look, Math.min(1, j.r / TV) * 100, Math.min(1, TV / j.r) * 100, pic, sofa, 90 + (j.frac - 0.6) / 0.4 * 820]);
      await p.screenshot({ path: `web/og/${j.file}.png` });
    }
  }));
  await b.close(); console.log("공유 그림", jobs.length, "장");
})();
