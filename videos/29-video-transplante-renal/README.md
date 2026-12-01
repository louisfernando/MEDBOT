# Transplante renal em raciocínio em cadeia (vídeo com o Medbot)

Vídeo vertical de 1 min 50 s (109,5 s, 1080 × 1920, 30 fps) para o TikTok e o Reels: por que cada etapa do transplante renal existe (isquemia fria, fossa ilíaca, prova cruzada, HLA, imunossupressão e nível sérico), contada como uma cadeia de falhas e soluções. Feito em 01/12/2026 a pedido do dono, com roteiro fechado por ele. É o **segundo vídeo do formato raciocínio em cadeia**, depois do `28-video-intubacao/`, com uma novidade: **um fechamento de sucesso espelhado** (as pinças soltas duas vezes, a falha da rejeição hiperaguda e a vitória no fim). Linguagem técnica, expositivo, sem quiz. Em verde-lima; o fim diz "Segue @omedbot", sem a logo da Medfye.

Exceções às regras aprovadas pelo dono (as mesmas da intubação): sem macete nem regra de ouro (a barra de cima guarda as 6 etapas), gancho com a consequência absurda ("ele não vai ter mais uma rotina, vai ter uma máquina"), cerca de 1 min 55 s e o esquema como visual principal (marcado ESQUEMA).

- `out/transplante-renal.mp4`: o vídeo pronto.
- `out/transplante-renal-instagram.mp4`: a mesma coisa em 720p (`python -I ferramentas/instagram.py videos/29-video-transplante-renal/out/transplante-renal.mp4`, na raiz do kit).
- `out/capa.png` e `out/capa.jpg`: a capa ("Por que não dá pra só trocar o rim?", o esquema do rim novo na fossa ilíaca e as seis etapas), de `src/capa.html` por `node tools/capa.cjs`; o esquema vem do próprio vídeo por `node tools/esquema-capa.cjs 80.8`.
- `LEGENDA.txt`: o texto do post.

## Estrutura (um cenário só, que ganha peças)

O cenário é o receptor em corte frontal esquemático do abdome e da pelve: rins nativos pequenos e cinza (doença renal terminal), aorta e veia cava, vasos ilíacos, coluna e pelve, fossa ilíaca e bexiga. O rim novo, as anastomoses, o ureter e as pinças se somam a ele. A câmera é um zoom do esquema (`PLANOS` e `CAM` em `src/cena.js`): plano aberto, fossa ilíaca, as pinças. O microscópico entra em inserções circulares (endotélio, prova cruzada, HLA, linfócitos T). A máquina de hemodiálise e a etiqueta da creatinina entram e saem.

