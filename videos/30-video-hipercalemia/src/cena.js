// "Hipercalemia no ECG em 5 passos": molde clássico do kit (estilo da TC de crânio). Gancho, a lista dos 5 passos que voa para a
// barra, a regra de ouro (o eletro se apaga de trás pra frente) e um capítulo por passo, cada um com o eletro real recortado na
// derivação do achado (FOTOS) ou, sem foto aberta, o traçado em ESQUEMA desenhado por código sobre papel milimetrado. Um termômetro
// de potássio ao lado do visor sobe a cada capítulo. Tudo em função do tempo (window.seek(t)).
import { criarPalco, carregarMedbot } from '../../_personagem/web/medbot-3d.js';

const T = window.TEMPOS;
const FPS = T.fps;
window.FPS = FPS;
window.DURATION = T.duracao;
const $ = (id) => document.getElementById(id);
const LIMA = '#C1FF72', ALERTA = '#FF4D57', AMARELO = '#FFC94A';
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
  salvar: SVG('<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>'),
  seguir: SVG('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/>'),
  telefone: SVG('<path d="M13 2a9 9 0 0 1 9 9"/><path d="M13 6a5 5 0 0 1 5 5"/><path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>'),
  pulso: SVG('<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>'),
};

// ---------------------------------------------------------------- tempos-chave
const W = {
  potassioG: PAL('gancho', 'potassio'), laboratorio: PAL('gancho', 'laboratorio'), ligar: PAL('gancho', 'ligar'),
  mn: [['t', 1], ['p', 1], ['qrs', 1], ['bradicardia', 1], ['onda', 1]].map(([w, n]) => PAL('gancho-2', w, n)),
  tras: PAL('regra', 'tras'), repol: PAL('regra', 'repolarizacao'), atrio: PAL('regra', 'atrio'), ventriculo: PAL('regra', 'ventriculo'),
  alta: PAL('cap-t', 'alta'), pontiaguda: PAL('cap-t', 'pontiaguda'), base: PAL('cap-t', 'base'), tenda: PAL('cap-t', 'tenda'), cincoT: PAL('cap-t', 'cinco'), v2: PAL('cap-t', 'v2'),
  achata: PAL('cap-p', 'achata'), alargaP: PAL('cap-p', 'alarga'), desaparece: PAL('cap-p', 'desaparece'), pr: PAL('cap-p', 'pr'), parando: PAL('cap-p', 'parando'), seis: PAL('cap-p', 'seis'),
  alargaQ: PAL('cap-qrs', 'alarga'), bizarro: PAL('cap-qrs', 'bizarro'), bloqueio: PAL('cap-qrs', 'bloqueio'), sete: PAL('cap-qrs', 'sete'),
  bradi: PAL('cap-bradi', 'bradicardia'), juncional: PAL('cap-bradi', 'juncional'), bloqueioB: PAL('cap-bradi', 'bloqueio'),
  sinusoidal: PAL('cap-seno', 'sinusoidal'), funde: PAL('cap-seno', 'funde'), fibrilacao: PAL('cap-seno', 'fibrilacao'), assistolia: PAL('cap-seno', 'assistolia'), minutos: PAL('cap-seno', 'minutos'),
  rs: [['t', 1], ['p', 1], ['qrs', 1], ['bradicardia', 1], ['onda', 1]].map(([w, n]) => PAL('resumo', w, n)),
  gluconato: PAL('resumo', 'gluconato'),
};

// ---------------------------------------------------------------- os 5 capítulos: cena, nome na barra, subtítulo do cartão, alerta
const CAPS = [
  ['cap-t', 'T apiculada', 'K⁺ > 5,5', false], ['cap-p', 'P some', 'PR longo · K⁺ > 6,5', false], ['cap-qrs', 'QRS largo', 'K⁺ > 7', false],
  ['cap-bradi', 'Bradi', 'juncional · BAV', false], ['cap-seno', 'Sinusoidal', 'pré-parada', true],
];
const CARTAO = 0.78;
const ini = (c) => C[c][0] + CARTAO;          // o conteúdo do capítulo começa quando o cartão voa
const T_VOA = C.regra[0] - 0.12;

