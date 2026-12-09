"""Prepara as TCs reais (Wikimedia Commons, licença aberta) do vídeo TC de abdome no trauma.

Uso (na pasta do vídeo): python -I tools/fotos.py [grade]   -> assets/fotos/prep/ e assets/fotos/prep/tamanhos.json
Só recortes: o exame do hematoma subcapsular vem com dois painéis (axial e coronal) e vira dois recortes. Nada é alterado.
Créditos em assets/fotos/creditos.json.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

PASTA = Path(__file__).resolve().parents[1] / "assets" / "fotos"
SAIDA = PASTA / "prep"
SAIDA.mkdir(exist_ok=True)
tamanhos = {}

FOTOS = {
    "baco": ("baco.jpg", (0.0, 0.0, 1.0, 1.0)),
    "bacocor": ("bacocor.jpg", (0.0, 0.0, 1.0, 1.0)),
    "subcap": ("subcap.jpg", (0.0, 0.0, 0.505, 1.0)),
    "subcapcor": ("subcap.jpg", (0.512, 0.0, 1.0, 1.0)),
    "figado": ("figado.jpg", (0.0, 0.0, 1.0, 1.0)),
    "rim": ("rim.jpg", (0.01, 0.0, 1.0, 1.0)),
    "ar": ("ar.jpg", (0.0, 0.0, 1.0, 0.985)),
}

for nome, (arq, caixa) in FOTOS.items():
    im = Image.open(PASTA / arq).convert("RGB")
    w, h = im.size
    im = im.crop((round(caixa[0] * w), round(caixa[1] * h), round(caixa[2] * w), round(caixa[3] * h)))
    if im.height > 1100:
        im = im.resize((round(im.width * 1100 / im.height), 1100), Image.LANCZOS)
    im.save(SAIDA / f"{nome}.jpg", quality=92)
    tamanhos[nome] = [im.width, im.height]
    if "grade" in sys.argv:
        g = im.copy()
        d = ImageDraw.Draw(g)
        for k in range(1, 10):
            x, y = g.width * k / 10, g.height * k / 10
            d.line((x, 0, x, g.height), fill=(0, 200, 255), width=2)
            d.line((0, y, g.width, y), fill=(0, 200, 255), width=2)
            d.text((x + 4, 4), f"{k / 10:.1f}", fill=(255, 255, 0))
            d.text((4, y + 4), f"{k / 10:.1f}", fill=(255, 255, 0))
        g.save(SAIDA / f"_grade-{nome}.jpg", quality=80)

(SAIDA / "tamanhos.json").write_text(json.dumps(tamanhos, indent=1), encoding="utf-8")
print(json.dumps(tamanhos))
