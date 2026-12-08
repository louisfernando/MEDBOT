// "Decifre qualquer hemograma em 5 passos": molde clássico do kit (estilo da TC de crânio). Gancho, a lista dos 5 passos que voa para a
// barra, a regra de ouro e um capítulo por passo. Dois elementos: o laudo de hemograma desenhado (MODELO, paciente inventado), cuja linha
// acende a cada passo, e o visor do microscópio (100×) com a lâmina real (FOTOS) ou, sem foto aberta, a célula desenhada em ESQUEMA.
// Tudo em função do tempo (window.seek(t)).
import { criarPalco, carregarMedbot } from '../../_personagem/web/medbot-3d.js';

const T = window.TEMPOS;
const FPS = T.fps;
window.FPS = FPS;
window.DURATION = T.duracao;
const $ = (id) => document.getElementById(id);
const LIMA = '#C1FF72', ALERTA = '#FF4D57';
const FOTOS = window.FOTOS || {};
const SEM_LASER = location.search.includes('sem-laser');

// ---------------------------------------------------------------- tempo e curvas
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, u) => a + (b - a) * u;
const sai = (u) => { u = clamp(u); return 1 - Math.pow(1 - u, 3); };
const vaivem = (u) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
const back = (u, s = 2.2) => { u = clamp(u); const c = s + 1; return 1 + c * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2); };
const pop = (t, t0, d = 0.38) => (t < t0 ? 0 : back((t - t0) / d));
const surge = (t, t0, d = 0.25) => sai((t - t0) / d);
const janela = (t, a, b, d = 0.3) => surge(t, a, d) * (1 - surge(t, b, d));
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const F = (c) => { const f = T.falas.find((x) => x.cena === c); if (!f) throw new Error('fala ' + c); return f; };
function PAL(cena, txt, n = 1) {
  const i = T.falas.indexOf(F(cena));
  const ws = T.palavras.filter((p) => p.fala === i);
  const exatas = ws.filter((p) => norm(p.texto) === norm(txt));
  const w = exatas[n - 1] || ws.filter((p) => norm(p.texto).startsWith(norm(txt)))[n - 1];
  if (!w) throw new Error(`palavra ${txt} em ${cena}`);
  return w.ini;
}
const C = {};
T.falas.forEach((f, i) => { C[f.cena] = [f.ini, (T.falas[i + 1] || { ini: T.duracao + 2 }).ini]; });
const em = (t, c) => t >= C[c][0] - 0.05 && t < C[c][1] - 0.05;
const hash = (k) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- ícones (Lucide)
const SVG = (d, w = 2.6) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const IC = {
  salvar: SVG('<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>'),
  seguir: SVG('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/>'),
  alerta: SVG('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>'),
  check: SVG('<path d="M20 6 9 17l-5-5"/>', 3.2),
  baixo: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
  cima: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
};
const seta = (x, y, tam, cima, cor = ALERTA) => `<g transform="translate(${x - tam / 2} ${y - tam / 2})" color="${cor}"><svg width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${cima ? IC.cima : IC.baixo}</svg></g>`;

// ---------------------------------------------------------------- tempos-chave
const W = {
  leucemia: PAL('gancho', 'leucemia'), anemiaG: PAL('gancho', 'anemia'),
  mn: [['hemoglobina', 1], ['vcm', 1], ['leucocitos', 1], ['plaquetas', 1], ['tres', 1]].map(([w, n]) => PAL('gancho-2', w, n)),
  serie: PAL('regra', 'serie'), cada: PAL('regra', 'cada'), absoluto: PAL('regra', 'absoluto'), fim: PAL('regra', 'fim'), junte: PAL('regra', 'junte'),
  hb: PAL('cap-hb', 'hemoglobina'), treze: PAL('cap-hb', 'treze'), doze: PAL('cap-hb', 'doze'), anemia: PAL('cap-hb', 'anemia'), resto: PAL('cap-hb', 'resto'),
  vcm: PAL('cap-vcm', 'vcm'), oitenta: PAL('cap-vcm', 'oitenta'), micro: PAL('cap-vcm', 'microcitica'), ferro: PAL('cap-vcm', 'ferropenia'), talass: PAL('cap-vcm', 'talassemia'),
  cem: PAL('cap-vcm', 'cem'), macro: PAL('cap-vcm', 'macrocitica'), b12: PAL('cap-vcm', 'b12'), rdw: PAL('cap-vcm', 'rdw'), desempata: PAL('cap-vcm', 'desempata'),
  alto: PAL('cap-vcm', 'alto'), normalV: PAL('cap-vcm', 'normal'),
  leuco: PAL('cap-leuco', 'leucocitos'), diferencial: PAL('cap-leuco', 'diferencial'), neutrofilia: PAL('cap-leuco', 'neutrofilia'), desvio: PAL('cap-leuco', 'desvio'),
  bacteriana: PAL('cap-leuco', 'bacteriana'), linfocitose: PAL('cap-leuco', 'linfocitose'), virus: PAL('cap-leuco', 'virus'), eosinofilia: PAL('cap-leuco', 'eosinofilia'), parasitose: PAL('cap-leuco', 'parasitose'),
  plaq: PAL('cap-plaq', 'plaquetas'), cinquenta: PAL('cap-plaq', 'cinquenta'), plaquetopenia: PAL('cap-plaq', 'plaquetopenia'), mas: PAL('cap-plaq', 'mas'), pseudo: PAL('cap-plaq', 'pseudoplaquetopenia'),
  edta: PAL('cap-plaq', 'edta'), grumos: PAL('cap-plaq', 'grumos'), coleta: PAL('cap-plaq', 'coleta'), citrato: PAL('cap-plaq', 'citrato'),
  juntas: PAL('cap-series', 'juntas'), blasto: PAL('cap-series', 'blasto'), medula: PAL('cap-series', 'medula'), esfregaco: PAL('cap-series', 'esfregaco'),
  rs: [['hemoglobina', 1], ['vcm', 1], ['leucocitos', 1], ['plaquetas', 1], ['tres', 1]].map(([w, n]) => PAL('resumo', w, n)),
  rdwR: PAL('resumo', 'rdw'), qualquer: PAL('resumo', 'qualquer'),
};

// ---------------------------------------------------------------- os 5 capítulos: cena, nome na barra, subtítulo do cartão, alerta
const CAPS = [
  ['cap-hb', 'Hb', 'anemia? H < 13 · M < 12', false], ['cap-vcm', 'VCM + RDW', 'qual anemia', false], ['cap-leuco', 'Leucócitos', 'absoluto', false],
  ['cap-plaq', 'Plaquetas', '< 150 mil', false], ['cap-series', '3 séries', 'medula?', true],
];
const CARTAO = 0.78;
const ini = (c) => C[c][0] + CARTAO;
const T_VOA = C.regra[0] - 0.12;

// ---------------------------------------------------------------- o laudo (MODELO, paciente inventado)
// cada linha: chave, nome, unidade, referência, série ('v' vermelha, 'b' branca, 'p' plaquetas), recuo (diferencial)
const LINHAS = [
  ['tit-v', 'ERITROGRAMA', '', '', 'v'],
  ['hb', 'Hemoglobina', 'g/dL', '13,0 a 17,0', 'v'], ['ht', 'Hematócrito', '%', '40 a 50', 'v'], ['vcm', 'VCM', 'fL', '80 a 100', 'v'], ['hcm', 'HCM', 'pg', '27 a 32', 'v'], ['rdw', 'RDW', '%', '11,5 a 14,5', 'v'],
  ['tit-b', 'LEUCOGRAMA', '', '', 'b'],
  ['leuco', 'Leucócitos', '/µL', '4.000 a 11.000', 'b'], ['neut', 'Neutrófilos', '/µL', '1.800 a 7.700', 'b', 1], ['bast', 'Bastões', '/µL', '0 a 700', 'b', 1],
  ['linf', 'Linfócitos', '/µL', '1.000 a 4.800', 'b', 1], ['eos', 'Eosinófilos', '/µL', '0 a 500', 'b', 1], ['blast', 'Blastos', '/µL', '0', 'b', 1],
  ['tit-p', 'PLAQUETAS', '', '', 'p'], ['plaq', 'Plaquetas', '/µL', '150.000 a 450.000', 'p'],
];
// valores: [texto do valor, percentual do diferencial ou '', estado: 0 normal, -1 baixo, 1 alto]
const NORMAL = { hb: ['14,2', '', 0], ht: ['43', '', 0], vcm: ['88', '', 0], hcm: ['29', '', 0], rdw: ['13,0', '', 0], leuco: ['7.200', '', 0],
  neut: ['4.320', '60%', 0], bast: ['144', '2%', 0], linf: ['2.160', '30%', 0], eos: ['216', '3%', 0], blast: ['0', '0%', 0], plaq: ['250.000', '', 0] };