// ---------------------------------------------------------------- o traçado em esquema (papel milimetrado, 25 mm/s, 10 mm/mV)
// estado: pA (amplitude da P, mV), pW (largura da P), pr (s), qW (largura do QRS; 1 = normal), tA (amplitude da T, mV), tN (T estreita, 0 a 1),
// fc (bpm), seno (0 a 1: QRS e T fundidos numa onda só), caos (fibrilação), reto (assistolia)
const NORMAL = { pA: 0.15, pW: 1, pr: 0.16, qW: 1, tA: 0.3, tN: 0, fc: 72, seno: 0, caos: 0, reto: 0 };
const g = (x, c, s) => Math.exp(-Math.pow((x - c) / s, 2));
function batimento(x, e) {
  const qrsD = 0.09 * e.qW, qrs0 = e.pr;
  const tC = qrs0 + qrsD + 0.16 + 0.03 * e.qW;
  let v = e.pA * g(x, 0.06, 0.028 * e.pW);
  v += -0.12 * g(x, qrs0 + 0.012 * e.qW, 0.01 * e.qW) + 1.25 * g(x, qrs0 + 0.04 * e.qW, 0.013 * e.qW) - 0.32 * g(x, qrs0 + 0.07 * e.qW, 0.014 * e.qW);
  if (e.qW > 1.3) v += 0.35 * (e.qW - 1) * g(x, qrs0 + 0.1 * e.qW, 0.03 * e.qW);   // QRS bizarro: entalhe e cauda larga
  v += e.tA * g(x, tC, lerp(0.07, 0.04, e.tN));
  if (e.seno > 0) { const per = 60 / e.fc; v = lerp(v, 0.9 * Math.sin(2 * Math.PI * (x - qrs0) / per), e.seno); }
  return v;
}
function sinal(tt, e) {
  if (e.reto >= 1) return 0.015 * Math.sin(tt * 3);
  const per = 60 / e.fc;
  let v = batimento(((tt % per) + per) % per, e);
  if (e.caos > 0) v = lerp(v, 0.55 * Math.sin(tt * 37) + 0.35 * Math.sin(tt * 61 + 1) + 0.2 * Math.sin(tt * 23 + 2), e.caos);
  return v * (1 - e.reto);
}
function papel(R, mm, { cor = '#F2B8C0', fundo = '#FFF5F6' } = {}) {
  let s = `<rect x="${R.x}" y="${R.y}" width="${R.w}" height="${R.h}" fill="${fundo}"/>`;
  for (let x = R.x; x <= R.x + R.w; x += mm) { const k = Math.round((x - R.x) / mm); s += `<path d="M${x.toFixed(1)} ${R.y} V${R.y + R.h}" stroke="${cor}" stroke-width="${k % 5 ? 0.8 : 2}" opacity="${k % 5 ? 0.55 : 0.9}"/>`; }
  for (let y = R.y; y <= R.y + R.h; y += mm) { const k = Math.round((y - R.y) / mm); s += `<path d="M${R.x} ${y.toFixed(1)} H${R.x + R.w}" stroke="${cor}" stroke-width="${k % 5 ? 0.8 : 2}" opacity="${k % 5 ? 0.55 : 0.9}"/>`; }
  return s;
}
function tracado(R, mm, e, { x0 = 0, vis = 1, cor = '#1A1A1A', larg = 4, base = 0.62 } = {}) {
  const pxs = 25 * mm, pxmv = 10 * mm, yb = R.y + R.h * base;
  const n = Math.max(2, Math.floor(R.w * vis / 2));
  let d = '';
  for (let i = 0; i <= n; i++) { const px = R.x + i * 2; const tt = x0 + (px - R.x) / pxs; d += (i ? ' L' : 'M') + `${px.toFixed(1)} ${(yb - sinal(tt, e) * pxmv).toFixed(1)}`; }
  return `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${larg}" stroke-linejoin="round" stroke-linecap="round"/>`;
}
const ondaXY = (R, mm, e, tt, x0 = 0, base = 0.62) => [R.x + (tt - x0) * 25 * mm, R.y + R.h * base - sinal(tt, e) * 10 * mm];
const mixE = (a, b, u) => Object.fromEntries(Object.keys(a).map((k) => [k, lerp(a[k], b[k], clamp(u))]));
const E_T = { ...NORMAL, tA: 1.25, tN: 1 };
const E_P = { ...E_T, pA: 0.02, pW: 1.8, pr: 0.26 };
const E_Q = { ...E_P, pA: 0, qW: 2.4, tA: 1.0 };
const E_B = { ...E_Q, fc: 38 };
const E_S = { ...E_B, fc: 60, seno: 1 };

// ---------------------------------------------------------------- eletro real no visor, com zoom (v = { z, fx, fy }); devolve o mapa imagem -> tela
function fotoVisor(R, id, v) {
  const f = FOTOS[id];
  const [iw, ih] = f.tam, [a, b, c, d] = f.recorte || [0, 0, 1, 1];
  const rw = iw * (c - a), rh = ih * (d - b);
  const s = (f.cabe ? Math.min(R.w / rw, R.h / rh) : Math.max(R.w / rw, R.h / rh)) * v.z;
  // v.fx, v.fy: o ponto do recorte (0 a 1) que fica no centro do visor
  const left = R.w / 2 - (v.fx * rw + a * iw) * s, top = R.h / 2 - (v.fy * rh + b * ih) * s;
  const html = `<div style="position:absolute;inset:0;background:#fff"></div><div style="position:absolute;left:${left}px;top:${top}px;width:${iw * s}px;height:${ih * s}px;background:url(${f.src}) 0 0/100% 100% no-repeat;clip-path:inset(${b * 100}% ${(1 - c) * 100}% ${(1 - d) * 100}% ${a * 100}%)"></div>`;
  return { html, P: (nx, ny) => [R.x + left + nx * iw * s, R.y + top + ny * ih * s] };
}
function vista(t, ks) {
  if (t <= ks[0][0]) return { z: ks[0][1], fx: ks[0][2], fy: ks[0][3] };
  for (let i = 0; i < ks.length - 1; i++) {
    const a = ks[i], b = ks[i + 1];
    if (t <= b[0]) { const u = vaivem((t - a[0]) / (b[0] - a[0])); return { z: lerp(a[1], b[1], u), fx: lerp(a[2], b[2], u), fy: lerp(a[3], b[3], u) }; }
  }
  const k = ks[ks.length - 1];
  return { z: k[1], fx: k[2], fy: k[3] };
}

