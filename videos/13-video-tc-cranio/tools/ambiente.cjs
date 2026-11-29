// Acha o Playwright e o ffmpeg: primeiro os da raiz do kit (npm install), depois os de uma pasta acima e,
// por último, o ffmpeg do sistema. MEDBOT_CANAL troca o navegador (msedge, chrome, chromium).
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..', '..', '..');
const bases = [RAIZ, path.join(RAIZ, '..')];
const achar = (rel) => bases.map((b) => path.join(b, 'node_modules', rel)).find((p) => fs.existsSync(p));
const pw = achar('playwright');
if (!pw) throw new Error('Playwright não encontrado: rode npm install na raiz do kit');
const { chromium } = require(pw);
const pastasFfmpeg = [path.join(RAIZ, 'node_modules', 'ffmpeg-static'),
  ...['VIDEO MAPA', 'REACT IA', 'VIDEO MEDICINA'].map((d) => path.join(RAIZ, '..', d, 'node_modules', 'ffmpeg-static'))];
let FFMPEG = 'ffmpeg';
for (const p of pastasFfmpeg) for (const n of ['ffmpeg.exe', 'ffmpeg']) if (FFMPEG === 'ffmpeg' && fs.existsSync(path.join(p, n))) FFMPEG = path.join(p, n);
// Sem MEDBOT_CANAL: Edge com GPU (Direct3D 11) no Windows; no Linux/Mac sem GPU, o Chromium do próprio Playwright com WebGL
// por software (SwiftShader). MEDBOT_GL=gpu|software força o modo. A cena é a mesma; só muda quem desenha o WebGL.
const CANAL = process.env.MEDBOT_CANAL || (process.platform === 'win32' ? 'msedge' : 'chromium');
const GL = process.env.MEDBOT_GL || (process.platform === 'win32' ? 'gpu' : 'software');
const ARGS = GL === 'software'
  ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
  : [process.platform === 'win32' ? '--use-angle=d3d11' : '--use-angle=default', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'];
// opções do chromium.launch(), iguais no render e na capa
const LANCAR = { channel: CANAL, args: ARGS };

module.exports = { chromium, FFMPEG, CANAL, GL, LANCAR, RAIZ };
