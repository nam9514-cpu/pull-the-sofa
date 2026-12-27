// 공유 그림(og.png)을 화면에서 찍는다: node shot.js <playwright-core 경로>
const { chromium } = require(process.argv[2]);
(async () => { const b = await chromium.launch({ executablePath: process.argv[3] }); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto('http://localhost:8766/'); await p.evaluate(() => document.fonts.ready); await p.addStyleTag({ content: '.top,.set,.say{display:none!important}h1{font-size:64px!important;margin:34px 0 0!important}.wall{height:330px!important}' });
await p.evaluate(() => { dispatchEvent(new Event('resize')); }); await p.waitForTimeout(1900); await p.screenshot({ path: 'web/og.png' }); await b.close() })();
