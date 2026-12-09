# TC de abdome no trauma em 5 passos (vídeo com o Medbot)

Vídeo vertical de 80 s (1080 × 1920, 30 fps) para o TikTok e o Reels: a leitura sistemática da TC de abdome no trauma em 5 passos (sangue livre, fígado e baço, intestino, rim e bexiga, osso e retroperitônio), com a regra de ouro "siga o sangue". Feito em 09/12/2026 a pedido do dono, com roteiro fechado e revisão médica aprovada por ele, no **molde clássico do kit** e como **parte 2 da série da TC** (continuação de `13-video-tc-cranio/`): o mesmo visor tipo PACS, contornos desenhados por código, escala de densidade, lista que vira a barra de cima, resumo e fim. Linguagem técnica, expositivo, sem quiz. Em verde-lima, com o 5º passo (OSSO E RETRO) em vermelho; o fim diz "Segue @omedbot", sem a logo da Medfye (o post sai em collab; a Medfye é marcada só na publicação).

- `out/tc-abdome-trauma.mp4`: o vídeo pronto.
- `out/tc-abdome-trauma-instagram.mp4`: a mesma coisa em 720p (`python -I ferramentas/instagram.py videos/32-video-tc-abdome-trauma/out/tc-abdome-trauma.mp4`, na raiz do kit).
- `out/capa.png` e `out/capa.jpg`: a capa no estilo da capa da TC de crânio ("TC de abdome no trauma", "em 5 passos · parte 2 da série", a TC do baço roto com a laceração contornada em vermelho e o Medbot), de `src/capa.html` por `node tools/capa.cjs`.
- `out/folha-stills.jpg`: a folha de stills para conferência.
- `LEGENDA.txt`: o texto do post.

## Estrutura

O visor tipo PACS do vídeo 13, com os cantos adaptados ao abdome: plano (axial ou coronal), janela de partes moles (W 400 / L 40) ou óssea (W 2000 / L 500), a fase do contraste (PORTAL, ARTERIAL, EXCRETORA, SEM CONTRASTE ou CISTO-TC) e a orientação D/E. As TCs reais vêm com crédito no canto; o que não teve imagem aberta em tamanho bom é um corte desenhado por código (`abdomeEsq`, `rimEsq`, `bexigaEsq` e `pelveEsq` em `src/cena.js`), com a etiqueta ESQUEMA.

- **Gancho**: tela dividida. Em cima, um monitor com sinais vitais normais (FC, PA, SpO₂ e o traçado em verde-lima) e o selo ESTÁVEL; embaixo, a TC real do baço roto, apagada. No "A TC, não", a TC acende, a laceração é contornada em vermelho, com flash vermelho, tremor, `alarme` e `tum`, zoom no baço e a pílula "sangue no baço". Título TC DE ABDOME NO TRAUMA e a pílula PARTE 2.
- **Lista** (gancho-2): os 5 passos se montam no ritmo da fala (o 5º em vermelho) e voam para a barra de cima.
- **Regra de ouro**: selo "Regra de ouro" e "Siga o sangue"; a escala de densidade (ÁGUA 0, SANGUE LIVRE 30 a 45, COÁGULO 45 a 70, CONTRASTE · OSSO > 100 UH) entra embaixo do visor. Esquema do abdome com líquido livre e o coágulo sentinela junto ao baço, contornado (pílula "coágulo sentinela"). No "branco como a aorta", o visor passa à fase arterial e dois anéis lado a lado marcam a aorta e o foco de contraste vazando, com a pílula MESMA DENSIDADE = SANGRAMENTO ATIVO.
- **1 · Sangue livre**: TC coronal real com muito líquido livre; anéis em sequência no MORISON (hepatorrenal), nas duas GOTEIRAS e na PELVE (o ponto mais baixo); no "acima de trinta", a escala pequena com ÁGUA e SANGUE LIVRE e a pílula > 30 UH.
- **2 · Fígado e baço**: TC real da laceração hepática grau 4 (área de fendas contornada, LACERAÇÃO); TC real do baço com o hematoma subcapsular em crescente contornado (HEMATOMA SUBCAPSULAR); no "blush", esquema na fase arterial com o foco de contraste pulsando em vermelho, o selo BLUSH = SANGRAMENTO ATIVO, `tum` e tremor, e as pílulas "estável · angioembolização" e "instável · cirurgia".
- **3 · Intestino**: o Medbot desconfiado. TC real com ar livre anterior contornado (AR LIVRE) e as pílulas "parede espessada" e "borramento da gordura"; no "líquido livre sem lesão de víscera sólida", esquema com o líquido livre em vermelho, o fígado e o baço contornados em verde-lima (íntegros) e o selo VÍSCERA OCA ATÉ PROVA EM CONTRÁRIO.
- **4 · Rim e bexiga**: TC real com hematoma perirrenal à esquerda (LESÃO RENAL); esquema coronal do rim na fase EXCRETORA, com o sistema coletor branco e o contraste vazando (EXTRAVASAMENTO URINÁRIO); esquema da cistotomografia, com a sonda, a bexiga se enchendo de contraste e o contraste fora da bexiga.
- **5 · Osso e retroperitônio**: o Medbot preocupado. Esquema da pelve axial em janela óssea com os traços de fratura em vermelho (ilíaco e sacro); depois, de volta à janela de partes moles, o hematoma retroperitoneal pulsando em vermelho, o selo LITROS (`tum` e tremor) e, no "sem sangue nenhum no peritônio", a cavidade peritoneal contornada em verde-lima, "peritônio limpo".
- **Resumo e fim**: o Medbot feliz no centro; os 5 passos acendem um a um, cada um com a miniatura do seu capítulo. No "Estável na maca não quer dizer estável na TC", volta a tela dividida do gancho (monitor ESTÁVEL e a TC do baço acendendo com alarme), fechando o círculo. "Salva" e "Segue @omedbot".

