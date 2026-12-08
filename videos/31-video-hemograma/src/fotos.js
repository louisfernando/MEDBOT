// As lâminas reais do vídeo (Wikimedia Commons, baixadas pelo dono; créditos em assets/fotos/creditos.json).
// tam: largura e altura; fx, fy: o ponto da imagem no centro do visor; diam: a fração da largura da imagem que cabe no diâmetro do visor;
// marcas: [fx, fy, raio em pixels da imagem] de cada célula marcada.
const BLASTO = { src: '../assets/fotos/blasto.jpg', tam: [1466, 1099], cred: 'P. H. O. Mourão · CC BY-SA 3.0', fx: 0.485, fy: 0.47, marcas: [[0.485, 0.47, 95]] };
window.FOTOS = {
  // mieloblasto com bastonete de Auer (leucemia mieloide aguda)
  blastosG: { ...BLASTO, diam: 0.45 },
  blasto: { ...BLASTO, diam: 0.32 },
  // ferropenia avançada: hemácias microcíticas e hipocrômicas (o linfócito ao lado dá a escala)
  micro: { src: '../assets/fotos/micro.jpg', tam: [1711, 1139], cred: 'Ed Uthman · CC BY 2.0', fx: 0.52, fy: 0.42, diam: 0.32, marcas: [[0.42, 0.437, 42], [0.478, 0.365, 40], [0.618, 0.447, 38]] },
  // anemia megaloblástica: neutrófilo hipersegmentado
  macro: { src: '../assets/fotos/hiperseg.jpg', tam: [474, 474], cred: 'Ed Uthman · CC BY 2.0', fx: 0.44, fy: 0.42, diam: 0.85, marcas: [[0.43, 0.4, 92]] },
  bastao: { src: '../assets/fotos/bastao.jpg', tam: [687, 687], cred: 'Hanna Sörensson · CC BY-SA 2.0', fx: 0.4, fy: 0.5, diam: 0.7, marcas: [[0.385, 0.5, 92]] },
  linfo: { src: '../assets/fotos/linfo.jpg', tam: [500, 375], cred: 'Echinaceapallida · CC BY-SA 4.0', fx: 0.36, fy: 0.41, diam: 0.34, marcas: [[0.35, 0.4, 26]] },
  eos: { src: '../assets/fotos/eos.jpg', tam: [500, 375], cred: 'Echinaceapallida · CC BY-SA 4.0', fx: 0.47, fy: 0.43, diam: 0.36, marcas: [[0.47, 0.42, 30]] },
  // grumos plaquetários (pseudoplaquetopenia)
  grumo: { src: '../assets/fotos/grumo.jpg', tam: [1920, 1536], cred: 'Erhabor Osaro · CC BY-SA 4.0', fx: 0.645, fy: 0.565, diam: 0.3, marcas: [[0.645, 0.565, 70]] },
};
