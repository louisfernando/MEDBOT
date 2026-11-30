// "Intubação orotraqueal em raciocínio em cadeia": falha, "então você...", solução, "esse é o [nome]", "e é por isso que...", "mas...".
// Um cenário só, um corte sagital ESQUEMÁTICO da via aérea (cabeça de perfil para a direita, traqueia na frente, esôfago atrás,
// tórax com os dois pulmões e o estômago), que ganha peças a cada elo: máscara e bolsa, tubo, lâmina, balonete, balão piloto,
// cufômetro, capnografia no monitor e a marca na comissura. A "câmera" é um zoom do esquema em função do tempo. Cada peça
// nomeada vira um cartão que voa para a barra de cima (a lista das peças). Imagens reais entram nos "é por isso que" (FOTOS).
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
  vento: SVG('<path d="M12.8 19.6A2 2 0 1 0 14 16H2"/><path d="M17.5 8a2.5 2.5 0 1 1 2 4H2"/><path d="M9.8 4.4A2 2 0 1 1 11 8H2"/>'),
  estetoscopio: SVG('<path d="M11 2v2"/><path d="M5 2v2"/><path d="M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1"/><path d="M8 15a6 6 0 0 0 12 0v-3"/><circle cx="20" cy="10" r="2"/>'),
  raio: SVG('<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>'),
};

// ---------------------------------------------------------------- tempos-chave (cada animação dispara numa palavra)
const W = {
  parar: PAL('gancho', 'parar'), minutosG: PAL('gancho', 'minutos'), parada: PAL('gancho', 'parada'), cardiaca: PAL('gancho', 'cardiaca'),
  ventilacao: PAL('regra', 'ventilacao'), oxigenioR: PAL('regra', 'oxigenio'), acaba: PAL('regra', 'acaba'), alguem: PAL('regra', 'alguem'), respirarR: PAL('regra', 'respirar'),
  ventila: PAL('mascara', 'ventila'), bolsa: PAL('mascara', 'bolsa'), mascaraW: PAL('mascara', 'mascara'), masM: PAL('mascara', 'mas'), pulmaoM: PAL('mascara', 'pulmao'),
  estomago: PAL('mascara', 'estomago'), cheio: PAL('mascara', 'cheio'), devolve: PAL('mascara', 'devolve'), traqueiaM: PAL('mascara', 'traqueia'),
  faringe: PAL('encruzilhada', 'faringe'), encruzilhada: PAL('encruzilhada', 'encruzilhada'), traqueiaE: PAL('encruzilhada', 'traqueia'), esofagoE: PAL('encruzilhada', 'esofago'), atras: PAL('encruzilhada', 'atras'),
  passa: PAL('tubo', 'passa'), tuboT: PAL('tubo', 'tubo'), traqueiaT: PAL('tubo', 'traqueia'), masT: PAL('tubo', 'mas'), cegas: PAL('tubo', 'cegas'), escorrega: PAL('tubo', 'escorrega'), esofagoT: PAL('tubo', 'esofago'),
  levanta: PAL('laringoscopio', 'levanta'), lingua: PAL('laringoscopio', 'lingua'), epiglote: PAL('laringoscopio', 'epiglote'), lamina: PAL('laringoscopio', 'lamina'),
  enxergar: PAL('laringoscopio', 'enxergar'), pregas: PAL('laringoscopio', 'pregas'), laringoscopio: PAL('laringoscopio', 'laringoscopio'),
  procura: PAL('apneia', 'procura'), glote: PAL('apneia', 'glote'), apneia: PAL('apneia', 'apneia'), saturacaoA: PAL('apneia', 'saturacao'), despenca: PAL('apneia', 'despenca'),
  antes: PAL('preox', 'antes'), respiraP: PAL('preox', 'respira'), cem: PAL('preox', 'cem'), tres: PAL('preox', 'tres'), trocando: PAL('preox', 'trocando'),
  nitrogenio: PAL('preox', 'nitrogenio'), alveolos: PAL('preox', 'alveolos'), oxigenioP: PAL('preox', 'oxigenio', 2), essaP: PAL('preox', 'essa'), preox: PAL('preox', 'preoxigenacao'),
  fino: PAL('vazamento', 'fino'), traqueiaV: PAL('vazamento', 'traqueia'), arV: PAL('vazamento', 'ar'), vaza: PAL('vazamento', 'vaza'), secrecao: PAL('vazamento', 'secrecao'), desceV: PAL('vazamento', 'desce'), pulmaoV: PAL('vazamento', 'pulmao'),
  enche: PAL('balonete', 'enche'), balao: PAL('balonete', 'balao'), ponta: PAL('balonete', 'ponta'), sela: PAL('balonete', 'sela'), balonete: PAL('balonete', 'balonete'),
  cheioI: PAL('isquemia', 'cheio'), comprime: PAL('isquemia', 'comprime'), mucosa: PAL('isquemia', 'mucosa'), corta: PAL('isquemia', 'corta'), perfusao: PAL('isquemia', 'perfusao'), estenose: PAL('isquemia', 'estenose'),
  mede: PAL('cufometro', 'mede'), pressao: PAL('cufometro', 'pressao'), vinte: PAL('cufometro', 'vinte'), trinta: PAL('cufometro', 'trinta'), agua: PAL('cufometro', 'agua'),
  cufometro: PAL('cufometro', 'cufometro'), issoC: PAL('cufometro', 'isso'), confere: PAL('cufometro', 'confere'), apertando: PAL('cufometro', 'apertando'), piloto: PAL('cufometro', 'piloto'), dedo: PAL('cufometro', 'dedo'),
  esofagoS: PAL('esofago', 'esofago'), preoxS: PAL('esofago', 'preoxigenacao'), esconde: PAL('esofago', 'esconde'), saturacaoS: PAL('esofago', 'saturacao'), cai: PAL('esofago', 'cai'),
  minutosS: PAL('esofago', 'minutos'), ausculta: PAL('esofago', 'ausculta'), engana: PAL('esofago', 'engana'),
  medeK: PAL('capno', 'mede'), gas: PAL('capno', 'gas'), expirado: PAL('capno', 'expirado'), traqueiaK: PAL('capno', 'traqueia'), desenha: PAL('capno', 'desenha'), curva: PAL('capno', 'curva'),
  respiracao: PAL('capno', 'respiracao'), capnografia: PAL('capno', 'capnografia'), issoK: PAL('capno', 'isso'), semCurva: PAL('capno', 'sem'), errado: PAL('capno', 'errado'), contrario: PAL('capno', 'contrario'),
  fundo: PAL('seletiva', 'fundo'), desceS: PAL('seletiva', 'desce'), bronquio: PAL('seletiva', 'bronquio'), direito: PAL('seletiva', 'direito'), vertical: PAL('seletiva', 'vertical'),
  soUm: PAL('seletiva', 'so'), ventilaS: PAL('seletiva', 'ventila'),
  confereM: PAL('marca', 'confere'), marca: PAL('marca', 'marca'), comissura: PAL('marca', 'comissura'), vinteUm: PAL('marca', 'vinte'), mulher: PAL('marca', 'mulher'),
  vinteTres: PAL('marca', 'vinte', 2), homem: PAL('marca', 'homem'), auscultaM: PAL('marca', 'ausculta'), hemitorax: PAL('marca', 'hemitorax'), issoM: PAL('marca', 'isso'),
  raiox: PAL('marca', 'raiox'), pontaM: PAL('marca', 'ponta'), acima: PAL('marca', 'acima'), carina: PAL('marca', 'carina'),
  rs: ['laringoscopio', 'preoxigenacao', 'balonete', 'cufometro', 'capnografia', 'marca'].map((w) => PAL('resumo', w)),
  cada: PAL('resumo', 'cada'), falha: PAL('resumo', 'falha'),
};

// ---------------------------------------------------------------- as 6 peças: cena, nome na barra, o que resolve, instante do nome
const PECAS = [
  ['laringoscopio', 'Laringoscópio', 'contra o tubo às cegas', W.laringoscopio],
  ['preox', 'Pré-oxigenação', 'contra a apneia', W.preox],
  ['balonete', 'Balonete', 'contra o vazamento', W.balonete],
  ['cufometro', 'Cufômetro', 'contra a isquemia', W.cufometro],
  ['capno', 'Capnografia', 'contra o tubo no esôfago', W.capnografia],
  ['marca', 'Marca do tubo', 'contra a intubação seletiva', W.hemitorax + 0.42],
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
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), tx: (b[0] - a[0]) / d, ty: (b[1] - a[1]) / d };
}
function trecho(r, s0, s1, passo = 6) {
  s0 = clamp(s0, 0, r.L); s1 = clamp(s1, 0, r.L);
  const out = [];
  for (let s = s0; s < s1; s += passo) { const q = ponto(r, s); out.push([q.x, q.y]); }
  const q = ponto(r, s1); out.push([q.x, q.y]);
  return out;
}
// o s de um caminho mais perto de um y (para achar a profundidade do tubo por altura)
const sNoY = (r, y) => { let m = 0, best = 1e9; r.p.forEach((q, i) => { const d = Math.abs(q[1] - y) + (q[0] > 700 ? 500 : 0); if (d < best) { best = d; m = r.cum[i]; } }); return m; };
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
// pontos de uma faixa em volta de um trecho de caminho (raio que muda ao longo dele)
function faixa(r, s0, s1, raio, passo = 4) {
  const esq = [], dir = [];
  for (let s = s0; s <= s1 + 0.01; s += passo) {
    const q = ponto(r, Math.min(s, s1)); const rr = raio((Math.min(s, s1) - s0) / ((s1 - s0) || 1));
    esq.push([q.x - q.ty * rr, q.y + q.tx * rr]); dir.push([q.x + q.ty * rr, q.y - q.tx * rr]);
  }
  return D([...esq, ...dir.reverse()]) + ' Z';
}

// ---------------------------------------------------------------- o esquema (coordenadas do mundo: 0 a ~1060 × 0 a 1300)
const COR = {
  pele: '#F2C4A8', pele2: '#E3A98B', contorno: '#B97A5E', luz: '#3A1820', mucosa: '#C9606A', lingua: '#D85E6C', osso: '#EFE7D6', ossoL: '#C9BC9E',
  epi: '#F1D7A2', prega: '#FFFFFF', anel: '#EDE6D6', eso: '#B9574F', esoLuz: '#5E1F22', pulmao: '#F28FA0', pulmao2: '#E0707F', cinza: '#6F7E85',
  estomago: '#F2A65A', estomago2: '#D98A3E', gastrico: '#8E8A2A', cavidade: '#14262E', diafragma: '#C98A78',
  tubo: 'rgba(222,240,247,.92)', tuboB: '#7FA9B8', tuboL: '#2E5868', cuff: 'rgba(170,225,240,.55)', cuffB: '#4FA3BE', metal: '#C9D3D8', metalB: '#5E6E76',
  ar: '#CFF3FF', o2: LIMA, n2: '#9AA5AA', secrecao: '#E2D46A', co2: '#FFD54A',
};
const TRAQ_X = 605, TRAQ_R = 35, TRAQ_Y0 = 548, CARINA = [605, 872];
const BR_D = [560, 965], BR_E = [690, 957]; // brônquio principal direito (mais vertical, ~25°) e esquerdo (~45°)
const HIL_D = [520, 990], HIL_E = [735, 985];
// cabeça de perfil para a direita e pescoço
const CABECA = [[310, 650], [300, 470], [262, 330], [262, 190], [320, 80], [450, 18], [600, 14], [715, 62], [768, 140], [786, 190], [852, 244], [848, 258],
  [806, 266], [818, 286], [794, 299], [816, 316], [808, 352], [800, 386], [756, 426], [708, 466], [694, 560], [692, 650]];
