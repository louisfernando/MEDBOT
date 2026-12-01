// "Transplante renal em raciocínio em cadeia" (segundo vídeo do formato, depois da intubação): falha, "Então você...", solução,
// "Essa é a [nome]", "E é por isso que...", "Mas..." (a próxima falha). Um cenário só: o receptor em corte frontal ESQUEMÁTICO
// (abdome e pelve: rins nativos atróficos, aorta e cava, vasos ilíacos, fossa ilíaca e bexiga), que ganha o rim novo, as pinças,
// as anastomoses e o ureter. A "câmera" é um zoom do esquema; as inserções circulares mostram o microscópico (endotélio, prova
// cruzada, HLA). A máquina de hemodiálise e a etiqueta da creatinina entram e saem. A falha das pinças (rejeição hiperaguda) e o
// sucesso final são espelhados: mesmo plano, mesmas pinças, mesmo rim. Tudo em função do tempo (window.seek(t)).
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
const anda = (t, t0, d) => vaivem((t - t0) / d);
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
  check: SVG('<path d="M20 6 9 17l-5-5"/>', 3.2),
  x: SVG('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', 3.2),
  alerta: SVG('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>'),
  salvar: SVG('<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>'),
  seguir: SVG('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/>'),
  rewind: SVG('<polygon points="11 19 2 12 11 5 11 19"/><polygon points="22 19 13 12 22 5 22 19"/>'),
  ffwd: SVG('<polygon points="13 19 22 12 13 5 13 19"/><polygon points="2 19 11 12 2 5 2 19"/>'),
  timer: SVG('<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>'),
  neve: SVG('<line x1="2" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/>'),
  bebe: SVG('<path d="M9 12h.01"/><path d="M15 12h.01"/><path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/>'),
  gota: SVG('<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>'),
  historico: SVG('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>'),
  usuario: SVG('<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'),
  freio: SVG('<path d="M10 15V9"/><path d="M14 15V9"/><path d="M2.586 16.872A2 2 0 0 1 2 15.458V8.542a2 2 0 0 1 .586-1.414l4.542-4.542A2 2 0 0 1 8.542 2h6.916a2 2 0 0 1 1.414.586l4.542 4.542A2 2 0 0 1 22 8.542v6.916a2 2 0 0 1-.586 1.414l-4.542 4.542a2 2 0 0 1-1.414.586H8.542a2 2 0 0 1-1.414-.586z"/>'),
  capsula: SVG('<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>'),
  calendario: SVG('<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>'),
};
const icone = (svg, x, y, tam, cor) => `<g transform="translate(${x - tam / 2} ${y - tam / 2})" color="${cor}">${svg.replace('<svg', `<svg width="${tam}" height="${tam}"`)}</g>`;

// ---------------------------------------------------------------- tempos-chave (cada animação dispara numa palavra)
const W = {
  pararem: PAL('gancho', 'pararem'), rotina: PAL('gancho', 'rotina'), maquina: PAL('gancho', 'maquina'), hemodialise: PAL('gancho', 'hemodialise'),
  quatroG: PAL('gancho', 'quatro'), horasG: PAL('gancho', 'horas'), tresG: PAL('gancho', 'tres'), semana: PAL('gancho', 'semana'), resto: PAL('gancho', 'resto'), vida: PAL('gancho', 'vida'),
  tira: PAL('ideia', 'tira'), rimI: PAL('ideia', 'rim'), outra: PAL('ideia', 'outra'), coloca: PAL('ideia', 'coloca'),
  fora: PAL('isquemia', 'fora'), semSangue: PAL('isquemia', 'sangue'), morrer: PAL('isquemia', 'morrer'), lava: PAL('isquemia', 'lava'), resfria: PAL('isquemia', 'resfria'),
  graus: PAL('isquemia', 'graus'), solucao: PAL('isquemia', 'solucao'), isquemia: PAL('isquemia', 'isquemia'), issoI: PAL('isquemia', 'isso'), atravessar: PAL('isquemia', 'atravessar'),
  coracao: PAL('isquemia', 'coracao'), quatroI: PAL('isquemia', 'quatro', 2), horasI: PAL('isquemia', 'horas'),
  tirar: PAL('fossa', 'tirar'), doentes: PAL('fossa', 'doentes'), cirurgia: PAL('fossa', 'cirurgia'), ganho: PAL('fossa', 'ganho'), novo: PAL('fossa', 'novo'), fossa: PAL('fossa', 'fossa'),
  vasos: PAL('fossa', 'vasos'), ureter: PAL('fossa', 'ureter'), bexiga: PAL('fossa', 'bexiga'), issoF: PAL('fossa', 'isso'), tresF: PAL('fossa', 'tres'), rinsF: PAL('fossa', 'rins', 2),
  solta: PAL('hiperaguda', 'solta'), pincas: PAL('hiperaguda', 'pincas'), minutos: PAL('hiperaguda', 'minutos'), mesa: PAL('hiperaguda', 'mesa'), roxo: PAL('hiperaguda', 'roxo'),
  para: PAL('hiperaguda', 'para'), anticorpos: PAL('hiperaguda', 'anticorpos'), receptorH: PAL('hiperaguda', 'receptor'), doadorH: PAL('hiperaguda', 'doador'), rejeicao: PAL('hiperaguda', 'rejeicao'),
  antes: PAL('prova', 'antes'), grupo: PAL('prova', 'grupo'), sanguineo: PAL('prova', 'sanguineo'), mistura: PAL('prova', 'mistura'), soro: PAL('prova', 'soro'),
  linfocitosP: PAL('prova', 'linfocitos'), prova: PAL('prova', 'prova'), issoP: PAL('prova', 'isso'), gestacoes: PAL('prova', 'gestacoes'), transfusoes: PAL('prova', 'transfusoes'),
  espera: PAL('prova', 'espera'), fila: PAL('prova', 'fila'),
  semanas: PAL('hla', 'semanas'), creatinina: PAL('hla', 'creatinina'), sobe: PAL('hla', 'sobe'), linfocitosH: PAL('hla', 'linfocitos'), reconheceram: PAL('hla', 'reconheceram'),
  hla1: PAL('hla', 'hla'), estranho: PAL('hla', 'estranho'), escolhe: PAL('hla', 'escolhe'), hla2: PAL('hla', 'hla', 2), parecido: PAL('hla', 'parecido'), identico: PAL('hla', 'identico'),
  gemeo: PAL('hla', 'gemeo'), primeiro: PAL('hla', 'primeiro'), mil: PAL('hla', 'mil'),
  quase: PAL('imuno', 'quase'), ninguem: PAL('imuno', 'ninguem'), freia: PAL('imuno', 'freia'), imunossupressores: PAL('imuno', 'imunossupressores'), restoI: PAL('imuno', 'resto'),
  tacrolimo: PAL('tacrolimo', 'tacrolimo'), protege: PAL('tacrolimo', 'protege'), nefrotoxico: PAL('tacrolimo', 'nefrotoxico'), dosa: PAL('tacrolimo', 'dosa'), nivel: PAL('tacrolimo', 'nivel'),
  ajusta: PAL('tacrolimo', 'ajusta'), dose: PAL('tacrolimo', 'dose'), issoT: PAL('tacrolimo', 'isso'), vive: PAL('tacrolimo', 'vive'), tirando: PAL('tacrolimo', 'tirando'),
  agora: PAL('sucesso', 'agora'), soltaS: PAL('sucesso', 'solta'), pincasS: PAL('sucesso', 'pincas'), rosado: PAL('sucesso', 'rosado'), urina: PAL('sucesso', 'urina'),
  mesaS: PAL('sucesso', 'mesa'), saiu: PAL('sucesso', 'saiu'), maquinaS: PAL('sucesso', 'maquina'),
  rs: [['isquemia', 1], ['fossa', 1], ['prova', 1], ['hla', 1], ['imunossupressao', 1], ['nivel', 1]].map(([w, n]) => PAL('resumo', w, n)),
  cada: PAL('resumo', 'cada'), falha: PAL('resumo', 'falha'),
};

// ---------------------------------------------------------------- as 6 etapas: cena, nome na barra, o que resolve, instante do nome
const PECAS = [
  ['isquemia', 'Isquemia fria', 'contra o rim morrendo fora do corpo', W.isquemia],
  ['fossa', 'Fossa ilíaca', 'sem tirar os rins doentes', W.bexiga + 0.4],
  ['prova', 'Prova cruzada', 'contra a rejeição hiperaguda', W.prova],
  ['hla', 'HLA', 'contra a rejeição celular', W.hla2],
  ['imuno', 'Imunossupressão', 'para quem não tem gêmeo idêntico', W.imunossupressores],
  ['tacrolimo', 'Nível sérico', 'contra a nefrotoxicidade', W.dose + 0.15],
];
const CARTAO = 0.78;
const T_CARTA = PECAS.map((p) => p[3] - 0.05);