const CASOS = {
  gancho: { ...NORMAL, hb: ['8,9', '', -1], vcm: ['71', '', -1], rdw: ['18,6', '', 1], leuco: ['16.400', '', 1], neut: ['12.300', '75%', 1], bast: ['1.480', '9%', 1], plaq: ['92.000', '', -1] },
  hb: { ...NORMAL, hb: ['9,8', '', -1], ht: ['31', '', -1] },
  micro: { ...NORMAL, hb: ['9,8', '', -1], ht: ['31', '', -1], vcm: ['72', '', -1], hcm: ['22', '', -1], rdw: ['18,6', '', 1] },
  macro: { ...NORMAL, hb: ['9,6', '', -1], ht: ['30', '', -1], vcm: ['112', '', 1], hcm: ['36', '', 1], rdw: ['15,8', '', 1] },
  leuco: { ...NORMAL, leuco: ['16.400', '', 1], neut: ['12.300', '75%', 1], bast: ['1.480', '9%', 1], linf: ['2.300', '14%', 0], eos: ['330', '2%', 0] },
  plaq: { ...NORMAL, plaq: ['92.000', '', -1] },
  pan: { ...NORMAL, hb: ['7,9', '', -1], ht: ['24', '', -1], leuco: ['1.900', '', -1], neut: ['600', '32%', -1], linf: ['1.000', '53%', 0], blast: ['230', '12%', 1], plaq: ['31.000', '', -1] },
};
function casoEm(t) {
  if (t < C['gancho-2'][0]) return CASOS.gancho;
  if (em(t, 'cap-hb')) return CASOS.hb;
  if (em(t, 'cap-vcm')) return t >= W.cem - 0.1 && t < W.rdw - 0.1 ? CASOS.macro : CASOS.micro;
  if (em(t, 'cap-leuco')) return CASOS.leuco;
  if (em(t, 'cap-plaq')) return CASOS.plaq;
  if (em(t, 'cap-series') || t >= C.resumo[0] - 0.05) return CASOS.pan;
  return NORMAL;
}
const COR_SERIE = { v: '#FFE3E5', b: '#E3F0FF', p: '#F0E6FF' };
const COR_SERIE_F = { v: '#E0525E', b: '#4C78C8', p: '#8B5CC8' };
// desenha o laudo no retângulo L; acesas = { chave: intensidade }, opts: blocos (0 a 1, separa as séries), risca (o percentual riscado), absAcende
function laudo(t, L, caso, acesas = {}, { blocos = 0, risca = 0, absAcende = 0, pisca = false, cores = 0 } = {}) {
  const lh = 40, x0 = L.x, w = L.w;
  const cx = { nome: x0 + 30, pct: x0 + w * 0.46, val: x0 + w * 0.67, ref: x0 + w - 24 };
  let s = `<rect x="${x0}" y="${L.y}" width="${w}" height="${L.h}" rx="20" fill="#FBFCFA"/>`;
  s += `<text x="${x0 + 30}" y="${L.y + 46}" font-family="Bricolage Grotesque" font-weight="800" font-size="34" fill="#0C1A21">HEMOGRAMA</text>
    <text x="${x0 + 30}" y="${L.y + 76}" font-family="Onest" font-weight="700" font-size="19" fill="#6B7B80">Paciente: modelo · laudo ilustrativo</text>
    <g transform="rotate(-6 ${x0 + w - 110} ${L.y + 48})"><rect x="${x0 + w - 196}" y="${L.y + 26}" width="172" height="44" rx="10" fill="none" stroke="${ALERTA}" stroke-width="4"/><text x="${x0 + w - 110}" y="${L.y + 58}" font-family="Bricolage Grotesque" font-weight="800" font-size="28" fill="${ALERTA}" text-anchor="middle" letter-spacing="3">MODELO</text></g>
    <text x="${cx.pct}" y="${L.y + 104}" font-family="Onest" font-weight="800" font-size="17" fill="#9AA7AB" text-anchor="end">%</text>
    <text x="${cx.val}" y="${L.y + 104}" font-family="Onest" font-weight="800" font-size="17" fill="#9AA7AB" text-anchor="end">RESULTADO</text>
    <text x="${cx.ref}" y="${L.y + 104}" font-family="Onest" font-weight="800" font-size="17" fill="#9AA7AB" text-anchor="end">REFERÊNCIA</text>`;
  let y = L.y + 110, serieAnt = '';
  const pos = {};
  LINHAS.forEach(([k, nome, un, ref, serie, rec]) => {
    if (serie !== serieAnt && serieAnt) y += 14 * blocos;
    serieAnt = serie;
    const titulo = k.startsWith('tit');
    const yc = y + lh / 2;
    pos[k] = [x0, yc];
    if (cores > 0.01) s += `<rect x="${x0 + 10}" y="${y}" width="${w - 20}" height="${lh}" fill="${COR_SERIE[serie]}" opacity="${cores}"/>`;
    const a = acesas[k] || 0;
    if (a > 0.01) s += `<rect x="${x0 + 10}" y="${y + 2}" width="${w - 20}" height="${lh - 4}" rx="10" fill="${LIMA}" opacity="${0.55 * a}" stroke="#7FB33A" stroke-width="${3 * a}"/>`;
    if (titulo) {
      s += `<text x="${x0 + 30}" y="${yc + 8}" font-family="Bricolage Grotesque" font-weight="800" font-size="22" fill="${COR_SERIE_F[serie]}" letter-spacing="2">${nome}</text>`;
    } else {
      const [val, pct, est] = caso[k];
      const ruim = est !== 0;
      const piscaR = pisca && ruim && Math.floor(t * 4 + y) % 2 === 0;
      s += `<text x="${cx.nome + (rec ? 26 : 0)}" y="${yc + 9}" font-family="Onest" font-weight="${rec ? 600 : 800}" font-size="27" fill="#0C1A21">${nome}</text>`;
      if (pct) s += `<text x="${cx.pct}" y="${yc + 9}" font-family="Onest" font-weight="700" font-size="25" fill="#6B7B80" text-anchor="end" opacity="${1 - 0.6 * risca}">${pct}</text>`;
      if (pct && risca > 0) s += `<path d="M${cx.pct - 62} ${yc} H${cx.pct - 62 + 66 * risca}" stroke="${ALERTA}" stroke-width="4"/>`;
      s += `<text x="${cx.val}" y="${yc + 10}" font-family="Bricolage Grotesque" font-weight="800" font-size="${30 + (pct ? 2 * absAcende : 0)}" fill="${ruim ? (piscaR ? '#0C1A21' : '#E0303C') : '#0C1A21'}" text-anchor="end">${val}</text>`;
      if (pct && absAcende > 0) s += `<rect x="${cx.val - 116}" y="${y + 3}" width="126" height="${lh - 6}" rx="8" fill="none" stroke="#3E8E1E" stroke-width="3" opacity="${absAcende}"/>`;
      if (ruim) s += seta(cx.val + 22, yc, 26, est > 0);
      s += `<text x="${cx.ref}" y="${yc + 8}" font-family="Onest" font-weight="600" font-size="21" fill="#6B7B80" text-anchor="end">${un ? `${ref} ${un}` : ''}</text>`;
    }
    s += `<path d="M${x0 + 20} ${y + lh} H${x0 + w - 20}" stroke="#E5EAEC" stroke-width="1.5"/>`;
    y += lh;
  });
  return { s, pos, lh, cx };
}

