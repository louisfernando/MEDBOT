// As imagens reais do vídeo (Wikimedia Commons, baixadas pelo dono; créditos em assets/fotos/creditos.json).
// recorte: a fração da imagem que aparece (x0, y0, x1, y1), na proporção do quadro; enxerto: o centro do enxerto (0 a 1).
window.FOTOS = {
  // a caixa de perfusão e transporte de rim (LifePort), num museu
  caixa: { src: '../assets/fotos/caixa.jpg', cred: 'istolethetv · CC BY 2.0', recorte: [0, 0, 1, 1] },
  // só o corte coronal da TC: o enxerto antigo, calcificado, na fossa ilíaca direita (à esquerda da imagem)
  enxerto: { src: '../assets/fotos/enxerto.jpg', cred: 'Hellerhoff · CC BY-SA 4.0', recorte: [0.36, 0, 0.73, 1], centro: [0.445, 0.70] },
  // tubos de coleta (EDTA e gel), sem dado de paciente legível
  tubos: { src: '../assets/fotos/tubos.jpg', cred: 'Fumikas Sagisavas · CC0', recorte: [0, 0, 1, 1] },
};