// ---------------------------------------------------------------- desenho sobre o eletro
function curva(pts, fechada = true) {
  const n = pts.length, f = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  let d = `M${f(pts[0])}`;
  const N = fechada ? n : n - 1;
  for (let i = 0; i < N; i++) {
    const p1 = pts[i], p2 = pts[(i + 1) % n];
    const p0 = !fechada && i === 0 ? p1 : pts[(i - 1 + n) % n];
    const p3 = !fechada && i + 2 >= n ? p2 : pts[(i + 2) % n];
    d += ` C${f([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${f([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${f(p2)}`;
  }
  return fechada ? d + ' Z' : d;
}
function contorno(pts, u, { cor = LIMA, fechada = true, larg = 6, preenche = 0.16 } = {}) {
  if (u <= 0) return '';
  const d = curva(pts, fechada);
  const dash = u < 1 ? `pathLength="1" stroke-dasharray="${u.toFixed(3)} 1.01"` : '';
  const fill = fechada && preenche > 0 ? `<path d="${d}" fill="${cor}" opacity="${(preenche * clamp((u - 0.7) / 0.3)).toFixed(3)}"/>` : '';
  return `${fill}<path d="${d}" fill="none" stroke="${cor}" stroke-width="${larg}" stroke-linecap="round" stroke-linejoin="round" ${dash} class="${cor === ALERTA ? 'neon-v' : 'neon'}"/>`;
}
const anel = (x, y, r, t, t0, cor = LIMA) => {
  if (t < t0) return '';
  const e = back((t - t0) / 0.35), ritmo = ((t - t0) * 1.6) % 1;
  return `<circle cx="${x}" cy="${y}" r="${r * e}" fill="none" stroke="${cor}" stroke-width="6" class="${cor === ALERTA ? 'neon-v' : 'neon'}"/>
    <circle cx="${x}" cy="${y}" r="${r * (1 + 0.6 * ritmo)}" fill="none" stroke="${cor}" stroke-width="4" opacity="${(1 - ritmo) * 0.8}"/>`;
};
const regua = (a, b, u, cor = LIMA, txt = '') => {
  if (u <= 0) return '';
  const x2 = lerp(a[0], b[0], clamp(u)), y2 = lerp(a[1], b[1], clamp(u));
  return `<path d="M${a[0]} ${a[1] - 14} V${a[1] + 14} M${a[0]} ${a[1]} L${x2} ${y2} M${x2} ${y2 - 14} V${y2 + 14}" stroke="${cor}" stroke-width="5" stroke-linecap="round" class="${cor === ALERTA ? 'neon-v' : 'neon'}"/>
    ${txt && u >= 1 ? `<text x="${(a[0] + b[0]) / 2}" y="${a[1] - 22}" font-family="Bricolage Grotesque" font-weight="800" font-size="30" fill="${cor}" text-anchor="middle" stroke="#0C1A21" stroke-width="6" paint-order="stroke">${txt}</text>` : ''}`;
};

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
const anelHTML = (x, y, r, cor, op) => (op <= 0.01 ? '' : `<div style="position:absolute;left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px;border-radius:50%;border:7px solid ${cor};box-sizing:border-box;opacity:${op};filter:drop-shadow(0 0 8px ${cor})"></div>`);

// ---------------------------------------------------------------- o termômetro de potássio (4 a 9 mEq/L)
const TERMO = { x: 958, y: 300, w: 60, h: 640 };
function mix(a, b, u) {
  u = clamp(u);
  const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const x = h(a), y = h(b);
  return '#' + x.map((v, i) => Math.round(lerp(v, y[i], u)).toString(16).padStart(2, '0')).join('');
}
const corK = (k) => (k < 5.5 ? LIMA : k < 6.5 ? mix(LIMA, AMARELO, k - 5.5) : k < 7.5 ? mix(AMARELO, ALERTA, k - 6.5) : ALERTA);
function kEm(t) {
  const passos = [[W.cincoT, 4.4, 5.5], [W.seis, 5.5, 6.5], [W.sete, 6.5, 7.0], [W.bradi, 7.0, 7.6], [W.sinusoidal, 7.6, 8.5]];
  let k = 4.4;
  for (const [t0, a, b] of passos) if (t >= t0 - 0.2) k = lerp(a, b, anda(t, t0 - 0.2, 0.7));
  return k;
}
function termometro(t, op) {
  if (op <= 0.01) return '';
  const { x, y, w, h } = TERMO, k = kEm(t);
  const fy = (v) => y + h - (v - 4) / 5 * h;
  const cor = corK(k);
  const pisca = k > 8 && Math.floor(t * 5) % 2 === 0;
  let s = `<g opacity="${op}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" fill="#0A1A20" stroke="#2B3F46" stroke-width="4"/>`;
  s += `<rect x="${x + 10}" y="${fy(k)}" width="${w - 20}" height="${Math.max(0, y + h - 10 - fy(k))}" rx="${(w - 20) / 2}" fill="${cor}" opacity="${pisca ? 0.5 : 1}"/>`;
  for (const v of [4, 5, 5.5, 6, 6.5, 7, 8, 9]) {
    const yy = fy(v), forte = v === 5.5 || v === 6.5 || v === 7;
    s += `<path d="M${x - 4} ${yy} h${forte ? -14 : -8}" stroke="#9FB4BA" stroke-width="3"/>`;
  }
  s += `<text x="${x + w / 2}" y="${y - 16}" font-family="Bricolage Grotesque" font-weight="800" font-size="26" fill="#fff" text-anchor="middle">K⁺</text>`;
  s += `<g transform="translate(${x + w / 2} ${fy(k)})"><rect x="-44" y="-24" width="88" height="40" rx="10" fill="${cor}" stroke="#0C1A21" stroke-width="3"/><text x="0" y="6" font-family="Bricolage Grotesque" font-weight="800" font-size="26" fill="#0C1A21" text-anchor="middle">${k.toFixed(1).replace('.', ',')}</text></g>`;
  return s + '</g>';
}