## Imagens

TCs reais do Wikimedia Commons, baixadas pelo dono pelo navegador (o Commons respondeu 429 ao script; o PMC e o NCBI estão bloqueados nesta máquina). Créditos em `assets/fotos/creditos.json`; recortes em `tools/fotos.py` (nada alterado, só recortado).

| Uso | Imagem | Autor e licença |
|---|---|---|
| gancho, resumo e capa | `File:CT Spleen Rupture.jpg` (ruptura esplênica traumática, fase portal) | Hellerhoff, CC BY-SA 4.0 |
| sangue livre | `File:Milzruptur - Computertomographie coronar - Doppelbolus-Kontrastphase 002.jpg` (ruptura esplênica aguda, muito líquido livre) | Hellerhoff, CC BY-SA 3.0 |
| hematoma subcapsular | `File:Traumatische Milzruptur mit subkapsulaerem Haematom 81M - CT KM pv - 001.jpg` (só o painel axial) | Hellerhoff, CC BY-SA 4.0 |
| laceração hepática | `File:Grade4LiverLac.png` (laceração hepática grau 4) | James Heilman, MD, CC BY-SA 4.0 |
| lesão renal | `File:Kidneyhematoma.png` (hematoma renal; as setas são do autor) | James Heilman, MD, CC BY-SA 3.0 |
| ar livre | `File:FreeairCT.png` (ar livre intra-abdominal; a descrição não diz a causa) | James Heilman, MD, CC BY-SA 3.0 |

**Em esquema (ESQUEMA):** o coágulo sentinela e o contraste vazando com densidade de aorta (regra), o blush, o líquido livre sem lesão sólida, o extravasamento urinário na fase excretora, a cistotomografia com bexiga rota e a fratura de pelve com hematoma retroperitoneal. As figuras de artigos em acesso aberto (PMC6267662, PMC8870907, PMC12516538, PMC12513975, todas CC BY) chegaram só como miniaturas de 256 px, pequenas demais para o visor; o dono autorizou fazer em esquema. Na lesão renal, a TC aberta disponível mostra hematoma perirrenal, não uma laceração rotulada: a pílula diz LESÃO RENAL · hematoma perirrenal.

## Como foi feito