// ---------------------------------------------------------------- o visor do microscópio (100×): foto real ou célula desenhada
const MICRO = { cx: 770, cy: 640, r: 250 };
// células em esquema (coordenadas relativas ao centro do visor, em px)
function hemacia(x, y, r, { palida = 0.35, cor = '#E58A8A', oval = 1 } = {}) {
  return `<ellipse cx="${x}" cy="${y}" rx="${r * oval}" ry="${r}" fill="${cor}" stroke="#C86868" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="${r * palida * oval}" ry="${r * palida}" fill="#F7D4D0"/>`;
}
function fundoRBC(cx, cy, R, { r = 30, palida = 0.35, n = 34, oval = 1, varia = 0.1, seed = 0 } = {}) {
  let s = `<rect x="${cx - R}" y="${cy - R}" width="${2 * R}" height="${2 * R}" fill="#F5E9E6"/>`;
  for (let k = 0; k < n; k++) {
    const a = hash(k + seed) * 6.283, d = Math.sqrt(hash(k + 50 + seed)) * R * 0.98;
    s += hemacia(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * (1 - varia + 2 * varia * hash(k + 90 + seed)), { palida, oval: oval * (0.9 + 0.2 * hash(k + 7)) });
  }
  return s;
}
const nucleo = '#5B3A8C', citoplasma = '#E7D9F2';
function celula(tipo, x, y, esc = 1) {
  const g = (d) => `<g transform="translate(${x} ${y}) scale(${esc})">${d}</g>`;
  if (tipo === 'bastao') return g(`<circle r="62" fill="${citoplasma}" stroke="#B8A6CC" stroke-width="3"/><path d="M-30 -30 Q-50 10 -20 36 Q10 52 34 30" fill="none" stroke="${nucleo}" stroke-width="22" stroke-linecap="round"/>`);
  if (tipo === 'neutro') return g(`<circle r="60" fill="${citoplasma}" stroke="#B8A6CC" stroke-width="3"/>${[[-26, -18], [6, -26], [26, 6], [-6, 26]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="17" fill="${nucleo}"/>`).join('')}<path d="M-26 -18 L6 -26 L26 6 L-6 26" stroke="${nucleo}" stroke-width="5" fill="none"/>`);
  if (tipo === 'hiperseg') return g(`<circle r="68" fill="${citoplasma}" stroke="#B8A6CC" stroke-width="3"/>${[[-34, -14], [-14, -36], [14, -32], [34, -8], [26, 22], [-2, 34], [-28, 18]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="14" fill="${nucleo}"/>`).join('')}`);
  if (tipo === 'linfo') return g(`<circle r="46" fill="#B9D3F0" stroke="#7E9EC6" stroke-width="3"/><circle cx="-4" cy="2" r="38" fill="#3B2D7A"/>`);
  if (tipo === 'eos') return g(`<circle r="62" fill="#F9B98A" stroke="#D98B57" stroke-width="3"/>${Array.from({ length: 40 }, (_, k) => `<circle cx="${(hash(k) - 0.5) * 100}" cy="${(hash(k + 40) - 0.5) * 100}" r="5" fill="#E8692E"/>`).join('')}<circle cx="-22" cy="-6" r="22" fill="${nucleo}"/><circle cx="22" cy="-6" r="22" fill="${nucleo}"/>`);
  if (tipo === 'blasto') return g(`<circle r="74" fill="#A9C3E8" stroke="#6F8FBF" stroke-width="3"/><circle cx="-4" cy="2" r="62" fill="#6A4FA6"/><circle cx="-14" cy="-10" r="10" fill="#B9A6E0"/><circle cx="16" cy="14" r="8" fill="#B9A6E0"/>`);
  if (tipo === 'grumo') return g(Array.from({ length: 22 }, (_, k) => `<circle cx="${(hash(k + 5) - 0.5) * 120}" cy="${(hash(k + 30) - 0.5) * 80}" r="${8 + 5 * hash(k)}" fill="#8E5CC0" opacity=".9"/>`).join(''));
  return '';
}
// o que o visor mostra em cada instante: { id (foto), esquema: função, marcas, rotulo, t0, t1 }
function lamina(t) {
  if (t >= W.leucemia - 0.1 && t < C['gancho-2'][0] - 0.1) return { id: 'blastosG', esq: 'blastos', t0: W.leucemia - 0.1, t1: C['gancho-2'][0] - 0.15, rot: 'BLASTOS', alerta: true };
  if (em(t, 'cap-vcm')) {
    if (t >= W.micro - 0.1 && t < W.cem - 0.15) return { id: 'micro', esq: 'micro', t0: W.micro - 0.1, t1: W.cem - 0.15, rot: 'HIPOCROMIA' };
    if (t >= W.macro - 0.1 && t < W.rdw - 0.15) return { id: 'macro', esq: 'macro', t0: W.macro - 0.1, t1: W.rdw - 0.15, rot: 'HIPERSEGMENTADO' };
  }
  if (em(t, 'cap-leuco')) {
    if (t >= W.neutrofilia - 0.1 && t < W.linfocitose - 0.1) return { id: 'bastao', esq: 'bastao', t0: W.neutrofilia - 0.1, t1: W.linfocitose - 0.1, rot: 'BASTÃO' };
    if (t >= W.linfocitose - 0.1 && t < W.eosinofilia - 0.1) return { id: 'linfo', esq: 'linfo', t0: W.linfocitose - 0.1, t1: W.eosinofilia - 0.1, rot: 'LINFÓCITO' };
    if (t >= W.eosinofilia - 0.1) return { id: 'eos', esq: 'eos', t0: W.eosinofilia - 0.1, t1: C['cap-leuco'][1] - 0.2, rot: 'EOSINÓFILO' };
  }
  if (em(t, 'cap-plaq') && t >= W.mas - 0.05 && t < W.edta + 0.3) return { id: 'grumo', esq: 'grumo', t0: W.mas - 0.05, t1: W.edta + 0.3, rot: 'GRUMOS' };
  if (em(t, 'cap-series') && t >= W.blasto - 0.1 && t < W.medula - 0.1) return { id: 'blasto', esq: 'blasto', t0: W.blasto - 0.1, t1: W.medula - 0.1, rot: 'BLASTO', alerta: true };
  return null;
}
function esquemaLamina(tipo, cx, cy, R) {
  if (tipo === 'micro') return fundoRBC(cx, cy, R, { r: 22, palida: 0.62, n: 60, varia: 0.25 });
  if (tipo === 'macro') return fundoRBC(cx, cy, R, { r: 36, palida: 0.25, n: 26, oval: 1.25, varia: 0.12 }) + celula('hiperseg', cx + 20, cy, 1.1);
  if (tipo === 'bastao') return fundoRBC(cx, cy, R, { seed: 3 }) + celula('bastao', cx, cy, 1.2);
  if (tipo === 'linfo') return fundoRBC(cx, cy, R, { seed: 5 }) + celula('linfo', cx, cy, 1.4);
  if (tipo === 'eos') return fundoRBC(cx, cy, R, { seed: 7 }) + celula('eos', cx, cy, 1.2);
  if (tipo === 'grumo') return fundoRBC(cx, cy, R, { seed: 9 }) + celula('grumo', cx, cy, 1.4);
  if (tipo === 'blasto') return fundoRBC(cx, cy, R, { seed: 11, n: 24 }) + celula('blasto', cx, cy, 1.3);
  if (tipo === 'blastos') return fundoRBC(cx, cy, R, { seed: 13, n: 20 }) + celula('blasto', cx - 90, cy - 60, 0.9) + celula('blasto', cx + 80, cy + 40, 1.0) + celula('blasto', cx - 40, cy + 120, 0.8);
  return '';
}
// os alvos das marcações em esquema (em px relativos ao centro)
const ALVO_ESQ = { micro: [[0, 0, 60]], macro: [[20, 0, 92]], bastao: [[0, 0, 86]], linfo: [[0, 0, 74]], eos: [[0, 0, 86]], grumo: [[0, 0, 96]], blasto: [[0, 0, 104]], blastos: [[-90, -60, 76], [80, 40, 84]] };

// ---------------------------------------------------------------- marcas HTML
const chip = (t, t0, html, x, y, { cls = '', tam = 34, ate = 999, rot = 0 } = {}) => {
  if (t < t0 || t > ate + 0.25) return '';
  return `<div class="chip ${cls}" style="left:${x}px;top:${y}px;font-size:${tam}px;padding:${Math.round(tam * 0.36)}px ${Math.round(tam * 0.56)}px;transform:translate(-50%,-50%) scale(${pop(t, t0) * (1 - surge(t, ate, 0.2))}) rotate(${rot}deg)">${html}</div>`;
};
const ptag = (t, t0, html, x, y, { cls = '', ate = 999, tam = 30 } = {}) => {
  if (t < t0 || t > ate + 0.25) return '';
  return `<div class="ptag ${cls}" style="left:${x}px;top:${y}px;font-size:${tam}px;transform:translate(-50%,-50%) scale(${pop(t, t0, 0.3) * (1 - surge(t, ate, 0.2))})">${html}</div>`;
};
const selo = (t, t0, a, b, x, y, { alerta = false, tam = 60, ate = 999, rot = -3 } = {}) => {
  if (t < t0 || t > ate + 0.3) return '';
  const s = pop(t, t0, 0.36) * (1 - surge(t, ate, 0.25));
  return `<div class="selo ${alerta ? 'alerta' : ''}" style="left:${x}px;top:${y}px;font-size:${tam}px;padding:${Math.round(tam * 0.26)}px ${Math.round(tam * 0.44)}px;transform:translate(-50%,-50%) scale(${s}) rotate(${rot}deg)">
    <span style="display:block;line-height:1.02">${a}</span>${b ? `<small style="display:block;font:700 .5em/1.2 var(--texto);opacity:.9;margin-top:6px;letter-spacing:0">${b}</small>` : ''}</div>`;
};
const anelHTML = (x, y, r, cor, op) => (op <= 0.01 ? '' : `<div style="position:absolute;left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px;border-radius:50%;border:6px solid ${cor};box-sizing:border-box;opacity:${op};filter:drop-shadow(0 0 8px ${cor})"></div>`);

