// Fotografa o visor (o eletro com a T apiculada marcada, sem o laser nem as etiquetas) em out/capa-esquema.jpg, para a capa.
// Uso (na pasta do vídeo): node tools/esquema-capa.cjs [instante]
const path = require('path');
const { abrir } = require('./servidor.cjs');

const PASTA = path.join(__dirname, '..');
const { chromium, LANCAR } = require('./ambiente.cjs');
const t = Number(process.argv[2] || 58.75);

(async () => {
  const { url, fechar } = await abrir();
  const nav = await chromium.launch(LANCAR);
  const aba = await nav.newPage({ viewport: { width: 1080, height: 1920 } });
  await aba.goto(url + '/' + path.basename(PASTA) + '/src/index.html?sem-laser');
  await aba.evaluate(() => window.ready);
  await aba.evaluate((t) => new Promise((ok) => Promise.resolve(window.seek(t)).then(() => requestAnimationFrame(() => requestAnimationFrame(ok)))), t);
  await aba.evaluate(() => { document.getElementById('cam').style.display = 'none'; });
  await aba.screenshot({ path: path.join(PASTA, 'out', 'capa-esquema.jpg'), type: 'jpeg', quality: 94, clip: { x: 40, y: 250, width: 870, height: 750 } });
  console.log('out/capa-esquema.jpg');
  await nav.close();
  fechar();
  process.exit(0);
})();
