// Os eletros reais do vídeo (Wikimedia Commons, baixados pelo dono; créditos em assets/fotos/creditos.json).
// tam: largura e altura do arquivo; recorte: a fração da imagem usada (x0, y0, x1, y1); cabe: mostra o recorte inteiro (sem cortar);
// vista: [segundos depois do início, zoom, fx, fy]; desde: a palavra a partir da qual a foto entra (antes, o esquema).
window.FOTOS = {
  // potássio 8,2: T apiculadas enormes de V2 a V6 (cabeçalho já tarjado no original)
  gancho: { src: '../assets/fotos/k82.jpg', tam: [960, 740], cred: 'Agbayani e Gonzales · CC BY 4.0', vista: [[0, 1.0, 0.5, 0.5], [1.6, 1.7, 0.74, 0.42]] },
  'cap-t': { src: '../assets/fotos/k82.jpg', tam: [960, 740], cred: 'Agbayani e Gonzales · CC BY 4.0', deriv: 'V3 · V4', vista: [[0, 1.7, 0.74, 0.42], [0.7, 3.0, 0.62, 0.44]] },
  // a P ausente em DII (o recorte tira o texto em inglês do autor; as setas do autor ficam)
  'cap-p': { src: '../assets/fotos/pausente.png', tam: [332, 170], cred: 'Ecgtocardiology · CC BY-SA 3.0', deriv: 'DII', recorte: [0, 0, 1, 0.72], cabe: true, vista: [[0, 1, 0.5, 0.36]], desde: 'parando' },
  // paciente em hemodiálise: QRS largo e bizarro, emendado na T (V3)
  'cap-qrs': { src: '../assets/fotos/qrs118.jpg', tam: [960, 461], cred: 'M. Rosengarten (CardioNetworks) · CC BY-SA 3.0', deriv: 'V3', vista: [[0, 1.15, 0.6, 0.55], [0.7, 1.9, 0.6, 0.64]] },
};