- **Gancho**: a máquina de hemodiálise grande, sangue correndo nas linhas, o cronômetro da sessão; rins nativos cinza com DOENÇA RENAL TERMINAL e a creatinina alta; relógio até 4 h, calendário em fast-forward (SEG, QUA, SEX) cada vez mais rápido; no "pelo resto da vida", as folhas voam, tremor e `tum`. Título TRANSPLANTE RENAL.
- **Ideia**: a silhueta do doador; o rim sai dela por um traço lima em direção ao receptor.
- **1 · Isquemia fria**: o rim sozinho escurece do centro para fora, com o cronômetro vermelho; entra na caixa térmica com gelo, 4 °C, solução de preservação, e a cor estabiliza. No "é por isso que", dois cronômetros: rim até 24 a 36 h, coração 4 h.
- **2 · Fossa ilíaca**: X vermelho nos rins nativos ("cirurgia grande, sem ganho"); o rim desce para a fossa ilíaca direita; as anastomoses se desenham (VASOS ILÍACOS) e o ureter vai à bexiga (URETER NA BEXIGA). No "três rins", 1, 2, 3 contados com `pop`.
- **Hiperaguda** (o pico do meio): zoom nas pinças; elas abrem (`clique`), o sangue entra e o rim fica roxo e mosqueado; flash vermelho, tremor, `tum` e `alarme`. Inserção do endotélio: anticorpos em Y grudando nas células e o vaso entupindo. Selo vermelho REJEIÇÃO HIPERAGUDA, que não vai para a barra.
- **3 · Prova cruzada**: rewind ("ANTES"); os tubos do grupo sanguíneo (doador O, receptor A, ABO compatível); o poço com o soro do receptor caindo sobre os linfócitos do doador, que se divide em NEGATIVA (células inteiras, lima) e POSITIVA (células destruídas, vermelho). No "é por isso que", gestações, transfusões e transplante prévio, e a fila.
- **4 · HLA**: fast-forward ("SEMANAS DEPOIS"); a creatinina sobe em vermelho; inserção com as células do rim e suas bandeirinhas de HLA (triângulos laranja), o linfócito T que chega, encaixa e ataca; as bandeirinhas viram quadrados lima, iguais às do receptor, e o linfócito se afasta. Os gêmeos idênticos com as mesmas bandeirinhas e 1954.
- **5 · Imunossupressão**: os gêmeos se desfazem; os linfócitos T ficam lentos e apagados, com o FREIO.
- **6 · Nível sérico**: a cápsula de tacrolimo e o escudo lima em volta do rim; rachaduras vermelhas no rim (nefrotóxico); o tubo de coleta e o gráfico do nível com a faixa-alvo, a dose ajustada até o ponto cair na faixa. No "é por isso que", tubos se empilhando no calendário.
- **Sucesso** (o clímax, espelhando a hiperaguda): o mesmo plano, as mesmas pinças, o mesmo rim pálido e a mesma máquina no canto; as pinças abrem, o rim fica rosado e brilha, uma gota de urina desce pelo ureter até a bexiga (`ding`); no "saiu da máquina", flash lima, a máquina desliga e sai de cena, a creatinina cai e o Medbot comemora pulando. `riser` antes e impacto no "saiu".
- **Resumo e fim**: o plano aberto com o rim rosado na fossa ilíaca, cada etapa da barra acendendo na fala e o selo "cada etapa, uma falha resolvida"; "Salva pro plantão" e "Segue @omedbot".

A legenda acende as etapas em pílula lima (isquemia fria, fossa ilíaca, prova cruzada, HLA, imunossupressores, nível) e as falhas em pílula vermelha (morrer, roxo, rejeição hiperaguda, creatinina, nefrotóxico).

## Imagens

O visual principal é o esquema feito por código, com a etiqueta ESQUEMA por cima do desenho. As imagens reais entram nos "é por isso que", em quadros com crédito (`foto` em `src/cena.js`, configuradas em `src/fotos.js`). O Commons respondeu 429 ao script; o dono baixou os arquivos pelo navegador. Créditos em `assets/fotos/creditos.json`. Nada foi alterado, só recortado.

| Fala | Imagem | Uso |
|---|---|---|
| `isquemia` | `File:Lifeport kidney transporter (2463640074).jpg`, istolethetv, CC BY 2.0: a caixa de perfusão e transporte de rim (num museu) | "transporte real de rim" no "atravessar o país"; depois os dois cronômetros |
| `fossa` | `File:Verkalkte alte abgestossene Transplantatniere rechts 77W - CT - 001.jpg`, Hellerhoff, CC BY-SA 4.0 | só o corte coronal, com anel lima no enxerto na fossa ilíaca direita, ao lado da contagem dos três rins. Atenção: é um enxerto antigo, calcificado e já rejeitado; o vídeo diz só "enxerto na fossa ilíaca" |
| `tacrolimo` | `File:Blood collection renal function test tube.jpg`, Fumikas Sagisavas, CC0: tubos de coleta (EDTA e gel), sem dado de paciente legível | "coletas de rotina" no "vive tirando sangue" |

Ficou em esquema a fala `hla` (os gêmeos e 1954): o retrato do Joseph Murray enviado pelo dono parece ser o retrato oficial do Nobel, sem licença aberta conhecida, e não foi usado.

## Como foi feito

Voz do Eleven v3 (Diego), conferida com o Scribe sem troca de palavras (inclusive "HLA", lido como sigla: o Scribe transcreve "HLA" mesmo com o trecho isolado, e "1954"); `voz_rapida` a 1,2x com pausas de 0,07 s (139 s viram 107 s; 109,5 s de vídeo). Trilha do Eleven Music com os instantes reais (`roteiro/trilha.txt`: pulso mecânico de máquina no gancho, groove médio, impacto e quase silêncio no "roxo e para", volta crescendo a partir da prova, subida e pico triunfante no "saiu da máquina"). Render no Chromium com WebGL por software.

## Conteúdo

