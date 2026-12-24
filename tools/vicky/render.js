const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [,, svg, out, scale] = process.argv; const s = fs.readFileSync(svg, 'utf8');
  const m = s.match(/width="([\d.]+)" height="([\d.]+)"/);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: Math.ceil(+m[1]), height: Math.ceil(+m[2]) }, deviceScaleFactor: +(scale || 2) });
  await p.setContent('<style>*{margin:0}body{background:transparent}svg{display:block}</style>' + s);
  await p.screenshot({ path: out, omitBackground: true }); await b.close();
})();