// ---------------------------------------------------------------- cenas (HTML fixo)
$('cenas').innerHTML = `<div class="titulo" id="g-tit" style="top:84px"><span>Hipercalemia</span><span><b>no ECG</b></span></div>
  <div class="visor" id="v1" style="background:#FFF5F6"><div id="v1-foto" style="position:absolute;inset:0"></div></div>
  <svg id="palco-svg" width="1080" height="1920" style="position:absolute;left:0;top:0;overflow:visible"></svg><div id="cam"></div>
  <div class="cena" id="c-fim"><div class="botao lima" id="b-salva"><span>${IC.salvar}</span>Salva pro plantão</div><div class="botao" id="b-segue"><span>${IC.seguir}</span>Segue @omedbot</div>
  <div id="marca">@omedbot</div></div>`;
$('hud').innerHTML = CAPS.map(([, nome, , al], i) => `<div class="${al ? 'al' : ''}"><span><em>${i + 1}</em> ${nome}</span><b><i></i></b></div>`).join('');

// ---------------------------------------------------------------- legenda (os passos em lima; o perigo em vermelho)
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
  const lima = { 'gancho-2': ['apiculada', 'some', 'largo', 'bradicardia'], 'cap-t': ['pontiaguda', 'tenda'], 'cap-p': ['desaparece', 'pr'], 'cap-qrs': ['qrs', 'bizarro'],
    'cap-bradi': ['bradicardia', 'juncional'], resumo: ['apiculada', 'some', 'largo', 'bradicardia', 'gluconato', 'calcio'] };
  const alerta = { 'gancho-2': ['sinusoidal'], 'cap-seno': ['sinusoidal', 'fibrilacao', 'ventricular', 'assistolia'], resumo: ['sinusoidal'], gancho: ['potassio', 'alto'] };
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
const CARA = { gancho: 'surpreso', 'gancho-2': 'feliz', regra: 'normal', 'cap-t': 'normal', 'cap-p': 'desconfiado', 'cap-qrs': 'preocupado', 'cap-bradi': 'preocupado', 'cap-seno': 'surpreso', resumo: 'feliz', fim: 'feliz' };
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
som(0.0, 'alarme', 0.5); som(0.05, 'zoom', 0.4); som(W.potassioG, 'pop', 0.5); som(W.laboratorio, 'clique', 0.4); som(W.ligar, 'clique', 0.4);
W.mn.forEach((tm, i) => som(tm, i === 4 ? 'ding' : 'pop', 0.5)); som(T_VOA, 'whoosh', 0.45); CAPS.forEach((_, k) => som(T_VOA + 0.35 + k * 0.05, 'clique', 0.25));
som(C.regra[0] + 0.02, 'pop', 0.55); som(W.tras, 'whoosh', 0.45); som(W.repol, 'pop', 0.45); som(W.atrio, 'pop', 0.45); som(W.ventriculo, 'pop', 0.45);
for (const [c] of CAPS) { som(C[c][0] - 0.06, 'whoosh', 0.6); som(C[c][0] + 0.02, 'tum', 0.5); som(C[c][0] + 0.72, 'whoosh', 0.35); som(ini(c) + 0.05, 'zoom', 0.4); }
som(W.pontiaguda, 'pop', 0.45); som(W.base, 'pop', 0.45); som(W.tenda, 'pop', 0.5); som(W.cincoT, 'clique', 0.4); som(W.v2, 'pop', 0.45);
som(W.achata, 'pop', 0.4); som(W.desaparece, 'pop', 0.45); som(W.pr, 'clique', 0.45); som(W.parando, 'pop', 0.45); som(W.seis, 'clique', 0.4);
som(W.alargaQ, 'clique', 0.45); som(W.bizarro, 'pop', 0.45); som(W.bloqueio, 'pop', 0.45); som(W.sete, 'clique', 0.4);
som(W.bradi, 'pop', 0.45); som(W.juncional, 'pop', 0.4); som(W.bloqueioB, 'pop', 0.45);
som(W.sinusoidal, 'alarme', 0.35); som(W.funde, 'pop', 0.45); som(W.fibrilacao, 'tum', 0.8); som(W.fibrilacao + 0.05, 'alarme', 0.5); som(W.assistolia, 'tum', 0.6);
som(C.resumo[0] - 0.1, 'whoosh', 0.5); W.rs.forEach((x) => som(x, 'clique', 0.4)); som(W.gluconato, 'ding', 0.65);
for (const s of SALTOS) if (s > 0.5) som(s + 0.02, 'boing', 0.3);
som(C.fim[0] - 1.1, 'riser', 0.4); som(PAL('fim', 'salva'), 'ding', 0.6); som(PAL('fim', 'segue'), 'pop', 0.6);
CUES.sort((a, b) => a.t - b.t);
window.CUES = CUES;