const TRONCO = [[250, 700], [330, 652], [692, 650], [880, 662], [952, 720], [968, 860], [960, 1290], [240, 1290], [232, 860]];
const CAVIDADE = [[278, 712], [350, 684], [860, 684], [928, 736], [940, 860], [934, 1270], [266, 1270], [258, 860]];
const PULMAO_D = [[495, 712], [430, 704], [345, 770], [298, 900], [300, 1030], [338, 1078], [430, 1070], [520, 1046], [548, 1000], [546, 930], [540, 820], [528, 745]];
const PULMAO_E = [[715, 712], [780, 704], [865, 770], [912, 900], [910, 1030], [872, 1078], [780, 1070], [690, 1046], [664, 1000], [666, 930], [672, 820], [684, 745]];
const ESTOMAGO = (s) => {
  const c = [770, 1185];
  return [[690, 1128], [760, 1110], [850, 1122], [905, 1170], [895, 1235], [830, 1262], [740, 1258], [680, 1232], [668, 1180]]
    .map(([x, y]) => [c[0] + (x - c[0]) * s, c[1] + (y - c[1]) * s]);
};
// os caminhos
const R_TRAQ = rota([[960, 258], [880, 276], [800, 292], [735, 300], [670, 314], [622, 352], [600, 420], [600, 490], [605, 548], [605, 700], [605, 872], [586, 912], [560, 965]]);
const R_ESO = rota([[960, 258], [880, 276], [800, 292], [735, 300], [670, 314], [622, 352], [588, 420], [548, 490], [528, 560], [527, 640], [560, 700], [586, 760], [592, 880], [602, 990], [640, 1080], [690, 1128]]);
const R_ESO_C = rota([[538, 470], [528, 560], [527, 640], [560, 700], [586, 760], [592, 880], [602, 990], [640, 1080], [690, 1128]]);
const R_LAM = rota([[836, 236], [800, 270], [760, 286], [712, 296], [668, 318], [636, 360], [622, 405], [622, 432]]);
const S_LABIO = 168;                       // o s dos lábios no caminho do tubo
const S_FORK = sNoY(R_TRAQ, 405);           // onde traqueia e esôfago se separam
const S_NORMAL = sNoY(R_TRAQ, 770);         // ponta do tubo bem posicionada (acima da carina)
const S_SELET = R_TRAQ.L - 8;               // ponta no brônquio principal direito
const S_ESO = sNoY(R_ESO, 760);
// o ar da bolsa: para a traqueia (e os dois pulmões) ou para o esôfago (e o estômago)
const R_AR_D = rota([[930, 300], [800, 292], [690, 300], [600, 330], [566, 420], [592, 500], [605, 560], [605, 870], [560, 965], [470, 980]]);
const R_AR_E = rota([[930, 300], [800, 292], [690, 300], [600, 330], [566, 420], [592, 500], [605, 560], [605, 870], [690, 957], [770, 975]]);
const R_AR_G = rota([[930, 300], [800, 292], [690, 300], [600, 330], [566, 420], [540, 490], [528, 560], [527, 640], [560, 700], [586, 760], [592, 880], [602, 990], [640, 1080], [700, 1140], [770, 1180]]);
const R_REFLUXO = rota([[760, 1190], [690, 1128], [640, 1080], [602, 990], [592, 880], [586, 760], [560, 700], [527, 640], [528, 560], [548, 486], [585, 470], [603, 520], [605, 700], [605, 872], [560, 965], [480, 1010]]);
const R_TUBO_AR = rota(trecho(R_TRAQ, 0, S_NORMAL, 40));
const R_CO2 = rota(trecho(R_TRAQ, 0, S_NORMAL, 40).reverse());
const R_AR_D2 = rota(trecho(R_AR_D, R_AR_D.L - 250, R_AR_D.L, 30));
const R_AR_E2 = rota(trecho(R_AR_E, R_AR_E.L - 250, R_AR_E.L, 30));
const R_SECRE = rota([[600, 330], [585, 420], [585, 500], [586, 560], [580, 700], [578, 800], [570, 900], [545, 980], [480, 1015]]);