// ---------------------------------------------------------------- cenas (HTML fixo)
$('cenas').innerHTML = `<div class="titulo" id="g-tit" style="top:84px;font-size:72px"><span>Decifre qualquer</span><span><b>hemograma</b></span></div>
  <div class="visor" id="v1" style="background:#0B1E26"></div>
  <svg id="palco-svg" width="1080" height="1920" style="position:absolute;left:0;top:0;overflow:visible"></svg><div id="cam"></div>
  <div class="cena" id="c-fim"><div class="botao lima" id="b-salva"><span>${IC.salvar}</span>Salva pro plantão</div><div class="botao" id="b-segue"><span>${IC.seguir}</span>Segue @omedbot</div>
  <div id="marca">@omedbot</div></div>`;
$('hud').innerHTML = CAPS.map(([, nome, , al], i) => `<div class="${al ? 'al' : ''}"><span><em>${i + 1}</em> ${nome}</span><b><i></i></b></div>`).join('');

// ---------------------------------------------------------------- legenda (os passos em lima; o alerta em vermelho)
const blocos = [];
T.falas.forEach((f, i) => {
  const ws = T.palavras.filter((p) => p.fala === i);
  let k = 0;
  while (k < ws.length) {
    let n = Math.min(3, ws.length - k);
    if (ws.length - k - n === 1) n += 1;
    while (n > 1 && ws.slice(k, k + n).reduce((a, w) => a + w.texto.length + 1, 0) > 27) n -= 1;
    if (ws.length - k - n === 1 && ws.slice(k, k + n + 1).reduce((a, w) => a + w.texto.length + 1, 0) <= 27) n += 1;
    blocos.push({ fala: f, ws: ws.slice(k, k + n) });
    k += n;
  }
});
const destaqueDe = (w) => {
  const n = norm(w.texto), cena = T.falas[w.fala].cena;
  const lima = { 'gancho-2': ['hemoglobina', 'vcm', 'leucocitos', 'plaquetas'], regra: ['absoluto'], 'cap-hb': ['anemia'], 'cap-vcm': ['microcitica', 'macrocitica', 'rdw'],
    'cap-leuco': ['absoluto', 'neutrofilia', 'linfocitose', 'eosinofilia'], 'cap-plaq': ['plaquetopenia', 'citrato'], resumo: ['hemoglobina', 'vcm', 'rdw', 'leucocitos', 'plaquetas'] };
  const alerta = { gancho: ['leucemia'], 'gancho-2': ['series', 'juntas'], 'cap-plaq': ['pseudoplaquetopenia', 'edta'], 'cap-series': ['blasto', 'medula'], resumo: ['series', 'juntas'] };
  if ((alerta[cena] || []).includes(n)) return 'alerta';
  if ((lima[cena] || []).includes(n)) return 'lima';
  return '';
};
const legendaY = (c) => (c === 'fim' ? 300 : 1150);

// ---------------------------------------------------------------- Medbot
const LE = 225, LD = 855, YB = 1450, SB = 380;
const ALVOS = [];
T.falas.forEach((f, i) => { if (f.cena !== 'fim' && f.cena !== 'resumo') ALVOS.push([f.ini + (CAPS.some(([c]) => c === f.cena) ? CARTAO : 0), i % 2 ? LE : LD, YB, SB]); });
ALVOS.push([C.resumo[0], 540, 1460, 400]);
ALVOS.sort((a, b) => a[0] - b[0]);
const KB = [[0, 540, 2500, 460], [0.45, LD, YB, SB]];
{
  let ant = KB[1];
  for (const [t0, x, y, s] of ALVOS) {
    if (t0 < 0.5) continue;
    if (x === ant[1] && y === ant[2] && s === ant[3]) continue;
    KB.push([t0, ant[1], ant[2], ant[3]]);
    ant = [t0 + 0.45, x, y, s];
    KB.push(ant);
  }
  KB.push([C.fim[0] - 0.05, ant[1], ant[2], ant[3]], [C.fim[0] + 0.5, 540, 1110, 700]);
}
function trajeto(t) {
  if (t <= KB[0][0]) return { x: KB[0][1], y: KB[0][2], tam: KB[0][3], u: 0, dir: 0, pousou: 99 };
  for (let i = 0; i < KB.length - 1; i++) {
    const [t0, x0, y0, s0] = KB[i], [t1, x1, y1, s1] = KB[i + 1];
    if (t >= t0 && t <= t1) {
      const parado = x0 === x1 && y0 === y1 && s0 === s1;
      const u = parado ? 0 : vaivem((t - t0) / (t1 - t0));
      const dist = Math.hypot(x1 - x0, y1 - y0);
      const salto = parado || i === 0 ? 0 : Math.min(300, dist * 0.42 + 90) * Math.sin(Math.PI * clamp((t - t0) / (t1 - t0)));
      let pousou = 99;
      for (let j = i; j >= 1; j--) { const a = KB[j - 1], b = KB[j]; if (!(a[1] === b[1] && a[2] === b[2] && a[3] === b[3]) && b[0] <= t) { pousou = t - b[0]; break; } }
      return { x: lerp(x0, x1, u), y: lerp(y0, y1, u) - salto, tam: lerp(s0, s1, u), u: parado ? 0 : clamp((t - t0) / (t1 - t0)), dir: Math.sign(x1 - x0), pousou, movendo: !parado };
    }
  }
  const k = KB[KB.length - 1];
  return { x: k[1], y: k[2], tam: k[3], u: 0, dir: 0, pousou: t - k[0] };
}
const SALTOS = KB.slice(1).map((k, i) => [KB[i], k]).filter(([a, b]) => !(a[1] === b[1] && a[2] === b[2] && a[3] === b[3])).map(([a]) => a[0]);
const CARA = { gancho: 'surpreso', 'gancho-2': 'feliz', regra: 'normal', 'cap-hb': 'normal', 'cap-vcm': 'normal', 'cap-leuco': 'normal', 'cap-plaq': 'desconfiado', 'cap-series': 'preocupado', resumo: 'feliz', fim: 'feliz' };
const OLHOS = { normal: [1, 1, 0], feliz: [0, 0, 1], surpreso: [1.28, 0.5, 0], desconfiado: [1.05, 0.42, 0], preocupado: [0.92, 0.8, 0] };
function caraEm(t) {
  let ant = 'normal', atual = 'normal', t0 = 0;
  for (const f of T.falas) { if (f.ini - 0.08 <= t) { ant = atual; atual = CARA[f.cena] || 'normal'; t0 = f.ini - 0.08; } }
  const u = clamp((t - t0) / 0.14); const uu = u * u * (3 - 2 * u);
  return OLHOS[ant].map((v, i) => lerp(v, OLHOS[atual][i], uu)).concat([atual]);
}
const PISCADAS = [];
for (let p = 1.1; p < T.duracao; p += 2.3 + ((p * 7.3) % 1.1)) PISCADAS.push(p);
const pisca = (t, cara) => {
  if (cara === 'feliz' || cara === 'surpreso') return 1;
  for (const p of PISCADAS) { const d = t - p; if (d >= -0.06 && d <= 0.14) return d < 0 ? 0.5 : d < 0.05 ? 0.08 : 0.08 + 0.92 * (d - 0.05) / 0.09; }
  return 1;
};

// ---------------------------------------------------------------- palco 3D e fundo
const palco = criarPalco($('bot'));
let bot = null;
const fundo = $('fundo').getContext('2d');
const ruidos = [0, 1, 2].map((s) => {
  const c = document.createElement('canvas'); c.width = 540; c.height = 960;
  const g2 = c.getContext('2d'); const im = g2.createImageData(540, 960);
  let r = 12345 + s * 999;
  for (let i = 0; i < im.data.length; i += 4) { r = (r * 1103515245 + 12345) & 0x7fffffff; const v = r % 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g2.putImageData(im, 0, 0); return c;
});
function desenhaFundo(t) {
  const g2 = fundo;
  const grad = g2.createRadialGradient(540, 820, 60, 540, 900, 1250);
  grad.addColorStop(0, '#15323C'); grad.addColorStop(0.55, '#0E222A'); grad.addColorStop(1, '#081217');
  g2.fillStyle = grad; g2.fillRect(0, 0, 1080, 1920);
  const off = (t * 22) % 54;
  g2.lineWidth = 1; g2.strokeStyle = 'rgba(193,255,114,0.04)';
  for (let x = -54 + off; x < 1080; x += 54) { g2.beginPath(); g2.moveTo(x, 0); g2.lineTo(x, 1920); g2.stroke(); }
  for (let y = -54 + off; y < 1920; y += 54) { g2.beginPath(); g2.moveTo(0, y); g2.lineTo(1080, y); g2.stroke(); }
  g2.save(); g2.globalAlpha = 0.07; g2.globalCompositeOperation = 'overlay';
  g2.drawImage(ruidos[Math.floor(t * FPS) % 3], 0, 0, 1080, 1920); g2.restore();
  const v = g2.createRadialGradient(540, 960, 500, 540, 960, 1250);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)');
  g2.fillStyle = v; g2.fillRect(0, 0, 1080, 1920);
}