// ---------------------------------------------------------------- um quadro
const VIS = { x: 40, y: 250, w: 870, h: 750 };
function seek(t) {
  desenhaFundo(t);
  let alvo = null, laser = false, tremor = 0, flash = 0, corFlash = '255,255,255';
  const quer = (a) => { laser = true; alvo = [clamp(a[0], 60, 1020), clamp(a[1], 260, 990)]; };
  let s = '', h = '', fotoHTML = '', esquema = false, real = '';
  const fim = t >= C.fim[0] - 0.1;
  const R = VIS, mm = 11;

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

  // ---- gancho: eletro de hipercalemia grave (real, se houver), selo K+ ALTO e o telefone tocando
  if (t < C['gancho-2'][0]) {
    if (FOTOS.gancho) { const f = fotoVisor(R, 'gancho', vista(t, FOTOS.gancho.vista)); fotoHTML = f.html; real = FOTOS.gancho.cred; }
    else { esquema = true; s += papel(R, mm) + tracado(R, mm, { ...E_Q, fc: 64 }, { x0: t * 0.6, vis: clamp(t / 0.8) }); }
    h += selo(t, W.potassioG, 'K⁺ ALTO', '', 300, 440, { alerta: true, tam: 72 });
    if (t >= W.laboratorio - 0.3) {
      const p = pop(t, W.laboratorio - 0.3, 0.35), tre = 8 * Math.sin(t * 60) * (t < W.ligar + 0.6 ? 1 : 0);
      h += `<div class="chip" style="left:740px;top:450px;font-size:40px;transform:translate(-50%,-50%) scale(${p}) rotate(${tre}deg)">${IC.telefone} laboratório</div>`;
    }
    quer(t >= W.laboratorio ? [740, 450] : t >= W.potassioG ? [300, 440] : [475, 620]);
  }
  // ---- gancho-2: a lista dos 5 passos se monta e voa para a barra
  if (t >= C['gancho-2'][0] - 0.1 && t < T_VOA + 0.6) {
    const nomes = ['T apiculada', 'P que some', 'QRS largo', 'Bradicardia', 'Onda sinusoidal'];
    const larg = (960 - 4 * 12) / 5;
    nomes.forEach((nm, i) => {
      const ent = pop(t, W.mn[i] - 0.05, 0.35);
      const voa = vaivem((t - (T_VOA + i * 0.04)) / 0.42);
      const x0 = 160, y0 = 420 + i * 130, hx = 60 + i * (larg + 12) + 20, hy = 190;
      const x = lerp(x0, hx, voa), y = lerp(y0, hy, voa), sc = lerp(1, 0.2, voa) * ent;
      const cor = i === 4 ? ALERTA : LIMA;
      h += `<div class="lista" style="transform:translate(${x}px,${y}px) translateY(-50%) scale(${sc});opacity:${clamp(ent * 2) * (1 - clamp((voa - 0.7) / 0.3))}"><div class="letra" style="width:96px;height:96px;font-size:58px;background:${cor}">${i + 1}</div><div><div class="nome" style="font-size:68px">${nm}</div></div></div>`;
    });
    const k = W.mn.filter((x) => x <= t + 0.05).length - 1;
    if (k >= 0 && t < T_VOA) quer([208, 420 + k * 130]);
  }
  // ---- regra: um complexo grande, apagado de trás pra frente
  if (em(t, 'regra')) {
    esquema = true;
    const mmR = 26, e = { ...NORMAL, tA: 0.45, pA: 0.22 }, x0 = -0.2;
    s += papel(R, mmR) + tracado(R, mmR, e, { x0, vis: clamp((t - C.regra[0]) / 0.7), base: 0.66, larg: 7 });
    const ptP = ondaXY(R, mmR, e, 0.06, x0, 0.66), ptQ = ondaXY(R, mmR, e, 0.2, x0, 0.66), ptT = ondaXY(R, mmR, e, 0.49, x0, 0.66);
    const rT = surge(t, W.repol - 0.1, 0.3), rP = surge(t, W.atrio - 0.1, 0.3), rQ = surge(t, W.ventriculo - 0.1, 0.3);
    const realce = (p, rx, ry, u, cor) => (u > 0 ? `<ellipse cx="${p[0]}" cy="${p[1] + 30}" rx="${rx}" ry="${ry}" fill="${cor}" opacity="${0.22 * u}" stroke="${cor}" stroke-width="6" stroke-opacity="${u}" class="${cor === ALERTA ? 'neon-v' : 'neon'}"/>` : '');
    s += realce(ptT, 150, 150, rT, ALERTA) + realce(ptP, 90, 90, rP, AMARELO) + realce(ptQ, 80, 240, rQ, LIMA);
    if (t >= W.tras - 0.1) {
      const u = anda(t, W.tras - 0.1, 0.8);
      const a = [ptT[0], R.y + 90], b = [lerp(ptT[0], ptP[0], u), R.y + 90];
      s += `<path d="M${a[0]} ${a[1]} L${b[0]} ${b[1]}" stroke="${ALERTA}" stroke-width="9" stroke-linecap="round"/>`;
      if (u > 0.95) s += `<path d="M${b[0] + 26} ${b[1] - 22} L${b[0]} ${b[1]} L${b[0] + 26} ${b[1] + 22}" fill="none" stroke="${ALERTA}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    h += selo(t, C.regra[0] + 0.02, 'Regra de ouro', '', 475, 340, { tam: 60, ate: W.tras - 0.2 });
    h += chip(t, W.tras, 'de trás pra frente', 475, 340, { cls: 'alerta', tam: 36 });
    h += ptag(t, W.repol, '1º repolarização (T)', ptT[0], Math.min(970, ptT[1] + 210), { cls: 'alerta', tam: 26 });
    h += ptag(t, W.atrio, '2º átrio (P)', ptP[0] + 20, Math.min(970, ptP[1] + 140), { tam: 26 });
    h += ptag(t, W.ventriculo, '3º ventrículo (QRS)', ptQ[0] + 70, 900, { cls: 'escura', tam: 26 });
    quer(t >= W.ventriculo ? ptQ : t >= W.atrio ? ptP : t >= W.repol ? ptT : t >= W.tras ? [ptT[0], R.y + 90] : [475, 340]);
  }
  // ---- capítulos
  for (const [c] of CAPS) {
    if (!em(t, c) || t < ini(c) - 0.2) continue;
    const r = capitulo(c, t, R, mm);
    s += r.s; h += r.h; if (r.foto) fotoHTML = r.foto; if (r.esquema) esquema = true; if (r.cred) real = r.cred;
    if (r.alvo) quer(r.alvo);
  }
  // ---- resumo: as 5 tiras, do potássio mais baixo ao mais alto, e o gluconato de cálcio
  if (t >= C.resumo[0] - 0.05 && t < C.fim[0] - 0.1) {
    esquema = true;
    const ES = [E_T, E_P, E_Q, E_B, E_S], nomes = ['T apiculada', 'P some', 'QRS largo', 'Bradi', 'Sinusoidal'];
    ES.forEach((e, i) => {
      const RT = { x: R.x, y: R.y + i * 150, w: R.w, h: 150 };
      const on = surge(t, W.rs[i] - 0.05, 0.3);
      s += `<g opacity="${0.35 + 0.65 * on}">${papel(RT, 7)}${tracado(RT, 7, e, { x0: 0.1 + i * 0.05, larg: 3.5, base: 0.66, cor: i === 4 && on > 0.5 ? '#C42D3B' : '#1A1A1A' })}</g>`;
      h += ptag(t, W.rs[i] - 0.05, `${i + 1} · ${nomes[i]}`, R.x + R.w - 150, RT.y + 34, { cls: i === 4 ? 'alerta' : '', tam: 24, ate: W.gluconato - 0.2 });
    });
    h += selo(t, W.gluconato - 0.05, 'GLUCONATO DE CÁLCIO', 'estabiliza a membrana', 475, 625, { tam: 58 });
    const k = W.rs.filter((x) => x <= t + 0.05).length - 1;
    quer(t >= W.gluconato ? [475, 625] : k >= 0 ? [R.x + R.w - 150, R.y + k * 150 + 34] : [475, 600]);
  }

  $('v1-foto').innerHTML = fotoHTML;
  $('v1').style.background = fotoHTML ? '#000' : '#FFF5F6';
  $('palco-svg').innerHTML = `<defs><clipPath id="cl0"><rect x="${R.x}" y="${R.y}" width="${R.w}" height="${R.h}" rx="40"/></clipPath></defs>
    <g clip-path="url(#cl0)" opacity="${visorOp}">${s}</g>${termometro(t, surge(t, ini('cap-t') - 0.2, 0.4) * (1 - surge(t, C.fim[0] - 0.15, 0.3)))}`;
  if (visorOp > 0.01 && esquema) h = `<div class="etq-esquema" style="left:${R.x + 22}px;top:${R.y + 18}px;opacity:${visorOp}">ESQUEMA</div>` + h;
  if (visorOp > 0.01 && real) h = `<div class="credito" style="position:absolute;right:${1080 - R.x - R.w + 16}px;top:${R.y + R.h - 40}px;opacity:${visorOp}">${real}</div>` + h;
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
  for (const tt of [W.potassioG, W.fibrilacao, W.assistolia]) { if (t >= tt && t < tt + 0.5) { const u = (t - tt) / 0.5; y -= 70 * Math.sin(Math.PI * u); } }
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

  // ---- tremor e flash
  for (const [c] of CAPS) { const dd = t - C[c][0]; if (dd >= 0 && dd < 0.2) tremor = Math.max(tremor, 7 * (1 - dd / 0.2)); }
  if (t < 0.4) { tremor = Math.max(tremor, 9 * (1 - t / 0.4)); flash = Math.max(flash, 0.2 * (1 - t / 0.4)); corFlash = '255,77,87'; }
  { const dd = t - W.potassioG; if (dd >= 0 && dd < 0.3) { tremor = Math.max(tremor, 8 * (1 - dd / 0.3)); flash = Math.max(flash, 0.14 * (1 - dd / 0.3)); corFlash = '255,77,87'; } }
  for (const tt of [W.fibrilacao, W.assistolia]) { const dd = t - tt; if (dd >= 0 && dd < 0.5) { tremor = Math.max(tremor, 16 * (1 - dd / 0.5)); flash = Math.max(flash, 0.45 * (1 - dd / 0.5)); corFlash = '255,77,87'; } }
  { const dd = t - W.gluconato; if (dd >= 0 && dd < 0.4) { flash = Math.max(flash, 0.25 * (1 - dd / 0.4)); corFlash = '193,255,114'; } }
  $('mundo').style.transform = tremor > 0.3 ? `translate(${Math.sin(t * 91) * tremor}px, ${Math.cos(t * 77) * tremor * 0.7}px) rotate(${Math.sin(t * 53) * tremor * 0.04}deg)` : 'none';
  $('flash').style.background = `rgba(${corFlash},${flash})`;
  return Promise.resolve();
}

// ---------------------------------------------------------------- cada capítulo: o eletro real (FOTOS[c]) ou o esquema, com as marcações
function capitulo(c, t, R, mm) {
  const f = FOTOS[c];
  const t0 = ini(c);
  if (f && MARCAS[c] && (!f.desde || t >= W[f.desde] - 0.15)) {
    const fv = fotoVisor(R, c, vista(t, f.vista.map(([dt, z, fx, fy]) => [t0 + dt, z, fx, fy])));
    const r = MARCAS[c](t, fv.P, f, R);
    return { foto: fv.html, cred: f.cred, s: r.s || '', h: (r.h || '') + `<div class="pacs-ecg" style="left:${R.x + 22}px;top:${R.y + 18}px">${f.deriv || ''}</div>`, alvo: r.alvo };
  }
  const r = ESQ[c](t, R, mm, t0);
  return { ...r, esquema: true };
}
// o traçado em esquema de cada capítulo
const ESQ = {
  'cap-t': (t, R, mm, t0) => {
    const e = mixE(NORMAL, E_T, anda(t, W.alta - 0.2, 1.2)), x0 = 0.05;
    let s = papel(R, mm) + tracado(R, mm, e, { x0, vis: clamp((t - t0) / 0.6) });
    const per = 60 / e.fc, tT = e.pr + 0.09 * e.qW + 0.16 + 0.03 * e.qW + per;
    const pt = ondaXY(R, mm, e, tT, x0), yb = R.y + R.h * 0.62;
    if (t >= W.base) s += `<path d="M${pt[0] - 48} ${yb} L${pt[0]} ${pt[1]} L${pt[0] + 48} ${yb}" fill="${LIMA}" fill-opacity=".18" stroke="${LIMA}" stroke-width="6" stroke-linejoin="round" class="neon" opacity="${surge(t, W.base, 0.3)}"/>`;
    let h = ptag(t, W.pontiaguda, 'alta e pontiaguda', pt[0], pt[1] - 50, { tam: 28, ate: W.base - 0.1 });
    h += ptag(t, W.base, 'BASE ESTREITA', pt[0], yb + 60, { tam: 28 });
    h += chip(t, W.tenda, 'tenda', pt[0] + 150, pt[1] + 20, { tam: 34 });
    h += chip(t, W.v2 - 0.05, 'melhor em V2 a V4', 475, 340, { tam: 32 });
    return { s, h, alvo: pt };
  },
  'cap-p': (t, R, mm, t0) => {
    const u1 = anda(t, W.achata - 0.1, 0.6), u2 = anda(t, W.alargaP - 0.1, 0.6), u3 = anda(t, W.desaparece - 0.1, 0.7), u4 = anda(t, W.pr - 0.2, 0.8);
    const e = { ...E_T, pA: lerp(0.15, 0.07, u1) * (1 - u3 * 0.85), pW: lerp(1, 1.8, u2), pr: lerp(0.16, 0.26, u4) }, x0 = 0.05;
    let s = papel(R, mm) + tracado(R, mm, e, { x0, vis: clamp((t - t0) / 0.6) });
    const per = 60 / e.fc, pP = ondaXY(R, mm, e, per + 0.06, x0), pQ = ondaXY(R, mm, e, per + e.pr, x0);
    const yb = R.y + R.h * 0.62;
    s += anel(pP[0], yb - 14, 46, t, W.desaparece, AMARELO);
    if (t >= W.pr) s += regua([pP[0] - 20, yb + 70], [pQ[0], yb + 70], clamp((t - W.pr) / 0.4), LIMA, 'PR longo');
    let h = ptag(t, W.desaparece + 0.1, 'P AUSENTE', pP[0], yb - 110, { cls: 'alerta', tam: 28 });
    h += chip(t, W.parando, 'o átrio parando', 475, 340, { tam: 32 });
    return { s, h, alvo: t >= W.pr ? [(pP[0] + pQ[0]) / 2, yb + 70] : [pP[0], yb - 14] };
  },
  'cap-qrs': (t, R, mm, t0) => {
    const e = mixE(E_P, E_Q, anda(t, W.alargaQ - 0.1, 0.9)), x0 = 0.05;
    let s = papel(R, mm) + tracado(R, mm, e, { x0, vis: clamp((t - t0) / 0.6) });
    const per = 60 / e.fc, q0 = ondaXY(R, mm, e, per + e.pr, x0), q1 = ondaXY(R, mm, e, per + e.pr + 0.09 * e.qW + 0.03, x0);
    const yb = R.y + R.h * 0.62;
    if (t >= W.alargaQ) s += regua([q0[0], yb + 90], [q1[0], yb + 90], clamp((t - W.alargaQ) / 0.4), ALERTA, 'QRS largo');
    let h = ptag(t, W.bizarro, 'bizarro', (q0[0] + q1[0]) / 2, R.y + 120, { cls: 'alerta', tam: 28, ate: W.bloqueio - 0.1 });
    h += chip(t, W.bloqueio, 'IMITA BLOQUEIO DE RAMO', 475, 340, { cls: 'alerta', tam: 30 });
    return { s, h, alvo: [(q0[0] + q1[0]) / 2, yb + 90] };
  },
  'cap-bradi': (t, R, mm, t0) => {
    const e = { ...E_Q, fc: lerp(72, 38, anda(t, W.bradi - 0.2, 1.4)) }, x0 = 0.05, mm2 = 7;
    let s = papel(R, mm2) + tracado(R, mm2, e, { x0, vis: clamp((t - t0) / 0.8), larg: 3.5 });
    const per = 60 / e.fc;
    const rs = [0, 1, 2].map((k) => ondaXY(R, mm2, e, k * per + e.pr + 0.04 * e.qW, x0));
    if (t >= W.bradi) rs.slice(0, 2).forEach((p, k) => { s += regua([p[0], R.y + 260], [rs[k + 1][0], R.y + 260], clamp((t - W.bradi - k * 0.25) / 0.4), ALERTA, k ? '' : `${Math.round(e.fc)} bpm`); });
    let h = chip(t, W.bradi, `${IC.pulso} bradicardia`, 475, 340, { cls: 'alerta', tam: 32, ate: W.juncional - 0.1 });
    h += ptag(t, W.juncional, 'ritmo juncional lento', 475, 340, { tam: 30, ate: W.bloqueioB - 0.1 });
    h += chip(t, W.bloqueioB, 'BAV ALTO GRAU', 475, 340, { cls: 'alerta', tam: 34 });
    return { s, h, alvo: t >= W.bradi ? [(rs[0][0] + rs[1][0]) / 2, R.y + 260] : rs[0] };
  },
  'cap-seno': (t, R, mm, t0) => {
    const caos = anda(t, W.fibrilacao - 0.05, 0.4), reto = anda(t, W.assistolia - 0.05, 0.5);
    const e = { ...mixE(E_B, E_S, anda(t, W.sinusoidal - 0.2, 1.0)), caos, reto }, x0 = 0.05 + (t > W.fibrilacao ? (t - W.fibrilacao) * 0.9 : 0);
    let s = papel(R, mm) + tracado(R, mm, e, { x0, vis: clamp((t - t0) / 0.6), cor: t >= W.fibrilacao ? '#C42D3B' : '#1A1A1A' });
    const per = 60 / e.fc, yb = R.y + R.h * 0.62;
    if (t >= W.funde && t < W.fibrilacao) {
      const pts = []; for (let k = 0; k <= 24; k++) pts.push(ondaXY(R, mm, e, per + e.pr - 0.02 + per * k / 24, x0));
      s += contorno(pts, clamp((t - W.funde) / 0.6), { cor: ALERTA, fechada: false, larg: 10 });
    }
    let h = chip(t, W.funde, 'QRS + T numa onda só', 475, 340, { cls: 'alerta', tam: 30, ate: W.fibrilacao - 0.1 });
    h += selo(t, W.fibrilacao, 'FV', 'fibrilação ventricular', 300, 580, { alerta: true, tam: 64, ate: W.assistolia - 0.1 });
    h += selo(t, W.assistolia, 'ASSISTOLIA', '', 475, 580, { alerta: true, tam: 64 });
    h += chip(t, W.minutos, 'minutos', 475, 340, { cls: 'alerta', tam: 40 });
    return { s, h, alvo: t >= W.fibrilacao ? [475, 580] : [475, yb] };
  },
};
// marcações sobre o eletro real de cada capítulo (preenchidas com as coordenadas de cada foto, conferidas na grade)
const MARCAS = {
  'cap-t': (t, P) => {
    // a T apiculada de V4 (coordenadas conferidas na grade)
    const T4 = [[0.598, 0.481], [0.607, 0.457], [0.612, 0.436], [0.616, 0.424], [0.62, 0.436], [0.625, 0.457], [0.634, 0.482]].map(([x, y]) => P(x, y));
    const pk = T4[3], bl = T4[0], br = T4[6];
    let s = contorno(T4, clamp((t - W.alta) / 0.6), { fechada: false, larg: 8 });
    if (t >= W.base) s += `<path d="M${bl[0]} ${bl[1]} L${pk[0]} ${pk[1]} L${br[0]} ${br[1]} Z" fill="${LIMA}" fill-opacity=".2" stroke="${LIMA}" stroke-width="5" stroke-linejoin="round" stroke-dasharray="10 8" opacity="${surge(t, W.tenda - 0.2, 0.3)}"/>`;
    if (t >= W.base) s += regua([bl[0], bl[1] + 34], [br[0], br[1] + 34], clamp((t - W.base) / 0.4), LIMA);
    const v3 = P(0.617, 0.33);
    s += anel(v3[0], v3[1], 36, t, W.v2, LIMA);
    let h = ptag(t, W.pontiaguda, 'alta e pontiaguda', pk[0] + 170, pk[1] - 10, { tam: 28, ate: W.base - 0.1 });
    h += ptag(t, W.base, 'BASE ESTREITA', (bl[0] + br[0]) / 2, bl[1] + 90, { tam: 28 });
    h += chip(t, W.tenda, 'tenda', pk[0] + 150, pk[1] + 20, { tam: 34 });
    h += chip(t, W.v2 - 0.05, 'melhor em V2 a V4', 475, 340, { tam: 32 });
    return { s, h, alvo: t >= W.v2 ? v3 : t >= W.base ? [(bl[0] + br[0]) / 2, bl[1] + 34] : pk };
  },
  'cap-p': (t, P) => {
    // onde a P deveria estar, antes de cada QRS (as setas do autor apontam o mesmo lugar)
    const a1 = P(0.135, 0.56), a2 = P(0.635, 0.56);
    let s = anel(a1[0], a1[1], 46, t, W.parando - 0.1, AMARELO) + anel(a2[0], a2[1], 46, t, W.parando + 0.1, AMARELO);
    let h = ptag(t, W.parando, 'P AUSENTE', a1[0] + 10, a1[1] - 110, { cls: 'alerta', tam: 30 });
    h += chip(t, W.parando, 'o átrio parando', 475, 340, { tam: 32 });
    return { s, h, alvo: t >= W.parando + 0.4 ? a2 : a1 };
  },
  'cap-qrs': (t, P) => {
    // o QRS largo de V3, emendado na T
    const q0 = P(0.547, 0.8), q1 = P(0.57, 0.8), sS = P(0.558, 0.67);
    let s = '';
    if (t >= W.alargaQ) s += regua(q0, q1, clamp((t - W.alargaQ) / 0.4), ALERTA, 'QRS largo');
    const b0 = P(0.545, 0.575), b1 = P(0.572, 0.765);
    if (t >= W.bizarro) s += `<rect x="${b0[0]}" y="${b0[1]}" width="${b1[0] - b0[0]}" height="${b1[1] - b0[1]}" rx="14" fill="${ALERTA}" fill-opacity=".12" stroke="${ALERTA}" stroke-width="6" class="neon-v" opacity="${surge(t, W.bizarro, 0.3)}"/>`;
    let h = ptag(t, W.bizarro, 'bizarro', sS[0] - 150, sS[1], { cls: 'alerta', tam: 28, ate: W.bloqueio - 0.1 });
    h += chip(t, W.bloqueio, 'IMITA BLOQUEIO DE RAMO', 475, 340, { cls: 'alerta', tam: 30 });
    return { s, h, alvo: t >= W.bizarro ? sS : [(q0[0] + q1[0]) / 2, q0[1]] };
  },
};

window.seek = seek;
window.ready = (async () => {
  await document.fonts.ready;
  await Promise.all(Object.values(FOTOS).map((f) => new Promise((ok) => { const im = new Image(); im.onload = ok; im.onerror = ok; im.src = f.src; })));
  bot = await carregarMedbot(palco, '../../_personagem/web/medbot.glb');
  seek(0);
})();