// ---------------------------------------------------------------- caminhos (spline amostrada, com comprimento)
function spline(pts, n = 14) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    for (let k = 0; k < n; k++) {
      const u = k / n, u2 = u * u, u3 = u2 * u;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
function rota(pts) {
  const p = spline(pts);
  const cum = [0];
  for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return { p, cum, L: cum[cum.length - 1] };
}
function ponto(r, s) {
  s = clamp(s, 0, r.L);
  let i = 1;
  while (i < r.cum.length - 1 && r.cum[i] < s) i++;
  const a = r.p[i - 1], b = r.p[i], u = (s - r.cum[i - 1]) / ((r.cum[i] - r.cum[i - 1]) || 1);
  return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u) };
}
function trecho(r, s0, s1, passo = 6) {
  s0 = clamp(s0, 0, r.L); s1 = clamp(s1, 0, r.L);
  const out = [];
  for (let s = s0; s < s1; s += passo) { const q = ponto(r, s); out.push([q.x, q.y]); }
  const q = ponto(r, s1); out.push([q.x, q.y]);
  return out;
}
const D = (pts) => (pts.length ? 'M' + pts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' L') : '');
function curva(pts) {
  const f = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  let d = `M${f(pts[0])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i], p2 = pts[i + 1], p0 = pts[i - 1] || p1, p3 = pts[i + 2] || p2;
    d += ` C${f([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${f([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${f(p2)}`;
  }
  return d;
}
const fechada = (pts) => curva([...pts, pts[0], pts[1]]).replace(/ C[^C]*$/, '') + ' Z';
function mix(a, b, u) {
  u = clamp(u);
  const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const x = h(a), y = h(b);
  return '#' + x.map((v, i) => Math.round(lerp(v, y[i], u)).toString(16).padStart(2, '0')).join('');
}
function particulas(r, t, t0, { n = 10, v = 260, cor = '#E0525E', raio = 9, op = 1, de = 0, ate = 1 } = {}) {
  if (op <= 0.01) return '';
  let s = '';
  for (let k = 0; k < n; k++) {
    const u = (((t - t0) * v / r.L + k / n) % 1 + 1) % 1;
    if (u < de || u > ate) continue;
    const q = ponto(r, u * r.L);
    s += `<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${raio}" fill="${cor}" opacity="${op.toFixed(2)}"/>`;
  }
  return s;
}

// ---------------------------------------------------------------- o esquema (coordenadas do mundo: 0 a 1000 × 0 a 1300)
const COR = {
  pele: '#F2C4A8', contorno: '#B97A5E', cavidade: '#14262E', cavB: '#2C4A55', osso: '#EFE7D6', ossoL: '#C9BC9E',
  arteria: '#E0525E', arteriaB: '#A8323D', veia: '#4C78C8', veiaB: '#2F4F8F', bexiga: '#F2D27A', bexigaB: '#C9A440', urina: '#FFE066',
  nativo: '#8E9599', nativoB: '#5E676C', rim: '#E07A7F', rimB: '#A94E58', palido: '#D8B7AE', palidoB: '#A88C84', rosado: '#FF96A8', roxo: '#5B2A6E', ureter: '#E8C9A0',
  metal: '#C9D3D8', metalB: '#5E6E76', anticorpo: '#FFD54A', linfocito: '#7FB8FF', celula: '#F0A8A0',
};
const TRONCO = [[200, 60], [800, 60], [840, 300], [830, 700], [880, 900], [860, 1180], [700, 1260], [300, 1260], [140, 1180], [120, 900], [170, 700], [160, 300]];
const CAVIDADE = [[228, 90], [772, 90], [806, 300], [798, 700], [846, 900], [828, 1160], [690, 1232], [310, 1232], [172, 1160], [154, 900], [202, 700], [194, 300]];
// os grandes vasos: aorta à direita da tela (lado esquerdo do paciente) e cava à esquerda; bifurcam nos ilíacos
const AORTA = [[528, 70], [528, 400], [526, 760]], CAVA = [[468, 70], [468, 400], [470, 780]];
const ILIACA_A = rota([[526, 760], [460, 860], [395, 960], [372, 1010], [345, 1120], [330, 1240]]);   // ilíaca externa direita do paciente
const ILIACA_A2 = [[526, 760], [592, 860], [650, 960], [672, 1010], [690, 1120], [700, 1240]];
const ILIACA_V = rota([[470, 780], [480, 870], [425, 975], [400, 1025], [372, 1130], [360, 1240]]);
const ILIACA_V2 = [[470, 780], [560, 880], [620, 975], [640, 1025], [660, 1130], [672, 1240]];
const NATIVO_D = [338, 330], NATIVO_E = [662, 315];
const BEXIGA = [500, 1150];
const ENXERTO = [262, 985];          // o rim novo na fossa ilíaca direita (à esquerda da tela), hilo voltado para dentro
const HILO = [318, 990];
const R_ART = rota([[HILO[0] - 4, HILO[1] - 16], [340, 984], [376, 1000]]);
const R_VEI = rota([[HILO[0] - 2, HILO[1] + 8], [352, 1012], [400, 1030]]);
const R_URE = rota([[HILO[0] - 10, HILO[1] + 34], [330, 1070], [370, 1120], [430, 1135]]);
const R_FLUXO = rota([[526, 760], [460, 860], [395, 960], [376, 1000], [340, 984], [HILO[0] - 4, HILO[1] - 16], [280, 980], [255, 975]]);
const R_URINA = rota([[HILO[0] - 10, HILO[1] + 34], [330, 1070], [370, 1120], [430, 1135], [480, 1150]]);

// o rim (feijão), com hilo para a esquerda (dir = 1) ou para a direita (dir = -1)
const FEIJAO = [[0, -100], [42, -92], [70, -60], [78, 0], [70, 60], [42, 92], [0, 100], [-34, 86], [-46, 50], [-24, 22], [-24, -22], [-46, -50], [-34, -86]];
function rim(cx, cy, esc, { cor = COR.rim, corB = COR.rimB, dir = 1, rot = 0, id = 'r', escuro = 0, mancha = 0, racha = 0, brilho = 0, op = 1 } = {}) {
  if (op <= 0.01) return '';
  const pts = FEIJAO.map(([x, y]) => [x * dir, y]);
  let s = `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${esc})" opacity="${op}">`;
  if (brilho > 0) s += `<path d="${fechada(pts)}" fill="none" stroke="${LIMA}" stroke-width="${16 / esc}" opacity="${0.45 * brilho}" filter="url(#borrao)"/>`;
  if (escuro > 0) {
    s += `<defs><radialGradient id="g-${id}"><stop offset="0" stop-color="#3A1F26"/><stop offset="${clamp(escuro).toFixed(3)}" stop-color="#4A2730"/><stop offset="${clamp(escuro + 0.12).toFixed(3)}" stop-color="${cor}"/><stop offset="1" stop-color="${cor}"/></radialGradient></defs>`;
    s += `<path d="${fechada(pts)}" fill="url(#g-${id})" stroke="${corB}" stroke-width="${5 / esc}"/>`;
  } else s += `<path d="${fechada(pts)}" fill="${cor}" stroke="${corB}" stroke-width="${5 / esc}"/>`;
  // córtex e pelve (sutis)
  s += `<path d="${fechada(pts.map(([x, y]) => [x * 0.72 + 6 * dir, y * 0.78]))}" fill="none" stroke="${corB}" stroke-width="${2.5 / esc}" opacity=".35"/>`;
  if (mancha > 0) for (let k = 0; k < 9; k++) {
    const x = (hash(k) - 0.4) * 80 * dir, y = (hash(k + 20) - 0.5) * 150;
    s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(10 + 14 * hash(k + 3)) * mancha}" ry="${(8 + 10 * hash(k + 7)) * mancha}" fill="${COR.roxo}" opacity="${(0.8 * mancha).toFixed(2)}"/>`;
  }
  if (racha > 0) {
    const R = [[[10, -60], [24, -40], [12, -22], [30, -6]], [[40, 20], [24, 36], [42, 52], [26, 70]], [[-6, 30], [8, 48], [-4, 64]]];
    R.forEach((r2, i) => { const u = clamp(racha * 3 - i); if (u > 0) s += `<path d="${D(r2.slice(0, Math.max(2, Math.ceil(r2.length * u))).map(([x, y]) => [x * dir, y]))}" fill="none" stroke="${ALERTA}" stroke-width="${5 / esc}" stroke-linecap="round" stroke-linejoin="round"/>`; });
  }
  return s + '</g>';
}
// a pinça vascular (bulldog): fechada (aberta = 0) ou aberta e afastada (1)
function pinca(x, y, ang, aberta) {
  const ab = clamp(aberta);
  const off = 26 * sai(ab), rot = 24 * ab;
  return `<g transform="translate(${x} ${y}) rotate(${ang}) translate(0 ${-off})" opacity="${1 - clamp((ab - 0.7) / 0.3)}">
    <g transform="rotate(${-rot})"><rect x="-6" y="-34" width="12" height="34" rx="5" fill="${COR.metal}" stroke="${COR.metalB}" stroke-width="2.5"/></g>
    <g transform="rotate(${rot})"><rect x="-6" y="0" width="12" height="34" rx="5" fill="${COR.metal}" stroke="${COR.metalB}" stroke-width="2.5"/></g>
    <circle cx="0" cy="0" r="9" fill="${COR.metalB}"/><rect x="6" y="-8" width="26" height="16" rx="6" fill="#8C9AA1" stroke="${COR.metalB}" stroke-width="2"/></g>`;
}

// o estado do esquema
function estado(t) {
  const e = { enxerto: 0, ex: ENXERTO[0], ey: ENXERTO[1], cor: COR.palido, corB: COR.palidoB, mancha: 0, racha: 0, brilho: 0, anast: 0, ureter: 0, pincas: 0, abre: 0,
    fluxo: 0, xNativos: 0, conta: 0, urina: -1 };
  // o rim novo: desce para a fossa ilíaca (fossa), fica até o fim, menos na volta no tempo da prova
  if (t >= W.novo - 0.1) {
    e.enxerto = 1;
    const u = anda(t, W.novo - 0.1, W.fossa + 0.3 - W.novo);
    e.ex = lerp(640, ENXERTO[0], u); e.ey = lerp(560, ENXERTO[1], u);
    e.anast = surge(t, W.vasos - 0.1, 0.9); e.ureter = surge(t, W.ureter - 0.1, 0.8);
  }
  if (em(t, 'prova')) e.enxerto = 1 - surge(t, W.antes - 0.1, 0.3);
  // fora das cenas das pinças, o enxerto está perfundido (rosa)
  if (t >= W.vasos) { e.cor = COR.palido; e.corB = COR.palidoB; }
  if (t >= C.hla[0] - 0.05 && t < C.sucesso[0]) { e.cor = COR.rim; e.corB = COR.rimB; e.enxerto = 1; e.anast = 1; e.ureter = 1; }
  // as pinças: hiperaguda e sucesso (espelhadas)
  const cenaPinca = em(t, 'hiperaguda') ? 'h' : em(t, 'sucesso') ? 's' : '';
  if (cenaPinca) {
    e.anast = 1; e.ureter = 1; e.pincas = 1;
    const tS = cenaPinca === 'h' ? W.pincas : W.pincasS;
    e.abre = anda(t, tS - 0.1, 0.5);
    e.fluxo = surge(t, tS + 0.1, 0.4);
    if (cenaPinca === 'h') {
      const roxo = anda(t, W.minutos, W.roxo + 0.3 - W.minutos);
      e.cor = mix(COR.palido, '#7A3B78', roxo); e.corB = mix(COR.palidoB, '#3C1640', roxo); e.mancha = roxo;
      e.fluxo *= 1 - surge(t, W.para, 0.5);
    } else {
      const ro = anda(t, tS + 0.2, W.rosado + 0.3 - tS - 0.2);
      e.cor = mix(COR.palido, COR.rosado, ro); e.corB = mix(COR.palidoB, '#C84F66', ro); e.brilho = ro;
      e.urina = t < W.urina ? -1 : clamp((t - W.urina) / 1.2);
    }
  }
  if (em(t, 'tacrolimo')) e.racha = surge(t, W.nefrotoxico, 0.8) * (1 - surge(t, W.ajusta, 0.6));
  if (t >= W.saiu - 0.1) { e.cor = COR.rosado; e.corB = '#C84F66'; e.brilho = em(t, 'sucesso') ? 1 : 0.6; e.pincas = em(t, 'sucesso') ? 1 : 0; e.abre = 1; }
  if (em(t, 'fossa')) { e.xNativos = surge(t, W.cirurgia, 0.35) * (1 - surge(t, W.novo, 0.4)); e.conta = t; }
  return e;
}
function esquema(t, e) {
  let s = '';
  s += `<defs><filter id="borrao" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter></defs>`;
  s += `<path d="${fechada(TRONCO)}" fill="${COR.pele}" stroke="${COR.contorno}" stroke-width="5"/>`;
  s += `<path d="${fechada(CAVIDADE)}" fill="${COR.cavidade}" stroke="${COR.cavB}" stroke-width="3"/>`;
  // coluna e pelve
  for (let y = 110; y < 820; y += 58) s += `<rect x="452" y="${y}" width="96" height="46" rx="12" fill="${COR.osso}" stroke="${COR.ossoL}" stroke-width="3" opacity=".9"/>`;
  s += `<path d="M452 840 Q500 830 548 840 L560 960 Q500 1010 440 960 Z" fill="${COR.osso}" stroke="${COR.ossoL}" stroke-width="3" opacity=".9"/>`;
  for (const k of [-1, 1]) {
    const X = (x) => 500 + k * (x - 500);
    s += `<path d="M${X(440)} 850 Q${X(300)} 790 ${X(196)} 840 Q${X(170)} 930 ${X(230)} 1020 Q${X(300)} 1080 ${X(360)} 1180 L${X(410)} 1176 Q${X(420)} 1050 ${X(446)} 960 Z" fill="none" stroke="${COR.osso}" stroke-width="14" opacity=".75" stroke-linejoin="round"/>`;
  }
  // rins nativos (atróficos, cinza) e ureteres nativos
  const nat = (c, dir) => rim(c[0], c[1], 0.62, { cor: COR.nativo, corB: COR.nativoB, dir });
  s += `<path d="${curva([[NATIVO_D[0] + 20, NATIVO_D[1] + 50], [380, 600], [420, 900], [470, 1110]])}" fill="none" stroke="${COR.ureter}" stroke-width="5" opacity=".6"/>`;
  s += `<path d="${curva([[NATIVO_E[0] - 20, NATIVO_E[1] + 50], [620, 600], [580, 900], [530, 1110]])}" fill="none" stroke="${COR.ureter}" stroke-width="5" opacity=".6"/>`;
  s += nat(NATIVO_D, 1) + nat(NATIVO_E, -1);
  // vasos
  s += `<path d="M${NATIVO_D[0] + 30} ${NATIVO_D[1]} L468 ${NATIVO_D[1] + 6}" stroke="${COR.veia}" stroke-width="10"/><path d="M${NATIVO_D[0] + 30} ${NATIVO_D[1] - 14} L528 ${NATIVO_D[1] - 10}" stroke="${COR.arteria}" stroke-width="8"/>`;
  s += `<path d="M${NATIVO_E[0] - 30} ${NATIVO_E[1]} L528 ${NATIVO_E[1] - 4}" stroke="${COR.arteria}" stroke-width="8"/><path d="M${NATIVO_E[0] - 30} ${NATIVO_E[1] + 14} L468 ${NATIVO_E[1] + 18}" stroke="${COR.veia}" stroke-width="10"/>`;
  s += `<path d="${curva(CAVA)}" fill="none" stroke="${COR.veiaB}" stroke-width="34"/><path d="${curva(CAVA)}" fill="none" stroke="${COR.veia}" stroke-width="28"/>`;
  s += `<path d="${D(ILIACA_V.p)}" fill="none" stroke="${COR.veia}" stroke-width="20" stroke-linecap="round"/><path d="${curva(ILIACA_V2)}" fill="none" stroke="${COR.veia}" stroke-width="20" stroke-linecap="round"/>`;
  s += `<path d="${curva(AORTA)}" fill="none" stroke="${COR.arteriaB}" stroke-width="32"/><path d="${curva(AORTA)}" fill="none" stroke="${COR.arteria}" stroke-width="26"/>`;
  s += `<path d="${D(ILIACA_A.p)}" fill="none" stroke="${COR.arteria}" stroke-width="16" stroke-linecap="round"/><path d="${curva(ILIACA_A2)}" fill="none" stroke="${COR.arteria}" stroke-width="16" stroke-linecap="round"/>`;
  // bexiga
  const ench = e.urina > 0.8 ? 1 + 0.06 * surge(e.urina, 0.8, 0.2) : 1;
  s += `<ellipse cx="${BEXIGA[0]}" cy="${BEXIGA[1]}" rx="${100 * ench}" ry="${66 * ench}" fill="${COR.bexiga}" stroke="${COR.bexigaB}" stroke-width="5"/>`;
  // X sobre os rins nativos
  if (e.xNativos > 0) for (const c of [NATIVO_D, NATIVO_E]) s += `<g opacity="${e.xNativos}" transform="translate(${c[0]} ${c[1]}) scale(${back(e.xNativos)})"><path d="M-60 -70 L60 70 M60 -70 L-60 70" stroke="${ALERTA}" stroke-width="16" stroke-linecap="round"/></g>`;
  // o enxerto, as anastomoses, o ureter e as pinças
  if (e.enxerto > 0.01) {
    const na = e.ex === ENXERTO[0] && e.ey === ENXERTO[1];
    if (na && e.anast > 0) {
      const a = trecho(R_ART, 0, R_ART.L * e.anast), v = trecho(R_VEI, 0, R_VEI.L * e.anast);
      s += `<path d="${D(v)}" fill="none" stroke="${COR.veiaB}" stroke-width="16" stroke-linecap="round"/><path d="${D(v)}" fill="none" stroke="${COR.veia}" stroke-width="11" stroke-linecap="round"/>`;
      s += `<path d="${D(a)}" fill="none" stroke="${COR.arteriaB}" stroke-width="13" stroke-linecap="round"/><path d="${D(a)}" fill="none" stroke="${COR.arteria}" stroke-width="8" stroke-linecap="round"/>`;
      if (e.anast >= 1) for (const q of [R_ART.p[R_ART.p.length - 1], R_VEI.p[R_VEI.p.length - 1]]) s += `<circle cx="${q[0]}" cy="${q[1]}" r="9" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="3 3"/>`;
    }
    if (na && e.ureter > 0) s += `<path d="${D(trecho(R_URE, 0, R_URE.L * e.ureter))}" fill="none" stroke="#B8935E" stroke-width="10" stroke-linecap="round"/><path d="${D(trecho(R_URE, 0, R_URE.L * e.ureter))}" fill="none" stroke="${COR.ureter}" stroke-width="6" stroke-linecap="round"/>`;
    if (e.fluxo > 0.01) s += particulas(R_FLUXO, e.tt, 0, { n: 14, v: 260, op: e.fluxo, raio: 6, cor: '#FF8A94' });
    s += rim(e.ex, e.ey, 0.95, { cor: e.cor, corB: e.corB, dir: -1, rot: 14, id: 'enx', mancha: e.mancha, racha: e.racha, brilho: e.brilho, op: e.enxerto });
    if (e.urina >= 0 && e.urina < 1) { const q = ponto(R_URINA, e.urina * R_URINA.L); s += `<path d="M${q.x} ${q.y - 16} Q${q.x + 11} ${q.y} ${q.x} ${q.y + 9} Q${q.x - 11} ${q.y} ${q.x} ${q.y - 16} Z" fill="${COR.urina}" stroke="#C9A33A" stroke-width="2"/>`; }
    if (e.pincas) {
      s += `<g transform="translate(366 996) scale(1.7) translate(-366 -996)">${pinca(366, 996, 24, e.abre)}</g><g transform="translate(392 1026) scale(1.7) translate(-392 -1026)">${pinca(392, 1026, 24, e.abre)}</g>`;
    }
  }
  return s;
}

// ---------------------------------------------------------------- a câmera (zoom do esquema no visor)
const VISOR = { x: 40, y: 250, w: 1000, h: 750 };
const CAM = {
  aberto: [500, 650, 0.6], gancho: [690, 650, 0.6], ideia: [700, 650, 0.6], fossa: [330, 1010, 1.45], pinca: [318, 1005, 2.1],
  conta: [640, 650, 0.6], micro: [500, 650, 0.6],
};
const PLANOS = [
  [0, 'gancho'], [C.ideia[0] - 0.1, 'ideia'], [C.fossa[0] - 0.05, 'aberto'], [W.fossa - 0.1, 'fossa'], [W.issoF - 0.1, 'conta'],
  [C.hiperaguda[0] - 0.05, 'pinca'], [W.anticorpos - 0.2, 'pinca'], [C.prova[0] - 0.05, 'micro'], [C.tacrolimo[0] - 0.05, 'fossa'], [W.dosa - 0.1, 'aberto'],
  [C.sucesso[0] - 0.05, 'pinca'], [W.saiu - 0.1, 'gancho'], [C.resumo[0] - 0.1, 'aberto'],
];
function camera(t) {
  let a = CAM[PLANOS[0][1]], b = a, u = 0;
  for (let i = 0; i < PLANOS.length; i++) {
    if (t >= PLANOS[i][0]) { a = i ? CAM[PLANOS[i - 1][1]] : CAM[PLANOS[0][1]]; b = CAM[PLANOS[i][1]]; u = anda(t, PLANOS[i][0], 0.6); }
  }
  const z = Math.exp(lerp(Math.log(a[2]), Math.log(b[2]), u));
  return { cx: lerp(a[0], b[0], u), cy: lerp(a[1], b[1], u), z };
}
const NA_TELA = (cam) => ([x, y]) => [VISOR.x + VISOR.w / 2 + (x - cam.cx) * cam.z, VISOR.y + VISOR.h / 2 + (y - cam.cy) * cam.z];

// ---------------------------------------------------------------- a máquina de hemodiálise, o relógio, o calendário e a creatinina (na tela)
function maquina(t, R, ligada) {
  const { x, y, w, h } = R, k = w / 300;
  const rot = ligada > 0 ? t * 300 : 0;
  let s = `<g>`;
  // as linhas de sangue saindo pela esquerda (para o paciente)
  const fluxoOp = ligada;
  for (const [yy, cor] of [[y + h * 0.62, '#C42D3B'], [y + h * 0.7, '#9E1F2C']]) {
    s += `<path d="M${x + 10} ${yy} C${x - 60 * k} ${yy} ${x - 70 * k} ${yy + 140 * k} ${x - 140 * k} ${yy + 160 * k}" fill="none" stroke="${cor}" stroke-width="${10 * k}" stroke-linecap="round"/>`;
    s += `<path d="M${x + 10} ${yy} C${x - 60 * k} ${yy} ${x - 70 * k} ${yy + 140 * k} ${x - 140 * k} ${yy + 160 * k}" fill="none" stroke="#FF8A94" stroke-width="${4 * k}" stroke-dasharray="${8 * k} ${14 * k}" stroke-dashoffset="${-t * 120 * (cor === '#C42D3B' ? 1 : -1)}" opacity="${fluxoOp}"/>`;
  }
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${22 * k}" fill="#DCE3E6" stroke="#7E8C93" stroke-width="${4 * k}"/>`;
  s += `<rect x="${x + 20 * k}" y="${y + 20 * k}" width="${w - 40 * k}" height="${110 * k}" rx="${10 * k}" fill="${ligada > 0.5 ? '#08201A' : '#111'}" stroke="#4A5A60" stroke-width="${3 * k}"/>`;
  if (ligada > 0.5) {
    const resta = Math.max(0, 4 * 3600 - ((t * 1400) % (4 * 3600)));
    const hh = Math.floor(resta / 3600), mm = Math.floor((resta % 3600) / 60), ss = Math.floor(resta % 60);
    s += `<text x="${x + w / 2}" y="${y + 70 * k}" font-family="Bricolage Grotesque" font-weight="800" font-size="${46 * k}" fill="#7DFF9B" text-anchor="middle">${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}</text>
      <text x="${x + w / 2}" y="${y + 108 * k}" font-family="Onest" font-weight="800" font-size="${20 * k}" fill="#5FD9FF" text-anchor="middle">HEMODIÁLISE</text>`;
  }
  // bomba de sangue (rolete girando) e o dialisador
  const bx = x + 90 * k, by = y + 230 * k, br = 52 * k;
  s += `<circle cx="${bx}" cy="${by}" r="${br}" fill="#F4F6F7" stroke="#7E8C93" stroke-width="${4 * k}"/>
    <path d="M${bx - br * 0.8} ${by} A${br * 0.8} ${br * 0.8} 0 1 1 ${bx + br * 0.8} ${by}" fill="none" stroke="#C42D3B" stroke-width="${10 * k}"/>
    <g transform="translate(${bx} ${by}) rotate(${rot})"><rect x="${-br * 0.85}" y="${-6 * k}" width="${br * 1.7}" height="${12 * k}" rx="${6 * k}" fill="#5E6E76"/><circle cx="${br * 0.7}" cy="0" r="${10 * k}" fill="#8C9AA1"/><circle cx="${-br * 0.7}" cy="0" r="${10 * k}" fill="#8C9AA1"/></g>`;
  const dx = x + 210 * k, dy = y + 170 * k;
  s += `<rect x="${dx - 20 * k}" y="${dy}" width="${40 * k}" height="${190 * k}" rx="${16 * k}" fill="#F7FAFB" stroke="#7E8C93" stroke-width="${3 * k}"/>`;
  for (let i = 0; i < 6; i++) s += `<path d="M${dx - 12 * k + i * 5 * k} ${dy + 14 * k} V${dy + 176 * k}" stroke="#C42D3B" stroke-width="${2.5 * k}" opacity=".75"/>`;
  s += `<path d="M${bx + br} ${by} C${bx + br + 30 * k} ${by} ${dx - 40 * k} ${dy} ${dx} ${dy}" fill="none" stroke="#C42D3B" stroke-width="${8 * k}"/>`;
  s += `<rect x="${x + 30 * k}" y="${y + h - 60 * k}" width="${w - 60 * k}" height="${24 * k}" rx="${12 * k}" fill="#B9C5CA"/>`;
  return s + '</g>';
}
function relogio(cx, cy, r, horas, cor = '#fff') {
  const a = horas / 12 * 2 * Math.PI - Math.PI / 2;
  let s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#0B1E26" stroke="${cor}" stroke-width="7"/>`;
  for (let i = 0; i < 12; i++) { const b = i / 12 * 2 * Math.PI; s += `<path d="M${cx + Math.cos(b) * r * 0.78} ${cy + Math.sin(b) * r * 0.78} L${cx + Math.cos(b) * r * 0.9} ${cy + Math.sin(b) * r * 0.9}" stroke="${cor}" stroke-width="4"/>`; }
  s += `<path d="M${cx} ${cy} L${cx + Math.cos(a) * r * 0.72} ${cy + Math.sin(a) * r * 0.72}" stroke="${cor}" stroke-width="8" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="8" fill="${cor}"/>`;
  return s;
}
const DIAS = ['SEG', 'QUA', 'SEX'];
function calendario(cx, cy, w, h, idx, voa, cor = ALERTA) {
  let s = '';
  // folhas que voam
  for (let k = 0; k < 10; k++) {
    const u = clamp(voa * 4 - k * 0.3);
    if (u <= 0 || u >= 1) continue;
    const ang = -40 + 80 * hash(k + 5);
    s += `<g opacity="${1 - u}" transform="translate(${cx + Math.cos(ang * Math.PI / 180) * 420 * u} ${cy - 260 * u + 300 * u * u}) rotate(${u * 300 * (hash(k) - 0.5)})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="14" fill="#fff"/><text x="0" y="12" font-family="Bricolage Grotesque" font-weight="800" font-size="${h * 0.4}" fill="#0C1A21" text-anchor="middle">${DIAS[(k + idx) % 3]}</text></g>`;
  }
  s += `<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="16" fill="#fff" stroke="#7E8C93" stroke-width="3"/>
    <rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h * 0.28}" rx="16" fill="${cor}"/>
    <text x="${cx}" y="${cy + h * 0.3}" font-family="Bricolage Grotesque" font-weight="800" font-size="${h * 0.42}" fill="#0C1A21" text-anchor="middle">${DIAS[idx % 3]}</text>`;
  return s;
}
function creatinina(t, x, y, valor, ok, op) {
  if (op <= 0.01) return '';
  const cor = ok ? LIMA : ALERTA;
  const pisca = !ok && Math.floor(t * 4) % 2 === 0;
  return `<g opacity="${op}"><rect x="${x}" y="${y}" width="250" height="112" rx="18" fill="#051014" stroke="${cor}" stroke-width="4"/>
    <text x="${x + 18}" y="${y + 34}" font-family="Onest" font-weight="800" font-size="20" fill="#9FB4BA">CREATININA</text>
    <text x="${x + 18}" y="${y + 92}" font-family="Bricolage Grotesque" font-weight="800" font-size="56" fill="${pisca ? '#fff' : cor}">${valor.toFixed(1).replace('.', ',')}</text>
    <text x="${x + 232}" y="${y + 92}" font-family="Onest" font-weight="800" font-size="20" fill="#9FB4BA" text-anchor="end">mg/dL</text></g>`;
}
// valor e estado da creatinina em cada instante
function creat(t) {
  if (t < C.ideia[0]) return { v: lerp(6.8, 8.4, clamp(t / 8)), ok: false, op: surge(t, W.pararem, 0.3) };
  if (em(t, 'hla')) return { v: lerp(1.1, 3.6, anda(t, W.creatinina, 1.2)), ok: t < W.creatinina, op: surge(t, W.semanas, 0.3) * (1 - surge(t, W.escolhe, 0.3)) };
  if (em(t, 'sucesso')) return { v: t < W.saiu ? 8.1 : lerp(8.1, 1.0, anda(t, W.saiu, 0.9)), ok: t >= W.saiu + 0.4, op: surge(t, W.mesaS - 0.2, 0.3) };
  return { v: 1, ok: true, op: 0 };
}

// ---------------------------------------------------------------- marcas HTML (pílulas, etiquetas, selos, fotos)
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
function foto(t, id, R, t0, t1, { rotulo = '', recorte = null } = {}) {
  const f = FOTOS[id];
  if (!f || t < t0 || t > t1 + 0.3) return '';
  const e = pop(t, t0, 0.4) * (1 - surge(t, t1, 0.25));
  const [a, b, c, d] = recorte || f.recorte || [0, 0, 1, 1], sw = R.w / (c - a), sh = R.h / (d - b);
  return `<div class="foto" style="left:${R.x}px;top:${R.y}px;width:${R.w}px;height:${R.h}px;transform:scale(${e})">
    <div style="position:absolute;left:${-a * sw}px;top:${-b * sh}px;width:${sw}px;height:${sh}px;background:url(${f.src}) 0 0/100% 100% no-repeat"></div>
    ${rotulo ? `<div class="rotulo">${rotulo}</div>` : ''}<div class="credito">${f.cred}</div></div>`;
}
// anel em HTML (fica por cima das fotos reais, que também são HTML)
const anelHTML = (x, y, r, cor, op) => (op <= 0.01 ? '' : `<div style="position:absolute;left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px;border-radius:50%;border:7px solid ${cor};box-sizing:border-box;opacity:${op};filter:drop-shadow(0 0 8px ${cor})"></div>`);
// inserção circular (o microscópico)
function insercao(cx, cy, r, op, conteudo, { borda = LIMA, rotulo = '' } = {}) {
  if (op <= 0.01) return '';
  const id = `ci${Math.round(cx)}${Math.round(cy)}${Math.round(r)}`;
  return `<g opacity="${clamp(op)}" transform="translate(${cx} ${cy}) scale(${(0.6 + 0.4 * back(clamp(op))).toFixed(3)}) translate(${-cx} ${-cy})">
    <defs><clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs>
    <circle cx="${cx}" cy="${cy}" r="${r + 7}" fill="#0A1A20" stroke="${borda}" stroke-width="6"/>
    <g clip-path="url(#${id})">${conteudo}</g>
    ${rotulo ? `<text x="${cx}" y="${cy + r + 44}" font-family="Bricolage Grotesque" font-weight="800" font-size="28" fill="#fff" text-anchor="middle">${rotulo}</text>` : ''}</g>`;
}
// anticorpo em Y
const anticorpo = (x, y, ang, tam = 1, cor = COR.anticorpo) => `<g transform="translate(${x} ${y}) rotate(${ang}) scale(${tam})"><path d="M0 0 V-26 M0 -26 L-16 -46 M0 -26 L16 -46" fill="none" stroke="${cor}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>`;
// bandeirinha de HLA (forma: 0 triângulo do doador, 1 quadrado do receptor; u mistura)
function bandeira(x, y, u, cor) {
  const p = [[0, -34], [26, -24], [0, -14]];
  const q = [[0, -38], [24, -38], [24, -14], [0, -14]];
  const pts = u < 0.5 ? p.map(([a, b], i) => [lerp(a, q[i][0], u * 2), lerp(b, q[i][1], u * 2)]) : q.map(([a, b], i) => [lerp((p[i] || p[2])[0], a, (u - 0.5) * 2 + 0.5 * (1 - (u - 0.5) * 2) * 0), lerp((p[i] || p[2])[1], b, 1)]);
  return `<path d="M${x} ${y} V${y - 40}" stroke="#E6EEF0" stroke-width="4"/><path d="M${pts.map(([a, b]) => `${x + a} ${y + b}`).join(' L')} Z" fill="${cor}" stroke="#0C1A21" stroke-width="2"/>`;
}
const linfocito = (x, y, r, op = 1, cor = COR.linfocito) => `<g opacity="${op}"><circle cx="${x}" cy="${y}" r="${r}" fill="${cor}" stroke="#2F6BC2" stroke-width="4"/><circle cx="${x - r * 0.15}" cy="${y + r * 0.1}" r="${r * 0.55}" fill="#3B6FB8"/><text x="${x + r * 0.45}" y="${y - r * 0.35}" font-family="Bricolage Grotesque" font-weight="800" font-size="${r * 0.6}" fill="#0C1A21" text-anchor="middle">T</text></g>`;

// ---------------------------------------------------------------- cenas (HTML fixo)
$('cenas').innerHTML = `<div class="titulo" id="g-tit" style="top:84px"><span>Transplante</span><span><b>renal</b></span></div>
  <div class="visor" id="v1" style="background:#0B1E26"></div>
  <svg id="palco-svg" width="1080" height="1920" style="position:absolute;left:0;top:0;overflow:visible"></svg><div id="cam"></div>
  <div class="cena" id="c-fim"><div class="botao lima" id="b-salva"><span>${IC.salvar}</span>Salva pro plantão</div><div class="botao" id="b-segue"><span>${IC.seguir}</span>Segue @omedbot</div>
  <div id="marca">@omedbot</div></div>`;
$('hud').innerHTML = PECAS.map(([, nome], i) => `<div><span><em>${i + 1}</em> <s>${nome}</s></span><b><i></i></b></div>`).join('');

// ---------------------------------------------------------------- legenda (etapas em lima; falhas em vermelho)
const iFala = (c) => T.falas.indexOf(F(c));
const blocos = [];
T.falas.forEach((f, i) => {
  const ws = T.palavras.filter((p) => p.fala === i);
  let k = 0;
  while (k < ws.length) {
    let n = Math.min(3, ws.length - k);
    if (ws.length - k - n === 1) n += 1;
    while (n > 1 && ws.slice(k, k + n).reduce((a, w) => a + w.texto.length + 1, 0) > 27) n -= 1;
    if (ws.length - k - n === 1 && ws.slice(k, k + n + 1).reduce((a, w) => a + w.texto.length + 1, 0) <= 27) n += 1;
    // pares que ficam juntos: "isquemia fria", "fossa ilíaca", "prova cruzada", "rejeição hiperaguda"
    const par = ws.findIndex((w, j) => j >= k && j < k + n && ['isquemia', 'fossa', 'prova', 'rejeicao'].includes(norm(w.texto)) && j === k + n - 1 && ws[j + 1]);
    if (par >= 0) n += 1;
    blocos.push({ fala: f, ws: ws.slice(k, k + n) });
    k += n;
  }
});
const destaqueDe = (w) => {
  const n = norm(w.texto), f = w.fala;
  const nome = T.falas[f].cena;
  const lima = { isquemia: ['isquemia', 'fria'], fossa: ['fossa', 'iliaca'], prova: ['prova', 'cruzada'], hla: ['hla'], imuno: ['imunossupressores'], tacrolimo: ['nivel'],
    resumo: ['isquemia', 'fria', 'fossa', 'iliaca', 'prova', 'cruzada', 'hla', 'imunossupressao', 'nivel', 'serico'] };
  const alerta = { isquemia: ['morrer'], hiperaguda: ['roxo', 'rejeicao', 'hiperaguda'], hla: ['creatinina'], tacrolimo: ['nefrotoxico'] };
  // "isquemia" só no nome ("Essa é a isquemia fria"), não no "o rim começa a morrer"
  if ((lima[nome] || []).includes(n)) return 'lima';
  if ((alerta[nome] || []).includes(n)) return 'alerta';
  return '';
};
const legendaY = (c) => (c === 'fim' ? 300 : 1150);

// ---------------------------------------------------------------- Medbot
const LE = 225, LD = 855, YB = 1450, SB = 380;
const ALVOS = [];
T.falas.forEach((f, i) => { if (f.cena !== 'fim' && f.cena !== 'resumo') ALVOS.push([f.ini, i % 2 ? LE : LD, YB, SB]); });
ALVOS.push([C.resumo[0], 540, 1460, 400]);
// a comemoração no sucesso: pula para o centro
ALVOS.push([W.saiu - 0.1, 540, 1440, 420]);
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
// a cara: preocupada nas falhas, feliz nas soluções (muda no "Mas" e no "Então")
const CARAS = [[0, 'preocupado'], [C.ideia[0], 'feliz'], [C.isquemia[0], 'preocupado'], [W.lava - 0.2, 'feliz'], [C.fossa[0], 'desconfiado'], [W.novo - 0.3, 'feliz'],
  [C.hiperaguda[0], 'normal'], [W.roxo, 'preocupado'], [C.prova[0], 'feliz'], [C.hla[0], 'preocupado'], [W.escolhe - 0.2, 'feliz'], [C.imuno[0], 'desconfiado'],
  [W.freia - 0.3, 'feliz'], [C.tacrolimo[0], 'desconfiado'], [W.dosa - 0.3, 'feliz'], [C.sucesso[0], 'feliz'], [C.resumo[0], 'feliz']];
const OLHOS = { normal: [1, 1, 0], feliz: [0, 0, 1], surpreso: [1.28, 0.5, 0], desconfiado: [1.05, 0.42, 0], preocupado: [0.92, 0.8, 0] };
function caraEm(t) {
  let ant = 'normal', atual = 'normal', t0 = 0;
  for (const [tt, c] of CARAS) { if (tt - 0.08 <= t) { ant = atual; atual = c; t0 = tt - 0.08; } }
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
  const g = c.getContext('2d'); const im = g.createImageData(540, 960);
  let r = 12345 + s * 999;
  for (let i = 0; i < im.data.length; i += 4) { r = (r * 1103515245 + 12345) & 0x7fffffff; const v = r % 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
});
function desenhaFundo(t) {
  const g = fundo;
  const grad = g.createRadialGradient(540, 820, 60, 540, 900, 1250);
  grad.addColorStop(0, '#15323C'); grad.addColorStop(0.55, '#0E222A'); grad.addColorStop(1, '#081217');
  g.fillStyle = grad; g.fillRect(0, 0, 1080, 1920);
  const off = (t * 22) % 54;
  g.lineWidth = 1; g.strokeStyle = 'rgba(193,255,114,0.04)';
  for (let x = -54 + off; x < 1080; x += 54) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1920); g.stroke(); }
  for (let y = -54 + off; y < 1920; y += 54) { g.beginPath(); g.moveTo(0, y); g.lineTo(1080, y); g.stroke(); }
  g.save(); g.globalAlpha = 0.07; g.globalCompositeOperation = 'overlay';
  g.drawImage(ruidos[Math.floor(t * FPS) % 3], 0, 0, 1080, 1920); g.restore();
  const v = g.createRadialGradient(540, 960, 500, 540, 960, 1250);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)');
  g.fillStyle = v; g.fillRect(0, 0, 1080, 1920);
}

// ---------------------------------------------------------------- deixas de som
const CUES = [];
const som = (t, s, v = 1) => CUES.push({ t: Math.max(0, +t.toFixed(3)), som: s, vol: v });
// gancho: a máquina e o calendário; o impacto no "pelo resto da vida"
som(0.0, 'scanner', 0.4); som(W.hemodialise, 'zoom', 0.35); som(W.quatroG, 'clique', 0.4); [0, 0.3, 0.55, 0.75].forEach((d) => som(W.tresG + d, 'clique', 0.3)); som(W.resto, 'whoosh', 0.5); som(W.vida, 'tum', 0.8);
som(C.ideia[0] - 0.1, 'whoosh', 0.5); som(W.rimI, 'pop', 0.45); som(W.coloca, 'ding', 0.35);
som(W.morrer, 'alarme', 0.3); som(W.resfria, 'whoosh', 0.4); som(W.graus, 'pop', 0.45); som(W.atravessar, 'whoosh', 0.35); som(W.horasI, 'alarme', 0.25);
som(C.fossa[0] - 0.05, 'whoosh', 0.45); som(W.cirurgia, 'tum', 0.55); som(W.novo, 'zoom', 0.4); som(W.vasos, 'clique', 0.4); som(W.ureter, 'clique', 0.4);
[0, 0.22, 0.44].forEach((d) => som(W.tresF + d, 'pop', 0.5));
som(C.hiperaguda[0] - 0.05, 'whoosh', 0.45); som(W.pincas, 'clique', 0.6); som(W.pincas + 0.12, 'clique', 0.5); som(W.roxo, 'tum', 0.85); som(W.roxo + 0.05, 'alarme', 0.45); som(W.anticorpos, 'zoom', 0.4); som(W.rejeicao, 'alarme', 0.4);
som(W.antes, 'whoosh', 0.55); som(W.sanguineo, 'ding', 0.4); som(W.soro, 'clique', 0.4); som(W.linfocitosP, 'pop', 0.4); som(W.gestacoes, 'clique', 0.35); som(W.transfusoes, 'clique', 0.35);
som(W.semanas - 0.05, 'whoosh', 0.5); som(W.creatinina, 'alarme', 0.35); som(W.hla1, 'zoom', 0.35); som(W.estranho, 'tum', 0.55); som(W.gemeo, 'pop', 0.4); som(W.mil, 'ding', 0.4);
som(W.ninguem, 'whoosh', 0.35); som(W.freia, 'zoom', 0.4);
som(W.tacrolimo, 'pop', 0.4); som(W.nefrotoxico, 'alarme', 0.3); som(W.dosa, 'clique', 0.4); som(W.ajusta, 'clique', 0.4); [0, 0.2, 0.4, 0.6].forEach((d) => som(W.vive + d, 'pop', 0.3));
som(C.sucesso[0] - 1.3, 'riser', 0.65); som(W.pincasS, 'clique', 0.6); som(W.pincasS + 0.12, 'clique', 0.5); som(W.rosado, 'ding', 0.5); som(W.urina + 0.6, 'ding', 0.55);
som(W.saiu - 0.1, 'whoosh', 0.55); som(W.saiu, 'tum', 0.6); som(W.maquinaS, 'pop', 0.5);
som(C.resumo[0] - 0.1, 'whoosh', 0.5); W.rs.forEach((x) => som(x, 'clique', 0.4)); som(W.falha, 'ding', 0.45);
T_CARTA.forEach((x) => { som(x, 'pop', 0.55); som(x + CARTAO - 0.06, 'whoosh', 0.4); som(x + CARTAO + 0.32, 'ding', 0.45); });
for (const s of SALTOS) if (s > 0.5) som(s + 0.02, 'boing', 0.3);
som(C.fim[0] - 1.1, 'riser', 0.4); som(PAL('fim', 'salva'), 'ding', 0.6); som(PAL('fim', 'segue'), 'pop', 0.6);
CUES.sort((a, b) => a.t - b.t);
window.CUES = CUES;

// ---------------------------------------------------------------- um quadro
function seek(t) {
  desenhaFundo(t);
  let alvo = null, laser = false, tremor = 0, flash = 0, corFlash = '255,255,255';
  const quer = (a) => { laser = true; alvo = a; };
  let s = '', h = '', sobre = '';
  const cam = camera(t);
  const P = NA_TELA(cam);
  const est = estado(t); est.tt = t;
  const fim = t >= C.fim[0] - 0.1;

  // ---- título do gancho
  {
    const fora = surge(t, C.ideia[0] - 0.15, 0.25);
    [...$('g-tit').children].forEach((sp, i) => { const p = pop(t, 0.05 + i * 0.25, 0.3) * (1 - fora); sp.style.transform = `scale(${p})`; sp.style.opacity = clamp(p * 3); });
    $('g-tit').style.visibility = fora < 1 ? 'visible' : 'hidden';
  }

  // ---- o visor com o esquema
  const visorOp = 1 - surge(t, C.fim[0] - 0.15, 0.3);
  const v1 = $('v1');
  v1.style.visibility = visorOp > 0.01 ? 'visible' : 'hidden';
  v1.style.left = VISOR.x + 'px'; v1.style.top = VISOR.y + 'px'; v1.style.width = VISOR.w + 'px'; v1.style.height = VISOR.h + 'px';
  const entra = pop(t, 0, 0.45);
  v1.style.transform = `scale(${entra * (0.9 + 0.1 * visorOp)})`; v1.style.opacity = visorOp;
  if (visorOp > 0.01) s += `<g transform="translate(${VISOR.x + VISOR.w / 2} ${VISOR.y + VISOR.h / 2}) scale(${cam.z.toFixed(4)}) translate(${-cam.cx.toFixed(2)} ${-cam.cy.toFixed(2)})">${esquema(t, est)}</g>`;

  // ---- marcações de cada fala
  const r = marcas(t, est, cam, P, quer);
  s += r.s; sobre += r.sobre || ''; h += r.h; flash = Math.max(flash, r.flash || 0); tremor = Math.max(tremor, r.tremor || 0);

  $('palco-svg').innerHTML = `<defs><clipPath id="cl0"><rect x="${VISOR.x}" y="${VISOR.y}" width="${VISOR.w}" height="${VISOR.h}" rx="40"/></clipPath></defs>
    <g clip-path="url(#cl0)" opacity="${visorOp}" transform="translate(540 625) scale(${entra * (0.9 + 0.1 * visorOp)}) translate(-540 -625)">${s}</g>${sobre}`;
  // a etiqueta ESQUEMA fica sempre por cima do desenho enquanto o esquema está na tela
  if (visorOp > 0.01 && !r.fotoGrande) h = `<div class="etq-esquema" style="left:${VISOR.x + 22}px;top:${VISOR.y + 18}px;opacity:${visorOp * clamp(entra)}">ESQUEMA</div>` + h;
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

  // ---- cartão da etapa, que voa para a barra
  {
    const p = $('passo');
    let mostra = false, veu = 0;
    PECAS.forEach(([c, nome, sub], i) => {
      const t0 = T_CARTA[i];
      if (t < t0 - 0.02 || t > t0 + 1.12) return;
      mostra = true;
      p.querySelector('i').textContent = i + 1; p.querySelector('b').textContent = nome; p.querySelector('small').textContent = sub;
      const ent = pop(t, t0, 0.4), voa = vaivem((t - (t0 + 0.72)) / 0.38);
      const larg = (960 - 5 * 10) / 6, hx = 60 + i * (larg + 10) + larg / 2, hy = 190;
      const x = lerp(540, hx, voa), y = lerp(640, hy, voa), sc = lerp(nome.length > 11 ? 0.74 : 0.95, 0.14, voa) * ent;
      p.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${sc}) rotate(${(1 - clamp(ent)) * 10}deg)`;
      p.style.opacity = 1 - clamp((voa - 0.75) / 0.25);
      p.style.filter = `blur(${Math.sin(Math.PI * voa) * 6}px)`;
      veu = clamp(ent) * (1 - voa);
    });
    p.style.visibility = mostra ? 'visible' : 'hidden';
    $('scrim').style.opacity = veu * 0.9;
  }

  // ---- barra das etapas (vai se preenchendo até o resumo)
  {
    const hud = $('hud');
    const e = surge(t, C.ideia[0] - 0.2, 0.4) * (1 - surge(t, C.fim[0] - 0.1, 0.3));
    hud.style.transform = `translateY(${(1 - e) * -30}px)`; hud.style.opacity = e;
    hud.style.visibility = e > 0.01 ? 'visible' : 'hidden';
    [...hud.children].forEach((div, i) => {
      const chega = T_CARTA[i] + 1.08, prox = (T_CARTA[i + 1] || C.resumo[0]);
      const tem = t >= chega - 0.05;
      div.querySelector('s').textContent = tem ? PECAS[i][1] : '?';
      div.querySelector('i').style.width = (t < chega ? 0 : clamp((t - chega) / Math.max(0.5, prox - chega)) * 100) + '%';
      const acende = t >= C.resumo[0] && t >= W.rs[i] - 0.05;
      div.className = acende ? 'ativo brilha' : tem ? 'feito' : '';
      const pulo = acende ? 1 + 0.25 * Math.exp(-(t - W.rs[i]) * 5) * Math.sin(clamp((t - W.rs[i]) * 9, 0, Math.PI)) : 1;
      div.style.transform = `scale(${(t >= chega - 0.05 && t < chega + 0.4 ? 1 + 0.2 * Math.sin(Math.PI * clamp((t - chega + 0.05) / 0.45)) : 1) * pulo})`;
    });
  }

  // ---- legenda
  {
    let atual = null;
    for (let i = 0; i < blocos.length; i++) {
      const b = blocos[i], prox = blocos[i + 1];
      const ini = b.ws[0].ini - 0.04;
      const fimB = prox && prox.ws[0].ini - 0.04 < b.fala.fim + 0.35 ? prox.ws[0].ini - 0.04 : b.fala.fim + 0.35;
      if (t >= ini && t < fimB) { atual = b; break; }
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
  if (cara === 'feliz') { const dt = t - (CARAS.filter(([tt]) => tt - 0.08 <= t).pop() || [0])[0]; roll += 0.13 * Math.sin(2 * Math.PI * dt / 0.5) * Math.exp(-dt * 0.8); }
  for (const tt of [W.vida, W.cirurgia, W.roxo, W.estranho, W.nefrotoxico]) { if (t >= tt && t < tt + 0.5) { const u = (t - tt) / 0.5; y -= 70 * Math.sin(Math.PI * u); } }
  // comemoração: pulinhos no "saiu da máquina"
  if (t >= W.saiu + 0.4 && t < C.resumo[0]) { const u = ((t - W.saiu - 0.4) / 0.42) % 1; y -= 90 * Math.sin(Math.PI * u); roll += 0.15 * Math.sin(t * 9); }
  let olhar = [Math.sin(t * 0.9) * 4, Math.sin(t * 0.7) * 3];
  if (alvo) { const dx = alvo[0] - x, dy = y - alvo[1]; olhar = [clamp(dx / 9, -30, 30), clamp(dy / 16, -12, 24)]; yaw += clamp(dx / 2600, -0.3, 0.3); }
  const tA = Math.max(0, t - 0.08), tB = Math.min(T.duracao, t + 0.08);
  const vxy = [(trajeto(tB).x - trajeto(tA).x) / 0.16, (trajeto(tB).y - trajeto(tA).y) / 0.16];
  const pend = [clamp(vxy[1] * 0.0005, -0.7, 0.7) + 0.06 * Math.sin(2 * Math.PI * t / 1.5), clamp(-vxy[0] * 0.0006, -0.8, 0.8) + 0.05 * Math.sin(2 * Math.PI * t / 1.7) - roll * 1.2];
  if (bot) { bot.pose({ x, y, tamanho: tr.tam, yaw, roll, estica, olhar, olho: [lw, lh, arco], pisca: pisca(t, cara), boca, pendulo: pend }); palco.render(); }

  // ---- laser
  {
    const l = $('laser');
    const naCarta = T_CARTA.some((t0) => t >= t0 - 0.05 && t < t0 + CARTAO + 0.25);
    const festa = t >= W.saiu && t < C.resumo[0];
    if (!laser || !alvo || !bot || tr.movendo || naCarta || SEM_LASER || fim || festa) l.innerHTML = '';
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

  // ---- tremor e flash
  for (const tt of [W.cirurgia, W.estranho, W.nefrotoxico]) { const dd = t - tt; if (dd >= 0 && dd < 0.3) { tremor = Math.max(tremor, 9 * (1 - dd / 0.3)); flash = Math.max(flash, 0.16 * (1 - dd / 0.3)); corFlash = '255,77,87'; } }
  { const dd = t - W.vida; if (dd >= 0 && dd < 0.5) { tremor = Math.max(tremor, 16 * (1 - dd / 0.5)); flash = Math.max(flash, 0.35 * (1 - dd / 0.5)); corFlash = '255,77,87'; } }
  { const dd = t - W.roxo; if (dd >= 0 && dd < 0.6) { tremor = Math.max(tremor, 18 * (1 - dd / 0.6)); flash = Math.max(flash, 0.5 * (1 - dd / 0.6)); corFlash = '255,77,87'; } }
  { const dd = t - W.antes; if (dd >= 0 && dd < 0.3) { flash = Math.max(flash, 0.3 * (1 - dd / 0.3)); corFlash = '255,255,255'; } }
  { const dd = t - W.semanas; if (dd >= 0 && dd < 0.3) { flash = Math.max(flash, 0.25 * (1 - dd / 0.3)); corFlash = '255,255,255'; } }
  { const dd = t - W.saiu; if (dd >= 0 && dd < 0.5) { flash = Math.max(flash, 0.35 * (1 - dd / 0.5)); corFlash = '193,255,114'; tremor = Math.max(tremor, 8 * (1 - dd / 0.5)); } }
  for (let k = 0; k < 4; k++) { const dd = t - (W.tresG + k * 0.25); if (dd >= 0 && dd < 0.2) tremor = Math.max(tremor, 4 * (1 - dd / 0.2)); }
  $('mundo').style.transform = tremor > 0.3 ? `translate(${Math.sin(t * 91) * tremor}px, ${Math.cos(t * 77) * tremor * 0.7}px) rotate(${Math.sin(t * 53) * tremor * 0.04}deg)` : 'none';
  $('flash').style.background = `rgba(${corFlash},${flash})`;
  return Promise.resolve();
}

// ---------------------------------------------------------------- as marcações de cada fala
function marcas(t, est, cam, P, quer0) {
  const quer = (a) => quer0([clamp(a[0], 70, 1010), clamp(a[1], 270, 985)]);
  let s = '', h = '', sobre = '';
  const out = {};
  const MAQ_G = { x: 690, y: 300, w: 300, h: 520 }, MAQ_P = { x: 838, y: 280, w: 170, h: 295 };
  const cr = creat(t);
  // véu escuro sob as comparações e as inserções, para o desenho de cima ficar legível
  const veu = Math.max(em(t, 'isquemia') ? surge(t, W.issoI, 0.4) : 0, em(t, 'hla') ? surge(t, W.linfocitosH - 0.1, 0.4) : 0, em(t, 'imuno') ? 1 - surge(t, C.imuno[1] - 0.3, 0.3) : 0,
    em(t, 'tacrolimo') ? surge(t, W.dosa - 0.1, 0.4) : 0);
  if (veu > 0.01) s += `<rect x="${VISOR.x}" y="${VISOR.y}" width="${VISOR.w}" height="${VISOR.h}" fill="#0B1E26" opacity="${0.62 * veu}"/>`;
  // a máquina de hemodiálise: grande no gancho; pequena na hiperaguda, no HLA e no começo do sucesso, quando desliga e sai de cena
  {
    let R = null, op = 0, lig = 1;
    if (t < C.ideia[0] + 0.4) { const u = anda(t, C.ideia[0] - 0.1, 0.5); R = { x: lerp(MAQ_G.x, 1200, u), y: MAQ_G.y, w: MAQ_G.w, h: MAQ_G.h }; op = pop(t, 0, 0.35); }
    else if (em(t, 'hiperaguda')) { R = MAQ_P; op = surge(t, C.hiperaguda[0], 0.3); }
    else if (em(t, 'sucesso')) { const u = anda(t, W.maquinaS, 0.7); R = { x: lerp(MAQ_P.x, 1200, u), y: MAQ_P.y, w: MAQ_P.w, h: MAQ_P.h }; op = surge(t, C.sucesso[0], 0.3); lig = t < W.saiu ? 1 : 0; }
    if (R && op > 0.01) s += `<g opacity="${clamp(op)}">${maquina(t, R, lig)}</g>`;
  }
  s += creatinina(t, 72, 322, cr.v, cr.ok, cr.op);

  // gancho: relógio até 4 h, calendário em fast-forward, rins nativos cinza
  if (t < C.ideia[0] + 0.3) {
    const fora = 1 - surge(t, C.ideia[0] - 0.1, 0.3);
    const hr = clamp((t - W.quatroG + 0.3) / 0.6) * 4;
    if (t >= W.quatroG - 0.4) s += `<g opacity="${surge(t, W.quatroG - 0.4, 0.3) * fora}">${relogio(400, 860, 74, hr)}<text x="400" y="982" font-family="Bricolage Grotesque" font-weight="800" font-size="40" fill="#fff" text-anchor="middle">${hr >= 3.9 ? '4 h' : ''}</text></g>`;
    if (t >= W.tresG - 0.2) {
      const vel = 2 + 10 * clamp((t - W.tresG) / 2.2);
      const idx = Math.floor(Math.max(0, t - W.tresG) * vel);
      s += `<g opacity="${surge(t, W.tresG - 0.2, 0.3) * fora}">${calendario(600, 860, 150, 120, idx, clamp((t - W.resto) / 1.0))}</g>`;
      s += `<g opacity="${surge(t, W.tresG, 0.3) * fora}">${icone(IC.ffwd, 600, 760, 52, LIMA)}</g>`;
    }
    const nd = P(NATIVO_D);
    h += ptag(t, W.pararem, 'DOENÇA RENAL TERMINAL', 330, 470, { cls: 'alerta', tam: 26, ate: C.ideia[0] - 0.2 });
    h += chip(t, W.resto, 'pelo resto da vida', 540, 600, { cls: 'alerta', tam: 38, ate: C.ideia[0] - 0.2, rot: -3 });
    quer(t >= W.resto ? [540, 600] : t >= W.tresG ? [600, 860] : t >= W.quatroG ? [400, 860] : t >= W.hemodialise ? [MAQ_G.x + 150, MAQ_G.y + 70] : nd);
  }
  // ideia e isquemia: o doador, o rim viajando, escurecendo; a caixa térmica a 4 °C; os dois cronômetros
  if (em(t, 'ideia') || em(t, 'isquemia')) {
    const doador = [880, 560];
    const opD = em(t, 'ideia') ? surge(t, W.tira - 0.2, 0.35) : 1 - surge(t, C.isquemia[0], 0.4);
    if (opD > 0.01) s += `<g opacity="${opD * 0.9}" transform="translate(${doador[0]} ${doador[1]})"><circle cx="0" cy="-200" r="56" fill="#3D5A66"/><path d="M-90 -120 Q0 -150 90 -120 L110 220 L-110 220 Z" fill="#3D5A66"/><text x="0" y="270" font-family="Bricolage Grotesque" font-weight="800" font-size="30" fill="#9FB4BA" text-anchor="middle">DOADOR</text></g>`;
    // o rim em trânsito
    const uRim = em(t, 'ideia') ? anda(t, W.rimI - 0.1, W.coloca + 0.3 - W.rimI) : 1;
    const caminho = [[doador[0], doador[1] - 40], [760, 420], [600, 520]];
    const pos = uRim < 0.5 ? [lerp(caminho[0][0], caminho[1][0], uRim * 2), lerp(caminho[0][1], caminho[1][1], uRim * 2)] : [lerp(caminho[1][0], caminho[2][0], uRim * 2 - 1), lerp(caminho[1][1], caminho[2][1], uRim * 2 - 1)];
    if (t >= W.rimI - 0.1) {
      if (em(t, 'ideia')) s += `<path d="${curva(caminho)}" fill="none" stroke="${LIMA}" stroke-width="7" stroke-dasharray="16 12" opacity="${surge(t, W.rimI, 0.3)}" pathLength="1"/>`;
      let escuro = 0, frio = 0;
      if (em(t, 'isquemia')) { escuro = clamp((t - W.fora) / (W.morrer + 0.6 - W.fora)) * 0.75 * (1 - 0.0 * frio); frio = surge(t, W.resfria, 0.6); }
      const esc = em(t, 'isquemia') ? lerp(1.3, 1.1, surge(t, W.resfria, 0.6)) : 0.9;
      const posI = em(t, 'isquemia') ? [lerp(600, 520, surge(t, W.resfria, 0.6)), lerp(520, 600, surge(t, W.resfria, 0.6))] : pos;
      if (em(t, 'isquemia') && t >= W.resfria - 0.1) {
        // a caixa térmica com gelo
        const cx = 520, cy = 640, op = surge(t, W.resfria - 0.1, 0.4) * (1 - surge(t, W.issoI, 0.3));
        s += `<g opacity="${op}"><rect x="${cx - 190}" y="${cy - 150}" width="380" height="280" rx="26" fill="#E9F2F5" stroke="#7FB5C8" stroke-width="6"/>
          <rect x="${cx - 172}" y="${cy - 132}" width="344" height="244" rx="18" fill="#BFE6F4"/>`;
        for (let k = 0; k < 12; k++) s += `<rect x="${cx - 160 + (k % 6) * 56}" y="${cy + 40 + Math.floor(k / 6) * 34}" width="40" height="28" rx="6" fill="#F4FCFF" stroke="#9FD3E6" stroke-width="2" transform="rotate(${(hash(k) - 0.5) * 30} ${cx - 140 + (k % 6) * 56} ${cy + 54 + Math.floor(k / 6) * 34})"/>`;
        s += `</g>`;
      }
      const opR = em(t, 'isquemia') ? 1 - surge(t, W.issoI, 0.3) : 1;
      s += rim(posI[0], posI[1], esc, { cor: mix(COR.rim, COR.palido, frio), corB: mix(COR.rimB, COR.palidoB, frio), dir: 1, id: 'tr', escuro, op: opR });
      if (em(t, 'isquemia') && t >= W.resfria) s += `<g opacity="${surge(t, W.resfria, 0.4) * (1 - surge(t, W.issoI, 0.3))}"><rect x="${360 - 330}" y="0" width="0" height="0"/></g>`;
      // cronômetro vermelho correndo (rim fora do corpo, quente)
      if (em(t, 'isquemia') && t < W.issoI) {
        const op = surge(t, W.fora, 0.3) * (1 - surge(t, W.resfria, 0.3));
        if (op > 0.01) s += `<g opacity="${op}">${relogio(820, 420, 70, (t - W.fora) * 3, ALERTA)}</g>`;
      }
    }
    if (em(t, 'ideia')) quer(t >= W.rimI ? pos : doador);
    if (em(t, 'isquemia')) {
      h += ptag(t, W.morrer, `${IC.alerta} sem sangue`, 820, 540, { cls: 'alerta', tam: 30, ate: W.resfria - 0.1 });
      h += chip(t, W.graus, `${IC.neve} 4 °C`, 760, 470, { tam: 40, ate: W.issoI - 0.1 });
      h += ptag(t, W.solucao, 'solução de preservação', 520, 820, { cls: 'escura', tam: 28, ate: W.issoI - 0.1 });
      // "é por isso que": dois cronômetros
      if (t >= W.issoI) {
        const tC = FOTOS.caixa ? W.coracao - 0.25 : W.issoI;
        const op = surge(t, tC, 0.35);
        s += `<g opacity="${op}">${rim(330, 560, 0.75, { id: 'cmp', cor: COR.palido, corB: COR.palidoB })}${relogio(330, 760, 70, ((t - W.issoI) * 2) % 12, LIMA)}</g>`;
        const opC = surge(t, W.coracao - 0.1, 0.3);
        s += `<g opacity="${opC}"><path d="M750 600 C700 560 690 500 730 480 C760 466 780 490 750 520 C720 490 740 466 770 480 C810 500 800 560 750 600 Z" transform="translate(-250 -280) scale(1.35)" fill="#E0525E" stroke="#A8323D" stroke-width="4"/>${relogio(750, 760, 70, ((t - W.coracao) * 6) % 12, ALERTA)}</g>`;
        h += ptag(t, FOTOS.caixa ? W.coracao - 0.2 : W.atravessar, 'rim: até 24 a 36 h', 330, 880, { tam: 30 });
        h += ptag(t, W.horasI - 0.2, 'coração: 4 h', 750, 880, { cls: 'alerta', tam: 30 });
        if (FOTOS.caixa) h += foto(t, 'caixa', { x: 230, y: 290, w: 620, h: 465 }, W.issoI, W.coracao - 0.3, { rotulo: 'transporte real de rim' });
      }
      quer(t >= W.horasI - 0.2 ? [750, 760] : FOTOS.caixa && t >= W.issoI && t < W.coracao - 0.25 ? [540, 520] : t >= W.atravessar ? [330, 760] : t >= W.graus ? [760, 470] : t >= W.resfria ? [520, 640] : t >= W.morrer ? [600, 520] : [600, 520]);
    }
  }
  // fossa: X nos rins nativos, o rim desce para a fossa ilíaca, anastomoses e ureter; "três rins"
  if (em(t, 'fossa')) {
    const nd = P(NATIVO_D), ne = P(NATIVO_E), en = P(ENXERTO);
    h += ptag(t, W.cirurgia, 'cirurgia grande, sem ganho', 540, 300, { cls: 'alerta', tam: 30, ate: W.novo - 0.1 });
    const a = P([376, 1000]), u = P([430, 1135]);
    h += ptag(t, W.vasos + 0.2, 'VASOS ILÍACOS', a[0] + 200, a[1] - 40, { tam: 28, ate: W.issoF - 0.15 });
    h += ptag(t, W.bexiga, 'URETER NA BEXIGA', u[0] + 180, u[1] - 10, { cls: 'escura', tam: 28, ate: W.issoF - 0.15 });
    if (t >= W.tresF - 0.05) {
      [en, nd, ne].forEach((p2, i) => {
        const t0 = W.tresF + i * 0.22;
        if (t >= t0) h += `<div class="ptag" style="left:${p2[0]}px;top:${p2[1]}px;font-size:44px;border-radius:50%;width:74px;height:74px;display:flex;align-items:center;justify-content:center;padding:0;transform:translate(-50%,-50%) scale(${pop(t, t0, 0.3)})">${i + 1}</div>`;
      });
    }
    if (FOTOS.enxerto) {
      const RE = { x: 640, y: 272, w: 340, h: 441 }, rr = FOTOS.enxerto.recorte, c = FOTOS.enxerto.centro;
      h += foto(t, 'enxerto', RE, W.issoF, C.fossa[1] - 0.15, { rotulo: 'TC real' });
      const ax = RE.x + (c[0] - rr[0]) / (rr[2] - rr[0]) * RE.w, ay = RE.y + (c[1] - rr[1]) / (rr[3] - rr[1]) * RE.h;
      h += anelHTML(ax, ay, 46 * back(clamp((t - W.issoF - 0.4) / 0.4)), LIMA, t >= W.issoF + 0.4 ? surge(t, W.issoF + 0.4, 0.3) * (1 - surge(t, C.fossa[1] - 0.15, 0.25)) : 0);
      h += ptag(t, W.issoF + 0.5, 'enxerto na fossa ilíaca', RE.x + RE.w / 2, RE.y + RE.h + 36, { tam: 24, ate: C.fossa[1] - 0.15 });
    }
    quer(t >= W.tresF ? en : t >= W.bexiga - 0.3 ? u : t >= W.vasos ? a : t >= W.fossa ? en : t >= W.novo ? P([est.ex, est.ey]) : t >= W.cirurgia ? nd : nd);
  }
  // hiperaguda e sucesso: as pinças (espelhadas); na hiperaguda, o endotélio com anticorpos
  if (em(t, 'hiperaguda') || em(t, 'sucesso')) {
    const hip = em(t, 'hiperaguda');
    const pc = P([378, 1010]), rm = P(ENXERTO);
    h += ptag(t, hip ? W.pincas : W.pincasS, 'solta as pinças', pc[0] + 160, pc[1] - 70, { tam: 30, ate: hip ? W.roxo - 0.1 : W.rosado - 0.1 });
    if (hip) {
      h += chip(t, W.roxo, `${IC.alerta} roxo e parado`, 540, 300, { cls: 'alerta', tam: 34, ate: W.anticorpos - 0.1 });
      // o endotélio: anticorpos em Y já esperando, grudam nas células e entopem o vaso
      const op = surge(t, W.anticorpos - 0.1, 0.4);
      if (op > 0.01) {
        const cx = 540, cy = 600, r = 260, u = clamp((t - W.anticorpos) / 1.6), ent = clamp((t - W.receptorH) / 2.4);
        let c2 = `<rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" fill="#3B1B24"/>`;
        c2 += `<rect x="${cx - r}" y="${cy - 150}" width="${2 * r}" height="300" fill="#7A1E2A"/>`;
        for (let k = -6; k <= 6; k++) for (const lado of [-1, 1]) c2 += `<ellipse cx="${cx + k * 46}" cy="${cy + lado * 150}" rx="24" ry="14" fill="${COR.celula}" stroke="#B5605C" stroke-width="3"/>`;
        for (let k = 0; k < 16; k++) {
          const lado = k % 2 ? 1 : -1, xx = cx + (k / 2 - 4) * 56 + (hash(k) - 0.5) * 20;
          const y0 = cy + (hash(k + 4) - 0.5) * 200, y1 = cy + lado * 128;
          c2 += anticorpo(xx, lerp(y0, y1, sai(clamp(u * 1.6 - k * 0.04))), lado > 0 ? 180 : 0, 1.1);
        }
        // trombo: o vaso fecha
        c2 += `<rect x="${cx - r}" y="${cy - 150 * ent}" width="${2 * r}" height="${300 * ent}" fill="#3A0D14" opacity="${0.85 * ent}"/>`;
        for (let k = 0; k < 10; k++) c2 += `<circle cx="${cx - r + 40 + k * 52}" cy="${cy + (hash(k + 30) - 0.5) * 60}" r="${16 * ent}" fill="#5A1520" opacity="${ent}"/>`;
        s += insercao(cx, cy, r, op, c2, { borda: ALERTA, rotulo: 'ENDOTÉLIO DO ENXERTO' });
        h += ptag(t, W.anticorpos + 0.2, 'anticorpos pré-formados', cx, cy - r - 10, { cls: 'alerta', tam: 28, ate: W.rejeicao - 0.1 });
      }
      h += selo(t, W.rejeicao, 'REJEIÇÃO HIPERAGUDA', '', 540, 870, { alerta: true, tam: 58 });
      quer(t >= W.rejeicao ? [540, 870] : t >= W.anticorpos ? [540, 600] : t >= W.minutos ? rm : pc);
    } else {
      const bx = P(BEXIGA), urq = P([370, 1120]);
      h += chip(t, W.rosado, `${IC.check} rosado`, 540, 300, { tam: 34, ate: W.saiu - 0.2 });
      h += ptag(t, W.urina, 'urina na mesa', urq[0] + 170, urq[1] - 30, { tam: 30, ate: W.saiu - 0.2 });
      h += selo(t, W.saiu + 0.1, 'SAIU DA MÁQUINA', '', 440, 560, { tam: 64, ate: C.resumo[0] - 0.2 });
      quer(t >= W.urina ? urq : t >= W.rosado ? rm : pc);
    }
  }
  // prova: volta no tempo; grupo sanguíneo; o poço com o soro e os linfócitos; negativa × positiva; sensibilização e fila
  if (em(t, 'prova')) {
    s += `<rect x="${VISOR.x}" y="${VISOR.y}" width="${VISOR.w}" height="${VISOR.h}" fill="#0B1E26" opacity="${0.55 * surge(t, W.antes, 0.4)}"/>`;
    h += chip(t, W.antes - 0.05, `${IC.rewind} ANTES`, 540, 310, { tam: 40, ate: W.grupo + 0.2 });
    // tubos ABO
    const opA = surge(t, W.grupo - 0.1, 0.3) * (1 - surge(t, W.mistura, 0.3));
    if (opA > 0.01) {
      const tubo = (x, rot, txt) => `<g transform="translate(${x} 560)"><rect x="-34" y="-130" width="68" height="250" rx="34" fill="#F4F8FA" stroke="#9FB4BA" stroke-width="4"/><rect x="-28" y="-20" width="56" height="134" rx="28" fill="#B3243A"/><text x="0" y="-70" font-family="Bricolage Grotesque" font-weight="800" font-size="46" fill="#0C1A21" text-anchor="middle">${txt}</text><text x="0" y="170" font-family="Onest" font-weight="800" font-size="26" fill="#fff" text-anchor="middle">${rot}</text></g>`;
      s += `<g opacity="${opA}">${tubo(380, 'DOADOR', 'O')}${tubo(700, 'RECEPTOR', 'A')}</g>`;
      h += ptag(t, W.sanguineo, `${IC.check} ABO compatível`, 540, 840, { tam: 32, ate: W.mistura - 0.1 });
    }
    // o poço: soro do receptor sobre os linfócitos do doador; depois os dois desfechos
    const opP = surge(t, W.mistura - 0.1, 0.35) * (1 - surge(t, W.issoP, 0.3));
    if (opP > 0.01) {
      const div = surge(t, W.linfocitosP + 0.3, 0.5);
      for (const [lado, neg] of [[-1, true], [1, false]]) {
        const cx = 540 + lado * 230 * div, cy = 620, r = lerp(230, 190, div);
        if (lado > 0 && div < 0.02) continue;
        let c2 = `<rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" fill="#E8EEF0"/>`;
        const mata = neg ? 0 : clamp((t - W.prova + 0.6) / 1.0);
        for (let k = 0; k < 10; k++) {
          const px = cx + (hash(k) - 0.5) * r * 1.3, py = cy + 30 + (hash(k + 9) - 0.5) * r * 0.9;
          if (mata < 0.5) c2 += linfocito(px, py, 26 * (1 - mata), 1, mata > 0 ? mix(COR.linfocito, ALERTA, mata * 2) : COR.linfocito);
          else for (let j = 0; j < 5; j++) c2 += `<circle cx="${px + Math.cos(j * 1.3) * 26 * mata}" cy="${py + Math.sin(j * 1.3) * 26 * mata}" r="7" fill="${ALERTA}" opacity="${1.6 - mata}"/>`;
        }
        for (let k = 0; k < 7; k++) {
          const u = clamp((t - W.soro - k * 0.15) / 0.8);
          if (u > 0) c2 += `<path d="M${cx - 90 + k * 30} ${cy - r + u * r * 1.1 - 16} q8 10 0 16 q-8 -6 0 -16 Z" fill="#FFE9A8" stroke="#C9A33A" stroke-width="2" opacity="${1 - u * 0.6}"/>`;
        }
        s += insercao(cx, cy, r, opP, c2, { borda: div > 0.5 ? (neg ? LIMA : ALERTA) : LIMA, rotulo: div > 0.5 ? (neg ? 'NEGATIVA' : 'POSITIVA') : 'SORO + LINFÓCITOS' });
      }
      h += ptag(t, W.soro, 'soro do receptor', 540, 330, { cls: 'escura', tam: 28, ate: W.linfocitosP + 0.2 });
      h += ptag(t, W.linfocitosP + 0.6, `${IC.check} transplanta`, 310, 930, { tam: 28, ate: W.issoP - 0.1 });
      h += ptag(t, W.linfocitosP + 0.8, `${IC.x} não transplanta`, 770, 930, { cls: 'alerta', tam: 28, ate: W.issoP - 0.1 });
    }
    // é por isso que: gestações, transfusões, transplante prévio; a fila anda devagar
    if (t >= W.issoP) {
      const ic = [[IC.bebe, 'gestações', W.gestacoes], [IC.gota, 'transfusões', W.transfusoes], [IC.historico, 'transplante prévio', W.transfusoes + 0.4]];
      ic.forEach(([svg, txt, t0], i) => {
        const x = 220 + i * 320, y = 450;
        const p = pop(t, t0 - 0.1, 0.35);
        if (p > 0.01) s += `<g transform="translate(${x} ${y}) scale(${p}) translate(${-x} ${-y})"><circle cx="${x}" cy="${y}" r="70" fill="#0C1A21" stroke="${ALERTA}" stroke-width="5"/>${icone(svg, x, y, 70, '#fff')}<text x="${x}" y="${y + 112}" font-family="Bricolage Grotesque" font-weight="800" font-size="30" fill="#fff" text-anchor="middle">${txt}</text></g>`;
      });
      const opF = surge(t, W.espera - 0.2, 0.35);
      if (opF > 0.01) {
        const anda2 = (t - W.espera) * 18;
        for (let k = 0; k < 7; k++) s += `<g opacity="${opF}">${icone(IC.usuario, 160 + k * 110 + (k === 6 ? 0 : 0) - (k < 6 ? anda2 * 0 : 0), 800, 76, k === 6 ? ALERTA : '#9FB4BA')}</g>`;
        s += `<g opacity="${opF}"><path d="M150 870 H930" stroke="#9FB4BA" stroke-width="4" stroke-dasharray="12 10"/><text x="540" y="920" font-family="Bricolage Grotesque" font-weight="800" font-size="30" fill="${ALERTA}" text-anchor="middle">sensibilizado: espera mais</text></g>`;
      }
    }
    quer(t >= W.espera ? [820, 800] : t >= W.issoP ? [220 + 320 * clamp(Math.floor((t - W.gestacoes) / 1.1), 0, 2), 450] : t >= W.linfocitosP + 0.6 ? [770, 620] : t >= W.mistura ? [540, 620] : t >= W.grupo ? [540, 560] : [540, 310]);
  }
  // HLA: semanas depois; creatinina sobe; o linfócito T reconhece a bandeirinha do doador; bandeirinhas mais parecidas; gêmeos e 1954
  if (em(t, 'hla')) {
    h += chip(t, W.semanas - 0.05, `${IC.ffwd} SEMANAS DEPOIS`, 540, 310, { tam: 38, ate: W.linfocitosH - 0.1 });
    const opM = surge(t, W.linfocitosH - 0.1, 0.4) * (1 - surge(t, W.identico - 0.1, 0.3));
    if (opM > 0.01) {
      const cx = 540, cy = 630, r = 270;
      const parecido = anda(t, W.escolhe, W.parecido + 0.4 - W.escolhe);
      let c2 = `<rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" fill="#2A1A20"/>`;
      // as células do rim do doador com as bandeirinhas de HLA
      const ataque = clamp((t - W.estranho) / 0.5) * (1 - parecido);
      for (let k = 0; k < 4; k++) {
        const x0 = cx - 210 + k * 140, y0 = cy + 80;
        c2 += `<rect x="${x0 - 56}" y="${y0}" width="112" height="120" rx="26" fill="${mix(COR.celula, ALERTA, k === 1 ? ataque : 0)}" stroke="#B5605C" stroke-width="4"/>`;
        c2 += bandeira(x0 - 20, y0, parecido, mix('#FF9F43', LIMA, parecido)) + bandeira(x0 + 22, y0, parecido, mix('#FF9F43', LIMA, parecido));
      }
      // o linfócito T chega, encaixa e ataca; com o HLA parecido, ele se afasta
      const chega = anda(t, W.reconheceram - 0.3, 0.9), sai2 = parecido;
      const lx = lerp(cx + 300, cx - 70, chega) + 200 * sai2, ly = lerp(cy - 200, cy - 20, chega) - 120 * sai2;
      c2 += linfocito(lx, ly, 52, 1);
      if (chega > 0.95 && sai2 < 0.3) c2 += `<path d="M${lx - 10} ${ly + 50} L${cx - 70} ${cy + 46}" stroke="${ALERTA}" stroke-width="6" stroke-dasharray="8 6"/>`;
      // a bandeirinha do próprio receptor (referência)
      c2 += `<g opacity="${surge(t, W.escolhe, 0.3)}"><rect x="${cx - 240}" y="${cy - 230}" width="190" height="60" rx="14" fill="#0C1A21" stroke="${LIMA}" stroke-width="3"/>${bandeira(cx - 210, cy - 180, 1, LIMA)}<text x="${cx - 120}" y="${cy - 192}" font-family="Onest" font-weight="800" font-size="22" fill="${LIMA}" text-anchor="middle">receptor</text></g>`;
      s += insercao(cx, cy, r, opM, c2, { borda: parecido > 0.5 ? LIMA : ALERTA, rotulo: 'HLA DO DOADOR' });
      h += ptag(t, W.hla1, 'HLA estranho', cx + 180, cy + 60, { cls: 'alerta', tam: 28, ate: W.escolhe - 0.1 });
      h += ptag(t, W.parecido - 0.2, 'HLA parecido', cx + 180, cy + 60, { tam: 28, ate: W.identico - 0.2 });
    }
    // os gêmeos idênticos e 1954
    if (t >= W.identico - 0.1) {
      const op = surge(t, W.identico - 0.1, 0.4);
      for (const [x, lado] of [[380, -1], [700, 1]]) s += `<g opacity="${op}" transform="translate(${x} 640)"><circle cx="0" cy="-150" r="52" fill="#4E7180"/><path d="M-80 -80 Q0 -110 80 -80 L100 200 L-100 200 Z" fill="#4E7180"/>${bandeira(-18, -10, 1, LIMA)}${bandeira(22, -10, 1, LIMA)}</g>`;
      h += ptag(t, W.gemeo, 'gêmeos idênticos', 540, 880, { tam: 30 });
      h += chip(t, W.mil, '1954', 540, 340, { tam: 48 });
    }
    quer(t >= W.mil ? [540, 340] : t >= W.identico ? [540, 640] : t >= W.escolhe ? [540, 680] : t >= W.hla1 ? [470, 610] : t >= W.linfocitosH ? [740, 450] : t >= W.creatinina ? [190, 380] : [540, 310]);
  }
  // imuno: os gêmeos se desfazem; os linfócitos T ficam lentos e apagados, com o freio
  if (em(t, 'imuno')) {
    const desf = surge(t, W.ninguem, 0.8);
    if (desf < 1) for (const x of [380, 700]) s += `<g opacity="${1 - desf}" transform="translate(${x} ${640 + 60 * desf}) scale(${1 - 0.3 * desf})"><circle cx="0" cy="-150" r="52" fill="#4E7180"/><path d="M-80 -80 Q0 -110 80 -80 L100 200 L-100 200 Z" fill="#4E7180"/></g>`;
    const op = surge(t, W.freia - 0.3, 0.4);
    if (op > 0.01) {
      const cx = 540, cy = 640, r = 250, lento = surge(t, W.freia, 1.4);
      let c2 = `<rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" fill="#132A33"/>`;
      for (let k = 0; k < 7; k++) {
        const vel = lerp(2.4, 0.25, lento);
        const ang = hash(k) * 6.28 + t * vel * (hash(k + 3) > 0.5 ? 1 : -1);
        const px = cx + (hash(k + 1) - 0.5) * 330 + Math.cos(ang) * 40, py = cy + (hash(k + 5) - 0.5) * 280 + Math.sin(ang) * 40;
        c2 += linfocito(px, py, 34, lerp(1, 0.35, lento), mix(COR.linfocito, '#6C7A80', lento));
      }
      s += insercao(cx, cy, r, op, c2, { borda: LIMA, rotulo: 'LINFÓCITOS T' });
      h += chip(t, W.freia, `${IC.freio} FREIO`, 540, 330, { tam: 40, ate: C.imuno[1] - 0.2 });
    }
    quer(t >= W.freia ? [540, 640] : [540, 640]);
  }
  // tacrolimo: a cápsula protege o rim, mas racha o rim; o tubo de sangue e o gráfico com a faixa-alvo; tubos se empilhando
  if (em(t, 'tacrolimo')) {
    const rm = P(ENXERTO);
    if (t < W.dosa) {
      h += chip(t, W.tacrolimo, `${IC.capsula} tacrolimo`, 760, 330, { tam: 36 });
      const opE = surge(t, W.protege, 0.4) * (1 - surge(t, W.dosa - 0.2, 0.3));
      if (opE > 0.01) s += `<g opacity="${opE}"><circle cx="${rm[0]}" cy="${rm[1]}" r="${200}" fill="none" stroke="${LIMA}" stroke-width="10" stroke-dasharray="40 18" transform="rotate(${t * 20} ${rm[0]} ${rm[1]})"/></g>`;
      h += ptag(t, W.protege, `${IC.check} protege do sistema imune`, 640, 470, { tam: 28, ate: W.nefrotoxico - 0.1 });
      h += ptag(t, W.nefrotoxico, `${IC.alerta} nefrotóxico`, 640, 470, { cls: 'alerta', tam: 32, ate: W.dosa - 0.2 });
    }
    // o gráfico do nível
    const opG = surge(t, W.dosa - 0.1, 0.4) * (1 - surge(t, W.issoT, 0.3));
    if (opG > 0.01) {
      const gx = 300, gy = 330, gw = 680, gh = 420;
      let g = `<rect x="${gx}" y="${gy}" width="${gw}" height="${gh}" rx="24" fill="#051014" stroke="#2B3F46" stroke-width="4"/>`;
      g += `<rect x="${gx + 20}" y="${gy + 150}" width="${gw - 40}" height="110" fill="${LIMA}" opacity=".18"/><text x="${gx + gw - 30}" y="${gy + 210}" font-family="Onest" font-weight="800" font-size="24" fill="${LIMA}" text-anchor="end">faixa-alvo</text>`;
      g += `<text x="${gx + 24}" y="${gy + 44}" font-family="Onest" font-weight="800" font-size="26" fill="#9FB4BA">NÍVEL DE TACROLIMO (vale)</text>`;
      const pts = [[0.15, 0.82], [0.4, lerp(0.82, 0.82, 1)], [0.65, lerp(0.82, 0.52, anda(t, W.ajusta, 0.8))], [0.88, lerp(0.82, 0.5, anda(t, W.ajusta + 0.3, 0.8))]];
      const vis = clamp((t - W.nivel) / 1.2) * pts.length;
      pts.forEach(([fx, fy], i) => {
        if (i >= vis) return;
        const x = gx + fx * gw, y = gy + gh - fy * (gh - 60);
        const dentro = fy < 0.66 && fy > 0.36;
        g += `<circle cx="${x}" cy="${y}" r="16" fill="${dentro ? LIMA : ALERTA}" stroke="#0C1A21" stroke-width="3"/>`;
      });
      s += `<g opacity="${opG}">${g}</g>`;
      // o tubo de coleta
      s += `<g opacity="${opG}" transform="translate(190 560)"><rect x="-30" y="-120" width="60" height="230" rx="30" fill="#F4F8FA" stroke="#9FB4BA" stroke-width="4"/><rect x="-36" y="-150" width="72" height="40" rx="10" fill="#7B4FB8"/><rect x="-24" y="-20" width="48" height="122" rx="24" fill="#B3243A"/></g>`;
      h += ptag(t, W.ajusta, 'ajusta a dose', 640, 800, { tam: 30, ate: W.issoT - 0.1 });
    }
    // é por isso que: tubos se empilhando num calendário
    if (t >= W.issoT && FOTOS.tubos) h += foto(t, 'tubos', { x: 300, y: 285, w: 480, h: 640 }, W.issoT, C.tacrolimo[1] - 0.1, { rotulo: 'coletas de rotina' });
    if (t >= W.issoT && !FOTOS.tubos) {
      const op = surge(t, W.issoT, 0.35);
      s += `<g opacity="${op}">${calendario(540, 470, 260, 200, 0, 0, '#5FD9FF')}</g>`;
      for (let k = 0; k < 8; k++) {
        const t0 = W.vive - 0.2 + k * 0.18;
        const p = pop(t, t0, 0.3);
        if (p > 0.01) s += `<g transform="translate(${300 + (k % 4) * 160} ${700 + Math.floor(k / 4) * 120}) rotate(${(hash(k) - 0.5) * 30}) scale(${p})"><rect x="-16" y="-60" width="32" height="120" rx="16" fill="#F4F8FA" stroke="#9FB4BA" stroke-width="3"/><rect x="-19" y="-76" width="38" height="22" rx="6" fill="#7B4FB8"/><rect x="-12" y="-6" width="24" height="60" rx="12" fill="#B3243A"/></g>`;
      }
    }
    quer(t >= W.issoT ? [540, FOTOS.tubos ? 600 : 760] : t >= W.ajusta ? [P([0, 0])[0] * 0 + 300 + 0.88 * 680, 600] : t >= W.dosa ? [190, 560] : t >= W.nefrotoxico ? rm : t >= W.protege ? rm : [760, 330]);
  }
  // resumo: as etapas acendem
  if (t >= C.resumo[0] - 0.05 && t < C.fim[0] - 0.1) {
    const en = P(ENXERTO), a = P([376, 1000]);
    const nomes = ['isquemia fria', 'fossa ilíaca', 'prova cruzada', 'HLA', 'imunossupressão', 'nível sérico'];
    const pos = [[250, 330], [250, 410], [830, 330], [830, 410], [830, 490], [830, 570]];
    W.rs.forEach((tt, i) => { h += ptag(t, tt, `${i + 1} · ${nomes[i]}`, pos[i][0], pos[i][1], { tam: 26, ate: W.cada - 0.1 }); });
    h += selo(t, W.cada, 'cada etapa,', 'uma falha resolvida', 540, 700, { tam: 62 });
    const k = W.rs.filter((x) => x <= t + 0.05).length - 1;
    quer(t >= W.cada ? [540, 700] : k === 1 ? en : k >= 0 ? pos[k] : a);
  }
  out.fotoGrande = false;
  out.s = s; out.h = h; out.sobre = sobre;
  return out;
}

window.seek = seek;
window.ready = (async () => {
  await document.fonts.ready;
  await Promise.all(Object.values(FOTOS).map((f) => new Promise((ok) => { const im = new Image(); im.onload = ok; im.onerror = ok; im.src = f.src; })));
  bot = await carregarMedbot(palco, '../../_personagem/web/medbot.glb');
  seek(0);
})();
