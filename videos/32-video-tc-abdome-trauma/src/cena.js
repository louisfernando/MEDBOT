// "TC de abdome no trauma em 5 passos" (parte 2 da série da TC): toda a animação em função do tempo (window.seek(t)), para o render quadro a quadro.
import { criarPalco, carregarMedbot } from '../../_personagem/web/medbot-3d.js';

const T = window.TEMPOS;
const FPS = T.fps;
window.FPS = FPS;
window.DURATION = T.duracao;
const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------- tempo e curvas
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, u) => a + (b - a) * u;
const sai = (u) => { u = clamp(u); return 1 - Math.pow(1 - u, 3); };
const entra = (u) => { u = clamp(u); return u * u * u; };
const vaivem = (u) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
const back = (u, s = 2.2) => { u = clamp(u); const c = s + 1; return 1 + c * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2); };
const pop = (t, t0, d = 0.38) => (t < t0 ? 0 : back((t - t0) / d));
const surge = (t, t0, d = 0.25) => sai((t - t0) / d);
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

const C = {
  gancho: [0, F('gancho-2').ini], mnemo: [F('gancho-2').ini, F('regra').ini], regra: [F('regra').ini, F('cap-sangue').ini],
  'cap-sangue': [F('cap-sangue').ini, F('cap-solidas').ini], 'cap-solidas': [F('cap-solidas').ini, F('cap-intestino').ini],
  'cap-intestino': [F('cap-intestino').ini, F('cap-urinario').ini], 'cap-urinario': [F('cap-urinario').ini, F('cap-osso').ini],
  'cap-osso': [F('cap-osso').ini, F('resumo').ini], resumo: [F('resumo').ini, F('fim').ini], fim: [F('fim').ini, T.duracao + 2],
};
// capítulos: cena, número, nome na barra, subtítulo do cartão, fim do capítulo
const CAPS = [
  ['cap-sangue', '1', 'SANGUE LIVRE', 'Morison · goteiras · pelve', C['cap-solidas'][0]],
  ['cap-solidas', '2', 'FÍGADO E BAÇO', 'laceração · hematoma · blush', C['cap-intestino'][0]],
  ['cap-intestino', '3', 'INTESTINO', 'víscera oca', C['cap-urinario'][0]],
  ['cap-urinario', '4', 'RIM E BEXIGA', 'fase excretora', C['cap-osso'][0]],
  ['cap-osso', '5', 'OSSO E RETRO', 'pelve · coluna', C.resumo[0]],
];
const ALERTA_I = 4;
const CARTAO = 0.78;
const conteudo = (c) => (CAPS.some(([p]) => p === c) ? C[c][0] + CARTAO : C[c][0]);
const LIMA = '#C1FF72', VERM = '#FF4D57';

// ---------------------------------------------------------------- ícones (Lucide)
const SVG = (d, w = 2.6) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const IC = {
  check: SVG('<path d="M20 6 9 17l-5-5"/>', 3.2),
  x: SVG('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', 3.2),
  alerta: SVG('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>'),
  coracao: SVG('<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>'),
  seta: SVG('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', 3),
  salvar: SVG('<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>'),
  seguir: SVG('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/>'),
};

// ---------------------------------------------------------------- tomografias (tamanhos de assets/fotos/prep/tamanhos.json)
const TAM = { baco: [1343, 941], bacocor: [826, 1100], subcap: [970, 748], figado: [909, 659], rim: [1081, 850], ar: [1090, 851] };
const CRED = {
  baco: 'TC: Hellerhoff · CC BY-SA 4.0', bacocor: 'TC: Hellerhoff · CC BY-SA 3.0', subcap: 'TC: Hellerhoff · CC BY-SA 4.0',
  figado: 'TC: James Heilman · CC BY-SA 4.0', rim: 'TC: James Heilman · CC BY-SA 3.0', ar: 'TC: James Heilman · CC BY-SA 3.0',
};
// textos dos cantos do PACS: [plano, janela, fase]
const PACS = {
  baco: ['Axial', 'W <b>400</b> · L <b>40</b>', 'portal'], bacocor: ['Coronal', 'W <b>400</b> · L <b>40</b>', 'portal'],
  subcap: ['Axial', 'W <b>400</b> · L <b>40</b>', 'portal'], figado: ['Axial', 'W <b>400</b> · L <b>40</b>', 'portal'],
  rim: ['Axial', 'W <b>400</b> · L <b>40</b>', 'portal'], ar: ['Axial', 'W <b>400</b> · L <b>40</b>', 'sem contraste'],
  esq: ['Axial', 'W <b>400</b> · L <b>40</b>', 'portal'], esqArt: ['Axial', 'W <b>400</b> · L <b>40</b>', 'arterial'],
  rimEsq: ['Coronal', 'W <b>400</b> · L <b>40</b>', 'excretora'], bexEsq: ['Axial', 'W <b>400</b> · L <b>40</b>', 'cisto-TC'],
  pelveOsso: ['Axial', 'W <b>2000</b> · L <b>500</b>', 'janela óssea'], pelveMole: ['Axial', 'W <b>400</b> · L <b>40</b>', 'portal'],
};
const NOMES = Object.keys(TAM);
const visorHTML = (id) => `<div class="visor" id="${id}">${NOMES.map((n) => `<img data-n="${n}" src="../assets/fotos/prep/${n}.jpg" alt="">`).join('')}
  <svg class="esq" id="${id}-esq" width="960" height="760" style="position:absolute;left:0;top:0"></svg>
  <div class="pacs tl">TC de abdome<br><span id="${id}-pl">Axial</span></div><div class="pacs tr"><span id="${id}-wl">W <b>400</b> · L <b>40</b></span><br>fase <b id="${id}-fase">portal</b></div>
  <div class="ori esq" id="${id}-oe">D</div><div class="ori dir" id="${id}-od">E</div>
  <div class="etq-esquema" id="${id}-etq" style="left:24px;bottom:18px">ESQUEMA</div>
  <div class="varre" id="${id}-varre"></div><div class="alarme" id="${id}-alarme"></div><div class="credito claro" id="${id}-cred"></div></div>`;

// coloca a imagem (ou o esquema) no visor: v = { z, fx, fy }; devolve o mapa imagem -> tela
function poeVisor(id, R, nome, v, extra = {}) {
  const el = $(id);
  el.style.left = R.x + 'px'; el.style.top = R.y + 'px'; el.style.width = R.w + 'px'; el.style.height = R.h + 'px';
  const esquema = !TAM[nome];
  let P;
  for (const im of el.querySelectorAll('img')) im.style.display = im.dataset.n === nome ? 'block' : 'none';
  const sv = $(id + '-esq');
  if (esquema) {
    sv.style.display = 'block';
    sv.setAttribute('width', R.w); sv.setAttribute('height', R.h);
    // esquema desenhado num quadro de 960 × 760, com zoom
    const s = Math.min(R.w / 960, R.h / 760) * v.z;
    const ox = R.w / 2 - v.fx * 960 * s, oy = R.h / 2 - v.fy * 760 * s;
    sv.innerHTML = `<g transform="translate(${ox} ${oy}) scale(${s})">${extra.desenho || ''}</g>`;
    P = (lx, ly) => [R.x + ox + lx * s, R.y + oy + ly * s];
  } else {
    sv.style.display = 'none'; sv.innerHTML = '';
    const [iw, ih] = TAM[nome];
    const s = (extra.cobre ? Math.max(R.w / iw, R.h / ih) : Math.min(R.w / iw, R.h / ih)) * v.z;
    const im = el.querySelector(`img[data-n="${nome}"]`);
    im.style.width = iw * s + 'px'; im.style.height = ih * s + 'px';
    im.style.left = (R.w / 2 - v.fx * iw * s) + 'px'; im.style.top = (R.h / 2 - v.fy * ih * s) + 'px';
    im.style.filter = extra.filtro || 'none';
    P = (nx, ny) => [R.x + R.w / 2 + (nx - v.fx) * iw * s, R.y + R.h / 2 + (ny - v.fy) * ih * s];
  }
  const pc = PACS[extra.pacs || nome] || PACS.esq;
  const pl = $(id + '-pl'); if (pl) pl.textContent = extra.plano || pc[0];
  const wl = $(id + '-wl'); if (wl) wl.innerHTML = pc[1];
  const fa = $(id + '-fase'); if (fa) fa.textContent = pc[2];
  for (const c of el.querySelectorAll('.pacs')) c.style.visibility = R.w < 600 || extra.semPacs ? 'hidden' : '';
  const etq = $(id + '-etq'); if (etq) etq.style.display = esquema && !extra.semEtq ? 'block' : 'none';
  const cred = $(id + '-cred'); if (cred) { cred.textContent = esquema ? '' : CRED[nome]; cred.style.display = esquema || extra.semCred ? 'none' : 'block'; }
  const vr = $(id + '-varre');
  if (vr) {
    const u = extra.varre;
    if (u == null || u < 0 || u >= 1) vr.style.visibility = 'hidden';
    else { vr.style.visibility = 'visible'; vr.style.top = (u * R.h) + 'px'; vr.style.opacity = Math.sin(Math.PI * u); }
  }
  const al = $(id + '-alarme');
  if (al) al.style.opacity = extra.alarme || 0;
  el.style.opacity = extra.op == null ? 1 : extra.op;
  return P;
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
const varreEm = (t, t0, d = 0.55) => (t >= t0 && t < t0 + d ? (t - t0) / d : null);

// ---------------------------------------------------------------- desenho sobre a imagem
function curva(pts, fechada = true) {
  const n = pts.length;
  const f = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  let d = `M${f(pts[0])}`;
  const N = fechada ? n : n - 1;
  for (let i = 0; i < N; i++) {
    const p1 = pts[i], p2 = pts[(i + 1) % n];
    const p0 = !fechada && i === 0 ? p1 : pts[(i - 1 + n) % n];
    const p3 = !fechada && i + 2 >= n ? p2 : pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1)} ${f(c2)} ${f(p2)}`;
  }
  return fechada ? d + ' Z' : d;
}
function contorno(P, pts, u, { cor = LIMA, fechada = true, larg = 6, preenche = 0.18, classe = '', tracejado = '' } = {}) {
  if (u <= 0) return '';
  const cl = classe || (cor === VERM ? 'neon-v' : 'neon');
  const d = curva(pts.map(([x, y]) => P(x, y)), fechada);
  const dash = u < 1 ? `pathLength="1" stroke-dasharray="${u.toFixed(3)} 1.01"` : tracejado ? `stroke-dasharray="${tracejado}"` : '';
  const fill = fechada && preenche > 0 ? `<path d="${d}" fill="${cor}" opacity="${(preenche * clamp((u - 0.7) / 0.3)).toFixed(3)}"/>` : '';
  return `${fill}<path d="${d}" fill="none" stroke="${cor}" stroke-width="${larg}" stroke-linecap="round" stroke-linejoin="round" ${dash} class="${cl}"/>`;
}
const anel = (x, y, r, t, t0, cor = LIMA) => {
  if (t < t0) return '';
  const e = back((t - t0) / 0.35), ritmo = ((t - t0) * 1.6) % 1;
  return `<circle cx="${x}" cy="${y}" r="${r * e}" fill="none" stroke="${cor}" stroke-width="6" class="${cor === VERM ? 'neon-v' : 'neon'}"/>
    <circle cx="${x}" cy="${y}" r="${r * (1 + 0.6 * ritmo)}" fill="none" stroke="${cor}" stroke-width="4" opacity="${(1 - ritmo) * 0.8}"/>`;
};
const chip = (t, t0, html, x, y, { cls = '', tam = 34, ancora = 'c', ate = 999 } = {}) => {
  if (t < t0 || t > ate + 0.25) return '';
  const tr = ancora === 'e' ? 'translate(0,-50%)' : ancora === 'd' ? 'translate(-100%,-50%)' : 'translate(-50%,-50%)';
  const orig = ancora === 'e' ? 'left center' : ancora === 'd' ? 'right center' : 'center';
  return `<div class="chip ${cls}" style="left:${x}px;top:${y}px;font-size:${tam}px;padding:${Math.round(tam * 0.36)}px ${Math.round(tam * 0.56)}px;transform:${tr} scale(${pop(t, t0) * (1 - surge(t, ate, 0.2))});transform-origin:${orig}">${html}</div>`;
};
const selo = (t, t0, txt, x, y, { alerta = false, tam = 96, ate = 999, rot = -5 } = {}) => {
  if (t < t0 || t > ate + 0.3) return '';
  const s = pop(t, t0, 0.36) * (1 - surge(t, ate, 0.25));
  return `<div class="selo ${alerta ? 'alerta' : ''}" style="left:${x}px;top:${y}px;font-size:${tam}px;padding:${Math.round(tam * 0.26)}px ${Math.round(tam * 0.45)}px;transform:translate(-50%,-50%) scale(${s}) rotate(${rot}deg)">${txt}</div>`;
};
const duas = (a, b) => `<span style="display:block;line-height:1.05">${a}<small style="display:block;font:700 .62em/1.2 var(--texto);opacity:.85;margin-top:4px">${b}</small></span>`;

// ---------------------------------------------------------------- escala de densidade (UH)
const UHX = (uh) => clamp((uh + 20) / 170);
const MARCAS = { agua: ['ÁGUA', '0 UH', 0, '#cfd8db'], sangue: ['SANGUE LIVRE', '30 a 45', 37, LIMA], coagulo: ['COÁGULO', '45 a 70', 58, LIMA], contraste: ['CONTRASTE · OSSO', '> 100 UH', 135, '#fff'] };
// barra com as marcas: quais = [[chave, t0]], destaque = chave piscando
function escala(t, x, y, w, h, quais, { op = 1, destaque = null, mini = false } = {}) {
  if (op <= 0.01) return '';
  let s = `<div class="barra" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;opacity:${op}"></div>`;
  quais.forEach(([k, t0], i) => {
    if (t < t0) return;
    const [nome, faixa, uh, cor] = MARCAS[k];
    const mx = x + 18 + UHX(uh) * (w - 36);
    const pisca = destaque === k ? 0.6 + 0.4 * Math.sin(t * 10) : 1;
    const acima = mini ? true : i % 2 === 0;
    const p = pop(t, t0, 0.3);
    s += `<div class="marca-uh ${acima ? 'acima' : 'abaixo'} ${mini ? 'mini' : ''}" style="left:${mx}px;top:${y + h / 2}px;opacity:${op};transform:translate(-50%,-50%) scale(${p})">
      <i style="border-color:${cor};box-shadow:0 0 ${16 * pisca}px ${cor}"></i><span>${nome}<small>${faixa}</small></span></div>`;
  });
  return s;
}

