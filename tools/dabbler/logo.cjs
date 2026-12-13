// node tools/dabbler/logo.cjs : the Dabbler Games sign as a see-through picture (public/dabbler/logo.png), from mock.html
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  await p.goto('http://localhost:4173/tools/dabbler/mock.html?logo=sign'); await p.evaluate(() => document.fonts.ready);
  await p.addStyleTag({ content: 'html,body{background:transparent!important}#bg,.bat{display:none}.logo{top:20px!important}' });
  await p.waitForTimeout(300);
  const el = await p.$('#logo'); const bb = await el.boundingBox();
  await p.screenshot({ path: 'public/dabbler/logo.png', omitBackground: true, clip: { x: 40, y: 0, width: 310, height: bb.y + bb.height + 22 } });
  await b.close();
})();
