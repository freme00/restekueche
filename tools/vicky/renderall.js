// Zeichnet alle SVG-Ebenen eines Ordners als PNG mit durchsichtigem Grund.
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const dir = process.argv[2]; const jobs = JSON.parse(fs.readFileSync(dir + '/jobs.json', 'utf8')); const b = await chromium.launch(); let k = 0;
  await Promise.all([0, 1, 2, 3].map(async () => {
    const p = await b.newPage({ deviceScaleFactor: 1 });
    while (k < jobs.length) {
      const n = jobs[k++]; const s = fs.readFileSync(`${dir}/${n}.svg`, 'utf8'); const m = s.match(/width="([\d.]+)" height="([\d.]+)"/);
      await p.setViewportSize({ width: +m[1], height: +m[2] });
      await p.setContent('<style>*{margin:0}body{background:transparent;overflow:hidden}svg{display:block}</style>' + s);
      await p.screenshot({ path: `${dir}/${n}.png`, omitBackground: true });
    }
  }));
  await b.close();
})();