// ---------------------------------------------------------------- esquemas desenhados por código (quadro de 960 × 760)
const G = { gord: '#262626', pele: '#5c5c5c', musc: '#6a6a6a', figado: '#929292', baco: '#8b8b8b', cortex: '#cfcfcf', medula: '#9d9d9d',
  osso: '#f0f0f0', aorta: '#d6d6d6', cava: '#b0b0b0', alca: '#7b7b7b', ar: '#080808', liq: '#5d5d5d', coag: '#7f7f7f', urina: '#4a4a4a', branco: '#fbfbfb' };
const FIGADO_E = 'M118 262 C130 175 230 140 320 142 C410 146 470 190 478 250 C480 300 440 340 400 372 C350 410 300 470 240 515 C190 548 140 530 122 470 C105 410 108 330 118 262 Z';
const BACO_E = 'M768 372 C826 392 858 450 856 520 C852 585 812 632 760 640 C722 612 716 560 726 515 C736 470 732 410 768 372 Z';
function corpoBase() {
  return `<ellipse cx="480" cy="400" rx="445" ry="335" fill="${G.pele}"/><ellipse cx="480" cy="400" rx="428" ry="318" fill="${G.gord}"/>
    <ellipse cx="480" cy="400" rx="398" ry="292" fill="${G.musc}"/><ellipse cx="480" cy="400" rx="380" ry="274" fill="${G.gord}"/>`;
}
function coluna(y = 570) {
  return `<ellipse cx="388" cy="${y + 10}" rx="48" ry="40" fill="${G.musc}"/><ellipse cx="572" cy="${y + 10}" rx="48" ry="40" fill="${G.musc}"/>
    <ellipse cx="410" cy="${y + 100}" rx="62" ry="44" fill="${G.musc}"/><ellipse cx="550" cy="${y + 100}" rx="62" ry="44" fill="${G.musc}"/>
    <circle cx="480" cy="${y}" r="60" fill="${G.osso}"/><circle cx="480" cy="${y}" r="46" fill="#d3d3d3"/>
    <path d="M440 ${y + 48} Q480 ${y + 40} 520 ${y + 48} L512 ${y + 92} Q480 ${y + 100} 448 ${y + 92} Z" fill="${G.osso}"/><circle cx="480" cy="${y + 72}" r="15" fill="${G.gord}"/>
    <path d="M472 ${y + 96} L488 ${y + 96} L484 ${y + 150} L476 ${y + 150} Z" fill="${G.osso}"/>`;
}
function rins() {
  const rim = (cx, rot) => `<g transform="rotate(${rot} ${cx} 565)"><ellipse cx="${cx}" cy="565" rx="50" ry="74" fill="${G.cortex}"/><ellipse cx="${cx + (rot < 0 ? 14 : -14)}" cy="565" rx="24" ry="40" fill="${G.medula}"/></g>`;
  return rim(318, -22) + rim(642, 22);
}
function alcas() {
  return `<circle cx="560" cy="232" r="64" fill="${G.alca}"/><ellipse cx="560" cy="210" rx="38" ry="20" fill="${G.ar}"/>
    <circle cx="660" cy="320" r="44" fill="${G.alca}"/><circle cx="660" cy="306" r="14" fill="${G.ar}"/>
    <circle cx="545" cy="345" r="38" fill="${G.alca}"/><circle cx="625" cy="420" r="34" fill="${G.alca}"/><circle cx="455" cy="300" r="30" fill="${G.alca}"/>`;
}
// abdome axial no andar do baço: o = { liquido, coagulo, lac, blush, aortaBrilho }
function abdomeEsq(o = {}) {
  let s = corpoBase();
  if (o.liquido) {
    const a = o.liquido;
    s += `<g opacity="${a}"><path d="M110 250 C102 330 98 420 112 480 C126 540 170 570 236 548 L222 530 C170 548 132 520 122 466 C108 400 110 320 120 262 Z" fill="${G.liq}" transform="translate(-14 0) scale(1.02 1)"/>
      <path d="M784 360 C850 386 880 450 878 525 C874 600 826 650 760 660 L758 640 C812 632 852 585 856 520 C858 450 826 392 768 372 Z" fill="${G.liq}"/>
      <path d="M180 600 C220 640 300 680 380 690 L370 672 C300 664 228 630 196 590 Z" fill="${G.liq}"/></g>`;
  }
  s += `<path d="${FIGADO_E}" fill="${G.figado}"/><path d="${BACO_E}" fill="${G.baco}"/>`;
  s += rins() + coluna() + alcas();
  s += `<ellipse cx="418" cy="468" rx="32" ry="26" fill="${G.cava}"/>`;
  const ab = o.aortaBrilho || 0;
  s += `<circle cx="532" cy="478" r="30" fill="${ab > 0.5 ? G.branco : G.aorta}"/>`;
  if (o.coagulo) s += `<path d="M742 420 C712 440 700 480 712 520 C722 548 744 556 750 540 C736 510 738 470 760 432 Z" fill="${G.coag}" opacity="${o.coagulo}" transform="translate(-6 0)"/>`;
  if (o.lac) s += `<path d="M846 470 L800 500 L812 512 L770 540 L790 548 L748 584" fill="none" stroke="#3a3a3a" stroke-width="${10 * o.lac}" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (o.blush) {
    const b = o.blush, pul = o.pulso || 0;
    s += `<path d="M790 528 C800 512 822 512 828 530 C836 552 818 574 798 570 C782 566 780 542 790 528 Z" fill="${G.branco}" opacity="${b}" transform="translate(${-4 * pul} ${-4 * pul}) scale(${1 + 0.06 * pul})" transform-origin="806 544"/>
      <circle cx="808" cy="545" r="${30 + 8 * pul}" fill="${G.branco}" opacity="${0.18 * b}"/>`;
  }
  return s;
}
// pontos de referência do esquema do abdome
const EA = { aorta: [532, 478], coag: [728, 488], blush: [808, 545], baco: [800, 510], figado: [290, 320], liqF: [112, 400], liqB: [868, 520], liqP: [280, 650] };
const BACO_P = [[768, 372], [826, 392], [858, 450], [856, 520], [852, 585], [812, 632], [760, 640], [722, 612], [716, 560], [726, 515], [736, 470]];
const FIGADO_P = [[118, 262], [175, 165], [320, 142], [430, 165], [478, 250], [440, 340], [350, 410], [240, 515], [140, 530], [108, 400]];
const LIQ_F = [[104, 260], [96, 400], [108, 490], [150, 556], [222, 548], [150, 540], [124, 470], [112, 380], [118, 270]];
const LIQ_B = [[784, 360], [860, 400], [880, 520], [846, 625], [760, 660], [812, 628], [854, 540], [846, 440]];
const COAG_P = [[736, 420], [708, 460], [702, 510], [716, 550], [744, 544], [736, 490], [754, 432]];
const BLUSH_P = [[788, 522], [808, 508], [832, 526], [830, 560], [806, 576], [782, 556]];

// rim coronal na fase excretora: o = { lac, vaza }
function rimEsq(o = {}) {
  let s = `<rect x="0" y="0" width="960" height="760" fill="${G.gord}"/><path d="M0 0 H180 V760 H0 Z" fill="${G.musc}" opacity=".6"/>
    <rect x="610" y="0" width="70" height="760" fill="${G.musc}"/><rect x="700" y="0" width="120" height="760" fill="${G.osso}" opacity=".9"/>
    <rect x="712" y="150" width="96" height="70" fill="#cfcfcf"/><rect x="712" y="330" width="96" height="70" fill="#cfcfcf"/><rect x="712" y="510" width="96" height="70" fill="#cfcfcf"/>`;
  s += `<path d="M380 110 C470 100 540 170 548 270 C552 330 520 360 520 390 C520 420 552 450 548 510 C540 610 470 670 380 660 C290 650 236 560 236 390 C236 220 290 120 380 110 Z" fill="${G.cortex}"/>`;
  s += `<path d="M380 160 C440 160 490 220 494 290 C496 330 470 360 470 390 C470 420 496 450 494 490 C490 560 440 615 380 612 C320 608 288 530 288 390 C288 250 320 162 380 160 Z" fill="${G.medula}"/>`;
  // sistema coletor e ureter brancos (contraste excretado)
  s += `<g fill="none" stroke="${G.branco}" stroke-linecap="round"><path d="M470 390 C430 390 410 360 400 300 M470 390 C430 392 404 420 396 480 M470 390 C420 388 380 388 350 390" stroke-width="18"/>
    <path d="M400 300 l-22 -24 M400 300 l20 -26 M396 480 l-22 22 M396 480 l22 24 M350 390 l-26 -18 M350 390 l-26 18" stroke-width="14"/>
    <path d="M470 390 C520 395 560 420 572 470 C584 530 580 620 590 760" stroke-width="16"/></g>`;
  if (o.lac) s += `<path d="M240 470 L300 450 L330 470 L380 446" fill="none" stroke="#3a3a3a" stroke-width="${14 * o.lac}" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (o.vaza) {
    const v = o.vaza;
    s += `<path d="M300 452 C250 470 200 520 186 580 C176 630 214 660 250 640 C280 620 270 580 300 560 C320 540 330 500 330 470 Z" fill="${G.branco}" opacity="${0.92 * v}" transform="translate(${(1 - v) * 60} ${(1 - v) * -40}) scale(${0.6 + 0.4 * v})" transform-origin="320 460"/>`;
  }
  return s;
}
const RIM_VAZA = [[300, 448], [250, 470], [196, 530], [180, 590], [214, 655], [262, 636], [298, 566], [332, 480]];
// bexiga na cistotomografia: o = { enche, vaza }
function bexigaEsq(o = {}) {
  let s = corpoBase();
  s += `<path d="M170 380 C150 300 190 230 250 230 C300 230 330 300 330 380 C330 470 290 540 240 560 C200 540 180 460 170 380 Z" fill="${G.osso}" transform="translate(-40 40)"/>
    <path d="M790 380 C810 300 770 230 710 230 C660 230 630 300 630 380 C630 470 670 540 720 560 C760 540 780 460 790 380 Z" fill="${G.osso}" transform="translate(40 40)"/>
    <ellipse cx="480" cy="600" rx="60" ry="46" fill="${G.alca}"/>`;
  const e = o.enche || 0;
  const cor = e > 0 ? `rgb(${Math.round(lerp(74, 250, e))},${Math.round(lerp(74, 250, e))},${Math.round(lerp(74, 250, e))})` : G.urina;
  s += `<ellipse cx="480" cy="390" rx="150" ry="120" fill="${cor}"/>`;
  // a sonda vesical
  s += `<path d="M480 760 L480 470" stroke="#e8c48a" stroke-width="14" stroke-linecap="round"/><ellipse cx="480" cy="455" rx="24" ry="18" fill="none" stroke="#e8c48a" stroke-width="7"/>`;
  if (o.vaza) {
    const v = o.vaza;
    s += `<g fill="${G.branco}" opacity="${0.9 * v}"><path d="M330 420 C300 440 260 450 230 500 C252 506 290 480 320 470 C300 500 290 530 300 560 C330 520 340 480 346 440 Z"/>
      <path d="M630 420 C660 440 700 450 730 500 C708 506 670 480 640 470 C660 500 670 530 660 560 C630 520 620 480 614 440 Z"/></g>`;
  }
  return s;
}
const VAZA_B = [[[330, 420], [240, 495], [300, 470], [300, 560], [346, 440]], [[630, 420], [720, 495], [660, 470], [660, 560], [614, 440]]];
// pelve axial: o = { fratura, hematoma, peritonio, osso (janela óssea) }
function pelveEsq(o = {}) {
  const jo = o.osso || 0;
  let s = `<ellipse cx="480" cy="400" rx="445" ry="320" fill="${G.pele}"/><ellipse cx="480" cy="400" rx="428" ry="304" fill="${jo > 0.5 ? '#3c3c3c' : G.gord}"/>`;
  s += `<ellipse cx="480" cy="400" rx="300" ry="230" fill="${jo > 0.5 ? '#3a3a3a' : G.gord}"/>`;
  // alças na cavidade peritoneal (frente)
  if (jo < 0.5) s += `<circle cx="350" cy="230" r="54" fill="${G.alca}"/><circle cx="470" cy="200" r="50" fill="${G.alca}"/><circle cx="600" cy="230" r="56" fill="${G.alca}"/><circle cx="600" cy="216" r="16" fill="${G.ar}"/><circle cx="420" cy="300" r="44" fill="${G.alca}"/><circle cx="545" cy="320" r="40" fill="${G.alca}"/>`;
  // hematoma retroperitoneal (atrás e dos lados)
  if (o.hematoma) {
    const h = o.hematoma;
    s += `<path d="M300 430 C320 380 400 370 480 380 C560 370 640 380 660 430 C690 500 640 560 560 560 L400 560 C320 560 270 500 300 430 Z" fill="#8a8a8a" opacity="${h}"/>`;
  }
  // asas do ilíaco e sacro
  const osso = jo > 0.5 ? '#ffffff' : G.osso;
  s += `<path d="M120 300 C110 230 160 170 230 180 C260 250 270 330 300 420 C320 480 360 520 380 560 C320 560 250 520 200 460 C160 410 130 360 120 300 Z" fill="${osso}"/>
    <path d="M840 300 C850 230 800 170 730 180 C700 250 690 330 660 420 C640 480 600 520 580 560 C640 560 710 520 760 460 C800 410 830 360 840 300 Z" fill="${osso}"/>
    <path d="M392 560 C420 520 540 520 568 560 C580 610 560 660 480 670 C400 660 380 610 392 560 Z" fill="${osso}"/>
    <circle cx="440" cy="590" r="12" fill="${G.gord}"/><circle cx="520" cy="590" r="12" fill="${G.gord}"/>`;
  if (o.fratura) {
    const f = o.fratura;
    s += `<path d="M232 260 L262 300 L246 330 L284 372" fill="none" stroke="#111" stroke-width="${12 * f}" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M560 538 L548 566 L566 590 L552 640" fill="none" stroke="#111" stroke-width="${10 * f}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return s;
}
const FRAT1 = [[232, 260], [262, 300], [246, 330], [284, 372]];
const FRAT2 = [[560, 538], [548, 566], [566, 590], [552, 640]];
const HEMATOMA_P = [[300, 430], [400, 372], [480, 380], [560, 372], [660, 430], [660, 530], [560, 560], [400, 560], [290, 520]];
const PERITONIO_P = [[300, 230], [400, 150], [560, 150], [660, 230], [640, 330], [560, 370], [400, 370], [310, 330]];

// ---------------------------------------------------------------- cenas
const cenas = $('cenas');
function cena(id, html) { const d = document.createElement('div'); d.className = 'cena'; d.id = id; d.innerHTML = html; cenas.appendChild(d); return d; }
const VIS = { x: 60, y: 262, w: 960, h: 760 };
const SVGT = (id) => `<svg id="${id}" width="1080" height="1920" style="position:absolute;left:0;top:0;overflow:visible"></svg>`;
const CAM = (id) => `<div id="${id}" style="position:absolute;inset:0"></div>`;
const MNEMO = [['1', 'Sangue livre', 'Morison · goteiras · pelve'], ['2', 'Fígado e baço', 'laceração · hematoma · blush'], ['3', 'Intestino', 'víscera oca'],
  ['4', 'Rim e bexiga', 'fase excretora'], ['5', 'Osso e retro', 'pelve · coluna']];
const monitorHTML = (id) => `<div class="monitor" id="${id}"><svg id="${id}-ecg" width="960" height="330"></svg>
  <div class="sinal" style="left:40px;top:30px"><span>FC</span><b id="${id}-fc">88</b><small>bpm</small></div>
  <div class="sinal" style="left:360px;top:30px"><span>PA</span><b>124/78</b><small>mmHg</small></div>
  <div class="sinal" style="left:750px;top:30px"><span>SpO₂</span><b>98</b><small>%</small></div></div>`;
const splitHTML = (p) => `${monitorHTML(p + '-mon')}${visorHTML(p + '-v')}${SVGT(p + '-svg')}${CAM(p + '-cam')}`;

cena('c-gancho', `<div class="manchete" id="g-1" style="top:58px;font-size:100px"><span>TC</span><span>de</span><span>abdome</span></div>
  <div class="manchete" id="g-2" style="top:158px;font-size:84px"><span>no</span><span class="lima">trauma</span></div>
  <div class="parte" id="g-parte">PARTE 2</div>${splitHTML('g')}`);
cena('c-mnemo', MNEMO.map(([l, en, pt], i) => `<div class="linha" id="mn-${i}"><div class="letra${i === ALERTA_I ? ' alerta' : ''}">${l}</div><div><div class="en">${en}</div><div class="pt">${pt}</div></div></div>`).join('') + CAM('mn-cam'));
cena('c-regra', `${visorHTML('v-r')}${SVGT('r-svg')}${CAM('r-cam')}`);
cena('c-sangue', `${visorHTML('v-sg')}${SVGT('sg-svg')}${CAM('sg-cam')}`);
cena('c-solidas', `${visorHTML('v-so')}${SVGT('so-svg')}${CAM('so-cam')}`);
cena('c-int', `${visorHTML('v-in')}${SVGT('in-svg')}${CAM('in-cam')}`);
cena('c-uri', `${visorHTML('v-ur')}${SVGT('ur-svg')}${CAM('ur-cam')}`);
cena('c-osso', `${visorHTML('v-os')}${SVGT('os-svg')}${CAM('os-cam')}`);
// resumo: as cinco linhas com miniaturas; depois a tela dividida volta
const MINIS = [['bacocor', 0.5, 0.62, 1.5], ['figado', 0.27, 0.45, 1.6], ['ar', 0.35, 0.14, 2.2], ['rim', 0.7, 0.5, 1.6], ['pelve', 0.5, 0.55, 1.15]];
cena('c-res', CAPS.map(([, l, nome], i) => `<div class="linha" id="rs-${i}"><div class="letra${i === ALERTA_I ? ' alerta' : ''}">${l}</div><div class="en" style="font-size:72px">${nome}</div></div>`).join('')
  + MINIS.map((m, i) => visorHTML('rm-' + i)).join('') + CAM('rs-cam'));
cena('c-split2', splitHTML('s2'));
cena('c-fim', `<div class="botao lima" id="b-salva"><span>${IC.salvar}</span>Salva</div><div class="botao" id="b-segue"><span>${IC.seguir}</span>Segue @omedbot</div>
  <div id="marca" style="color:var(--lima)">@omedbot</div>`);
$('hud').innerHTML = CAPS.map(([, l, n], i) => `<div class="${i === ALERTA_I ? 'al' : ''}"><span><em>${l}</em> ${n}</span><b><i></i></b></div>`).join('');

// ---------------------------------------------------------------- legenda: blocos de até 3 palavras
const T_MN = ['sangue', 'figado', 'intestino', 'rim', 'osso'].map((w) => PAL('gancho-2', w));
const blocos = [];
T.falas.forEach((f, i) => {
  let ws = T.palavras.filter((p) => p.fala === i);
  if (f.cena === 'gancho-2') ws = ws.filter((w) => w.ini < T_MN[0] - 0.01);
  if (f.cena === 'resumo') { const tE = PAL('resumo', 'estavel'); const a = ws.filter((w) => w.ini < tE - 0.01), b = ws.filter((w) => w.ini >= tE - 0.01);
    ws = b; }
  let k = 0;
  while (k < ws.length) {
    let n = Math.min(3, ws.length - k);
    if (ws.length - k - n === 1) n += 1;
    const pedaco = ws.slice(k, k + n);
    // blocos com palavras longas: no máximo duas palavras (até 27 letras)
    while (pedaco.length > 1 && pedaco.map((w) => w.texto).join(' ').length > 27) { pedaco.pop(); n -= 1; }
    blocos.push({ fala: f, ws: pedaco });
    k += n;
  }
});
const legendaY = (c, t) => (c === 'fim' ? 300 : 1150);

// ---------------------------------------------------------------- tempos-chave (palavras da fala)
const W = {
  estavel: PAL('gancho', 'estavel'), tc: PAL('gancho', 'tc'), nao: PAL('gancho', 'nao'), cinco: PAL('gancho', 'cinco'),
  siga: PAL('regra', 'siga'), coagulo: PAL('regra', 'coagulo'), denso: PAL('regra', 'denso'), orgao: PAL('regra', 'orgao'),
  vazando: PAL('regra', 'vazando'), branco: PAL('regra', 'branco'), aorta: PAL('regra', 'aorta'), ativoR: PAL('regra', 'ativo'),
  morison: PAL('cap-sangue', 'morison'), goteiras: PAL('cap-sangue', 'goteiras'), pelve: PAL('cap-sangue', 'pelve'), ponto: PAL('cap-sangue', 'ponto'),
  hemo: PAL('cap-sangue', 'hemoperitonio'), trinta: PAL('cap-sangue', 'trinta'),
  lac: PAL('cap-solidas', 'laceracao'), hemat: PAL('cap-solidas', 'hematoma'), lente: PAL('cap-solidas', 'lente'), blush: PAL('cap-solidas', 'blush'),
  angio: PAL('cap-solidas', 'angioembolizacao'), cirurgia: PAL('cap-solidas', 'cirurgia'),
  pneumo: PAL('cap-intestino', 'pneumoperitonio'), parede: PAL('cap-intestino', 'parede'), borra: PAL('cap-intestino', 'borramento'),
  liquido: PAL('cap-intestino', 'liquido'), solida: PAL('cap-intestino', 'solida'), oca: PAL('cap-intestino', 'oca'),
  lacR: PAL('cap-urinario', 'laceracao'), excretora: PAL('cap-urinario', 'excretora'), vazaR: PAL('cap-urinario', 'vazando'),
  suspeita: PAL('cap-urinario', 'suspeita'), cisto: PAL('cap-urinario', 'cistotomografia'), sonda: PAL('cap-urinario', 'sonda'),
  fratura: PAL('cap-osso', 'fratura'), colunaO: PAL('cap-osso', 'coluna'), hematO: PAL('cap-osso', 'hematoma'), pelve2: PAL('cap-osso', 'pelve', 2),
  litros: PAL('cap-osso', 'litros'), sem: PAL('cap-osso', 'sem'), peritonio: PAL('cap-osso', 'peritonio'),
  estavelR: PAL('resumo', 'estavel'), maca: PAL('resumo', 'maca'), tcR: PAL('resumo', 'tc'),
};
const T_VOA = C.regra[0] - 0.12;
const T_RS = ['sangue', 'figado', 'intestino', 'rim', 'osso'].map((w) => PAL('resumo', w));

// ---------------------------------------------------------------- Medbot: pula para um lado a cada cena
const LE = 225, LD = 855, YB = 1450, SB = 380;
const PULOS = [
  [C.mnemo[0], LD], [C.regra[0], LE], [C['cap-sangue'][0] + 0.85, LD], [W.pelve - 0.3, LE], [C['cap-solidas'][0] + 0.85, LE], [W.hemat - 0.3, LD],
  [C['cap-intestino'][0] + 0.85, LE], [W.liquido - 0.3, LD], [C['cap-urinario'][0] + 0.85, LE], [W.suspeita - 0.3, LD],
  [C['cap-osso'][0] + 0.85, LE], [W.sem - 0.3, LD], [C.resumo[0], 540],
];
const KB = [[0, 540, 2500, 520], [0.45, 540, 1520, 520]];
{
  let ant = KB[1];
  for (const [t0, x] of PULOS) {
    const y = x === 540 && t0 >= C.resumo[0] ? 1450 : YB, s = t0 >= C.resumo[0] ? 400 : SB;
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
const CARA = { gancho: 'desconfiado', 'gancho-2': 'feliz', regra: 'normal', 'cap-sangue': 'normal', 'cap-solidas': 'normal', 'cap-intestino': 'desconfiado',
  'cap-urinario': 'normal', 'cap-osso': 'preocupado', resumo: 'feliz', fim: 'feliz' };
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
function deslocCena(t, ini, fim) {
  const e = 1 - sai((t - ini) / 0.32), s = entra((t - (fim - 0.08)) / 0.26);
  return { x: e * 1150 - s * 1150, blur: 22 * Math.max(t < ini + 0.32 ? Math.sin(Math.PI * clamp((t - ini) / 0.32)) : 0, Math.sin(Math.PI * clamp((t - (fim - 0.08)) / 0.26))), vis: t >= ini - 0.01 && t < fim + 0.2 };
}
const aplica = (el, d) => { el.style.visibility = d.vis ? 'visible' : 'hidden'; el.style.transform = `translateX(${d.x}px)`; el.style.filter = d.blur > 0.5 ? `blur(${d.blur}px)` : 'none'; };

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

// ---------------------------------------------------------------- formas sobre as TCs reais (de 0 a 1 na imagem preparada)
// baço roto (baco): a área hipodensa irregular no polo inferior e a faixa de sangue junto da borda
const BACO_LAC = [[0.765, 0.62], [0.82, 0.595], [0.868, 0.655], [0.885, 0.75], [0.85, 0.825], [0.79, 0.825], [0.755, 0.73]];
// coronal (bacocor): pontos de acúmulo
const MORISON = [0.205, 0.5], GOT_D = [0.14, 0.61], GOT_E = [0.77, 0.66], PELVE = [0.5, 0.9];
// laceração hepática grau 4 (figado): área de fendas hipodensas no lobo direito
const FIG_LAC = [[0.17, 0.39], [0.24, 0.33], [0.33, 0.33], [0.39, 0.4], [0.38, 0.5], [0.32, 0.58], [0.23, 0.6], [0.16, 0.52]];
// hematoma subcapsular (subcap): crescente junto da borda posterolateral do baço; fenda do parênquima
const SUBCAP_H = [[0.6, 0.765], [0.64, 0.805], [0.69, 0.83], [0.745, 0.836], [0.795, 0.82], [0.83, 0.79], [0.832, 0.812], [0.795, 0.848], [0.735, 0.862], [0.672, 0.856], [0.625, 0.832], [0.598, 0.79]];
const SUBCAP_F = [[0.667, 0.7], [0.69, 0.698], [0.716, 0.78], [0.722, 0.82], [0.7, 0.82], [0.684, 0.76]];
// ar livre (ar): a faixa de ar anterior, na seta do autor
const AR_LIVRE = [[0.13, 0.19], [0.2, 0.145], [0.3, 0.125], [0.42, 0.105], [0.52, 0.09], [0.535, 0.12], [0.42, 0.14], [0.3, 0.16], [0.2, 0.185]];
// hematoma renal (rim): a coleção anterior ao rim esquerdo, nas setas do autor
const RIM_H = [[0.57, 0.37], [0.64, 0.33], [0.74, 0.33], [0.82, 0.38], [0.86, 0.47], [0.82, 0.57], [0.74, 0.62], [0.64, 0.6], [0.57, 0.52]];
const RIM_K = [0.66, 0.66];

// ---------------------------------------------------------------- deixas de som (para tools/mix.py)
const CUES = [];
const som = (t, s, v = 1) => CUES.push({ t: Math.max(0, +t.toFixed(3)), som: s, vol: v });
som(0.0, 'scanner', 0.6); som(W.estavel, 'ding', 0.4);
som(W.nao - 0.02, 'alarme', 0.55); som(W.nao - 0.02, 'tum', 0.85); som(W.nao, 'zoom', 0.45);
for (const c of ['mnemo', 'regra', 'resumo', 'fim']) som(C[c][0] - 0.06, 'whoosh', 0.55);
for (const [c] of CAPS) { som(C[c][0] - 0.06, 'whoosh', 0.6); som(C[c][0] + 0.72, 'whoosh', 0.35); }
som(C['cap-osso'][0] + 0.02, 'tum', 0.7);
for (const s of SALTOS) if (s > 0.5) som(s + 0.02, 'boing', 0.38);
T_MN.forEach((tm, i) => som(tm, i === 4 ? 'ding' : 'pop', i === 4 ? 0.6 : 0.5));
som(T_VOA, 'whoosh', 0.45);
som(C.regra[0] + 0.02, 'pop', 0.6); som(W.siga, 'pop', 0.5); som(W.coagulo - 0.1, 'scanner', 0.4); som(W.coagulo + 0.05, 'zoom', 0.4); som(W.denso, 'pop', 0.5);
som(W.branco, 'pop', 0.5); som(W.aorta, 'pop', 0.5); som(W.ativoR, 'ding', 0.5);
som(conteudo('cap-sangue') - 0.05, 'scanner', 0.45); som(conteudo('cap-sangue'), 'zoom', 0.4);
som(W.morison, 'pop', 0.5); som(W.goteiras, 'pop', 0.5); som(W.goteiras + 0.15, 'pop', 0.4); som(W.pelve, 'pop', 0.5); som(W.trinta, 'ding', 0.45);
som(conteudo('cap-solidas') - 0.05, 'scanner', 0.45); som(W.lac, 'pop', 0.5); som(W.hemat - 0.15, 'scanner', 0.4); som(W.hemat, 'zoom', 0.45); som(W.lente, 'pop', 0.5);
som(W.blush - 0.15, 'scanner', 0.4); som(W.blush, 'tum', 0.8); som(W.blush + 0.05, 'alarme', 0.3); som(W.angio, 'pop', 0.45); som(W.cirurgia, 'pop', 0.45);
som(conteudo('cap-intestino') - 0.05, 'scanner', 0.45); som(W.pneumo, 'zoom', 0.45); som(W.pneumo + 0.1, 'pop', 0.5); som(W.parede, 'pop', 0.45); som(W.borra, 'pop', 0.45);
som(W.liquido - 0.15, 'scanner', 0.4); som(W.solida, 'pop', 0.45); som(W.oca - 0.3, 'tum', 0.6);
som(conteudo('cap-urinario') - 0.05, 'scanner', 0.45); som(W.lacR, 'zoom', 0.45); som(W.lacR + 0.1, 'pop', 0.5); som(W.excretora - 0.15, 'scanner', 0.4); som(W.vazaR, 'pop', 0.55);
som(W.suspeita - 0.15, 'scanner', 0.4); som(W.cisto, 'pop', 0.5); som(W.sonda - 0.4, 'pop', 0.5);
som(W.fratura, 'pop', 0.5); som(W.colunaO, 'pop', 0.4); som(W.hematO - 0.1, 'clique', 0.4); som(W.hematO, 'pop', 0.5); som(W.litros, 'tum', 0.85); som(W.sem, 'ding', 0.4);
T_RS.forEach((tr) => som(tr, 'ding', 0.42));
som(W.estavelR, 'ding', 0.45); som(W.tcR - 0.02, 'alarme', 0.4); som(W.tcR - 0.02, 'tum', 0.7);
som(C.fim[0] - 1.15, 'riser', 0.4); som(PAL('fim', 'salva'), 'ding', 0.6); som(PAL('fim', 'segue'), 'pop', 0.6);
CUES.sort((a, b) => a.t - b.t);
window.CUES = CUES;

// ---------------------------------------------------------------- tela dividida: monitor estável em cima, TC alterada embaixo
const MON = { x: 60, y: 286, w: 960, h: 330 }, VTC = { x: 60, y: 648, w: 960, h: 380 };
function ecg(t, w, h) {
  // traçado de monitor normal (verde-lima) que corre da esquerda para a direita
  const pts = [];
  const base = h * 0.66, per = 0.68, vel = 520;
  for (let x = 0; x <= w; x += 4) {
    const tt = (x / vel - t) % per; const u = ((tt % per) + per) % per / per;
    let y = 0;
    if (u > 0.1 && u < 0.18) y = -14 * Math.sin(Math.PI * (u - 0.1) / 0.08);
    else if (u > 0.24 && u < 0.26) y = 10 * (u - 0.24) / 0.02;
    else if (u >= 0.26 && u < 0.29) y = 10 - 120 * (u - 0.26) / 0.03;
    else if (u >= 0.29 && u < 0.32) y = -110 + 130 * (u - 0.29) / 0.03;
    else if (u >= 0.32 && u < 0.34) y = 20 - 20 * (u - 0.32) / 0.02;
    else if (u > 0.45 && u < 0.62) y = -26 * Math.sin(Math.PI * (u - 0.45) / 0.17);
    pts.push(`${x},${(base + y).toFixed(1)}`);
  }
  return `<polyline points="${pts.join(' ')}" fill="none" stroke="${LIMA}" stroke-width="5" stroke-linejoin="round" class="neon"/>`;
}
function split(p, t, t0, tAlarme, mostra) {
  const pm = pop(t, t0, 0.4);
  const mon = $(p + '-mon');
  mon.style.left = MON.x + 'px'; mon.style.top = MON.y + 'px'; mon.style.width = MON.w + 'px'; mon.style.height = MON.h + 'px';
  mon.style.transform = `scale(${0.9 + 0.1 * pm})`; mon.style.opacity = clamp(pm * 2) * mostra;
  $(p + '-mon-ecg').innerHTML = ecg(t, MON.w, MON.h);
  $(p + '-mon-fc').textContent = 86 + Math.round(2 * Math.sin(t * 0.9));
  const acende = surge(t, tAlarme - 0.05, 0.2);
  const alarme = t >= tAlarme ? 0.9 * Math.abs(Math.sin((t - tAlarme) * 9)) * Math.exp(-(t - tAlarme) * 0.9) + 0.25 : 0;
  const v = vista(t, [[t0, 1.0, 0.5, 0.5], [tAlarme, 1.0, 0.5, 0.5], [tAlarme + 0.7, 1.9, 0.76, 0.68]]);
  const P = poeVisor(p + '-v', VTC, 'baco', v, { varre: varreEm(t, t0 + 0.1, 0.7), alarme, filtro: `brightness(${0.35 + 0.65 * acende})`, op: clamp(pop(t, t0 + 0.1, 0.4) * 2) * mostra });
  $(p + '-v').style.transform = `scale(${0.92 + 0.08 * pop(t, t0 + 0.1, 0.4)})`;
  let s = '';
  if (t >= tAlarme) s += contorno(P, BACO_LAC, clamp((t - tAlarme) / 0.5), { cor: VERM, preenche: 0.25 });
  $(p + '-svg').innerHTML = mostra > 0.01 ? s : '';
  let h = '';
  h += selo(t, t0 + 0.35, `${IC.check}ESTÁVEL`, 760, MON.y + 230, { tam: 58, rot: -4 });
  const [lx, ly] = P(0.74, 0.6);
  h += chip(t, tAlarme + 0.35, duas('sangue no baço', 'laceração esplênica'), Math.min(lx - 30, 700), clamp(ly - 40, VTC.y + 70, VTC.y + VTC.h - 70), { ancora: 'd', tam: 36, cls: 'alerta' });
  $(p + '-cam').innerHTML = mostra > 0.01 ? h : '';
  return P;
}

// ---------------------------------------------------------------- um quadro
function seek(t) {
  desenhaFundo(t);
  let alvo = null, laser = false, tremor = 0, flash = 0, corFlash = '255,255,255';
  const quer = (a) => { laser = true; alvo = a; };

  // ---- Gancho: estável no monitor, instável na TC
  {
    const el = $('c-gancho');
    el.style.visibility = t < C.gancho[1] + 0.3 ? 'visible' : 'hidden';
    const sai2 = surge(t, C.gancho[1] - 0.12, 0.25);
    el.style.opacity = 1 - sai2;
    el.style.transform = `scale(${1 + 0.08 * sai2})`;
    const pal = [['tc'], ['tc'], ['tc'], ['abdome'], ['abdome']];
    const tt = [0.05, 0.12, 0.19, W.cinco + 0.4, W.cinco + 0.55];
    let i = 0;
    for (const id of ['g-1', 'g-2']) for (const sp of $(id).children) {
      const p = pop(t, tt[i++], 0.3);
      sp.style.transform = `scale(${p}) rotate(${(1 - clamp(p)) * -8}deg)`; sp.style.opacity = clamp(p * 3);
    }
    const pp = pop(t, W.cinco + 0.8, 0.35);
    $('g-parte').style.transform = `translate(-50%,-50%) scale(${pp}) rotate(-4deg)`;
    if (t < C.gancho[1] + 0.3) {
      const P = split('g', t, 0.0, W.nao, 1);
      if (t >= W.nao - 0.03 && t < W.nao + 0.3) { tremor = Math.max(tremor, 16 * (1 - (t - W.nao) / 0.3)); }
      if (t >= W.nao - 0.03 && t < W.nao + 0.25) { flash = Math.max(flash, 0.45 * (1 - (t - W.nao + 0.03) / 0.28)); corFlash = '255,77,87'; }
      if (t > 0.7 && t < W.nao - 0.1) quer([760, MON.y + 230]);
      else if (t >= W.nao + 0.4 && t < C.gancho[1] - 0.2) quer(P(0.82, 0.72));
    }
  }

  // ---- Lista dos 5 passos (e as linhas voam para a barra)
  {
    const el = $('c-mnemo');
    el.style.visibility = t >= C.mnemo[0] - 0.05 && t < T_VOA + 0.5 ? 'visible' : 'hidden';
    const largHud = (960 - 4 * 12) / 5;
    MNEMO.forEach((m, i) => {
      const row = $('mn-' + i);
      const ent = pop(t, C.mnemo[0] + 0.1 + i * 0.07, 0.4);
      const cheio = t >= T_MN[i] - 0.03;
      const letra = row.querySelector('.letra');
      letra.className = 'letra' + (cheio ? '' : ' vazia') + (i === ALERTA_I && cheio ? ' alerta' : '');
      letra.style.transform = `scale(${cheio ? pop(t, T_MN[i] - 0.03, 0.35) : 1})`;
      const en = row.querySelector('.en'), pt = row.querySelector('.pt');
      en.style.opacity = cheio ? 1 : 0; en.style.transform = `translateX(${cheio ? (1 - sai((t - T_MN[i]) / 0.25)) * 60 : 60}px)`;
      pt.style.opacity = surge(t, T_MN[i] + 0.12, 0.25);
      const voa = vaivem((t - (T_VOA + i * 0.04)) / 0.42);
      const x0 = 150, y0 = 420 + i * 150;
      const hx = 60 + i * (largHud + 12) + 18, hy = 190;
      const x = lerp(x0, hx, voa), y = lerp(y0, hy, voa), s = lerp(1, 0.2, voa) * ent;
      row.style.transform = `translate(${x}px, ${y}px) translateY(-50%) scale(${s})`;
      row.style.opacity = clamp(ent * 2) * (1 - clamp((voa - 0.7) / 0.3));
      row.style.filter = voa > 0.02 && voa < 0.98 ? `blur(${Math.sin(Math.PI * voa) * 5}px)` : 'none';
    });
    if (t >= T_MN[0] - 0.1 && t < T_VOA) { const k = T_MN.filter((x) => x <= t + 0.05).length - 1; quer([208, 420 + Math.max(0, k) * 150]); }
  }

  // ---- Regra de ouro: siga o sangue (escala de densidade, coágulo sentinela e contraste vazando)
  {
    const el = $('c-regra');
    const d = deslocCena(t, C.regra[0], C.regra[1]);
    aplica(el, d);
    if (d.vis) {
      const R = { x: 60, y: 262, w: 960, h: 600 };
      const ent = vaivem((t - (W.coagulo - 0.2)) / 0.45);
      const fase = t >= W.branco - 0.05;
      const pul = fase ? 0.5 + 0.5 * Math.sin((t - W.branco) * 9) : 0;
      const desenho = abdomeEsq({ liquido: 1, coagulo: 1, blush: fase ? surge(t, W.branco - 0.05, 0.3) : 0, pulso: pul, aortaBrilho: fase ? 1 : 0 });
      const v = vista(t, [[W.coagulo, 1, 0.5, 0.5], [W.denso, 1, 0.5, 0.5], [W.denso + 0.6, 1.45, 0.66, 0.6], [W.vazando - 0.2, 1.45, 0.66, 0.6], [W.vazando + 0.4, 1.25, 0.62, 0.62]]);
      const P = poeVisor('v-r', R, 'esq', v, { desenho, pacs: fase ? 'esqArt' : 'esq', varre: varreEm(t, W.coagulo - 0.1), op: clamp(ent * 1.5) });
      $('v-r').style.transform = `translateY(${(1 - ent) * -60}px)`;
      let s = '';
      if (t >= W.denso) s += contorno(P, COAG_P, clamp((t - W.denso) / 0.5));
      if (t >= W.branco) s += contorno(P, BLUSH_P, clamp((t - W.branco) / 0.4), { cor: VERM, preenche: 0, larg: 5 });
      if (t >= W.aorta - 0.05) { const [ax, ay] = P(...EA.aorta); s += anel(ax, ay, 46, t, W.aorta - 0.05, '#ffffff'); }
      if (t >= W.branco) { const [bx, by] = P(...EA.blush); s += anel(bx, by, 50, t, W.branco, VERM); }
      $('r-svg').innerHTML = s;
      let h = '';
      h += selo(t, C.regra[0] + 0.02, 'Regra de ouro', 540, 560, { tam: 92, ate: W.siga - 0.15 });
      h += selo(t, W.siga - 0.05, 'Siga o sangue', 540, 560, { tam: 104, ate: W.coagulo - 0.25, rot: 3 });
      // escala embaixo
      const eb = surge(t, W.siga, 0.35);
      h += escala(t, 90, 935, 900, 56, [['agua', W.siga + 0.1], ['sangue', W.siga + 0.25], ['coagulo', W.denso], ['contraste', W.branco]], { op: eb, destaque: t >= W.branco ? 'contraste' : t >= W.denso ? 'coagulo' : null });
      const [cx, cy] = P(...EA.coag);
      h += chip(t, W.denso + 0.15, duas('coágulo sentinela', 'colado no órgão que sangrou'), cx - 60, cy - 120, { ancora: 'd', tam: 34, ate: W.vazando - 0.2 });
      h += chip(t, W.ativoR - 0.05, duas('mesma densidade', '= sangramento ativo'), 540, 330, { tam: 40, cls: 'alerta' });
      $('r-cam').innerHTML = h;
      if (t >= C.regra[0] + 0.3 && t < C.regra[1] - 0.1) {
        let a = [540 + d.x, 560];
        if (t >= W.siga && t < W.coagulo) a = [90 + 18 + UHX(37) * 864 + d.x, 963];
        if (t >= W.denso) { const q = P(...EA.coag); a = [q[0] + d.x, q[1]]; }
        if (t >= W.aorta - 0.05) { const q = P(...EA.aorta); a = [q[0] + d.x, q[1]]; }
        if (t >= W.ativoR - 0.1) { const q = P(...EA.blush); a = [q[0] + d.x, q[1]]; }
        if (t >= W.branco - 0.05 && t < W.aorta - 0.05) { const q = P(...EA.blush); a = [q[0] + d.x, q[1]]; }
        quer(a);
      }
    }
  }

  // ---- 1 · Sangue livre: Morison, goteiras e pelve (coronal)
  {
    const ini = conteudo('cap-sangue');
    const d = deslocCena(t, ini, C['cap-sangue'][1]);
    aplica($('c-sangue'), d);
    if (d.vis) {
      const v = vista(t, [[ini, 1.05, 0.5, 0.55], [W.morison - 0.3, 1.25, 0.47, 0.6]]);
      const P = poeVisor('v-sg', VIS, 'bacocor', v, { varre: varreEm(t, ini) });
      let s = '';
      const pts = [[MORISON, W.morison, 50], [GOT_D, W.goteiras, 44], [GOT_E, W.goteiras + 0.15, 44], [PELVE, W.pelve, 70]];
      for (const [p, t0, r] of pts) { const [x, y] = P(...p); s += anel(x, y, r, t, t0 - 0.03, VERM); }
      $('sg-svg').innerHTML = s;
      let h = '';
      const [mx, my] = P(...MORISON), [gx, gy] = P(...GOT_D), [ex, ey] = P(...GOT_E), [px, py] = P(...PELVE);
      h += chip(t, W.morison, duas('MORISON', 'hepatorrenal'), mx + 70, my - 40, { ancora: 'e', tam: 32 });
      h += chip(t, W.goteiras, 'GOTEIRAS', gx + 10, gy + 82, { tam: 30 });
      h += chip(t, W.goteiras + 0.15, 'GOTEIRAS', ex, ey + 82, { tam: 30 });
      h += chip(t, W.pelve, duas('PELVE', 'o ponto mais baixo'), px + 90, Math.min(py - 20, VIS.y + VIS.h - 70), { ancora: 'e', tam: 32, ate: W.hemo - 0.2 });
      h += escala(t, 120, 940, 840, 44, [['agua', W.hemo], ['sangue', W.trinta - 0.05]], { op: surge(t, W.hemo - 0.1, 0.3), destaque: t >= W.trinta ? 'sangue' : null, mini: true });
      h += chip(t, W.trinta + 0.1, '> 30 UH', 820, 860, { tam: 40, cls: 'alerta' });
      $('sg-cam').innerHTML = h;
      if (t >= ini + 0.3 && t < C['cap-sangue'][1] - 0.1) {
        let a = [540, 640];
        if (t >= W.morison - 0.05) a = [mx, my];
        if (t >= W.goteiras - 0.05) a = t < W.goteiras + 0.4 ? [gx, gy] : [ex, ey];
        if (t >= W.pelve - 0.05) a = [px, py];
        if (t >= W.trinta - 0.05) a = [120 + 18 + UHX(37) * 804, 962];
        quer([a[0] + d.x, a[1]]);
      }
    }
  }

  // ---- 2 · Fígado e baço: laceração, hematoma subcapsular e blush
  {
    const ini = conteudo('cap-solidas');
    const d = deslocCena(t, ini, C['cap-solidas'][1]);
    aplica($('c-solidas'), d);
    if (d.vis) {
      let s = '', h = '', a = null;
      if (t < W.hemat - 0.15) {
        const v = vista(t, [[ini, 1, 0.5, 0.5], [W.lac - 0.2, 1, 0.5, 0.5], [W.lac + 0.4, 1.45, 0.32, 0.47]]);
        const P = poeVisor('v-so', VIS, 'figado', v, { varre: varreEm(t, ini) });
        s += contorno(P, FIG_LAC, clamp((t - W.lac) / 0.6), { cor: VERM, preenche: 0.12 });
        const [lx, ly] = P(0.39, 0.45);
        h += chip(t, W.lac + 0.2, duas('LACERAÇÃO', 'fenda hipodensa'), lx + 40, ly, { ancora: 'e', tam: 36, cls: 'alerta' });
        a = t >= W.lac ? P(0.27, 0.46) : [540, 640];
      } else if (t < W.blush - 0.15) {
        const v = vista(t, [[W.hemat - 0.15, 1.15, 0.6, 0.62], [W.hemat + 0.5, 2.3, 0.71, 0.77]]);
        const P = poeVisor('v-so', VIS, 'subcap', v, { varre: varreEm(t, W.hemat - 0.15) });
        s += contorno(P, SUBCAP_H, clamp((t - W.lente) / 0.6), { cor: VERM, preenche: 0.3, larg: 5 });
        const [hx, hy] = P(0.72, 0.86);
        h += chip(t, W.hemat + 0.3, duas('HEMATOMA SUBCAPSULAR', 'lente que comprime'), 540, Math.min(hy + 80, VIS.y + VIS.h - 60), { tam: 34, cls: 'alerta' });
        a = P(0.72, 0.84);
      } else {
        const pul = 0.5 + 0.5 * Math.sin((t - W.blush) * 9);
        const desenho = abdomeEsq({ liquido: 1, coagulo: 1, lac: 1, blush: 1, pulso: pul, aortaBrilho: 1 });
        const v = vista(t, [[W.blush - 0.15, 1.3, 0.62, 0.6], [W.blush + 0.4, 1.9, 0.8, 0.66]]);
        const P = poeVisor('v-so', VIS, 'esq', v, { desenho, pacs: 'esqArt', varre: varreEm(t, W.blush - 0.15), alarme: t >= W.blush ? 0.5 * Math.abs(Math.sin((t - W.blush) * 6)) : 0 });
        s += contorno(P, BLUSH_P, clamp((t - W.blush) / 0.35), { cor: VERM, preenche: 0.2 * pul, larg: 6 + 3 * pul });
        const [bx, by] = P(...EA.blush);
        s += anel(bx, by, 60, t, W.blush, VERM);
        h += selo(t, W.blush + 0.05, `BLUSH = SANGRAMENTO ATIVO`, 540, 330, { alerta: true, tam: 48, rot: -3 });
        h += chip(t, W.angio - 0.05, duas('estável', 'angioembolização'), 300, 830, { tam: 36 });
        h += chip(t, W.cirurgia - 0.05, duas('instável', 'cirurgia'), 780, 830, { tam: 36, cls: 'alerta' });
        h += escala(t, 250, 955, 720, 40, [['contraste', W.blush + 0.2]], { op: surge(t, W.blush + 0.1, 0.3), destaque: 'contraste', mini: true });
        if (t >= W.blush && t < W.blush + 0.25) tremor = Math.max(tremor, 12 * (1 - (t - W.blush) / 0.25));
        a = t >= W.angio - 0.05 ? (t >= W.cirurgia - 0.05 ? [780, 830] : [300, 830]) : [bx, by];
      }
      $('so-svg').innerHTML = s; $('so-cam').innerHTML = h;
      if (t >= ini + 0.3 && t < C['cap-solidas'][1] - 0.1 && a) quer([a[0] + d.x, a[1]]);
    }
  }

  // ---- 3 · Intestino: ar livre, e líquido livre sem lesão sólida
  {
    const ini = conteudo('cap-intestino');
    const d = deslocCena(t, ini, C['cap-intestino'][1]);
    aplica($('c-int'), d);
    if (d.vis) {
      let s = '', h = '', a = null;
      if (t < W.liquido - 0.15) {
        const v = vista(t, [[ini, 1, 0.5, 0.5], [W.pneumo - 0.2, 1, 0.5, 0.5], [W.pneumo + 0.4, 1.5, 0.36, 0.3]]);
        const P = poeVisor('v-in', VIS, 'ar', v, { varre: varreEm(t, ini) });
        s += contorno(P, AR_LIVRE, clamp((t - W.pneumo) / 0.5), { preenche: 0.25, larg: 5 });
        const [ax, ay] = P(0.33, 0.14);
        h += chip(t, W.pneumo + 0.15, duas('AR LIVRE', 'pneumoperitônio'), ax + 40, ay + 110, { ancora: 'e', tam: 36 });
        h += chip(t, W.parede, '+ parede espessada', 540, 820, { tam: 36 });
        h += chip(t, W.borra, '+ borramento da gordura', 540, 900, { tam: 36 });
        a = t >= W.borra ? [540, 900] : t >= W.parede ? [540, 820] : P(0.33, 0.13);
      } else {
        const desenho = abdomeEsq({ liquido: 1 });
        const P = poeVisor('v-in', VIS, 'esq', { z: 1, fx: 0.5, fy: 0.5 }, { desenho, varre: varreEm(t, W.liquido - 0.15) });
        s += contorno(P, LIQ_F, clamp((t - W.liquido) / 0.5), { cor: VERM, preenche: 0.3, larg: 5 });
        s += contorno(P, LIQ_B, clamp((t - W.liquido - 0.1) / 0.5), { cor: VERM, preenche: 0.3, larg: 5 });
        s += contorno(P, FIGADO_P, clamp((t - W.solida) / 0.5), { preenche: 0.08 });
        s += contorno(P, BACO_P, clamp((t - W.solida - 0.1) / 0.5), { preenche: 0.08 });
        const [fx, fy] = P(...EA.figado), [bx, by] = P(...EA.baco), [lx, ly] = P(...EA.liqF);
        h += chip(t, W.liquido + 0.1, 'líquido livre', lx + 20, ly + 210, { ancora: 'e', tam: 34, cls: 'alerta', ate: W.oca - 0.4 });
        h += chip(t, W.solida + 0.1, `${IC.check}fígado íntegro`, fx, fy, { tam: 32, ate: W.oca - 0.4 });
        h += chip(t, W.solida + 0.25, `${IC.check}baço íntegro`, bx - 90, by - 150, { tam: 32, ate: W.oca - 0.4 });
        h += selo(t, W.oca - 0.3, duas('VÍSCERA OCA', 'até prova em contrário'), 540, 640, { alerta: true, tam: 70, rot: -4 });
        a = t >= W.oca - 0.3 ? [540, 640] : t >= W.solida ? (t < W.solida + 0.5 ? [fx, fy] : [bx, by]) : [lx, ly];
      }
      $('in-svg').innerHTML = s; $('in-cam').innerHTML = h;
      if (t >= ini + 0.3 && t < C['cap-intestino'][1] - 0.1 && a) quer([a[0] + d.x, a[1]]);
    }
  }

  // ---- 4 · Rim e bexiga: lesão renal, fase excretora e cistotomografia
  {
    const ini = conteudo('cap-urinario');
    const d = deslocCena(t, ini, C['cap-urinario'][1]);
    aplica($('c-uri'), d);
    if (d.vis) {
      let s = '', h = '', a = null;
      if (t < W.excretora - 0.15) {
        const v = vista(t, [[ini, 1, 0.5, 0.5], [W.lacR - 0.2, 1, 0.5, 0.5], [W.lacR + 0.4, 1.5, 0.7, 0.5]]);
        const P = poeVisor('v-ur', VIS, 'rim', v, { varre: varreEm(t, ini) });
        s += contorno(P, RIM_H, clamp((t - W.lacR) / 0.5), { cor: VERM, preenche: 0.15 });
        const [kx, ky] = P(...RIM_K);
        s += anel(kx, ky, 46, t, W.lacR + 0.3);
        h += chip(t, W.lacR + 0.2, duas('LESÃO RENAL', 'hematoma perirrenal'), 330, 420, { tam: 34, cls: 'alerta' });
        a = t >= W.lacR ? P(0.72, 0.47) : [540, 640];
      } else if (t < W.suspeita - 0.15) {
        const vz = surge(t, W.vazaR - 0.05, 0.6);
        const P = poeVisor('v-ur', VIS, 'rimEsq', { z: 1, fx: 0.5, fy: 0.5 }, { desenho: rimEsq({ lac: 1, vaza: vz }), pacs: 'rimEsq', varre: varreEm(t, W.excretora - 0.15) });
        if (t >= W.vazaR) s += contorno(P, RIM_VAZA, clamp((t - W.vazaR) / 0.5), { cor: VERM, preenche: 0, larg: 5 });
        h += chip(t, W.excretora, 'fase EXCRETORA', 760, 330, { tam: 36 });
        h += chip(t, W.vazaR + 0.15, duas('EXTRAVASAMENTO', 'URINÁRIO'), 720, 930, { tam: 36, cls: 'alerta' });
        a = t >= W.vazaR ? P(230, 590) : P(420, 390);
      } else {
        const en = surge(t, W.cisto - 0.1, 0.7), vz = surge(t, W.sonda - 0.4, 0.6);
        const P = poeVisor('v-ur', VIS, 'bexEsq', { z: 1.25, fx: 0.5, fy: 0.55 }, { desenho: bexigaEsq({ enche: en, vaza: vz }), pacs: 'bexEsq', varre: varreEm(t, W.suspeita - 0.15) });
        if (t >= W.sonda - 0.3) VAZA_B.forEach((pts, k) => { s += contorno(P, pts, clamp((t - W.sonda + 0.3 - k * 0.1) / 0.5), { cor: VERM, preenche: 0, larg: 5 }); });
        h += chip(t, W.suspeita + 0.1, duas('bexiga rota?', 'cistotomografia'), 540, 330, { tam: 36, ate: W.sonda - 0.35 });
        const [sx, sy] = P(480, 640);
        h += chip(t, W.sonda - 0.6, duas('contraste', 'pela sonda'), sx + 60, Math.min(sy, VIS.y + VIS.h - 70), { ancora: 'e', tam: 32 });
        h += chip(t, W.sonda - 0.2, 'contraste fora da bexiga', 540, 330, { tam: 36, cls: 'alerta' });
        a = t >= W.sonda - 0.3 ? P(250, 480) : t >= W.cisto ? P(480, 390) : [540, 330];
      }
      $('ur-svg').innerHTML = s; $('ur-cam').innerHTML = h;
      if (t >= ini + 0.3 && t < C['cap-urinario'][1] - 0.1 && a) quer([a[0] + d.x, a[1]]);
    }
  }

  // ---- 5 · Osso e retroperitônio: fratura de pelve e hematoma retroperitoneal
  {
    const ini = conteudo('cap-osso');
    const d = deslocCena(t, ini, C['cap-osso'][1]);
    aplica($('c-osso'), d);
    if (d.vis) {
      const osso = t >= W.fratura - 0.1 && t < W.hematO - 0.1 ? 1 : 0;
      const hem = surge(t, W.hematO - 0.05, 0.5);
      const pul = t >= W.hematO ? 0.5 + 0.5 * Math.sin((t - W.hematO) * 7) : 0;
      const P = poeVisor('v-os', VIS, 'pelve', { z: 1, fx: 0.5, fy: 0.5 }, { desenho: pelveEsq({ fratura: surge(t, W.fratura, 0.3), hematoma: hem, osso }), pacs: osso ? 'pelveOsso' : 'pelveMole', varre: varreEm(t, ini) });
      let s = '';
      if (t >= W.fratura + 0.1) { s += contorno(P, FRAT1, clamp((t - W.fratura - 0.1) / 0.4), { cor: VERM, fechada: false, larg: 7 }); s += contorno(P, FRAT2, clamp((t - W.fratura - 0.3) / 0.4), { cor: VERM, fechada: false, larg: 7 }); }
      if (t >= W.hematO) s += contorno(P, HEMATOMA_P, clamp((t - W.hematO) / 0.6), { cor: VERM, preenche: 0.15 + 0.25 * pul, larg: 6 + 3 * pul });
      if (t >= W.sem - 0.05) s += contorno(P, PERITONIO_P, clamp((t - W.sem + 0.05) / 0.5), { preenche: 0.14 });
      $('os-svg').innerHTML = s;
      let h = '';
      h += chip(t, W.fratura - 0.1, 'janela óssea', 540, 330, { tam: 36, ate: W.hematO - 0.2 });
      const [f1x, f1y] = P(258, 316), [f2x, f2y] = P(556, 590);
      h += chip(t, W.fratura + 0.25, 'fratura de pelve', f1x + 60, f1y - 60, { ancora: 'e', tam: 34, cls: 'alerta', ate: W.hematO - 0.2 });
      h += chip(t, W.colunaO, '+ coluna', f2x + 70, f2y + 40, { ancora: 'e', tam: 34, cls: 'alerta', ate: W.hematO - 0.2 });
      const [hx, hy] = P(480, 470);
      h += chip(t, W.hematO + 0.2, duas('HEMATOMA', 'RETROPERITONEAL'), hx, hy, { tam: 34, cls: 'alerta' });
      h += selo(t, W.litros - 0.05, 'LITROS', 820, 860, { alerta: true, tam: 64, rot: 5 });
      const [px, py] = P(480, 255);
      h += chip(t, W.sem + 0.1, `${IC.check}peritônio limpo`, px, py, { tam: 34 });
      $('os-cam').innerHTML = h;
      if (t >= W.litros - 0.05 && t < W.litros + 0.3) tremor = Math.max(tremor, 14 * (1 - (t - W.litros + 0.05) / 0.35));
      if (t >= ini + 0.3 && t < C['cap-osso'][1] - 0.1) {
        let a = [540, 640];
        if (t >= W.fratura) a = t < W.colunaO ? [f1x, f1y] : [f2x, f2y];
        if (t >= W.hematO) a = [hx, hy + 60];
        if (t >= W.sem) a = [px, py];
        quer([a[0] + d.x, a[1]]);
      }
    }
  }

  // ---- Resumo: os cinco passos, e a tela dividida volta
  {
    const el = $('c-res');
    const tSplit = W.estavelR - 0.25;
    const d = deslocCena(t, C.resumo[0], tSplit);
    aplica(el, d);
    if (d.vis) {
      let h = '';
      CAPS.forEach((cap, i) => {
        const row = $('rs-' + i);
        const y = 400 + i * 140;
        const ent = pop(t, T_RS[i] - 0.06, 0.4);
        const ativo = t >= T_RS[i] - 0.03 && t < (T_RS[i + 1] || T_RS[i] + 0.6) - 0.03;
        const pulo = ativo ? Math.sin(Math.PI * clamp((t - T_RS[i] + 0.03) / 0.3)) : 0;
        row.style.transform = `translate(${90 + (1 - clamp(ent)) * -200}px, ${y - 24 * pulo}px) translateY(-50%) scale(${0.9 + 0.1 * clamp(ent)})`;
        row.style.opacity = clamp(ent * 2);
        row.querySelector('.letra').style.transform = `scale(${1 + 0.18 * pulo})`;
        const [n, fx, fy, z] = MINIS[i];
        const R = { x: 830, y: y - 62, w: 150, h: 124 };
        const pm = pop(t, T_RS[i], 0.4);
        const mi = $('rm-' + i);
        mi.style.transform = `scale(${pm})`;
        poeVisor('rm-' + i, R, n, { z, fx, fy }, { cobre: true, semPacs: true, semCred: true, desenho: n === 'pelve' ? pelveEsq({ fratura: 1, hematoma: 1 }) : '', op: clamp(pm * 2) });
        mi.style.borderRadius = '26px';
        for (const o of mi.querySelectorAll('.ori')) o.style.display = 'none';
        if (t >= T_RS[i] + 0.15) h += `<div class="ok-mini" style="left:${R.x + R.w - 40}px;top:${R.y - 18}px;transform:scale(${pop(t, T_RS[i] + 0.15, 0.3)})">${IC.check}</div>`;
      });
      $('rs-cam').innerHTML = h;
      if (t >= C.resumo[0] + 0.2 && t < tSplit - 0.1) {
        const k = Math.max(0, T_RS.filter((x) => x <= t + 0.03).length - 1);
        quer([150 + d.x, 400 + k * 140]);
      }
    }
    const e2 = $('c-split2');
    const vis2 = t >= tSplit - 0.05 && t < C.fim[0] + 0.25;
    e2.style.visibility = vis2 ? 'visible' : 'hidden';
    if (vis2) {
      const some = 1 - surge(t, C.fim[0] - 0.1, 0.3);
      e2.style.opacity = some;
      const P = split('s2', t, tSplit, W.tcR, 1);
      if (t >= W.tcR - 0.03 && t < W.tcR + 0.3) tremor = Math.max(tremor, 12 * (1 - (t - W.tcR) / 0.3));
      if (t >= W.tcR - 0.03 && t < W.tcR + 0.25) { flash = Math.max(flash, 0.35 * (1 - (t - W.tcR + 0.03) / 0.28)); corFlash = '255,77,87'; }
      if (t > tSplit + 0.4 && t < W.tcR - 0.1) quer([760, MON.y + 230]);
      else if (t >= W.tcR + 0.3 && t < C.fim[0] - 0.15) quer(P(0.82, 0.72));
    }
  }

  // ---- Fim
  {
    const t0 = C.fim[0];
    $('c-fim').style.visibility = t >= t0 ? 'visible' : 'hidden';
    const bs = $('b-salva'), bg = $('b-segue');
    bs.style.left = '330px'; bs.style.top = '520px'; bs.style.transform = `translate(-50%,-50%) scale(${pop(t, PAL('fim', 'salva') - 0.05, 0.4)}) rotate(${-5 + 3 * Math.sin(t * 3)}deg)`;
    bg.style.left = '650px'; bg.style.top = '660px'; bg.style.transform = `translate(-50%,-50%) scale(${pop(t, PAL('fim', 'segue') - 0.05, 0.4)}) rotate(${4 + 3 * Math.sin(t * 3 + 1)}deg)`;
    $('marca').style.opacity = surge(t, t0 + 0.6, 0.4);
  }

  // ---- Cartão do capítulo, que voa para a barra
  {
    const p = $('passo');
    let mostra = false, veu = 0;
    CAPS.forEach(([c, num, nome, sub], i) => {
      const t0 = C[c][0];
      if (t < t0 - 0.02 || t > t0 + 1.12) return;
      mostra = true;
      p.querySelector('i').textContent = num; p.querySelector('b').textContent = nome; p.querySelector('small').textContent = sub;
      p.className = i === ALERTA_I ? 'alerta' : '';
      const ent = pop(t, t0, 0.4), voa = vaivem((t - (t0 + 0.72)) / 0.38);
      const largHud = (960 - 4 * 12) / 5, hx = 60 + i * (largHud + 12) + largHud / 2, hy = 190;
      const x = lerp(540, hx, voa), y = lerp(700, hy, voa), s = lerp(1, 0.16, voa) * ent;
      p.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s}) rotate(${(1 - clamp(ent)) * 10}deg)`;
      p.style.opacity = 1 - clamp((voa - 0.75) / 0.25);
      p.style.filter = `blur(${Math.sin(Math.PI * voa) * 6}px)`;
      veu = clamp(ent) * (1 - voa);
    });
    p.style.visibility = mostra ? 'visible' : 'hidden';
    $('scrim').style.opacity = veu;
  }

  // ---- Barra
  {
    const hud = $('hud');
    const e = surge(t, T_VOA + 0.25, 0.3) * (1 - surge(t, C.resumo[0] - 0.05, 0.3));
    hud.style.transform = `translateY(${(1 - e) * -30}px)`; hud.style.opacity = e;
    hud.style.visibility = e > 0.01 ? 'visible' : 'hidden';
    [...hud.children].forEach((div, i) => {
      const [c, , , , fim] = CAPS[i];
      const a = C[c][0];
      const chega = a + 1.08;
      const prog = t < chega ? 0 : clamp((t - chega) / (fim - chega));
      div.querySelector('i').style.width = (prog * 100) + '%';
      div.className = (i === ALERTA_I ? 'al ' : '') + (t >= fim ? 'feito' : t >= a ? 'ativo' : '');
    });
  }

  // ---- Legenda
  {
    let atual = null;
    for (let i = 0; i < blocos.length; i++) {
      const b = blocos[i], prox = blocos[i + 1];
      if (!b.ws.length) continue;
      const ini = b.ws[0].ini - 0.04;
      const fim = prox && prox.ws.length && prox.ws[0].ini - 0.04 < b.fala.fim + 0.35 ? prox.ws[0].ini - 0.04 : b.fala.fim + 0.35;
      if (t >= ini && t < fim) { atual = b; break; }
    }
    const el = $('legenda');
    if (!atual) el.innerHTML = '';
    else {
      el.style.top = (legendaY(atual.fala.cena, t) - 115) + 'px';
      el.innerHTML = atual.ws.map((w) => {
        const p = t < w.ini - 0.03 ? 0 : back((t - w.ini + 0.03) / 0.18, 2.6);
        const agora = t >= w.ini - 0.03 && t < w.fim + 0.05;
        const dq = destaqueDe(w.texto);
        return `<span class="${agora || atual.lima ? 'agora' : ''} ${dq ? 'dq-' + dq : ''}" style="opacity:${t < w.ini - 0.03 ? 0 : 1};transform:scale(${0.6 + 0.4 * p}) ${agora ? 'rotate(-2deg)' : ''}">${w.texto}</span>`;
      }).join('');
    }
  }

  // ---- Medbot
  const tr = trajeto(t);
  const [lw, lh, arco, cara] = caraEm(t);
  const q = Math.min(T.boca.length - 1, Math.round(t * FPS));
  const boca = T.boca[q] || 0;
  let x = tr.x, y = tr.y + 9 * Math.sin(2 * Math.PI * t / 1.5);
  let estica = 1 + 0.05 * (boca - 0.3);
  if (tr.movendo) estica *= tr.u < 0.12 ? lerp(0.86, 1.12, tr.u / 0.12) : 1 + 0.1 * Math.sin(Math.PI * tr.u);
  if (tr.pousou < 0.45) estica *= 1 - 0.17 * Math.exp(-tr.pousou * 8) * Math.cos(tr.pousou * 24);
  let roll = tr.movendo ? -0.32 * tr.dir * Math.sin(Math.PI * tr.u) : 0;
  let yaw = tr.movendo ? 0.55 * tr.dir * Math.sin(Math.PI * tr.u) : 0;
  const fa = T.falas.filter((f) => f.ini - 0.08 <= t).pop();
  if (fa && CARA[fa.cena] === 'feliz') { const dt = t - fa.ini; roll += 0.13 * Math.sin(2 * Math.PI * dt / 0.5) * Math.exp(-dt * 0.8); }
  if (t >= W.nao && t < W.nao + 0.5) { const u = (t - W.nao) / 0.5; y -= 50 * Math.sin(Math.PI * u); }
  let olhar = [Math.sin(t * 0.9) * 4, Math.sin(t * 0.7) * 3];
  if (alvo) {
    const dx = alvo[0] - x, dy = y - alvo[1];
    olhar = [clamp(dx / 9, -30, 30), clamp(dy / 16, -12, 24)];
    yaw += clamp(dx / 2600, -0.3, 0.3);
  }
  const tA = Math.max(0, t - 0.08), tB = Math.min(T.duracao, t + 0.08);
  const vxy = [(trajeto(tB).x - trajeto(tA).x) / 0.16, (trajeto(tB).y - trajeto(tA).y) / 0.16];
  const pend = [clamp(vxy[1] * 0.0005, -0.7, 0.7) + 0.06 * Math.sin(2 * Math.PI * t / 1.5), clamp(-vxy[0] * 0.0006, -0.8, 0.8) + 0.05 * Math.sin(2 * Math.PI * t / 1.7) - roll * 1.2];
  if (bot) {
    bot.pose({ x, y, tamanho: tr.tam, yaw, roll, estica, olhar, olho: [lw, lh, arco], pisca: pisca(t, cara), boca, pendulo: pend });
    palco.render();
  }

  // ---- Laser
  {
    const l = $('laser');
    if (!laser || !alvo || !bot || tr.movendo || window.SEM_LASER) l.innerHTML = '';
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

  // ---- Tremor e flash
  $('mundo').style.transform = tremor > 0.3 ? `translate(${Math.sin(t * 91) * tremor}px, ${Math.cos(t * 77) * tremor * 0.7}px) rotate(${Math.sin(t * 53) * tremor * 0.04}deg)` : 'none';
  for (const c of ['mnemo', 'regra', 'cap-sangue', 'cap-solidas', 'cap-intestino', 'cap-urinario', 'cap-osso', 'resumo', 'fim']) { const dd = t - C[c][0]; if (dd >= -0.02 && dd < 0.14) flash = Math.max(flash, 0.2 * (1 - dd / 0.14)); }
  $('flash').style.background = `rgba(${corFlash},${flash})`;
  return Promise.resolve();
}

// destaque na legenda: termos-chave em pílula lima, os de alerta em vermelho
const DQ_LIMA = ['morison', 'goteiras', 'pelve', 'hounsfield', 'laceracao', 'lente', 'pneumoperitonio', 'excretora', 'cistotomografia', 'figado', 'baco'];
const DQ_ALERTA = ['blush', 'ativo', 'oca', 'litros', 'nao', 'sangramento'];
function destaqueDe(txt) { const n = norm(txt); if (DQ_ALERTA.includes(n)) return 'alerta'; if (DQ_LIMA.includes(n)) return 'lima'; return null; }

window.seek = seek;
window.SEM_LASER = new URLSearchParams(location.search).has('sem-laser');
window.ready = (async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map((im) => (im.complete ? null : new Promise((r) => { im.onload = im.onerror = r; }))));
  bot = await carregarMedbot(palco, '../../_personagem/web/medbot.glb');
  seek(0);
})();