// ---------------------------------------------------------------- deixas de som
const CUES = [];
const som = (t, s, v = 1) => CUES.push({ t: Math.max(0, +t.toFixed(3)), som: s, vol: v });
som(0.0, 'whoosh', 0.5); [0.4, 0.9, 1.4, 1.9, 2.4].forEach((x) => som(x, 'clique', 0.35)); som(W.leucemia, 'tum', 0.8); som(W.leucemia + 0.05, 'alarme', 0.45); som(W.leucemia + 0.1, 'zoom', 0.4);
W.mn.forEach((tm, i) => som(tm, i === 4 ? 'ding' : 'pop', 0.5)); som(T_VOA, 'whoosh', 0.45); CAPS.forEach((_, k) => som(T_VOA + 0.35 + k * 0.05, 'clique', 0.25));
som(C.regra[0] + 0.02, 'pop', 0.55); [0, 0.25, 0.5].forEach((d) => som(W.serie + d, 'clique', 0.35)); som(W.absoluto, 'zoom', 0.4); som(W.junte, 'pop', 0.5);
for (const [c] of CAPS) { som(C[c][0] - 0.06, 'whoosh', 0.6); som(C[c][0] + 0.02, 'tum', 0.5); som(C[c][0] + 0.72, 'whoosh', 0.35); }
som(W.treze, 'pop', 0.45); som(W.doze, 'pop', 0.45); som(W.resto, 'whoosh', 0.35);
som(W.oitenta, 'clique', 0.4); som(W.micro, 'zoom', 0.4); som(W.micro + 0.4, 'pop', 0.4); som(W.cem, 'clique', 0.4); som(W.macro, 'zoom', 0.4); som(W.rdw, 'pop', 0.45); som(W.desempata, 'ding', 0.55);
som(W.diferencial, 'clique', 0.4); som(W.neutrofilia, 'zoom', 0.4); som(W.desvio, 'pop', 0.45); som(W.linfocitose, 'zoom', 0.4); som(W.virus, 'pop', 0.45); som(W.eosinofilia, 'zoom', 0.4); som(W.parasitose, 'pop', 0.45);
som(W.cinquenta, 'pop', 0.45); som(W.mas, 'whoosh', 0.5); som(W.mas + 0.05, 'zoom', 0.4); som(W.pseudo, 'pop', 0.5); som(W.edta, 'pop', 0.45); som(W.citrato, 'pop', 0.5);
som(W.juntas, 'tum', 0.7); som(W.blasto, 'alarme', 0.45); som(W.blasto + 0.05, 'zoom', 0.4); som(W.medula, 'tum', 0.6); som(W.esfregaco, 'pop', 0.45);
som(C.resumo[0] - 0.1, 'whoosh', 0.5); W.rs.forEach((x) => som(x, 'clique', 0.4)); som(W.qualquer, 'ding', 0.5);
for (const s of SALTOS) if (s > 0.5) som(s + 0.02, 'boing', 0.3);
som(C.fim[0] - 1.1, 'riser', 0.4); som(PAL('fim', 'salva'), 'ding', 0.6); som(PAL('fim', 'segue'), 'pop', 0.6);
CUES.sort((a, b) => a.t - b.t);
window.CUES = CUES;

