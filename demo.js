// 배포된 사이트를 실제로 조작하며 찍어 시연 영상을 만든다: node demo.js <playwright-core 경로> <브라우저 경로> <나올 파일>
const { chromium } = require(process.argv[2]);
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const SITE = "https://pull-the-sofa.pages.dev/", dir = fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "sofa-"));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ executablePath: process.argv[3] });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5, permissions: ["clipboard-read", "clipboard-write"] })).newPage();
  await page.route(SITE + "__stage", (x) => x.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html><link href="https://fonts.googleapis.com/css2?family=Bagel+Fat+One&family=IBM+Plex+Sans+KR:wght@400&display=swap" rel="stylesheet"><style>body{margin:0;background:#dca43c;overflow:hidden;color:#2a1d06}
#cap{position:absolute;left:80px;top:0;width:620px;height:660px;display:flex;align-items:center;font:52px/1.35 "Bagel Fat One";white-space:pre-line;word-break:keep-all}
#src{position:absolute;left:80px;bottom:34px;font:20px "IBM Plex Sans KR"}
iframe{position:absolute;left:790px;top:20px;border:0;width:400px;height:680px;border-radius:22px;box-shadow:0 0 0 10px #2a1d06}
#dot{position:absolute;width:44px;height:44px;margin:-22px;border-radius:50%;background:#fffb;border:2px solid #2a1d06;opacity:0;pointer-events:none}</style>
<div id="cap"></div><div id="src">pull-the-sofa.pages.dev, 출처: GenRank.com</div><iframe allow="clipboard-write" src="${SITE}"></iframe><div id="dot"></div>` }));
  await page.goto(SITE + "__stage"); await wait(3000);
  const f = () => page.frames()[1];
  const cap = (t) => page.evaluate((t) => { document.getElementById("cap").textContent = t; }, t);
  const dot = (x, y, o) => page.evaluate(([x, y, o]) => { const s = document.getElementById("dot").style; s.left = x + "px"; s.top = y + "px"; s.opacity = o; }, [x, y, o]);
  const mid = async (sel) => { const b = await f().locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const tap = async (sel) => { await f().evaluate((s) => { const e = document.querySelector(s), r = e.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) scrollBy({ top: r.top - innerHeight / 2, behavior: "smooth" }); }, sel); await wait(900); const [x, y] = await mid(sel); await dot(x, y, 1); await wait(450); await page.mouse.click(x, y); await wait(150); await dot(x, y, 0); };
  const scroll = (sel) => f().evaluate((s) => scrollTo({ top: s ? document.querySelector(s).getBoundingClientRect().top + scrollY - 16 : 0, behavior: "smooth" }), sel);
  const text = (sel) => f().locator(sel).first().textContent();

  const frames = []; let on = true;
  await cap("영화를 틀면\n위아래가 검어지고,\n그만큼 그림이\n작아집니다");
  const shoot = (async () => { while (on) { const t = Date.now(), n = path.join(dir, frames.length + ".jpg"); await page.screenshot({ path: n, type: "jpeg", quality: 92 }); frames.push([n, t]); } })();
  await wait(4000); await cap("소파를 앞으로\n끌어 보세요");
  const [x0, y] = await mid(".seat.live"); await dot(x0, y, 1); await wait(900); await page.mouse.move(x0, y); await page.mouse.down();
  let x = x0; for (let i = 0; i < 90; i++) { if (await f().locator(".room.match").count()) break; x -= 1; await page.mouse.move(x, y); await dot(x, y, 1); await wait(70); }
  await page.mouse.up(); await dot(x, y, 0);
  console.log("끌기:", await text(".pull"), "| 손끝과 소파 차이", Math.round((await mid(".seat.live"))[0] - x), "px");
  await cap("그림이 점선에 닿으면\n불이 꺼집니다.\n평소 보던 높이로\n보이는 자리입니다"); await wait(4800);
  await cap("같이 볼 사람에게\n보낼 좌석표가\n그림으로 나옵니다"); await tap("#send"); await f().locator(".ticket img").waitFor(); await wait(3800); await tap(".ticket .close"); await scroll(); await wait(700);
  await cap("오늘 볼 영화로\n바꿔 봅니다"); await tap("#film"); await wait(900);
  await f().locator("#q").pressSequentially("사무라이", { delay: 190 }); await wait(900); await tap(".pick li button"); await wait(600);
  console.log("바꾼 영화:", await text(".pull")); await cap("양옆이 검은 영화는\n당기지 않아도 됩니다"); await wait(4200);
  const N = await f().evaluate(() => ({ all: document.querySelectorAll(".wallful .mini").length, full: document.querySelectorAll(".wallful .full").length }));
  await cap(`AI가 말한 영화\n${N.all}편 중 TV를\n꽉 채우는 영화는\n${N.full}편뿐입니다`); await scroll(".wallful"); await wait(5000);
  await cap("AI에게 무엇을\n물었느냐에 따라\n소파 자리가\n달라집니다"); await scroll(".lanes"); await wait(4600);
  await cap(`영화 ${N.all}편을\n고를 수 있습니다`); await scroll(".films"); await wait(3600);
  await tap('.films a[href*="/film/"]'); await wait(1500); await cap("어느 AI가 무슨 질문에\n말한 영화인지,\n원문까지 이어집니다"); await scroll(".said:not(.mine .said)"); await wait(4800);
  await cap("검은 띠만큼,\n소파를 당기세요"); await tap(".top a"); await wait(3800);
  on = false; await shoot; const end = Date.now(); await browser.close();
  const list = frames.map(([n, t], i) => `file '${n}'\nduration ${(((frames[i + 1] || [0, end])[1] - t) / 1000).toFixed(3)}`).join("\n");
  fs.writeFileSync(path.join(dir, "l.txt"), list + `\nfile '${frames.at(-1)[0]}'\n`);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", path.join(dir, "l.txt"), "-vf", "fps=30,scale=1920:1080,format=yuv420p", "-c:v", "libx264", "-crf", "19", "-movflags", "+faststart", process.argv[4]]);
  console.log("화면", frames.length, "장,", dir);
})();