// a traqueia: parede com o balonete empurrando (bojo) e a mucosa que empalidece (palidez)
function traqueia(est) {
  let s = '';
  const ys = []; for (let y = TRAQ_Y0; y <= CARINA[1] - 6; y += 6) ys.push(y);
  const bojo = (y) => (est.bojo > 0 ? est.bojo * Math.exp(-Math.pow((y - est.cuffY) / 26, 2)) : 0);
  const e = ys.map((y) => [TRAQ_X - TRAQ_R - bojo(y), y]), d = ys.map((y) => [TRAQ_X + TRAQ_R + bojo(y), y]);
  const ext = (k) => ys.map((y) => [TRAQ_X + k * (TRAQ_R + 12 + bojo(y)), y]);
  // brônquios
  for (const br of [BR_D, BR_E]) s += `<path d="M${CARINA[0]} ${CARINA[1] - 14} L${br[0]} ${br[1]}" stroke="${COR.anel}" stroke-width="58" stroke-linecap="round"/>`;
  s += `<path d="${D([...ext(-1), ...ext(1).reverse()])} Z" fill="${COR.anel}"/>`;
  for (let y = TRAQ_Y0 + 14; y < CARINA[1] - 10; y += 22) { const b = bojo(y); s += `<path d="M${TRAQ_X - TRAQ_R - 13 - b} ${y} h11 M${TRAQ_X + TRAQ_R + 2 + b} ${y} h11" stroke="${COR.ossoL}" stroke-width="4"/>`; }
  for (const br of [BR_D, BR_E]) s += `<path d="M${CARINA[0]} ${CARINA[1] - 14} L${br[0]} ${br[1]}" stroke="${COR.luz}" stroke-width="40" stroke-linecap="round"/>`;
  s += `<path d="${D([...e, ...d.reverse()])} Z" fill="${COR.luz}" stroke="${COR.mucosa}" stroke-width="5"/>`;
  if (est.palidez > 0) {
    for (const k of [-1, 1]) {
      const pts = ys.filter((y) => Math.abs(y - est.cuffY) < 46).map((y) => [TRAQ_X + k * (TRAQ_R + bojo(y) + 3), y]);
      s += `<path d="${D(pts)}" stroke="#F7EDE6" stroke-width="${8 + 4 * est.palidez}" stroke-linecap="round" opacity="${est.palidez}"/>`;
    }
  }
  return s;
}
// o esôfago: abre quando passa ar, conteúdo ou tubo
function esofago(aberto) {
  return `<path d="${D(R_ESO_C.p)}" fill="none" stroke="${COR.eso}" stroke-width="46" stroke-linecap="round"/>
    <path d="${D(R_ESO_C.p)}" fill="none" stroke="${COR.esoLuz}" stroke-width="${(4 + 24 * aberto).toFixed(1)}" stroke-linecap="round"/>`;
}
// a língua e a epiglote; lev = 0 (repouso) a 1 (levantadas pela lâmina)
function lingua(lev) {
  const L = (a, b) => [lerp(a[0], b[0], lev), lerp(a[1], b[1], lev)];
  const pts = [[772, 318], L([742, 290], [748, 286]), L([690, 286], [700, 282]), L([640, 300], [660, 292]), L([612, 340], [648, 334]), L([608, 395], [640, 384]),
    L([616, 432], [636, 420]), [650, 452], [700, 440], [760, 390], [790, 340]];
  return `<path d="${fechada(pts)}" fill="${COR.lingua}" stroke="#A9414E" stroke-width="3"/>`;
}
function epiglote(lev) {
  const base = [606, 486], ponta = [lerp(582, 640, lev), lerp(404, 418, lev)], meio = [lerp(596, 628, lev), lerp(445, 452, lev)];
  return `<path d="M${base[0]} ${base[1]} Q${meio[0] - 10} ${meio[1]} ${ponta[0]} ${ponta[1]} Q${meio[0] + 10} ${meio[1] + 4} ${base[0] + 10} ${base[1]}" fill="${COR.epi}" stroke="#C9A866" stroke-width="3"/>`;
}
function cabecaBase(est) {
  let s = '';
  s += `<path d="${fechada(TRONCO)}" fill="${COR.pele}" stroke="${COR.contorno}" stroke-width="4"/>`;
  s += `<path d="${fechada(CAVIDADE)}" fill="${COR.cavidade}" stroke="#2C4A55" stroke-width="3"/>`;
  s += `<path d="${fechada(CABECA)}" fill="${COR.pele}" stroke="${COR.contorno}" stroke-width="4"/>`;
  // coluna cervical
  for (let y = 200; y < 650; y += 46) s += `<rect x="388" y="${y}" width="78" height="36" rx="10" fill="${COR.osso}" stroke="${COR.ossoL}" stroke-width="3"/>`;
  // a luz da via aérea (nasofaringe, boca, orofaringe, hipofaringe e laringe)
  const luz = (d, w) => `<path d="${d}" fill="none" stroke="${COR.mucosa}" stroke-width="${w + 8}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const luz2 = (d, w) => `<path d="${d}" fill="none" stroke="${COR.luz}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const vias = [[curva([[575, 200], [560, 300], [556, 420], [548, 480]]), 84], [curva([[790, 293], [700, 292], [620, 300]]), 40], [curva([[592, 468], [604, 520], [605, 560]]), 58], [curva([[540, 470], [536, 520]]), 36]];
  s += vias.map(([d, w]) => luz(d, w)).join('') + vias.map(([d, w]) => luz2(d, w)).join('');
  s += `<path d="M640 196 L760 186 L780 232 L640 236 Z" fill="${COR.luz}" opacity=".85"/>`;
  return s;
}
function cabecaFrente(est) {
  let s = '';
  // palato duro e mole
  s += `<path d="M640 246 L772 250 L772 262 L640 260 Z" fill="${COR.osso}" stroke="${COR.ossoL}" stroke-width="3"/>`;
  s += `<path d="M640 246 Q600 256 584 300 Q596 302 604 290 Q620 266 642 262 Z" fill="#E48A92" stroke="#B85C66" stroke-width="3"/>`;
  s += lingua(est.lev) + epiglote(est.lev);
  // pregas vocais (as duas, de perfil, na glote)
  for (const k of [-1, 1]) s += `<path d="M${TRAQ_X + k * 30} 532 L${TRAQ_X + k * 8} 545 L${TRAQ_X + k * 30} 556 Z" fill="${COR.prega}" stroke="#C8C2B8" stroke-width="2"/>`;
  // dentes e lábios (os lábios ficam cianóticos)
  s += `<path d="M770 266 l12 0 l-2 22 l-9 0 Z M770 318 l11 0 l-1 -16 l-9 0 Z" fill="#FFFDF5" stroke="#C9C1AE" stroke-width="2"/>`;
  const lab = mix('#D9727A', '#6F7FC9', est.cianose);
  s += `<path d="M786 270 Q812 274 818 287 Q806 293 790 290 Z" fill="${lab}" stroke="${mix('#A94E58', '#4B5CA8', est.cianose)}" stroke-width="2"/>`;
  s += `<path d="M790 300 Q810 302 816 314 Q806 328 788 320 Z" fill="${lab}" stroke="${mix('#A94E58', '#4B5CA8', est.cianose)}" stroke-width="2"/>`;
  return s;
}
function torax(est) {
  let s = '';
  const pulmao = (pts, hil, e, cor, cor2) => {
    const q = pts.map(([x, y]) => [hil[0] + (x - hil[0]) * e, hil[1] + (y - hil[1]) * e]);
    return `<path d="${fechada(q)}" fill="${cor}" stroke="${cor2}" stroke-width="4"/>`;
  };
  s += pulmao(PULMAO_D, HIL_D, est.expD, mix(COR.pulmao, COR.cinza, est.cinzaD), mix(COR.pulmao2, '#56636A', est.cinzaD));
  s += pulmao(PULMAO_E, HIL_E, est.expE, mix(COR.pulmao, COR.cinza, est.cinzaE), mix(COR.pulmao2, '#56636A', est.cinzaE));
  if (est.mancha > 0) s += `<ellipse cx="420" cy="1010" rx="${70 * est.mancha}" ry="${44 * est.mancha}" fill="#4B3A1E" opacity=".78"/>`;
  // diafragma e estômago
  s += `<path d="M266 1092 Q420 1030 604 1090 Q780 1040 934 1092" fill="none" stroke="${COR.diafragma}" stroke-width="10" stroke-linecap="round"/>`;
  const eS = ESTOMAGO(est.estomago);
  s += `<defs><clipPath id="cl-est"><path d="${fechada(eS)}"/></clipPath></defs>`;
  s += `<path d="${fechada(eS)}" fill="${COR.estomago}" stroke="${COR.estomago2}" stroke-width="5"/>`;
  s += `<rect x="600" y="${lerp(1215, 1238, est.estomago - 1)}" width="400" height="200" fill="${COR.gastrico}" opacity=".85" clip-path="url(#cl-est)"/>`;
  return s;
}
// a cor de mistura entre duas cores hex
function mix(a, b, u) {
  u = clamp(u);
  const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const x = h(a), y = h(b);
  return '#' + x.map((v, i) => Math.round(lerp(v, y[i], u)).toString(16).padStart(2, '0')).join('');
}
// o tubo (do conector até a ponta s), com o balonete e a linha radiopaca
function tubo(est) {
  if (est.s <= 0) return '';
  const r = est.via === 'eso' ? R_ESO : R_TRAQ;
  const pts = trecho(r, 0, est.s);
  let s = `<path d="${D(pts)}" fill="none" stroke="${COR.tuboB}" stroke-width="38" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${D(pts)}" fill="none" stroke="${COR.tubo}" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${D(pts)}" fill="none" stroke="${COR.tuboL}" stroke-width="4" stroke-dasharray="1 0" opacity=".7" transform="translate(0 -9)"/>`;
  // conector de 15 mm
  const c0 = ponto(r, 4);
  s += `<rect x="${c0.x - 26}" y="${c0.y - 22}" width="40" height="44" rx="6" fill="#E6ECEF" stroke="#7E8C93" stroke-width="3" transform="rotate(${Math.atan2(c0.ty, c0.tx) * 57.3} ${c0.x} ${c0.y})"/>`;
  // balonete
  if (est.s > 90) {
    const s0 = est.s - 74, s1 = est.s - 26;
    const rr = (u) => 17 + (est.cuffR - 17) * Math.sin(Math.PI * clamp(u)) ** 0.7;
    s += `<path d="${faixa(r, s0, s1, (u) => Math.max(19, rr(u)))}" fill="${COR.cuff}" stroke="${COR.cuffB}" stroke-width="3"/>`;
  }
  // a ponta (bisel)
  const p = ponto(r, est.s);
  s += `<circle cx="${p.x}" cy="${p.y}" r="7" fill="${COR.tuboL}" opacity=".6"/>`;
  // a marca em cm perto dos lábios
  if (est.marcas > 0) {
    for (let k = -3; k <= 3; k++) {
      const q = ponto(r, S_LABIO + k * 16), nx = -q.ty, ny = q.tx;
      s += `<path d="M${q.x - nx * 16} ${q.y - ny * 16} L${q.x - nx * (k % 2 ? 6 : 0)} ${q.y - ny * (k % 2 ? 6 : 0)}" stroke="#1D3A47" stroke-width="2.5" opacity="${est.marcas}"/>`;
      if (k % 2 === 0) s += `<text x="${q.x}" y="${q.y - 22}" font-family="Onest" font-weight="800" font-size="13" fill="#1D3A47" text-anchor="middle" opacity="${est.marcas}">${22 + k / 2}</text>`;
    }
  }
  return s;
}
// o balão piloto: fica fora da boca, ligado ao balonete por um fio fino
const PILOTO = [868, 352];
function piloto(est) {
  if (est.s <= 90 || est.via === 'eso') return '';
  const a = ponto(R_TRAQ, 60);
  const r = 9 + 9 * clamp(est.cuffR / 35);
  return `<path d="M${a.x} ${a.y + 12} Q${a.x - 4} ${a.y + 50} ${PILOTO[0]} ${PILOTO[1] - r}" fill="none" stroke="${COR.tuboB}" stroke-width="3"/>
    <ellipse cx="${PILOTO[0]}" cy="${PILOTO[1]}" rx="${r * 0.8}" ry="${r}" fill="${COR.cuff}" stroke="${COR.cuffB}" stroke-width="3"/>
    <rect x="${PILOTO[0] - 5}" y="${PILOTO[1] + r - 2}" width="10" height="14" rx="3" fill="#E6ECEF" stroke="#7E8C93" stroke-width="2"/>`;
}
// a lâmina do laringoscópio (u: entrada de 0 a 1; lev: levanta)
function lamina(u, lev) {
  if (u <= 0) return '';
  const r = R_LAM;
  const sh = [lerp(0, 14, lev), lerp(0, -10, lev)];
  const pts = trecho(r, 0, r.L * clamp(u)).map(([x, y], i, a) => { const k = i / (a.length - 1 || 1); return [x + sh[0] * k, y + sh[1] * k]; });
  const cabo = [[836 + sh[0] * 0, 236], [880, 120]];
  return `<path d="M${cabo[0][0]} ${cabo[0][1]} L${cabo[1][0]} ${cabo[1][1]}" stroke="${COR.metalB}" stroke-width="40" stroke-linecap="round"/>
    <path d="M${cabo[0][0]} ${cabo[0][1]} L${cabo[1][0]} ${cabo[1][1]}" stroke="#8C9AA1" stroke-width="32" stroke-linecap="round"/>
    <path d="${D(pts)}" fill="none" stroke="${COR.metalB}" stroke-width="16" stroke-linecap="round"/>
    <path d="${D(pts)}" fill="none" stroke="${COR.metal}" stroke-width="10" stroke-linecap="round"/>
    ${u >= 1 ? `<circle cx="${pts[Math.floor(pts.length * 0.55)][0]}" cy="${pts[Math.floor(pts.length * 0.55)][1] + 8}" r="6" fill="#FFF7C2"/>` : ''}`;
}
// máscara e bolsa (aperto de 0 a 1); o2 = máscara de O2 (pré-oxigenação), sem bolsa
function mascara(op, aperto, o2 = false) {
  if (op <= 0) return '';
  let s = `<g opacity="${op.toFixed(2)}"><path d="M772 168 Q842 170 892 236 Q912 300 890 352 Q848 412 792 404 Q770 300 772 168 Z" fill="rgba(207,233,242,.5)" stroke="#7FB5C8" stroke-width="5"/>`;
  s += `<rect x="886" y="278" width="40" height="34" rx="6" fill="#DDE8EC" stroke="#7E8C93" stroke-width="3"/>`;
  if (o2) s += `<path d="M926 295 Q980 300 990 360 L995 480" fill="none" stroke="#9FD3E6" stroke-width="10"/><text x="1004" y="430" font-family="Onest" font-weight="800" font-size="30" fill="${LIMA}">O₂</text>`;
  else {
    const ry = 50 * (1 - 0.4 * aperto), rx = 78 * (1 + 0.08 * aperto);
    s += `<rect x="924" y="282" width="34" height="26" rx="5" fill="#B9C7CD"/><ellipse cx="${1030}" cy="295" rx="${rx}" ry="${ry}" fill="#4C7A96" stroke="#2E5268" stroke-width="4"/>`;
  }
  return s + '</g>';
}
// partículas que andam por um caminho (k partículas, velocidade v em unidades/s)
function particulas(r, t, t0, { n = 10, v = 260, cor = COR.ar, raio = 11, de = 0, ate = 1, op = 1 } = {}) {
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
// seta grossa ao longo de uma polilinha
const seta = (pts, cor, u = 1, larg = 9) => {
  if (u <= 0) return '';
  const n = Math.max(2, Math.ceil(pts.length * clamp(u)));
  const q = pts.slice(0, n); const a = q[q.length - 2], b = q[q.length - 1];
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const h = (d) => [b[0] + Math.cos(ang + d) * -26, b[1] + Math.sin(ang + d) * -26];
  return `<path d="${curva(q)}" fill="none" stroke="${cor}" stroke-width="${larg}" stroke-linecap="round"/><path d="M${h(0.5)[0]} ${h(0.5)[1]} L${b[0]} ${b[1]} L${h(-0.5)[0]} ${h(-0.5)[1]}" fill="none" stroke="${cor}" stroke-width="${larg}" stroke-linecap="round" stroke-linejoin="round"/>`;
};

// ---------------------------------------------------------------- a câmera (zoom do esquema no visor)
const VISOR = { x: 40, y: 250, w: 1000, h: 750 };
const CAM = {
  aberto: [600, 650, 0.57], gancho: [690, 650, 0.57], faringe: [640, 390, 1.3], laringe: [640, 440, 1.25], traqueia: [600, 640, 1.55],
  torax: [600, 900, 0.95], boca: [800, 300, 1.9], medio: [720, 440, 1.0], capno: [600, 700, 1.05], cuf: [740, 470, 1.05],
};
// [instante, plano]: a câmera vai de um plano ao outro em 0,6 s a partir do instante
const PLANOS = [
  [0, 'gancho'], [C.regra[0] - 0.1, 'aberto'], [W.faringe - 0.2, 'faringe'], [C.tubo[0] - 0.1, 'laringe'], [W.escorrega + 0.25, 'medio'],
  [C.laringoscopio[0], 'laringe'], [C.apneia[0], 'medio'], [C.preox[0], 'aberto'], [C.vazamento[0] - 0.05, 'traqueia'], [W.sela + 0.1, 'medio'],
  [C.isquemia[0] - 0.05, 'traqueia'], [C.cufometro[0] - 0.05, 'cuf'], [C.esofago[0] - 0.05, 'aberto'], [C.capno[0] - 0.05, 'capno'],
  [C.seletiva[0] - 0.05, 'torax'], [C.marca[0] - 0.05, 'boca'], [W.auscultaM - 0.3, 'torax'], [W.issoM - 0.1, 'aberto'], [C.resumo[0] - 0.1, 'aberto'],
];
function camera(t) {
  let a = CAM[PLANOS[0][1]], b = a, u = 0;
  for (let i = 0; i < PLANOS.length; i++) {
    if (t >= PLANOS[i][0]) { a = i ? CAM[PLANOS[i - 1][1]] : CAM[PLANOS[0][1]]; b = CAM[PLANOS[i][1]]; u = anda(t, PLANOS[i][0], 0.6); }
  }
  // zoom em escala logarítmica, para o movimento parecer constante
  const z = Math.exp(lerp(Math.log(a[2]), Math.log(b[2]), u));
  return { cx: lerp(a[0], b[0], u), cy: lerp(a[1], b[1], u), z };
}
const NA_TELA = (cam) => ([x, y]) => [VISOR.x + VISOR.w / 2 + (x - cam.cx) * cam.z, VISOR.y + VISOR.h / 2 + (y - cam.cy) * cam.z];

// ---------------------------------------------------------------- o estado do esquema em cada instante
const ciclo = (t, per = 1.7) => { const u = ((t / per) % 1 + 1) % 1; return u < 0.4 ? Math.sin(Math.PI * u / 0.4) : 0; };
function estado(t) {
  const e = { lev: 0, cianose: 0, expD: 1, expE: 1, cinzaD: 0, cinzaE: 0, mancha: 0, estomago: 1, esoAberto: 0, s: 0, via: 'traq', cuffR: 17, bojo: 0, cuffY: 0, palidez: 0,
    lamina: 0, mascara: 0, o2: false, aperto: 0, marcas: 0 };
  // cianose: gancho, regra e apneia; some com a ventilação
  e.cianose = t < C.mascara[0] ? clamp(0.55 + t / 10) * (1 - surge(t, C.mascara[0] - 0.3, 0.6)) : em(t, 'apneia') ? surge(t, W.saturacaoA, 0.8) : em(t, 'esofago') ? surge(t, W.cai + 0.2, 0.8) : 0;
  // máscara e bolsa
  if (t >= W.bolsa - 0.1 && t < C.tubo[0]) {
    e.mascara = surge(t, W.bolsa - 0.1, 0.35) * (1 - surge(t, C.tubo[0] - 0.4, 0.3));
    if (t < C.encruzilhada[0]) e.aperto = ciclo(t - W.mascaraW, 1.6);
  }
  if (em(t, 'preox')) { e.mascara = surge(t, W.respiraP - 0.2, 0.35) * (1 - surge(t, W.essaP, 0.3)); e.o2 = true; }
  // a ventilação com máscara: ar para os pulmões e para o estômago, que infla e devolve
  if (em(t, 'mascara')) {
    const ap = e.aperto;
    e.expD = e.expE = 1 + 0.035 * ap * (1 - surge(t, W.devolve, 0.4));
    e.estomago = 1 + 0.42 * surge(t, W.estomago, 1.0) - 0.12 * surge(t, W.devolve, 0.4) + 0.03 * ap * surge(t, W.estomago, 0.3);
    e.esoAberto = clamp(surge(t, W.estomago - 0.2, 0.3) * ap + janela(t, W.devolve, W.traqueiaM + 0.4, 0.2));
    e.mancha = surge(t, W.traqueiaM - 0.05, 0.4);
  }
  if (t >= C.encruzilhada[0] && t < C.vazamento[0]) e.estomago = 1.3, e.mancha = em(t, 'encruzilhada') ? 1 : 0;
  // o tubo
  const sLab = S_LABIO;
  if (em(t, 'tubo')) {
    const ida = anda(t, W.passa, 1.2);
    e.s = lerp(0, S_FORK + 20, ida);
    if (t >= W.cegas) e.s = S_FORK + 20 + 10 * Math.sin((t - W.cegas) * 9) * (1 - surge(t, W.escorrega, 0.2));
    if (t >= W.escorrega) { e.via = 'eso'; e.s = lerp(S_FORK + 20, S_ESO, anda(t, W.escorrega, 0.7)); }
    e.esoAberto = t >= W.escorrega ? 1 : 0;
  }
  if (em(t, 'laringoscopio') || em(t, 'apneia')) {
    e.lamina = em(t, 'apneia') ? 1 : anda(t, W.levanta - 0.1, 0.7);
    e.lev = em(t, 'apneia') ? 1 : anda(t, W.lingua - 0.1, 0.9);
    if (em(t, 'laringoscopio')) e.s = lerp(0, S_NORMAL, anda(t, W.pregas - 0.2, 1.3));
    if (em(t, 'apneia')) e.s = 0;
  }
  if (t >= C.vazamento[0] - 0.05 && t < C.seletiva[0]) e.s = S_NORMAL;
  if (em(t, 'esofago')) { e.via = 'eso'; e.s = lerp(S_FORK, S_ESO, anda(t, C.esofago[0], 0.6)); e.esoAberto = 1; }
  if (em(t, 'capno')) e.s = lerp(S_FORK, S_NORMAL, anda(t, C.capno[0], 0.6));
  if (em(t, 'seletiva')) e.s = lerp(S_NORMAL, S_SELET, anda(t, W.desceS - 0.2, 1.1));
  if (t >= C.marca[0] - 0.05) e.s = lerp(t < C.resumo[0] ? S_SELET : S_NORMAL, S_NORMAL, anda(t, W.confereM - 0.3, 0.8));
  if (t >= C.marca[0] - 0.05) e.marcas = surge(t, W.marca, 0.4);
  // o balonete: murcho, cheio (sela), cheio demais (isquemia), medido (cufômetro)
  if (t >= W.enche - 0.1 && t < C.esofago[0]) {
    e.cuffR = lerp(17, TRAQ_R, anda(t, W.enche - 0.1, 1.4));
    if (t >= C.isquemia[0]) e.cuffR = lerp(TRAQ_R, TRAQ_R + 18, anda(t, W.cheioI, 0.9));
    if (t >= C.cufometro[0]) e.cuffR = lerp(TRAQ_R + 18, TRAQ_R, anda(t, W.vinte, 1.6));
  }
  if (t >= C.capno[0] + 0.6) e.cuffR = TRAQ_R;
  if (e.via === 'traq' && e.s > 90) e.cuffY = ponto(R_TRAQ, e.s - 50).y;
  e.bojo = Math.max(0, e.cuffR - TRAQ_R);
  e.palidez = em(t, 'isquemia') ? surge(t, W.mucosa, 0.6) : em(t, 'cufometro') ? 1 - surge(t, W.vinte, 1.4) : 0;
  // pulmões: apneia (parados), ventilados pelo tubo, seletiva (só o direito)
  const vent = ciclo(t, 2.4);
  if (t >= C.vazamento[0] && t < C.resumo[0] && !em(t, 'esofago')) e.expD = e.expE = 1 + 0.035 * vent;
  if (em(t, 'esofago')) { e.estomago = 1 + 0.06 * surge(t, C.esofago[0] + 0.6, 1) + 0.04 * vent; e.expD = e.expE = 1 + 0.008 * vent; }
  if (em(t, 'seletiva')) {
    const sel = surge(t, W.bronquio, 0.6);
    e.expD = 1 + lerp(0.035, 0.06, sel) * vent; e.expE = 1 + 0.035 * vent * (1 - sel) - 0.07 * surge(t, W.soUm, 0.8);
    e.cinzaE = surge(t, W.soUm, 0.8);
  }
  return e;
}

// ---------------------------------------------------------------- o monitor multiparamétrico (desenhado na tela)
function ecgV(ph) {
  const g = (c, w, a) => a * Math.exp(-Math.pow((ph - c) / w, 2));
  return g(0.12, 0.03, 0.12) - g(0.27, 0.008, 0.12) + g(0.3, 0.012, 1) - g(0.33, 0.01, 0.25) + g(0.55, 0.05, 0.25);
}
function co2V(ph) {
  if (ph < 0.06) return ph / 0.06 * 0.85;
  if (ph < 0.5) return 0.85 + 0.15 * (ph - 0.06) / 0.44;
  if (ph < 0.56) return 1 - (ph - 0.5) / 0.06;
  return 0;
}
// o que o monitor mostra: SpO2, frequência e ECG (ou linha reta), capnografia e o cronômetro da apneia
function sinais(t) {
  const m = { spo2: 98, fc: 88, plano: Infinity, capno: null, plano2: Infinity, timer: null, alarme: false, ff: 0 };
  if (t < C.regra[0]) { m.spo2 = Math.round(lerp(91, 58, clamp((t - 0.3) / 7.3))); m.fc = Math.round(lerp(128, 40, clamp((t - 4) / 3.7))); m.plano = W.parada + 0.05; m.alarme = true; }
  else if (em(t, 'regra')) { m.spo2 = Math.round(lerp(97, 74, clamp((t - W.ventilacao) / 4))); m.fc = 112; m.alarme = m.spo2 < 90; }
  else if (em(t, 'apneia')) { const u = clamp((t - W.procura) / (W.despenca + 0.6 - W.procura)); m.spo2 = Math.round(lerp(97, 72, u * u)); m.fc = 118; m.timer = lerp(0, 75, clamp((t - C.apneia[0]) / 4)); m.alarme = m.spo2 < 90; }
  else if (em(t, 'preox')) { m.timer = t < W.oxigenioP ? null : lerp(0, 240, clamp((t - W.oxigenioP) / 2.3)); m.spo2 = t < W.oxigenioP ? 99 : Math.round(lerp(100, 97, clamp((t - W.oxigenioP) / 2.3))); m.fc = 84; }
  else if (em(t, 'esofago')) { m.spo2 = t < W.minutosS ? 99 : Math.round(lerp(99, 71, clamp((t - W.minutosS) / 1.4))); m.fc = 104; m.alarme = m.spo2 < 90; m.ff = janela(t, W.minutosS - 0.1, W.ausculta, 0.2); m.capno = 'reta'; m.plano2 = 0; }
  else if (em(t, 'capno')) { m.spo2 = 98; m.capno = t >= W.semCurva ? 'reta' : 'curva'; m.plano2 = t >= W.semCurva ? W.semCurva : Infinity; m.capnoIni = W.desenha; m.fc = 92; }
  else if (t >= C.resumo[0]) { m.capno = 'curva'; m.capnoIni = 0; m.spo2 = 99; }
  return m;
}
function monitor(t, R, m, { grande = false } = {}) {
  const { x, y, w, h } = R;
  const pisca = m.alarme && Math.floor(t * 4) % 2 === 0;
  const fs = grande ? 1.3 : 1;
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="20" fill="#051014" stroke="${m.alarme ? ALERTA : '#2B3F46'}" stroke-width="${m.alarme ? 5 : 3}"/>`;
  if (m.alarme) s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="20" fill="${ALERTA}" opacity="${pisca ? 0.16 : 0.04}"/>`;
  const linhas = m.capno ? 3 : 2;
  const rh = (h - 24) / linhas;
  // linha 1: ECG com a frequência
  const janelaS = 2.6, xs = x + 16, xw = w - 160 * fs;
  const traco = (y0, amp, f, cor, ini = -1e9, fim = 1e9, larg = 4, jan = janelaS) => {
    let d = '';
    for (let k = 0; k <= 90; k++) { const tt = t - jan + jan * k / 90; const v = tt < ini || tt > fim ? 0 : f(tt); d += (k ? ' L' : 'M') + `${(xs + xw * k / 90).toFixed(1)} ${(y0 - v * amp).toFixed(1)}`; }
    return `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${larg}" stroke-linejoin="round"/>`;
  };
  const y1 = y + 12 + rh * 0.62;
  const reta = t >= m.plano;
  s += traco(y1, rh * 0.5, (tt) => ecgV(((tt * m.fc / 60) % 1 + 1) % 1), reta ? ALERTA : '#7DFF9B', -1e9, m.plano);
  if (reta) s += `<path d="M${xs} ${y1} h${xw}" stroke="${ALERTA}" stroke-width="5"/>`;
  s += `<text x="${x + w - 14}" y="${y + 12 + rh * 0.42}" font-family="Onest" font-weight="800" font-size="${18 * fs}" fill="#7DFF9B" text-anchor="end">FC</text>
    <text x="${x + w - 14}" y="${y + 12 + rh * 0.92}" font-family="Bricolage Grotesque" font-weight="800" font-size="${42 * fs}" fill="${reta ? ALERTA : '#7DFF9B'}" text-anchor="end">${reta ? '0' : m.fc}</text>`;
  // linha 2: SpO2
  const y2 = y + 12 + rh;
  const baixa = m.spo2 < 90;
  s += `<text x="${xs}" y="${y2 + rh * 0.36}" font-family="Onest" font-weight="800" font-size="${20 * fs}" fill="#5FD9FF">SpO₂ %</text>
    <text x="${xs}" y="${y2 + rh * 0.92}" font-family="Bricolage Grotesque" font-weight="800" font-size="${rh * 0.62}" fill="${baixa ? (pisca ? '#fff' : ALERTA) : '#5FD9FF'}">${reta ? '--' : m.spo2}</text>`;
  if (m.timer !== null) {
    const mm = Math.floor(m.timer / 60), ss = Math.floor(m.timer % 60);
    s += `<g transform="translate(${x + w - 16 - 28 * fs} ${y2 + rh * 0.12}) scale(${1.2 * fs})" color="#fff">${IC.timer.replace('<svg', '<svg width="24" height="24"')}</g>
      <text x="${x + w - 18}" y="${y2 + rh * 0.86}" font-family="Bricolage Grotesque" font-weight="800" font-size="${rh * 0.42}" fill="#fff" text-anchor="end">${mm}:${String(ss).padStart(2, '0')}</text>`;
  }
  // linha 3: capnografia
  if (m.capno) {
    const y3 = y + 12 + rh * 2, y0 = y3 + rh * 0.86;
    const curva3 = m.capno === 'curva';
    s += traco(y0, rh * 0.68, (tt) => co2V((((tt - (m.capnoIni || 0)) / 3) % 1 + 1) % 1), curva3 ? COR.co2 : ALERTA, m.capnoIni || 0, m.plano2, 5, 9);
    if (!curva3) s += `<path d="M${xs} ${y0} h${xw}" stroke="${ALERTA}" stroke-width="5"/>`;
    s += `<text x="${x + w - 14}" y="${y3 + rh * 0.4}" font-family="Onest" font-weight="800" font-size="${18 * fs}" fill="${COR.co2}" text-anchor="end">EtCO₂</text>
      <text x="${x + w - 14}" y="${y3 + rh * 0.92}" font-family="Bricolage Grotesque" font-weight="800" font-size="${40 * fs}" fill="${curva3 ? COR.co2 : ALERTA}" text-anchor="end">${curva3 && t >= (m.capnoIni || 0) + 1 ? 36 : 0}</text>`;
  }
  return s;
}

// ---------------------------------------------------------------- marcas HTML (pílulas, etiquetas e selos)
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
// anel em HTML (fica por cima das fotos reais, que também são HTML)
const anelHTML = (x, y, r, cor, op) => (op <= 0.01 ? '' : `<div style="position:absolute;left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px;border-radius:50%;border:7px solid ${cor};box-sizing:border-box;opacity:${op};filter:drop-shadow(0 0 8px ${cor})"></div>`);
// foto real num quadro (com o crédito), recortada pela fração fx0..fx1 × fy0..fy1 da imagem
function foto(t, id, R, t0, t1, { rot = 0, rotulo = '', recorte = [0, 0, 1, 1] } = {}) {
  const f = FOTOS[id];
  if (!f || t < t0 || t > t1 + 0.3) return '';
  const e = pop(t, t0, 0.4) * (1 - surge(t, t1, 0.25));
  const [a, b, c, d] = recorte, sw = R.w / (c - a), sh = R.h / (d - b);
  return `<div class="foto" style="left:${R.x}px;top:${R.y}px;width:${R.w}px;height:${R.h}px;transform:scale(${e}) rotate(${rot}deg)">
    <div style="position:absolute;left:${-a * sw}px;top:${-b * sh}px;width:${sw}px;height:${sh}px;background:url(${f.src}) 0 0/100% 100% no-repeat"></div>
    ${rotulo ? `<div class="rotulo">${rotulo}</div>` : ''}<div class="credito">${f.cred}</div></div>`;
}

// ---------------------------------------------------------------- cenas (HTML fixo)
$('cenas').innerHTML = `<div class="titulo" id="g-tit" style="top:84px"><span>Intubação</span><span><b>orotraqueal</b></span></div>
  <div class="visor" id="v1" style="background:#0B1E26"></div>
  <svg id="palco-svg" width="1080" height="1920" style="position:absolute;left:0;top:0;overflow:visible"></svg><div id="cam"></div>
  <div class="cena" id="c-fim"><div class="botao lima" id="b-salva"><span>${IC.salvar}</span>Salva pro plantão</div><div class="botao" id="b-segue"><span>${IC.seguir}</span>Segue @omedbot</div>
  <div id="marca">@omedbot</div></div>`;
$('hud').innerHTML = PECAS.map(([, nome], i) => `<div><span><em>${i + 1}</em> <s>${nome}</s></span><b><i></i></b></div>`).join('');

// ---------------------------------------------------------------- legenda (termos das peças em lima; das falhas em vermelho)
const DESTAQUE = {
  lima: ['laringoscopio', 'preoxigenacao', 'balonete', 'cufometro', 'capnografia'],
  alerta: ['estomago', 'esofago', 'apneia', 'estenose', 'parada', 'cardiaca'],
};
const blocos = [];
T.falas.forEach((f, i) => {
  const ws = T.palavras.filter((p) => p.fala === i);
  let k = 0;
  while (k < ws.length) {
    let n = Math.min(3, ws.length - k);
    if (ws.length - k - n === 1) n += 1;
    // blocos com palavras longas ficam com menos palavras (no máximo duas linhas)
    while (n > 1 && ws.slice(k, k + n).reduce((a, w) => a + w.texto.length + 1, 0) > 27) n -= 1;
    if (ws.length - k - n === 1 && ws.slice(k, k + n + 1).reduce((a, w) => a + w.texto.length + 1, 0) <= 27) n += 1;
    // "brônquio principal direito" fica junto num bloco só
    const iB = ws.findIndex((w) => norm(w.texto) === 'bronquio');
    if (iB >= 0 && k <= iB && iB < k + n && iB + 3 > k + n) n = iB + 3 - k;
    blocos.push({ fala: f, ws: ws.slice(k, k + n) });
    k += n;
  }
});
const destaqueDe = (w) => {
  const n = norm(w.texto);
  if (DESTAQUE.lima.includes(n)) return 'lima';
  if (n === 'marca' && (w.fala === T.falas.indexOf(F('resumo')) || w.fala === T.falas.indexOf(F('marca')))) return 'lima';
  if (DESTAQUE.alerta.includes(n)) return 'alerta';
  if (['bronquio', 'principal', 'direito'].includes(n) && w.fala === T.falas.indexOf(F('seletiva'))) return 'alerta';
  return '';
};
const legendaY = (c) => (c === 'fim' ? 300 : 1150);

// ---------------------------------------------------------------- Medbot
const LE = 225, LD = 855, YB = 1450, SB = 380;
const ALVOS = [];   // [instante, x, y, tamanho]: o Medbot pula para lá em 0,45 s
T.falas.forEach((f, i) => { if (f.cena !== 'fim' && f.cena !== 'resumo') ALVOS.push([f.ini, i % 2 ? LE : LD, YB, SB]); });
ALVOS.push([C.resumo[0], 540, 1460, 400]);
// a ausculta: o Medbot é o estetoscópio e encosta no tórax
ALVOS.push([W.ausculta - 0.25, 470, 840, 250], [C.capno[0] + 0.1, LD, YB, SB]);
ALVOS.push([W.auscultaM - 0.25, 420, 800, 240], [W.auscultaM + 0.55, 790, 800, 240], [W.hemitorax + 0.4, LD, YB, SB]);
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
// a cara: preocupada ou desconfiada nas falhas, feliz nas soluções (muda no "Mas")
const CARAS = [[0, 'preocupado'], [C.mascara[0], 'feliz'], [W.masM, 'preocupado'], [C.encruzilhada[0], 'desconfiado'], [C.tubo[0], 'feliz'], [W.masT, 'preocupado'],
  [C.laringoscopio[0], 'feliz'], [C.apneia[0], 'preocupado'], [C.preox[0], 'feliz'], [C.vazamento[0], 'preocupado'], [C.balonete[0], 'feliz'], [C.isquemia[0], 'preocupado'],
  [C.cufometro[0], 'feliz'], [W.issoC, 'desconfiado'], [C.esofago[0], 'desconfiado'], [C.capno[0], 'feliz'], [W.semCurva, 'desconfiado'], [C.seletiva[0], 'preocupado'],
  [C.marca[0], 'feliz'], [C.resumo[0], 'feliz']];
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
// gancho: alarme desde o primeiro quadro e o impacto da parada
som(0.0, 'alarme', 0.42); som(2.6, 'alarme', 0.32); som(5.0, 'alarme', 0.36); som(W.parada, 'tum', 0.85); som(W.parada + 0.02, 'zoom', 0.35);
som(C.regra[0] - 0.1, 'whoosh', 0.5); som(W.alguem, 'clique', 0.4);
som(W.bolsa, 'pop', 0.45); som(W.estomago, 'zoom', 0.4); som(W.devolve, 'tum', 0.7); som(W.traqueiaM, 'alarme', 0.3);
som(W.faringe - 0.2, 'whoosh', 0.45); som(W.traqueiaE, 'clique', 0.45); som(W.esofagoE, 'clique', 0.45);
som(W.passa, 'zoom', 0.35); som(W.escorrega, 'tum', 0.7); som(W.esofagoT, 'alarme', 0.3);
som(W.levanta, 'zoom', 0.35); som(W.enxergar, 'scanner', 0.35); som(W.pregas, 'pop', 0.4);
som(W.apneia, 'alarme', 0.4); som(W.despenca, 'alarme', 0.45);
som(W.antes, 'whoosh', 0.55); som(W.trocando, 'scanner', 0.3); som(W.oxigenioP, 'clique', 0.35);
som(C.vazamento[0] - 0.05, 'whoosh', 0.45); som(W.vaza, 'zoom', 0.35); som(W.desceV, 'alarme', 0.28);
som(W.enche, 'zoom', 0.4); som(W.sela, 'pop', 0.45); som(W.sela + 0.15, 'whoosh', 0.3);
som(W.cheioI, 'zoom', 0.35); som(W.comprime, 'tum', 0.55); som(W.estenose, 'alarme', 0.32);
som(W.mede, 'clique', 0.4); som(W.agua, 'ding', 0.4); som(W.issoC, 'whoosh', 0.4); som(W.apertando, 'tum', 0.45);
som(C.esofago[0], 'whoosh', 0.5); som(W.esconde, 'clique', 0.4); som(W.minutosS - 0.05, 'whoosh', 0.5); som(W.cai, 'alarme', 0.45); som(W.ausculta, 'clique', 0.35);
som(C.capno[0] - 1.25, 'riser', 0.6); som(W.desenha, 'scanner', 0.35); som(W.issoK, 'whoosh', 0.4); som(W.semCurva, 'alarme', 0.35);
som(C.seletiva[0] - 0.05, 'whoosh', 0.45); som(W.bronquio, 'tum', 0.6); som(W.vertical, 'clique', 0.4); som(W.soUm, 'alarme', 0.28);
som(C.marca[0] - 0.05, 'whoosh', 0.45); som(W.mulher, 'clique', 0.4); som(W.homem, 'clique', 0.4); som(W.auscultaM, 'clique', 0.35); som(W.raiox, 'zoom', 0.4); som(W.acima, 'pop', 0.4);
som(C.resumo[0] - 0.1, 'whoosh', 0.5); W.rs.forEach((x) => som(x, 'clique', 0.4)); som(W.falha, 'ding', 0.45);
T_CARTA.forEach((x, i) => { som(x, 'pop', 0.55); som(x + CARTAO - 0.06, 'whoosh', 0.4); som(x + CARTAO + 0.32, 'ding', 0.45); });
for (const s of SALTOS) if (s > 0.5) som(s + 0.02, 'boing', 0.3);
som(C.fim[0] - 1.1, 'riser', 0.4); som(PAL('fim', 'salva'), 'ding', 0.6); som(PAL('fim', 'segue'), 'pop', 0.6);
CUES.sort((a, b) => a.t - b.t);
window.CUES = CUES;

// ---------------------------------------------------------------- inserções (alvéolo, visão da glote, corte transversal, dedos)
function insercao(cx, cy, r, op, conteudo, { borda = LIMA, rotulo = '' } = {}) {
  if (op <= 0.01) return '';
  return `<g opacity="${clamp(op)}" transform="translate(${cx} ${cy}) scale(${(0.6 + 0.4 * back(clamp(op))).toFixed(3)}) translate(${-cx} ${-cy})">
    <defs><clipPath id="ci${Math.round(cx)}${Math.round(cy)}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs>
    <circle cx="${cx}" cy="${cy}" r="${r + 7}" fill="#0A1A20" stroke="${borda}" stroke-width="6"/>
    <g clip-path="url(#ci${Math.round(cx)}${Math.round(cy)})">${conteudo}</g>
    ${rotulo ? `<text x="${cx}" y="${cy + r + 44}" font-family="Bricolage Grotesque" font-weight="800" font-size="28" fill="#fff" text-anchor="middle">${rotulo}</text>` : ''}</g>`;
}
const hash = (k) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function alveolo(t, cx, cy, r, u) {
  let s = `<rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" fill="#3B1B24"/>
    <path d="M${cx - 40} ${cy - r} L${cx - 40} ${cy - r * 0.55} A${r * 0.72} ${r * 0.72} 0 1 0 ${cx + 40} ${cy - r * 0.55} L${cx + 40} ${cy - r}" fill="#5A2833" stroke="${COR.pulmao}" stroke-width="10"/>`;
  for (let k = 0; k < 16; k++) {
    const ang = hash(k) * 6.283, rr = Math.sqrt(hash(k + 40)) * r * 0.55;
    const px = cx + Math.cos(ang) * rr, py = cy + 18 + Math.sin(ang) * rr * 0.9;
    const meu = clamp((u - k / 22) * 3);
    // N2 sai pelo ducto; O2 entra e ocupa o lugar
    const nx = lerp(px, cx + (hash(k + 9) - 0.5) * 60, sai(meu)), ny = lerp(py, cy - r - 30, vaivem(meu));
    if (meu < 1) s += `<circle cx="${nx}" cy="${ny}" r="13" fill="${COR.n2}"/><text x="${nx}" y="${ny + 5}" font-family="Onest" font-weight="800" font-size="13" fill="#20292D" text-anchor="middle">N₂</text>`;
    const ox = lerp(cx + (hash(k + 19) - 0.5) * 60, px, sai(clamp(meu * 1.3 - 0.3))), oy = lerp(cy - r - 30, py, vaivem(clamp(meu * 1.3 - 0.3)));
    if (meu > 0.25) s += `<circle cx="${ox}" cy="${oy}" r="13" fill="${COR.o2}"/><text x="${ox}" y="${oy + 5}" font-family="Onest" font-weight="800" font-size="13" fill="#20292D" text-anchor="middle">O₂</text>`;
  }
  return s;
}
function glote(cx, cy, r, abre) {
  return `<rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" fill="#B9505C"/>
    <ellipse cx="${cx}" cy="${cy + 10}" rx="${r * 0.62}" ry="${r * 0.72}" fill="#D9727E"/>
    <path d="M${cx} ${cy - r * 0.55} L${cx - r * 0.34 * abre - 6} ${cy + r * 0.5} L${cx + r * 0.34 * abre + 6} ${cy + r * 0.5} Z" fill="#2A0E14"/>
    <path d="M${cx - 4} ${cy - r * 0.55} L${cx - r * 0.34 * abre - 10} ${cy + r * 0.5}" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round"/>
    <path d="M${cx + 4} ${cy - r * 0.55} L${cx + r * 0.34 * abre + 10} ${cy + r * 0.5}" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round"/>
    <path d="M${cx - r * 0.5} ${cy - r * 0.62} Q${cx} ${cy - r * 0.98} ${cx + r * 0.5} ${cy - r * 0.62}" fill="none" stroke="${COR.epi}" stroke-width="16" stroke-linecap="round"/>
    <circle cx="${cx - r * 0.34}" cy="${cy + r * 0.62}" r="12" fill="#C46470"/><circle cx="${cx + r * 0.34}" cy="${cy + r * 0.62}" r="12" fill="#C46470"/>`;
}
function corteTraqueia(cx, cy, r, aperta) {
  const luz = r * lerp(0.6, 0.24, aperta);
  return `<rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" fill="#132A33"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.86}" fill="${mix('#E07A86', '#F2E6E0', aperta)}"/>
    <path d="M${cx - r * 0.62} ${cy + r * 0.5} A${r * 0.8} ${r * 0.8} 0 1 1 ${cx + r * 0.62} ${cy + r * 0.5}" fill="none" stroke="${COR.anel}" stroke-width="16" stroke-linecap="round"/>
    <circle cx="${cx}" cy="${cy}" r="${luz}" fill="${COR.luz}"/>`;
}
function dedos(cx, cy, u) {
  const d = lerp(46, 20, u);
  return `<rect x="${cx - 46}" y="${cy - d - 74}" width="92" height="74" rx="34" fill="#F2C4A8" stroke="${COR.contorno}" stroke-width="4"/>
    <rect x="${cx - 46}" y="${cy + d}" width="92" height="74" rx="34" fill="#F2C4A8" stroke="${COR.contorno}" stroke-width="4"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${30 + 10 * u}" ry="${d}" fill="${COR.cuff}" stroke="${COR.cuffB}" stroke-width="4"/>`;
}
function manometro(cx, cy, r, valor) {
  // mostrador de 0 a 100 cmH2O, faixa verde de 20 a 30
  const ang = (v) => (-220 + 260 * v / 100) * Math.PI / 180;
  const arco = (a, b, rr) => { const p = (v) => [cx + Math.cos(ang(v)) * rr, cy + Math.sin(ang(v)) * rr]; const [x0, y0] = p(a), [x1, y1] = p(b); return `M${x0} ${y0} A${rr} ${rr} 0 ${b - a > 69 ? 1 : 0} 1 ${x1} ${y1}`; };
  let s = `<circle cx="${cx}" cy="${cy}" r="${r + 12}" fill="#DCE3E6" stroke="#6E7E86" stroke-width="6"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#FBFCF7"/>
    <path d="${arco(0, 100, r * 0.8)}" fill="none" stroke="#C9D0D3" stroke-width="${r * 0.14}"/>
    <path d="${arco(20, 30, r * 0.8)}" fill="none" stroke="#3DBE5A" stroke-width="${r * 0.2}"/>
    <path d="${arco(30, 100, r * 0.8)}" fill="none" stroke="${ALERTA}" stroke-width="${r * 0.12}" opacity=".8"/>`;
  for (const v of [0, 20, 30, 60, 100]) { const a = ang(v); s += `<text x="${cx + Math.cos(a) * r * 0.56}" y="${cy + Math.sin(a) * r * 0.56 + 7}" font-family="Onest" font-weight="800" font-size="${r * 0.16}" fill="#1D3A47" text-anchor="middle">${v}</text>`; }
  const a = ang(valor);
  s += `<path d="M${cx} ${cy} L${cx + Math.cos(a) * r * 0.86} ${cy + Math.sin(a) * r * 0.86}" stroke="#13222A" stroke-width="7" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="12" fill="#13222A"/>
    <text x="${cx}" y="${cy + r * 0.5}" font-family="Onest" font-weight="800" font-size="${r * 0.15}" fill="#1D3A47" text-anchor="middle">cmH₂O</text>`;
  return s;
}

// ---------------------------------------------------------------- um quadro
function seek(t) {
  desenhaFundo(t);
  let alvo = null, laser = false, tremor = 0, flash = 0, corFlash = '255,255,255';
  const quer = (a) => { laser = true; alvo = a; };
  let s = '', h = '', sobre = '';
  const cam = camera(t);
  const P = NA_TELA(cam);
  const est = estado(t);
  const fim = t >= C.fim[0] - 0.1;

  // ---- título do gancho
  {
    const fora = surge(t, C.regra[0] - 0.15, 0.25);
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
  if (visorOp > 0.01) {
    let e = '';
    e += cabecaBase(est) + torax(est) + esofago(est.esoAberto) + traqueia(est) + cabecaFrente(est);
    // a encruzilhada: traqueia acende em lima, esôfago em laranja
    if (em(t, 'encruzilhada')) {
      const u1 = surge(t, W.traqueiaE, 0.3), u2 = surge(t, W.esofagoE, 0.3);
      e += `<path d="M${TRAQ_X} 500 L${TRAQ_X} 700" stroke="${LIMA}" stroke-width="80" opacity="${0.35 * u1}" stroke-linecap="round"/>`;
      e += `<path d="${D(R_ESO_C.p.slice(0, 40))}" fill="none" stroke="#FFB36B" stroke-width="60" opacity="${0.4 * u2}" stroke-linecap="round"/>`;
      const bif = surge(t, W.encruzilhada, 0.5);
      e += seta([[565, 300], [566, 370], [580, 430], [600, 480], [605, 560]], LIMA, bif * 1, 10) + seta([[565, 300], [560, 370], [548, 430], [536, 490], [528, 560]], '#FFB36B', bif, 10);
    }
    // a ventilação com máscara: partículas de ar para a traqueia e para o esôfago; o conteúdo que reflui
    if (em(t, 'mascara')) {
      const ap = est.aperto;
      e += particulas(R_AR_D, t, W.ventila, { n: 8, v: 330, op: ap, ate: 0.95 }) + particulas(R_AR_E, t, W.ventila + 0.3, { n: 8, v: 330, op: ap, ate: 0.95 });
      e += particulas(R_AR_G, t, W.estomago - 0.6, { n: 12, v: 420, op: ap * surge(t, W.pulmaoM, 0.3) * (1 - surge(t, W.devolve, 0.2)), ate: 0.97 });
      if (t >= W.devolve) {
        const u = anda(t, W.devolve, W.traqueiaM + 0.3 - W.devolve);
        e += `<path d="${D(trecho(R_REFLUXO, Math.max(0, u * R_REFLUXO.L - 260), u * R_REFLUXO.L))}" fill="none" stroke="${COR.gastrico}" stroke-width="26" stroke-linecap="round" opacity=".95"/>`;
      }
    }
    // a ventilação pelo tubo (ar entrando e voltando pela folga quando não há balonete)
    if (em(t, 'vazamento')) {
      const u = surge(t, W.arV, 0.3);
      e += particulas(R_TUBO_AR, t, W.arV, { n: 9, v: 300, op: u });
      const ida = [[TRAQ_X - 28, 760], [TRAQ_X - 28, 640], [TRAQ_X - 26, 560], [590, 480]], volta = [[TRAQ_X + 28, 760], [TRAQ_X + 28, 640], [TRAQ_X + 26, 560], [612, 480]];
      e += seta(ida, '#FFFFFF', anda(t, W.vaza, 0.6) * (1 - surge(t, W.secrecao, 0.3)), 7) + seta(volta, '#FFFFFF', anda(t, W.vaza + 0.2, 0.6) * (1 - surge(t, W.secrecao, 0.3)), 7);
      for (let k = 0; k < 6; k++) {
        const u2 = clamp((t - W.secrecao - k * 0.3) / 1.6);
        if (u2 > 0 && u2 < 1) { const q = ponto(R_SECRE, u2 * R_SECRE.L); e += `<path d="M${q.x} ${q.y - 16} Q${q.x + 10} ${q.y} ${q.x} ${q.y + 8} Q${q.x - 10} ${q.y} ${q.x} ${q.y - 16} Z" fill="${COR.secrecao}" stroke="#A99A2E" stroke-width="2"/>`; }
      }
      if (t >= W.pulmaoV) e += `<ellipse cx="460" cy="1015" rx="${46 * surge(t, W.pulmaoV, 0.4)}" ry="${30 * surge(t, W.pulmaoV, 0.4)}" fill="${COR.secrecao}" opacity=".55"/>`;
    }
    // o balonete selando: as gotas param em cima dele
    if (em(t, 'balonete') && t >= W.sela) {
      const yc = est.cuffY - 40;
      for (let k = 0; k < 4; k++) e += `<path d="M${TRAQ_X - 22 + k * 14} ${yc - 8} q5 8 0 12 q-5 -4 0 -12 Z" fill="${COR.secrecao}" opacity="${surge(t, W.sela + k * 0.1, 0.3)}"/>`;
    }
    // ar entrando nos pulmões ventilados pelo tubo
    if (t >= C.balonete[0] && t < C.resumo[0] && est.s >= S_NORMAL - 2 && est.via === 'traq' && !em(t, 'capno')) {
      const ap = ciclo(t, 2.4);
      e += particulas(R_AR_D2, t, 0, { n: 4, v: 240, op: ap * 0.9 });
      if (!em(t, 'seletiva') || t < W.soUm) e += particulas(R_AR_E2, t, 0.2, { n: 4, v: 240, op: ap * 0.9 });
    }
    // CO2 saindo pelo tubo (capnografia)
    if (em(t, 'capno') && t < W.semCurva) {
      const ex = ((t / 3) % 1 + 1) % 1 < 0.5 ? 1 : 0;
      e += particulas(R_CO2, t, 0, { n: 10, v: 300, cor: COR.co2, op: ex * surge(t, W.expirado, 0.4) });
    }
    // o tubo, o balonete, o balão piloto, a lâmina, a máscara
    e += tubo(est) + piloto(est) + lamina(est.lamina, est.lev) + mascara(est.mascara, est.aperto, est.o2);
    // o laser e as marcações do mundo
    s += `<g transform="translate(${VISOR.x + VISOR.w / 2} ${VISOR.y + VISOR.h / 2}) scale(${cam.z.toFixed(4)}) translate(${-cam.cx.toFixed(2)} ${-cam.cy.toFixed(2)})">${e}</g>`;
  }

  // ---- marcações de cada fala (pílulas, setas, inserções, monitor)
  const r = marcas(t, est, cam, P, quer);
  s += r.s; sobre += r.sobre || ''; h += r.h; flash = Math.max(flash, r.flash || 0); tremor = Math.max(tremor, r.tremor || 0); if (r.corFlash) corFlash = r.corFlash;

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

  // ---- cartão da peça, que voa para a barra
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
      const x = lerp(540, hx, voa), y = lerp(640, hy, voa), sc = lerp(nome.length > 11 ? 0.78 : 1, 0.14, voa) * ent;
      p.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${sc}) rotate(${(1 - clamp(ent)) * 10}deg)`;
      p.style.opacity = 1 - clamp((voa - 0.75) / 0.25);
      p.style.filter = `blur(${Math.sin(Math.PI * voa) * 6}px)`;
      veu = clamp(ent) * (1 - voa);
    });
    p.style.visibility = mostra ? 'visible' : 'hidden';
    $('scrim').style.opacity = veu * 0.9;
  }

  // ---- barra das peças (vai se preenchendo até o resumo)
  {
    const hud = $('hud');
    const e = surge(t, C.mascara[0] - 0.2, 0.4) * (1 - surge(t, C.fim[0] - 0.1, 0.3));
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
  for (const tt of [W.parada, W.devolve, W.escorrega, W.despenca, W.comprime, W.cai, W.bronquio]) { if (t >= tt && t < tt + 0.5) { const u = (t - tt) / 0.5; y -= 70 * Math.sin(Math.PI * u); } }
  const auscultando = (t >= W.ausculta + 0.2 && t < C.capno[0] + 0.1) || (t >= W.auscultaM + 0.2 && t < W.hemitorax + 0.4);
  if (auscultando) { y += 6 * Math.sin(t * 14); estica *= 0.96; }
  let olhar = [Math.sin(t * 0.9) * 4, Math.sin(t * 0.7) * 3];
  if (alvo) { const dx = alvo[0] - x, dy = y - alvo[1]; olhar = [clamp(dx / 9, -30, 30), clamp(dy / 16, -12, 24)]; yaw += clamp(dx / 2600, -0.3, 0.3); }
  if (auscultando) olhar = [0, -10];
  const tA = Math.max(0, t - 0.08), tB = Math.min(T.duracao, t + 0.08);
  const vxy = [(trajeto(tB).x - trajeto(tA).x) / 0.16, (trajeto(tB).y - trajeto(tA).y) / 0.16];
  const pend = [clamp(vxy[1] * 0.0005, -0.7, 0.7) + 0.06 * Math.sin(2 * Math.PI * t / 1.5), clamp(-vxy[0] * 0.0006, -0.8, 0.8) + 0.05 * Math.sin(2 * Math.PI * t / 1.7) - roll * 1.2];
  if (bot) { bot.pose({ x, y, tamanho: tr.tam, yaw, roll, estica, olhar, olho: [lw, lh, arco], pisca: pisca(t, cara), boca, pendulo: pend }); palco.render(); }

  // ---- laser
  {
    const l = $('laser');
    const naCarta = T_CARTA.some((t0) => t >= t0 - 0.05 && t < t0 + CARTAO + 0.25);
    if (!laser || !alvo || !bot || tr.movendo || naCarta || SEM_LASER || auscultando || fim) l.innerHTML = '';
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
  for (const tt of [W.devolve, W.escorrega, W.comprime, W.bronquio, W.cai]) { const dd = t - tt; if (dd >= 0 && dd < 0.3) { tremor = Math.max(tremor, 10 * (1 - dd / 0.3)); flash = Math.max(flash, 0.2 * (1 - dd / 0.3)); corFlash = '255,77,87'; } }
  { const dd = t - W.parada; if (dd >= 0 && dd < 0.6) { tremor = Math.max(tremor, 18 * (1 - dd / 0.6)); flash = Math.max(flash, 0.55 * (1 - dd / 0.6)); corFlash = '255,77,87'; } }
  for (let k = 0; k < 3; k++) { const dd = t - (0.05 + k * 2.5); if (dd >= 0 && dd < 0.25) { flash = Math.max(flash, 0.16 * (1 - dd / 0.25)); corFlash = '255,77,87'; tremor = Math.max(tremor, 5 * (1 - dd / 0.25)); } }
  { const dd = t - W.antes; if (dd >= 0 && dd < 0.3) { flash = Math.max(flash, 0.3 * (1 - dd / 0.3)); corFlash = '255,255,255'; } }
  { const dd = t - W.minutosS; if (dd >= 0 && dd < 0.3) { flash = Math.max(flash, 0.25 * (1 - dd / 0.3)); corFlash = '255,255,255'; } }
  $('mundo').style.transform = tremor > 0.3 ? `translate(${Math.sin(t * 91) * tremor}px, ${Math.cos(t * 77) * tremor * 0.7}px) rotate(${Math.sin(t * 53) * tremor * 0.04}deg)` : 'none';
  $('flash').style.background = `rgba(${corFlash},${flash})`;
  return Promise.resolve();
}

// ---------------------------------------------------------------- as marcações de cada fala
function marcas(t, est, cam, P, quer0) {
  const quer = (a) => quer0([clamp(a[0], 70, 1010), clamp(a[1], 270, 985)]);
  let s = '', h = '', sobre = '';
  const out = { flash: 0, tremor: 0 };
  const MON = { x: 712, y: 270, w: 312, h: 206 };
  const m = sinais(t);
  const mostraMon = (R, op, opts) => { if (op > 0.01) s += `<g opacity="${clamp(op)}" transform="translate(${R.x + R.w / 2} ${R.y + R.h / 2}) scale(${(0.7 + 0.3 * clamp(op)).toFixed(3)}) translate(${-(R.x + R.w / 2)} ${-(R.y + R.h / 2)})">${monitor(t, R, m, opts)}</g>`; };
  const tag = (x, y) => [clamp(x, 140, 940), clamp(y, 300, 960)];

  // gancho: o monitor grande, alarme, SpO2 caindo e a parada
  if (t < C.regra[0] + 0.4) {
    const u = anda(t, C.regra[0] - 0.1, 0.5);
    const R = { x: lerp(640, MON.x, u), y: lerp(380, MON.y, u), w: lerp(390, MON.w, u), h: lerp(360, MON.h, u) };
    mostraMon(R, pop(t, 0.0, 0.35), { grande: u < 0.5 });
    h += ptag(t, W.parar, `${IC.alerta} APNEIA`, 230, 330, { cls: 'alerta', tam: 34, ate: C.regra[0] - 0.2 });
    h += chip(t, W.parada + 0.05, 'PARADA CARDÍACA', 820, 800, { cls: 'alerta', tam: 34, ate: C.regra[0] - 0.2, rot: -3 });
    quer(t >= W.parada ? [820, 800] : t >= W.minutosG ? [835, 560] : P([440, 900]));
  }
  // regra: a barra de O2 no sangue esvaziando ao lado do monitor
  if (em(t, 'regra')) {
    mostraMon(MON, 1, {});
    const u = 1 - clamp((t - W.oxigenioR) / (W.alguem - W.oxigenioR));
    s += `<g opacity="${surge(t, W.oxigenioR - 0.3, 0.3)}"><text x="${MON.x + 4}" y="${MON.y + MON.h + 40}" font-family="Onest" font-weight="800" font-size="24" fill="#fff">O₂ NO SANGUE</text>
      <rect x="${MON.x}" y="${MON.y + MON.h + 54}" width="${MON.w}" height="30" rx="15" fill="rgba(255,255,255,.14)"/>
      <rect x="${MON.x}" y="${MON.y + MON.h + 54}" width="${MON.w * u}" height="30" rx="15" fill="${u < 0.35 ? ALERTA : '#5FD9FF'}"/></g>`;
    const pul = P([420, 900]);
    h += chip(t, W.alguem, `${IC.vento} alguém respira por ele`, 540, 930, { tam: 32 });
    quer(t >= W.respirarR ? pul : t >= W.oxigenioR ? [MON.x + MON.w / 2, MON.y + MON.h + 69] : [MON.x + 120, MON.y + 120]);
  }
  // máscara: o estômago infla e devolve; broncoaspiração
  if (em(t, 'mascara')) {
    const est0 = P([770, 1185]), pul = P([440, 1000]);
    h += ptag(t, W.bolsa, 'bolsa e máscara', ...tag(P([960, 380])[0], P([960, 380])[1] + 30), { tam: 28, ate: W.estomago - 0.1 });
    h += ptag(t, W.estomago, 'estômago inflando', est0[0] + 60, est0[1] - 120, { cls: 'alerta', tam: 28, ate: W.devolve - 0.1 });
    h += chip(t, W.traqueiaM + 0.05, `${IC.alerta} BRONCOASPIRAÇÃO`, 540, 960, { cls: 'alerta', tam: 34 });
    quer(t >= W.traqueiaM ? pul : t >= W.devolve ? P([560, 760]) : t >= W.estomago ? est0 : t >= W.pulmaoM ? P([780, 900]) : P([840, 290]));
  }
  // encruzilhada: pílulas TRAQUEIA e ESÔFAGO
  if (em(t, 'encruzilhada')) {
    const tq = P([TRAQ_X + 10, 640]), es = P([520, 640]);
    h += ptag(t, W.traqueiaE, 'TRAQUEIA · na frente', tq[0] + 150, Math.min(940, tq[1]), { tam: 30 });
    h += ptag(t, W.esofagoE, 'ESÔFAGO · atrás', es[0] - 140, Math.min(940, es[1] + 40), { cls: 'escura', tam: 30 });
    h += chip(t, W.encruzilhada, 'faringe: encruzilhada', 540, 300, { tam: 30, ate: W.traqueiaE - 0.1 });
    quer(t >= W.esofagoE ? es : t >= W.traqueiaE ? tq : P([565, 420]));
  }
  // tubo às cegas: escorrega para o esôfago
  if (em(t, 'tubo')) {
    const ponta = est.s > 0 ? P([ponto(est.via === 'eso' ? R_ESO : R_TRAQ, est.s).x, ponto(est.via === 'eso' ? R_ESO : R_TRAQ, est.s).y]) : P([700, 300]);
    h += chip(t, W.cegas, 'às cegas', 540, 300, { tam: 32, ate: W.escorrega - 0.05 });
    h += chip(t, W.esofagoT, `${IC.x} TUBO NO ESÔFAGO`, 540, 930, { cls: 'alerta', tam: 34 });
    quer(ponta);
  }
  // laringoscópio: lâmina, valécula, a glote aparece (visão do operador)
  if (em(t, 'laringoscopio')) {
    const lam = P([622, 430]), gl = P([TRAQ_X, 545]);
    h += ptag(t, W.lingua, 'língua', ...tag(P([700, 330])[0], P([700, 330])[1] + 40), { cls: 'escura', tam: 26, ate: W.enxergar - 0.1 });
    h += ptag(t, W.epiglote, 'epiglote', ...tag(P([660, 400])[0] + 70, P([660, 400])[1] + 10), { cls: 'escura', tam: 26, ate: W.enxergar - 0.1 });
    h += ptag(t, W.lamina, 'lâmina na valécula', ...tag(lam[0] + 140, lam[1] + 60), { tam: 26, ate: W.enxergar - 0.1 });
    const vis = janela(t, W.enxergar - 0.1, W.laringoscopio - 0.2, 0.3);
    if (FOTOS.glote) h += foto(t, 'glote', { x: 80, y: 280, w: 380, h: 300 }, W.enxergar - 0.1, W.laringoscopio - 0.2, { rotulo: 'glote real' });
    else s += insercao(260, 430, 150, vis, glote(260, 430, 150, 0.8), { rotulo: 'VISÃO DO LARINGOSCÓPIO' });
    h += ptag(t, W.pregas, 'pregas vocais', ...tag(gl[0] + 150, gl[1]), { tam: 26, ate: W.laringoscopio - 0.2 });
    quer(t >= W.pregas ? gl : t >= W.lamina ? lam : t >= W.epiglote ? P([630, 410]) : t >= W.lingua ? P([680, 320]) : P([830, 220]));
  }
  // apneia: monitor com SpO2 despencando e cronômetro
  if (em(t, 'apneia')) {
    mostraMon(MON, pop(t, C.apneia[0], 0.35), {});
    h += chip(t, W.apneia, `${IC.timer} apneia`, 300, 330, { cls: 'alerta', tam: 34 });
    quer(t >= W.saturacaoA ? [MON.x + 70, MON.y + 140] : t >= W.apneia ? [300, 330] : P([TRAQ_X, 545]));
  }
  // pré-oxigenação: volta no tempo, O2 a 100% por 3 minutos, N2 sai do alvéolo e O2 entra; depois a apneia segura a SpO2
  if (em(t, 'preox')) {
    h += chip(t, W.antes - 0.05, `${IC.rewind} ANTES`, 540, 310, { tam: 40, ate: W.respiraP + 0.3 });
    h += ptag(t, W.cem, 'O₂ a 100%', ...tag(P([980, 470])[0], P([980, 470])[1] + 10), { tam: 30, ate: W.trocando - 0.1 });
    h += ptag(t, W.tres, `${IC.timer} 3 minutos`, ...tag(P([980, 470])[0], P([980, 470])[1] + 70), { tam: 30, ate: W.trocando - 0.1 });
    const al = clamp((t - W.trocando) / (W.oxigenioP + 0.3 - W.trocando));
    s += insercao(300, 640, 200, janela(t, W.trocando - 0.2, W.oxigenioP + 0.5, 0.3), alveolo(t, 300, 640, 200, al), { rotulo: 'ALVÉOLO' });
    if (t >= W.trocando - 0.2 && t < W.oxigenioP + 0.8) s += `<path d="M${P([420, 900])[0]} ${P([420, 900])[1]} L470 700" stroke="${LIMA}" stroke-width="4" stroke-dasharray="10 8" opacity="${janela(t, W.trocando - 0.2, W.oxigenioP + 0.5, 0.3)}"/>`;
    mostraMon(MON, surge(t, W.oxigenioP - 0.1, 0.3), {});
    h += chip(t, W.oxigenioP + 0.2, `${IC.check} apneia com reserva`, 540, 930, { tam: 32, ate: W.preox - 0.1 });
    quer(t >= W.oxigenioP ? [MON.x + 70, MON.y + 140] : t >= W.nitrogenio ? [300, 640] : t >= W.respiraP ? P([880, 300]) : [540, 310]);
  }
  // vazamento: folga entre tubo e traqueia, ar volta e a secreção desce
  if (em(t, 'vazamento')) {
    const fo = P([TRAQ_X + 28, 680]);
    h += ptag(t, W.fino, 'folga', ...tag(fo[0] + 110, fo[1]), { cls: 'alerta', tam: 30 });
    h += ptag(t, W.vaza, 'ar vaza em volta', ...tag(P([TRAQ_X, 470])[0] + 170, P([TRAQ_X, 470])[1] + 20), { cls: 'alerta', tam: 28, ate: W.secrecao });
    h += ptag(t, W.secrecao, 'secreção', ...tag(P([570, 560])[0] - 150, P([570, 560])[1]), { cls: 'alerta', tam: 28 });
    quer(t >= W.secrecao ? P(trechoPonta(t)) : t >= W.vaza ? P([TRAQ_X, 520]) : fo);
  }
  // balonete: infla e sela; o balão piloto fora da boca
  if (em(t, 'balonete')) {
    const cu = P([TRAQ_X + TRAQ_R, est.cuffY || 720]), pi = P(PILOTO);
    h += ptag(t, W.sela, `${IC.check} sela a traqueia`, ...tag(cu[0] + 170, cu[1]), { tam: 28, ate: W.balonete - 0.15 });
    h += ptag(t, W.sela + 0.6, 'BALÃO PILOTO', ...tag(pi[0] + 20, pi[1] + 70), { cls: 'escura', tam: 28 });
    quer(t >= W.sela + 0.6 ? pi : cu);
  }
  // isquemia: balonete cheio demais, mucosa pálida, estenose em corte transversal
  if (em(t, 'isquemia')) {
    const cu = P([TRAQ_X + TRAQ_R + est.bojo, est.cuffY || 720]);
    h += ptag(t, W.comprime, 'comprime a mucosa', ...tag(cu[0] - 300, cu[1] - 60), { cls: 'alerta', tam: 28 });
    h += ptag(t, W.corta, 'sem perfusão', ...tag(cu[0] - 300, cu[1] + 10), { cls: 'alerta', tam: 28 });
    s += insercao(860, 420, 120, surge(t, W.perfusao, 0.35), corteTraqueia(860, 420, 120, anda(t, W.estenose - 0.3, 0.9)), { borda: ALERTA, rotulo: 'CORTE DA TRAQUEIA' });
    h += chip(t, W.estenose, `${IC.alerta} ESTENOSE`, 860, 640, { cls: 'alerta', tam: 34 });
    quer(t >= W.estenose ? [860, 420] : cu);
  }
  // cufômetro: o manômetro no balão piloto, 20 a 30 cmH2O; "no dedo" não
  if (em(t, 'cufometro')) {
    const pi = P(PILOTO);
    const val = lerp(58, 25, anda(t, W.vinte, 1.6));
    const mc = [330, 560];
    const op = surge(t, W.mede - 0.1, 0.35) * (1 - surge(t, W.issoC - 0.1, 0.3));
    if (op > 0.01) {
      s += `<g opacity="${op}"><path d="M${pi[0]} ${pi[1] + 30} C${pi[0]} ${pi[1] + 200} ${mc[0] + 160} ${mc[1] + 80} ${mc[0] + 130} ${mc[1] + 60}" fill="none" stroke="#9FB4BA" stroke-width="8"/>${manometro(mc[0], mc[1], 150, val)}</g>`;
    }
    h += ptag(t, W.vinte, '20 a 30 cmH₂O', mc[0], mc[1] + 220, { tam: 32, ate: W.issoC - 0.1 });
    // "no dedo": esquema com X vermelho
    const ud = surge(t, W.apertando - 0.2, 0.3);
    if (t >= W.issoC) {
      const dc = [540, 600];
      s += insercao(dc[0], dc[1], 190, surge(t, W.issoC, 0.35), `<rect x="${dc[0] - 200}" y="${dc[1] - 200}" width="400" height="400" fill="#0B1E26"/>${dedos(dc[0], dc[1], ud * (0.5 + 0.5 * Math.abs(Math.sin(t * 5))))}`, { borda: ALERTA, rotulo: 'BALÃO PILOTO NO DEDO' });
      const ux = surge(t, W.dedo - 0.1, 0.25);
      if (ux > 0) s += `<g opacity="${ux}" transform="translate(${dc[0]} ${dc[1]}) scale(${back(ux)}) translate(${-dc[0]} ${-dc[1]})"><path d="M${dc[0] - 120} ${dc[1] - 120} L${dc[0] + 120} ${dc[1] + 120} M${dc[0] + 120} ${dc[1] - 120} L${dc[0] - 120} ${dc[1] + 120}" stroke="${ALERTA}" stroke-width="30" stroke-linecap="round"/></g>`;
      h += chip(t, W.confere, 'não se confere no dedo', 540, 330, { cls: 'alerta', tam: 32 });
    }
    quer(t >= W.issoC ? [540, 600] : t >= W.vinte ? mc : pi);
  }
  // esôfago: tubo no esôfago, SpO2 ainda alta, depois cai; a ausculta engana
  if (em(t, 'esofago')) {
    mostraMon(MON, pop(t, C.esofago[0] + 0.2, 0.35), {});
    h += chip(t, W.esofagoS, `${IC.x} tubo no esôfago`, 300, 330, { cls: 'alerta', tam: 32, ate: W.esconde - 0.1 });
    h += chip(t, W.esconde, 'SATURAÇÃO TARDIA', 330, 330, { tam: 34 });
    h += chip(t, W.minutosS - 0.05, `${IC.ffwd} minutos depois`, 540, 620, { tam: 40, ate: W.ausculta - 0.1 });
    h += ptag(t, W.engana, `${IC.estetoscopio} a ausculta engana`, 540, 960, { cls: 'alerta', tam: 30 });
    quer(t >= W.saturacaoS ? [MON.x + 70, MON.y + 140] : P([527, 640]));
  }
  // capnografia: o clímax; curva quadrada com platô a cada respiração; sem curva, lugar errado
  if (em(t, 'capno')) {
    const R = { x: 130, y: 270, w: 820, h: 300 };
    mostraMon(R, pop(t, C.capno[0], 0.4), { grande: true });
    h += ptag(t, W.respiracao, 'platô = CO₂ alveolar', 290, 640, { cls: 'escura', tam: 28, ate: W.issoK - 0.1 });
    h += ptag(t, W.gas, 'CO₂ expirado', 820, 700, { tam: 30, ate: W.issoK - 0.1 });
    if (FOTOS.capno) h += foto(t, 'capno', { x: 110, y: 610, w: 860, h: 300 }, W.issoK - 0.05, C.capno[1], { rotulo: 'capnografia real' });
    h += selo(t, W.semCurva, 'SEM CURVA,', 'LUGAR ERRADO', 540, FOTOS.capno ? 760 : 760, { alerta: true, tam: 64 });
    quer(t >= W.semCurva ? [R.x + R.w / 2, R.y + R.h * 0.8] : t >= W.desenha ? [R.x + 300, R.y + R.h * 0.8] : P([TRAQ_X, 650]));
  }
  // seletiva: o tubo desce para o brônquio principal direito; só um pulmão ventila
  if (em(t, 'seletiva')) {
    const br = P(BR_D), car = P(CARINA);
    if (t >= W.vertical - 0.1) {
      const u = surge(t, W.vertical - 0.1, 0.4);
      const v = P([CARINA[0], CARINA[1] + 120]), d = P([CARINA[0] - 60, CARINA[1] + 128]), e2 = P([CARINA[0] + 115, CARINA[1] + 115]);
      s += `<g opacity="${u}"><path d="M${car[0]} ${car[1]} L${v[0]} ${v[1]}" stroke="#fff" stroke-width="4" stroke-dasharray="10 8"/>
        <path d="M${car[0]} ${car[1]} L${d[0]} ${d[1]}" stroke="${ALERTA}" stroke-width="6"/><path d="M${car[0]} ${car[1]} L${e2[0]} ${e2[1]}" stroke="#9FB4BA" stroke-width="5"/>
        <text x="${d[0] - 10}" y="${d[1] + 40}" font-family="Bricolage Grotesque" font-weight="800" font-size="34" fill="${ALERTA}" text-anchor="middle">~25°</text>
        <text x="${e2[0] + 10}" y="${e2[1] + 40}" font-family="Bricolage Grotesque" font-weight="800" font-size="34" fill="#9FB4BA" text-anchor="middle">~45°</text></g>`;
    }
    h += chip(t, W.bronquio, 'brônquio principal direito', 540, FOTOS.seletiva && t < W.vertical - 0.2 ? 960 : 310, { cls: 'alerta', tam: 32 });
    if (FOTOS.seletiva) {
      const RS = { x: 150, y: 272, w: 780, h: 640 }, rr = FOTOS.seletiva.recorte;
      const t0 = W.bronquio - 0.05, t1 = W.vertical - 0.2;
      h += foto(t, 'seletiva', RS, t0, t1, { rotulo: 'raio-X real', recorte: rr });
      const a1 = [RS.x + (FOTOS.seletiva.ponta[0] - rr[0]) / (rr[2] - rr[0]) * RS.w, RS.y + (FOTOS.seletiva.ponta[1] - rr[1]) / (rr[3] - rr[1]) * RS.h];
      if (t >= t0 + 0.4 && t < t1 + 0.2) h += anelHTML(a1[0], a1[1], 34 * back(clamp((t - t0 - 0.4) / 0.4)), ALERTA, surge(t, t0 + 0.4, 0.3) * (1 - surge(t, t1, 0.2)));
      h += ptag(t, t0 + 0.5, 'ponta no brônquio direito', a1[0] + 230, a1[1] - 70, { cls: 'alerta', tam: 28, ate: t1 });
    }
    const pd = P([400, 880]), pe = P([800, 880]);
    h += ptag(t, W.soUm, 'D ventila', pd[0], pd[1] - 20, { tam: 28 });
    h += ptag(t, W.soUm + 0.25, 'E colapsa', pe[0], pe[1] - 20, { cls: 'alerta', tam: 28 });
    const fotoSel = FOTOS.seletiva && t >= W.bronquio - 0.05 && t < W.vertical - 0.1;
    if (fotoSel) { const RS = { x: 150, y: 272, w: 780, h: 640 }, rr = FOTOS.seletiva.recorte; quer(t >= W.bronquio + 0.35 ? [RS.x + (FOTOS.seletiva.ponta[0] - rr[0]) / (rr[2] - rr[0]) * RS.w, RS.y + (FOTOS.seletiva.ponta[1] - rr[1]) / (rr[3] - rr[1]) * RS.h] : [540, 960]); }
    else quer(t >= W.soUm ? pe : t >= W.vertical ? br : t >= W.bronquio ? br : car);
  }
  // marca: a régua do tubo na comissura, 21 e 23 cm; ausculta; o raio-X real com a ponta acima da carina
  if (em(t, 'marca')) {
    const lab = P([805, 292]);
    h += ptag(t, W.comissura, 'comissura labial', ...tag(lab[0] - 40, lab[1] - 150), { tam: 28, ate: W.auscultaM - 0.3 });
    h += chip(t, W.mulher, 'MULHER ~21 cm', 300, 820, { tam: 34, ate: W.auscultaM - 0.3 });
    h += chip(t, W.homem, 'HOMEM ~23 cm', 780, 820, { tam: 34, ate: W.auscultaM - 0.3 });
    h += ptag(t, W.auscultaM + 0.2, `${IC.estetoscopio} os dois hemitórax`, 540, 320, { tam: 30, ate: W.issoM - 0.1 });
    const RX = { x: 170, y: 262, w: 740, h: 700 };
    if (FOTOS.rx) {
      h += foto(t, 'rx', RX, W.raiox - 0.1, C.resumo[0] - 0.15, { rotulo: 'raio-X real', recorte: FOTOS.rx.recorte });
      const rr = FOTOS.rx.recorte;
      const RXP = ([fx, fy]) => [RX.x + (fx - rr[0]) / (rr[2] - rr[0]) * RX.w, RX.y + (fy - rr[1]) / (rr[3] - rr[1]) * RX.h];
      const a1 = RXP(FOTOS.rx.ponta);
      // a carina não é nítida nesta radiografia: marca-se só a ponta do tubo, com a distância de referência
      if (t >= W.pontaM) h += anelHTML(a1[0], a1[1], 34 * back(clamp((t - W.pontaM) / 0.4)), LIMA, surge(t, W.pontaM, 0.3) * (1 - surge(t, C.resumo[0] - 0.15, 0.25)));
      h += ptag(t, W.pontaM + 0.1, 'ponta do tubo', ...tag(a1[0] + 190, a1[1] - 10), { tam: 30 });
      h += chip(t, W.acima, 'cerca de 5 cm acima da carina', 540, 340, { tam: 32 });
      quer(t >= W.acima ? [540, 340] : t >= W.pontaM ? a1 : [RX.x + RX.w / 2, RX.y + 200]);
    } else {
      // sem foto aberta: a ponta e a carina no próprio esquema
      const pt = P([TRAQ_X, ponto(R_TRAQ, est.s).y]), ca = P(CARINA);
      h += ptag(t, W.pontaM, 'ponta do tubo', pt[0] + 170, pt[1], { tam: 26 });
      h += ptag(t, W.carina, 'carina', ca[0] + 140, ca[1] + 30, { cls: 'escura', tam: 26 });
      quer(t >= W.carina ? ca : t >= W.pontaM ? pt : t >= W.auscultaM ? P([420, 900]) : t >= W.mulher ? lab : lab);
    }
    if (t < W.raiox - 0.1) quer(t >= W.homem ? [780, 820] : t >= W.mulher ? [300, 820] : lab);
  }
  // resumo: as peças no lugar, cada uma acende quando é dita
  if (t >= C.resumo[0] - 0.05 && t < C.fim[0] - 0.1) {
    mostraMon(MON, surge(t, C.resumo[0], 0.3), {});
    const alvos = [P([830, 240]), [MON.x + 70, MON.y + 120], P([TRAQ_X + 40, est.cuffY || 720]), P(PILOTO), [MON.x + 150, MON.y + 170], P([805, 292])];
    const nomes = ['laringoscópio', 'pré-oxigenação', 'balonete', 'cufômetro', 'capnografia', 'marca do tubo'];
    const pos = [[230, 360], [520, 360], [880, 700], [880, 560], [520, 560], [230, 560]];
    W.rs.forEach((tt, i) => { h += ptag(t, tt, `${i + 1} · ${nomes[i]}`, pos[i][0], pos[i][1] + (i === 2 ? 80 : 0), { tam: 26, ate: W.cada - 0.1 }); });
    h += selo(t, W.cada, 'cada peça,', 'uma falha resolvida', 540, 640, { tam: 62 });
    const k = W.rs.filter((x) => x <= t + 0.05).length - 1;
    quer(t >= W.cada ? [540, 640] : k >= 0 ? alvos[k] : P([600, 500]));
  }
  // foto real grande cobrindo o visor: a etiqueta ESQUEMA sai
  out.fotoGrande = (FOTOS.rx && t >= W.raiox - 0.1 && t < C.resumo[0]) || (FOTOS.seletiva && t >= W.bronquio - 0.05 && t < W.vertical - 0.1);
  out.s = s; out.h = h; out.sobre = sobre;
  return out;
}
// onde está a gota de secreção mais adiantada (para o laser)
function trechoPonta(t) {
  const u2 = clamp((t - W.secrecao) / 1.6);
  const q = ponto(R_SECRE, u2 * R_SECRE.L);
  return [q.x, q.y];
}

window.seek = seek;
window.ready = (async () => {
  await document.fonts.ready;
  await Promise.all(Object.values(FOTOS).map((f) => new Promise((ok) => { const im = new Image(); im.onload = ok; im.onerror = ok; im.src = f.src; })));
  bot = await carregarMedbot(palco, '../../_personagem/web/medbot.glb');
  seek(0);
})();
