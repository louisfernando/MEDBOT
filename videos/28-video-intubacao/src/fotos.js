// As imagens reais do vídeo (Wikimedia Commons, baixadas pelo dono; créditos em assets/fotos/creditos.json).
// recorte: a fração da imagem que aparece (x0, y0, x1, y1), na proporção do quadro; ponta: a ponta do tubo na imagem (0 a 1).
// Sem a foto aberta de um item, a cena usa a versão em ESQUEMA.
window.FOTOS = {
  // tubo bem posicionado; o recorte tira o texto do canto e a marca de lado
  rx: { src: '../assets/fotos/rx.png', cred: 'James Heilman, MD · CC BY-SA 4.0', recorte: [0.18, 0, 0.86, 0.687], ponta: [0.468, 0.33] },
  // a glote vista de cima (endoscopia), em V com o ápice anterior em cima, como na laringoscopia direta
  glote: { src: '../assets/fotos/glote.jpg', cred: 'Samir (en.wikipedia) · CC BY-SA 3.0', recorte: [0.25, 0, 0.83, 0.75] },
  // tubo no brônquio principal direito; o recorte tira o texto "Thorax auf Station" e a marca R
  seletiva: { src: '../assets/fotos/seletiva.jpg', cred: 'Hellerhoff · CC BY-SA 4.0', recorte: [0.2, 0.1, 0.75, 0.7], ponta: [0.452, 0.575] },
};