**Doença renal terminal e hemodiálise.** Sem função renal, a terapia de substituição em hemodiálise costuma ser de cerca de 4 horas, três vezes por semana. O transplante renal é a melhor opção de substituição para a maioria dos pacientes elegíveis.

**Isquemia fria.** Após a retirada, o rim é lavado e mantido em hipotermia (cerca de 4 °C) em solução de preservação (armazenamento estático a frio ou perfusão em máquina), o que reduz o metabolismo e a lesão isquêmica. O rim tolera de 24 a 36 horas de isquemia fria, embora tempos acima de cerca de 24 horas aumentem a função retardada do enxerto; o coração tolera de 4 a 6 horas.

**Fossa ilíaca.** O implante é heterotópico, em geral extraperitoneal na fossa ilíaca: artéria e veia renais anastomosadas aos vasos ilíacos (habitualmente os externos) e ureteroneocistostomia. Os rins nativos são mantidos na maioria dos casos; a nefrectomia fica para indicações específicas (rins policísticos volumosos, infecção, refluxo, hipertensão refratária).

**Rejeição hiperaguda e prova cruzada.** Anticorpos pré-formados contra antígenos do doador (ABO e anti-HLA) ligam-se ao endotélio do enxerto e ativam o complemento, com trombose e necrose em minutos a horas após a reperfusão. Prevenção: compatibilidade ABO e prova cruzada (classicamente por citotoxicidade dependente de complemento, com o soro do receptor e os linfócitos do doador; hoje também por citometria de fluxo e pela prova cruzada virtual com os anticorpos anti-HLA do receptor). Gestações, transfusões e transplantes prévios sensibilizam o receptor contra HLA e aumentam o tempo de espera.

**HLA e rejeição celular.** Na rejeição aguda celular, linfócitos T reconhecem o HLA do doador e infiltram o enxerto, em geral nas primeiras semanas a meses, com elevação da creatinina. A compatibilidade HLA reduz o risco. O primeiro transplante renal bem-sucedido foi feito em 23 de dezembro de 1954, em Boston, por Joseph Murray, entre os gêmeos idênticos Ronald e Richard Herrick, sem rejeição.

**Imunossupressão e tacrolimo.** Sem gêmeo idêntico, o receptor precisa de imunossupressão por toda a vida (em geral inibidor de calcineurina, antiproliferativo e corticoide). O tacrolimo, inibidor de calcineurina, é nefrotóxico (vasoconstrição aferente aguda e fibrose crônica); a dose é ajustada pelo nível sanguíneo no vale, porque a subexposição aumenta a rejeição e a superexposição, a toxicidade.

**Reperfusão.** Na soltura das pinças, o enxerto bem preservado fica rosado e pode produzir urina ainda na mesa (função imediata), o que é mais frequente com doador vivo; com doador falecido, a função retardada do enxerto é comum.

### Revisão médica (para o dono)

- **Isquemia fria a ~4 °C; rim até 24 a 36 h, coração 4 a 6 h**: confere. O roteiro diz "umas quatro horas" para o coração, compatível com o limite inferior; e, na prática, acima de ~22 a 24 h a função do enxerto piora.
- **Fossa ilíaca, vasos ilíacos, ureter na bexiga, rins nativos mantidos**: confere.
- **Rejeição hiperaguda por anticorpos pré-formados (ABO e anti-HLA), em minutos após a reperfusão**: confere (minutos a horas; hoje é rara graças à prova cruzada).
- **Prova cruzada por citotoxicidade e sensibilização**: confere. Observação: hoje a prova cruzada também é feita por citometria de fluxo e de forma virtual; o roteiro descreve a clássica, o que está correto.
- **Rejeição aguda celular por linfócitos T contra o HLA**: confere, com a simplificação que o próprio dono apontou (o roteiro não cita a rejeição mediada por anticorpos).
- **1954, gêmeos idênticos**: confere (23/12/1954, Joseph Murray, gêmeos Herrick).
- **Tacrolimo nefrotóxico e nível sérico (vale)**: confere.
- **Diurese imediata na mesa**: mais típica do doador vivo; com doador falecido, a função retardada é comum. O vídeo mistura os dois (o rim que "atravessa o país" na caixa térmica é de doador falecido, e depois faz urina na mesa); mantido no roteiro por escolha narrativa do dono.