Voz do Eleven v3 (Diego), conferida com o Scribe sem troca de termos ("TC", "Morison", "parietocólicas", "Hounsfield", "blush" e "cistotomografia" vieram certos; nada foi mudado na fala); `voz_rapida` a 1,2x com pausas de 0,07 s (104 s viram 77 s; 80 s de vídeo). Trilha do Eleven Music (`roteiro/trilha.txt`, na linha da trilha `tc` do vídeo 13): pulso de monitor e impacto seco no "A TC, não", groove médio nos capítulos, acento no blush, trecho mais escuro no 5º passo e volta resolvida no resumo; a primeira tentativa recebeu "sistema ocupado" (429) e a segunda passou. Render no Chromium com WebGL por software.

## Conteúdo

**Densidade e regra de ouro.** Na TC, o líquido simples mede 0 a 15 UH; o sangue livre não coagulado, cerca de 30 a 45 UH; o coágulo agudo, 45 a 70 UH; o contraste extravasado, cerca de 85 a 300 UH (semelhante à aorta na mesma fase). Como o sangue coagula primeiro junto à fonte, o coágulo mais denso localiza o órgão lesado (sinal do coágulo sentinela). O extravasamento ativo de contraste aparece como foco hiperdenso, com densidade semelhante à da aorta, que cresce ou muda de forma na fase tardia. Ressalvas: sangue diluído (lavagem, ascite), já antigo ou de paciente muito anêmico pode medir menos que 30 UH.

**Sangue livre.** O hemoperitônio se acumula nos pontos mais baixos com o paciente em decúbito: o espaço hepatorrenal (de Morison), as goteiras parietocólicas e a pelve (fundo de saco retovesical ou retouterino).

**Vísceras sólidas.** A laceração é uma área hipodensa linear ou ramificada no parênquima; o hematoma subcapsular é uma coleção em crescente (em lente quando volumosa) sob a cápsula, que achata o parênquima. O blush (extravasamento ativo) indica sangramento em atividade: no paciente estável, a angioembolização é a primeira opção (WSES); no instável, cirurgia. Ressalvas: o blush não prevê sozinho a falha do tratamento conservador; na criança, não é indicação absoluta de intervenção; e o pseudoaneurisma contido (que não muda de forma na fase tardia) se distingue do blush ativo.

**Víscera oca e mesentério.** Sinais de lesão: pneumoperitônio ou ar extraluminal, espessamento ou descontinuidade da parede, borramento ou hematoma da gordura mesentérica. Líquido livre sem lesão de víscera sólida é a regra clássica para suspeitar de víscera oca. Ressalvas: no paciente estável e sem peritonite, o líquido isolado pode ser observado com exame seriado; pequena quantidade de líquido pélvico de densidade de água pode ser fisiológica (também no homem; na mulher, ovulação ou menstruação).

**Rim e bexiga.** A fase excretora (tardia, minutos após o contraste) mostra o extravasamento de urina contrastada do sistema coletor. Na suspeita de ruptura de bexiga (hematúria macroscópica com fratura de pelve ou mecanismo compatível), a cistotomografia com contraste diluído instilado pela sonda (cerca de 300 mL ou mais) é o exame indicado; a fase excretora sozinha não exclui ruptura.

**Osso e retroperitônio.** A fratura instável de pelve pode causar hemorragia retroperitoneal volumosa (litros), sobretudo venosa (plexo pré-sacral, cerca de 80 a 90%), com pouco ou nenhum sangue no peritônio; o FAST não detecta o retroperitônio.

### Revisão médica (aprovada pelo dono antes da voz)

- **Coágulo sentinela e contraste com densidade de aorta**: confere.
- **Hemoperitônio acima de 30 UH e locais de acúmulo**: confere; faixas e ressalvas registradas acima.
- **Laceração e hematoma subcapsular**: confere; o termo mais comum é "crescente" (lente quando volumoso). O texto falado ("lente") foi mantido.
- **Blush e conduta**: confere com a WSES; ressalvas (blush não prevê falha, criança, pseudoaneurisma) registradas.
- **Víscera oca**: confere como regra de ensino; ressalvas (observação no estável, líquido pélvico fisiológico) registradas.
- **Fase excretora e cistotomografia pela sonda**: confere.
- **Pelve instável sangrando sem hemoperitônio**: confere.