// ---------------------------------------------------------------- um quadro
const VIS = { x: 40, y: 250, w: 1000, h: 750 };
function seek(t) {
  desenhaFundo(t);
  let alvo = null, laser = false, tremor = 0, flash = 0, corFlash = '255,255,255';
  const quer = (a) => { laser = true; alvo = [clamp(a[0], 60, 1020), clamp(a[1], 260, 990)]; };
  let s = '', h = '', sobre = '', esquema = false, modelo = false;
  const fim = t >= C.fim[0] - 0.1;
  const R = VIS;

  // ---- título do gancho
  {
    const fora = surge(t, C['gancho-2'][0] - 0.15, 0.25);
    [...$('g-tit').children].forEach((sp, i) => { const p = pop(t, 0.05 + i * 0.2, 0.3) * (1 - fora); sp.style.transform = `scale(${p})`; sp.style.opacity = clamp(p * 3); });
    $('g-tit').style.visibility = fora < 1 ? 'visible' : 'hidden';
  }

  // ---- o visor (some enquanto a lista do gancho-2 se monta)
  const visorOp = (1 - janela(t, C['gancho-2'][0] - 0.1, T_VOA + 0.3, 0.3)) * (1 - surge(t, C.fim[0] - 0.15, 0.3));
  const v1 = $('v1');
  v1.style.visibility = visorOp > 0.01 ? 'visible' : 'hidden';
  v1.style.left = R.x + 'px'; v1.style.top = R.y + 'px'; v1.style.width = R.w + 'px'; v1.style.height = R.h + 'px';
  v1.style.transform = `scale(${pop(t, 0, 0.45) * (0.92 + 0.08 * visorOp)})`; v1.style.opacity = visorOp;

  // ---- o laudo: sempre no visor (menos na lista)
  const caso = casoEm(t);
  const acesas = {};
  let opts = {};
  const L = { x: R.x, y: R.y, w: R.w, h: R.h };
  if (t < C['gancho-2'][0]) {
    // gancho: as linhas alteradas piscam, uma depois da outra
    const ruins = ['hb', 'vcm', 'rdw', 'leuco', 'neut', 'bast', 'plaq'];
    ruins.forEach((k, i) => { acesas[k] = janela(t, 0.3 + i * 0.32, 0.3 + i * 0.32 + 0.5, 0.15); });
    opts = { pisca: true };
  }
  if (em(t, 'regra')) {
    const cores = surge(t, W.serie - 0.1, 0.4);
    const sep = surge(t, W.serie - 0.1, 0.4) * (1 - surge(t, W.junte, 0.5));
    opts = { cores, blocos: sep, risca: surge(t, W.absoluto, 0.4), absAcende: surge(t, W.absoluto + 0.2, 0.4) };
    ['neut', 'bast', 'linf', 'eos', 'blast'].forEach((k) => { acesas[k] = surge(t, W.absoluto, 0.4) * (1 - surge(t, W.junte, 0.4)); });
  }
  if (em(t, 'cap-hb')) { acesas.hb = surge(t, W.hb, 0.3); acesas.vcm = acesas.rdw = surge(t, W.resto + 0.3, 0.3); }
  if (em(t, 'cap-vcm')) { acesas.vcm = surge(t, W.vcm, 0.3); acesas.rdw = surge(t, W.rdw, 0.3); }
  if (em(t, 'cap-leuco')) { acesas.leuco = surge(t, W.leuco, 0.3); ['neut', 'bast'].forEach((k) => { acesas[k] = surge(t, W.neutrofilia, 0.3); }); acesas.linf = surge(t, W.linfocitose, 0.3); acesas.eos = surge(t, W.eosinofilia, 0.3); opts = { absAcende: surge(t, W.diferencial, 0.4), risca: surge(t, W.diferencial, 0.4) }; }
  if (em(t, 'cap-plaq')) acesas.plaq = surge(t, W.plaq, 0.3);
  if (em(t, 'cap-series')) { ['hb', 'leuco', 'plaq'].forEach((k) => { acesas[k] = surge(t, W.juntas - 0.2, 0.3); }); acesas.blast = surge(t, W.blasto, 0.3); }
  if (t >= C.resumo[0] - 0.05) {
    const ord = [['hb'], ['vcm', 'rdw'], ['leuco', 'neut', 'bast', 'linf', 'eos', 'blast'], ['plaq'], ['hb', 'leuco', 'plaq']];
    W.rs.forEach((tt, i) => { const u = janela(t, tt - 0.05, (W.rs[i + 1] || W.qualquer) - 0.05, 0.2); ord[i].forEach((k) => { acesas[k] = Math.max(acesas[k] || 0, u); }); });
    if (t >= W.rdwR) acesas.rdw = Math.max(acesas.rdw || 0, janela(t, W.rdwR, W.rs[2] - 0.05, 0.2));
  }
  let LD2 = null;
  if (visorOp > 0.01 && !(t >= C['gancho-2'][0] - 0.1 && t < T_VOA + 0.3)) {
    LD2 = laudo(t, L, caso, acesas, opts);
    s += LD2.s; modelo = true;
  }

  // ---- gancho-2: a lista dos 5 passos se monta e voa para a barra
  if (t >= C['gancho-2'][0] - 0.1 && t < T_VOA + 0.6) {
    const nomes = ['Hemoglobina', 'VCM + RDW', 'Leucócitos', 'Plaquetas', 'As 3 séries juntas'];
    const larg = (960 - 4 * 12) / 5;
    nomes.forEach((nm, i) => {
      const ent = pop(t, W.mn[i] - 0.05, 0.35);
      const voa = vaivem((t - (T_VOA + i * 0.04)) / 0.42);
      const x0 = 160, y0 = 420 + i * 130, hx = 60 + i * (larg + 12) + 20, hy = 190;
      const x = lerp(x0, hx, voa), y = lerp(y0, hy, voa), sc = lerp(1, 0.2, voa) * ent;
      const cor = i === 4 ? ALERTA : LIMA;
      h += `<div class="lista" style="transform:translate(${x}px,${y}px) translateY(-50%) scale(${sc});opacity:${clamp(ent * 2) * (1 - clamp((voa - 0.7) / 0.3))}"><div class="letra" style="width:96px;height:96px;font-size:58px;background:${cor}">${i + 1}</div><div><div class="nome" style="font-size:66px">${nm}</div></div></div>`;
    });
    const k = W.mn.filter((x) => x <= t + 0.05).length - 1;
    if (k >= 0 && t < T_VOA) quer([208, 420 + k * 130]);
  }

  // ---- o visor do microscópio (foto real ou esquema), por cima do laudo
  const lam = lamina(t);
  if (lam && visorOp > 0.01) {
    const op = surge(t, lam.t0, 0.3) * (1 - surge(t, lam.t1, 0.25));
    const { cx, cy, r } = MICRO;
    const e = (0.6 + 0.4 * back(clamp((t - lam.t0) / 0.4))) * (1 - 0.3 * surge(t, lam.t1, 0.25));
    s += `<rect x="${R.x}" y="${R.y}" width="${R.w}" height="${R.h}" fill="#0B1E26" opacity="${0.45 * op}"/>`;
    const f = FOTOS[lam.id];
    const marcas = f ? (f.marcas || []) : ALVO_ESQ[lam.esq].map(([dx, dy, rr]) => [dx, dy, rr]);
    if (f) {
      // a foto, recortada no círculo: z = quantos px da imagem cabem no diâmetro; fx, fy = centro
      const [iw, ih] = f.tam, sc = (2 * r) / (f.diam * iw) * e;
      const left = cx - f.fx * iw * sc, top = cy - f.fy * ih * sc;
      h += `<div style="position:absolute;left:${cx - r * e}px;top:${cy - r * e}px;width:${2 * r * e}px;height:${2 * r * e}px;border-radius:50%;overflow:hidden;opacity:${op};box-shadow:0 0 0 10px #0A1A20, 0 0 0 14px ${lam.alerta ? ALERTA : LIMA}, 0 30px 70px rgba(0,0,0,.6)">
        <div style="position:absolute;left:${left - (cx - r * e)}px;top:${top - (cy - r * e)}px;width:${iw * sc}px;height:${ih * sc}px;background:url(${f.src}) 0 0/100% 100% no-repeat"></div></div>`;
      h += `<div class="credito" style="position:absolute;left:${cx}px;top:${cy + r + 44}px;transform:translateX(-50%);opacity:${op};white-space:nowrap">${f.cred}</div>`;
      f.marcas.forEach(([fx, fy, fr], i) => {
        const px = left + fx * iw * sc, py = top + fy * ih * sc;
        h += anelHTML(px, py, fr * sc * back(clamp((t - lam.t0 - 0.4 - i * 0.15) / 0.4)), lam.alerta ? ALERTA : LIMA, t >= lam.t0 + 0.4 + i * 0.15 ? op : 0);
      });
      const m0 = f.marcas[0];
      quer([left + m0[0] * iw * sc, top + m0[1] * ih * sc]);
    } else {
      esquema = true;
      sobre += `<g opacity="${op}" transform="translate(${cx} ${cy}) scale(${e}) translate(${-cx} ${-cy})"><defs><clipPath id="cm"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs>
        <circle cx="${cx}" cy="${cy}" r="${r + 10}" fill="#0A1A20"/><circle cx="${cx}" cy="${cy}" r="${r + 14}" fill="none" stroke="${lam.alerta ? ALERTA : LIMA}" stroke-width="5"/>
        <g clip-path="url(#cm)">${esquemaLamina(lam.esq, cx, cy, r)}</g>
        ${ALVO_ESQ[lam.esq].map(([dx, dy, rr], i) => (t >= lam.t0 + 0.4 + i * 0.15 ? `<circle cx="${cx + dx}" cy="${cy + dy}" r="${rr * back(clamp((t - lam.t0 - 0.4 - i * 0.15) / 0.4))}" fill="none" stroke="${lam.alerta ? ALERTA : LIMA}" stroke-width="6" class="${lam.alerta ? 'neon-v' : 'neon'}"/>` : '')).join('')}
        <rect x="${cx - r - 4}" y="${cy - r - 4}" width="118" height="44" rx="12" fill="#0A1A20"/><text x="${cx - r + 55}" y="${cy - r + 26}" font-family="Bricolage Grotesque" font-weight="800" font-size="26" fill="#fff" text-anchor="middle">ESQUEMA</text></g>`;
      const [dx, dy] = ALVO_ESQ[lam.esq][0];
      quer([cx + dx, cy + dy]);
    }
    h += `<div class="ptag escura" style="left:${cx + r - 40}px;top:${cy - r + 10}px;font-size:24px;opacity:${op};transform:translate(-50%,-50%)">100×</div>`;
    h += ptag(t, lam.t0 + 0.4, lam.rot, cx, cy + r - 20, { cls: lam.alerta ? 'alerta' : '', tam: 30, ate: lam.t1 });
  }

  // ---- marcações de cada fala
  if (LD2) {
    const P = (k) => LD2.pos[k];
    const lx = (k) => [R.x + R.w * 0.67 - 40, P(k)[1]];
    if (t < C['gancho-2'][0]) {
      h += selo(t, W.leucemia, 'BLASTOS', '', 300, 420, { alerta: true, tam: 64 });
      if (!lam) { const ruins = ['hb', 'vcm', 'rdw', 'leuco', 'neut', 'bast', 'plaq']; const k = ruins[Math.min(ruins.length - 1, Math.floor(clamp((t - 0.3) / 0.32, 0, 6)))]; quer(lx(k)); }
    }
    if (em(t, 'regra')) {
      h += selo(t, C.regra[0] + 0.02, 'Regra de ouro', '', 540, 330, { tam: 56, ate: W.serie - 0.2 });
      h += ptag(t, W.serie, 'SÉRIE VERMELHA', 830, P('tit-v')[1], { cls: 'alerta', tam: 24, ate: W.junte });
      h += ptag(t, W.serie + 0.25, 'SÉRIE BRANCA', 830, P('tit-b')[1], { tam: 24, ate: W.junte });
      h += ptag(t, W.serie + 0.5, 'PLAQUETAS', 830, P('tit-p')[1], { cls: 'escura', tam: 24, ate: W.junte });
      h += chip(t, W.absoluto, 'número absoluto, não %', 540, 330, { tam: 32, ate: W.junte - 0.1 });
      h += chip(t, W.junte, `${IC.check} só no fim, junte as três`, 540, 330, { tam: 32 });
      quer(t >= W.junte ? [540, 330] : t >= W.absoluto ? lx('neut') : t >= W.serie ? [830, P('tit-v')[1]] : [540, 330]);
    }
    if (em(t, 'cap-hb')) {
      h += chip(t, W.treze, 'HOMEM < 13 g/dL', 300, 340, { tam: 30 });
      h += chip(t, W.doze, 'MULHER < 12 g/dL', 760, 340, { tam: 30 });
      if (t >= W.resto) { const a = lx('hb'), b = lx('rdw'); s += `<path d="M${a[0] - 170} ${a[1] + 18} C${a[0] - 260} ${a[1] + 60} ${b[0] - 260} ${b[1] - 40} ${b[0] - 180} ${b[1]}" fill="none" stroke="#3E8E1E" stroke-width="6" stroke-dasharray="${clamp((t - W.resto) / 0.6) * 400} 400"/>`; }
      quer(t >= W.resto ? lx('vcm') : t >= W.treze ? [300, 340] : lx('hb'));
    }
    if (em(t, 'cap-vcm')) {
      // a régua do VCM (embaixo do laudo)
      const RG = { x: 100, y: 910, w: 880 };
      const fx = (v) => RG.x + clamp((v - 60) / 70) * RG.w;
      const opR = surge(t, W.oitenta - 0.2, 0.3) * (1 - surge(t, W.rdw - 0.2, 0.3));
      if (opR > 0.01) {
        s += `<g opacity="${opR}"><rect x="${RG.x - 20}" y="${RG.y - 60}" width="${RG.w + 40}" height="100" rx="20" fill="#0B1E26" opacity=".92"/>
          <rect x="${fx(60)}" y="${RG.y - 10}" width="${fx(80) - fx(60)}" height="20" rx="10" fill="${ALERTA}"/><rect x="${fx(80)}" y="${RG.y - 10}" width="${fx(100) - fx(80)}" height="20" fill="${LIMA}"/><rect x="${fx(100)}" y="${RG.y - 10}" width="${fx(130) - fx(100)}" height="20" rx="10" fill="#4C78C8"/>
          <text x="${(fx(60) + fx(80)) / 2}" y="${RG.y - 22}" font-family="Bricolage Grotesque" font-weight="800" font-size="24" fill="${ALERTA}" text-anchor="middle">&lt; 80 MICRO</text>
          <text x="${(fx(80) + fx(100)) / 2}" y="${RG.y - 22}" font-family="Bricolage Grotesque" font-weight="800" font-size="24" fill="${LIMA}" text-anchor="middle">80 a 100 NORMO</text>
          <text x="${(fx(100) + fx(130)) / 2}" y="${RG.y - 22}" font-family="Bricolage Grotesque" font-weight="800" font-size="24" fill="#8FB4FF" text-anchor="middle">&gt; 100 MACRO</text>`;
        const vAt = t < W.cem - 0.1 ? 72 : 112;
        const mx = fx(lerp(88, vAt, surge(t, t < W.cem - 0.1 ? W.oitenta : W.cem, 0.5)));
        s += `<path d="M${mx} ${RG.y + 14} l-14 22 h28 Z" fill="#fff"/><text x="${mx}" y="${RG.y + 34}" font-family="Bricolage Grotesque" font-weight="800" font-size="0" fill="#fff"></text></g>`;
      }
      // o RDW desempata: duas colunas
      if (t >= W.rdw) {
        const op = surge(t, W.rdw, 0.35);
        s += `<rect x="${R.x}" y="${R.y}" width="${R.w}" height="${R.h}" fill="#0B1E26" opacity="${0.55 * op}"/>`;
        h += selo(t, W.rdw, 'FERROPENIA', 'RDW ALTO', 290, 640, { tam: 46, rot: -3 });
        h += selo(t, W.normalV - 0.1, 'TRAÇO TALASSÊMICO', 'RDW NORMAL', 790, 640, { tam: 34, rot: 3 });
      }
      if (!lam) quer(t >= W.normalV ? [790, 640] : t >= W.rdw ? [290, 640] : t >= W.oitenta ? [540, 910] : lx('vcm'));
    }
    if (em(t, 'cap-leuco')) {
      if (!lam) quer(lx('leuco'));
      h += chip(t, W.diferencial, 'diferencial absoluto', 540, 340, { tam: 30, ate: W.neutrofilia - 0.1 });
      const cards = [[W.desvio, 'DESVIO À ESQUERDA', 'bacteriana'], [W.virus, 'LINFOCITOSE', 'vírus'], [W.parasitose, 'EOSINOFILIA', 'parasitose · alergia']];
      cards.forEach(([tt, a, b], i) => { const nx = cards[i + 1] ? cards[i + 1][0] - 0.6 : C['cap-leuco'][1] - 0.2; h += ptag(t, tt, `${a} · ${b}`, MICRO.cx, MICRO.cy - MICRO.r - 46, { tam: 26, ate: nx }); });
    }
    if (em(t, 'cap-plaq')) {
      h += chip(t, W.cinquenta, '< 150 MIL', 300, 340, { cls: 'alerta', tam: 34, ate: W.mas - 0.1 });
      h += selo(t, W.pseudo, 'PSEUDOPLAQUETOPENIA', '', 540, 330, { alerta: true, tam: 44, ate: W.coleta - 0.2 });
      // os tubos
      if (t >= W.edta + 0.2) {
        const op = surge(t, W.edta + 0.2, 0.35);
        const tubo = (x, cor, txt, riscado) => `<g transform="translate(${x} 620)"><rect x="-44" y="-170" width="88" height="320" rx="44" fill="#F4F8FA" stroke="#9FB4BA" stroke-width="4"/><rect x="-52" y="-210" width="104" height="54" rx="12" fill="${cor}"/><rect x="-36" y="-30" width="72" height="170" rx="36" fill="#B3243A"/>
          <text x="0" y="200" font-family="Bricolage Grotesque" font-weight="800" font-size="40" fill="#fff" text-anchor="middle" stroke="#0C1A21" stroke-width="6" paint-order="stroke">${txt}</text>
          ${riscado ? `<path d="M-90 -200 L90 160 M90 -200 L-90 160" stroke="${ALERTA}" stroke-width="18" stroke-linecap="round" opacity="${surge(t, W.coleta, 0.3)}"/>` : ''}</g>`;
        s += `<rect x="${R.x}" y="${R.y}" width="${R.w}" height="${R.h}" fill="#0B1E26" opacity="${0.6 * op}"/><g opacity="${op}">${tubo(360, '#7B4FB8', 'EDTA', true)}${t >= W.citrato - 0.2 ? `<g opacity="${surge(t, W.citrato - 0.2, 0.3)}">${tubo(720, '#5FB0E8', 'CITRATO', false)}<circle cx="720" cy="900" r="0"/></g>` : ''}</g>`;
        h += chip(t, W.citrato, `${IC.check} nova coleta em citrato`, 720, 330, { tam: 30 });
      }
      if (!lam) quer(t >= W.citrato ? [720, 620] : t >= W.edta ? [360, 620] : t >= W.cinquenta ? [300, 340] : lx('plaq'));
    }
    if (em(t, 'cap-series')) {
      h += chip(t, W.juntas, 'PANCITOPENIA', 300, 340, { cls: 'alerta', tam: 34, ate: W.blasto - 0.1 });
      h += selo(t, W.medula, `MEDULA`, 'esfregaço + hematologista', 540, 620, { alerta: true, tam: 64 });
      if (!lam) quer(t >= W.medula ? [540, 620] : t >= W.juntas ? lx('leuco') : lx('hb'));
    }
    if (t >= C.resumo[0] - 0.05 && t < C.fim[0] - 0.1) {
      const alvos = [lx('hb'), lx('vcm'), lx('leuco'), lx('plaq'), lx('leuco')];
      const k = W.rs.filter((x) => x <= t + 0.05).length - 1;
      h += selo(t, W.qualquer, 'qualquer hemograma', 'em 5 passos', 540, 620, { tam: 56 });
      quer(t >= W.qualquer ? [540, 620] : k >= 0 ? alvos[k] : lx('hb'));
    }
  }

  $('palco-svg').innerHTML = `<defs><clipPath id="cl0"><rect x="${R.x}" y="${R.y}" width="${R.w}" height="${R.h}" rx="40"/></clipPath></defs>
    <g clip-path="url(#cl0)" opacity="${visorOp}">${s}</g>${sobre}`;
  $('cam').innerHTML = h;

  // ---- fim
  {
    const t0 = C.fim[0];
    $('c-fim').style.visibility = t >= t0 ? 'visible' : 'hidden';
    const bs = $('b-salva'), bg = $('b-segue');
    bs.style.left = '470px'; bs.style.top = '520px'; bs.style.transform = `translate(-50%,-50%) scale(${pop(t, PAL('fim', 'salva') - 0.05, 0.4)}) rotate(${-5 + 3 * Math.sin(t * 3)}deg)`;
    bg.style.left = '650px'; bg.style.top = '660px'; bg.style.transform = `translate(-50%,-50%) scale(${pop(t, PAL('fim', 'segue') - 0.05, 0.4)}) rotate(${4 + 3 * Math.sin(t * 3 + 1)}deg)`;
    $('marca').style.opacity = surge(t, t0 + 0.6, 0.4);
  }

  // ---- cartão do capítulo, que voa para a barra
  {
    const p = $('passo');
    let mostra = false, veu = 0;
    CAPS.forEach(([c, nome, sub, al], i) => {
      const t0 = C[c][0];
      if (t < t0 - 0.02 || t > t0 + 1.12) return;
      mostra = true;
      p.querySelector('i').textContent = i + 1; p.querySelector('i').style.background = al ? ALERTA : LIMA;
      p.querySelector('b').textContent = nome; p.querySelector('small').textContent = sub; p.querySelector('small').style.color = al ? ALERTA : LIMA;
      const ent = pop(t, t0, 0.4), voa = vaivem((t - (t0 + 0.72)) / 0.38);
      const larg = (960 - 4 * 12) / 5, hx = 60 + i * (larg + 12) + larg / 2, hy = 190;
      const x = lerp(540, hx, voa), y = lerp(640, hy, voa), sc = lerp(nome.length > 9 ? 0.85 : 1, 0.16, voa) * ent;
      p.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${sc}) rotate(${(1 - clamp(ent)) * 10}deg)`;
      p.style.opacity = 1 - clamp((voa - 0.75) / 0.25);
      p.style.filter = `blur(${Math.sin(Math.PI * voa) * 6}px)`;
      veu = clamp(ent) * (1 - voa);
    });
    p.style.visibility = mostra ? 'visible' : 'hidden';
    $('scrim').style.opacity = veu * 0.9;
  }

  // ---- barra dos 5 passos
  {
    const hud = $('hud');
    const e = surge(t, T_VOA + 0.25, 0.3) * (1 - surge(t, C.fim[0] - 0.1, 0.3));
    hud.style.transform = `translateY(${(1 - e) * -30}px)`; hud.style.opacity = e;
    hud.style.visibility = e > 0.01 ? 'visible' : 'hidden';
    [...hud.children].forEach((div, i) => {
      const [c, , , al] = CAPS[i];
      const a = C[c][0], chega = a + 1.08, fimC = CAPS[i + 1] ? C[CAPS[i + 1][0]][0] : C.resumo[0];
      div.querySelector('i').style.width = (t < chega ? 0 : clamp((t - chega) / (fimC - chega)) * 100) + '%';
      const acende = t >= C.resumo[0] && t >= W.rs[i] - 0.05;
      div.className = (al ? 'al ' : '') + (acende ? 'ativo brilha' : t >= fimC ? 'feito' : t >= a ? 'ativo' : '');
      const pulo = acende ? 1 + 0.25 * Math.exp(-(t - W.rs[i]) * 5) * Math.sin(clamp((t - W.rs[i]) * 9, 0, Math.PI)) : 1;
      div.style.transform = `scale(${pop(t, T_VOA + 0.35 + i * 0.05, 0.3) * pulo})`;
    });
  }

  // ---- legenda
  {
    let atual = null;
    for (let i = 0; i < blocos.length; i++) {
      const b = blocos[i], prox = blocos[i + 1];
      const ini2 = b.ws[0].ini - 0.04;
      const fimB = prox && prox.ws[0].ini - 0.04 < b.fala.fim + 0.35 ? prox.ws[0].ini - 0.04 : b.fala.fim + 0.35;
      if (t >= ini2 && t < fimB) { atual = b; break; }
    }
    const el = $('legenda');
    if (!atual) el.innerHTML = '';
    else {
      el.style.top = (legendaY(atual.fala.cena) - 115) + 'px';
      el.innerHTML = atual.ws.map((w) => {
        const p = t < w.ini - 0.03 ? 0 : back((t - w.ini + 0.03) / 0.18, 2.6);
        const agora = t >= w.ini - 0.03 && t < w.fim + 0.05;
        const dq = destaqueDe(w);
        return `<span class="${dq ? 'dq-' + dq : agora ? 'agora' : ''}" style="opacity:${t < w.ini - 0.03 ? 0 : 1};transform:scale(${(0.6 + 0.4 * p) * (dq ? 1.06 : 1)}) ${agora || dq ? 'rotate(-2deg)' : ''}">${w.texto}</span>`;
      }).join('');
    }
  }

  // ---- Medbot
  const tr = trajeto(t);
  const [lw, lh, arco, cara] = caraEm(t);
  const qb = Math.min(T.boca.length - 1, Math.round(t * FPS));
  const boca = T.boca[qb] || 0;
  let x = tr.x, y = tr.y + 9 * Math.sin(2 * Math.PI * t / 1.5);
  let estica = 1 + 0.05 * (boca - 0.3);
  if (tr.movendo) estica *= tr.u < 0.12 ? lerp(0.86, 1.12, tr.u / 0.12) : 1 + 0.1 * Math.sin(Math.PI * tr.u);
  if (tr.pousou < 0.45) estica *= 1 - 0.17 * Math.exp(-tr.pousou * 8) * Math.cos(tr.pousou * 24);
  let roll = tr.movendo ? -0.32 * tr.dir * Math.sin(Math.PI * tr.u) : 0;
  let yaw = tr.movendo ? 0.55 * tr.dir * Math.sin(Math.PI * tr.u) : 0;
  for (const tt of [W.leucemia, W.mas, W.medula]) { if (t >= tt && t < tt + 0.5) { const u = (t - tt) / 0.5; y -= 70 * Math.sin(Math.PI * u); } }
  let olhar = [Math.sin(t * 0.9) * 4, Math.sin(t * 0.7) * 3];
  if (alvo) { const dx = alvo[0] - x, dy = y - alvo[1]; olhar = [clamp(dx / 9, -30, 30), clamp(dy / 16, -12, 24)]; yaw += clamp(dx / 2600, -0.3, 0.3); }
  const tA = Math.max(0, t - 0.08), tB = Math.min(T.duracao, t + 0.08);
  const vxy = [(trajeto(tB).x - trajeto(tA).x) / 0.16, (trajeto(tB).y - trajeto(tA).y) / 0.16];
  const pend = [clamp(vxy[1] * 0.0005, -0.7, 0.7) + 0.06 * Math.sin(2 * Math.PI * t / 1.5), clamp(-vxy[0] * 0.0006, -0.8, 0.8) + 0.05 * Math.sin(2 * Math.PI * t / 1.7) - roll * 1.2];
  if (bot) { bot.pose({ x, y, tamanho: tr.tam, yaw, roll, estica, olhar, olho: [lw, lh, arco], pisca: pisca(t, cara), boca, pendulo: pend }); palco.render(); }

  // ---- laser
  {
    const l = $('laser');
    const naCarta = CAPS.some(([c]) => t >= C[c][0] - 0.05 && t < C[c][0] + CARTAO + 0.25);
    if (!laser || !alvo || !bot || tr.movendo || naCarta || fim || SEM_LASER) l.innerHTML = '';
    else {
      const a = alvo;
      const dx = a[0] - x, dy = a[1] - y, dist = Math.hypot(dx, dy) || 1;
      const sx = x + dx / dist * tr.tam * 0.36, sy = y + dy / dist * tr.tam * 0.36 - tr.tam * 0.05;
      const ritmo = (t * 3) % 1;
      l.innerHTML = `<defs><filter id="brilho" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter></defs>
        <line x1="${sx}" y1="${sy}" x2="${a[0]}" y2="${a[1]}" stroke="#C1FF72" stroke-width="16" stroke-opacity=".35" filter="url(#brilho)"/>
        <line x1="${sx}" y1="${sy}" x2="${a[0]}" y2="${a[1]}" stroke="#E9FFC9" stroke-width="5" stroke-linecap="round" stroke-dasharray="22 14" stroke-dashoffset="${-t * 160}"/>
        <circle cx="${sx}" cy="${sy}" r="9" fill="#E9FFC9"/>
        <circle cx="${a[0]}" cy="${a[1]}" r="${22 + 26 * ritmo}" fill="none" stroke="#C1FF72" stroke-width="5" opacity="${1 - ritmo}"/>
        <circle cx="${a[0]}" cy="${a[1]}" r="13" fill="#E9FFC9" filter="url(#brilho)"/><circle cx="${a[0]}" cy="${a[1]}" r="8" fill="#fff"/>`;
    }
  }

  // ---- etiquetas MODELO (o laudo) e ESQUEMA (célula desenhada)
  // (o laudo já leva o carimbo MODELO desenhado; a célula em esquema leva a etiqueta no próprio visor)

  // ---- tremor e flash
  for (const [c] of CAPS) { const dd = t - C[c][0]; if (dd >= 0 && dd < 0.2) tremor = Math.max(tremor, 7 * (1 - dd / 0.2)); }
  { const dd = t - W.leucemia; if (dd >= 0 && dd < 0.45) { tremor = Math.max(tremor, 14 * (1 - dd / 0.45)); flash = Math.max(flash, 0.3 * (1 - dd / 0.45)); corFlash = '255,77,87'; } }
  { const dd = t - W.mas; if (dd >= 0 && dd < 0.3) { tremor = Math.max(tremor, 6 * (1 - dd / 0.3)); flash = Math.max(flash, 0.15 * (1 - dd / 0.3)); corFlash = '255,255,255'; } }
  for (const tt of [W.juntas, W.medula]) { const dd = t - tt; if (dd >= 0 && dd < 0.4) { tremor = Math.max(tremor, 12 * (1 - dd / 0.4)); flash = Math.max(flash, 0.25 * (1 - dd / 0.4)); corFlash = '255,77,87'; } }
  $('mundo').style.transform = tremor > 0.3 ? `translate(${Math.sin(t * 91) * tremor}px, ${Math.cos(t * 77) * tremor * 0.7}px) rotate(${Math.sin(t * 53) * tremor * 0.04}deg)` : 'none';
  $('flash').style.background = `rgba(${corFlash},${flash})`;
  return Promise.resolve();
}

window.seek = seek;
window.ready = (async () => {
  await document.fonts.ready;
  await Promise.all(Object.values(FOTOS).map((f) => new Promise((ok) => { const im = new Image(); im.onload = ok; im.onerror = ok; im.src = f.src; })));
  bot = await carregarMedbot(palco, '../../_personagem/web/medbot.glb');
  seek(0);
})();
