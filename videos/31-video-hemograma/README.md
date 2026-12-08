# Decifre qualquer hemograma em 5 passos (vídeo com o Medbot)

Vídeo vertical de 77 s (1080 × 1920, 30 fps) para o TikTok e o Reels: como interpretar o hemograma em 5 passos (hemoglobina, VCM com RDW, leucócitos absolutos, plaquetas e as três séries juntas). Feito em 08/12/2026 a pedido do dono, com roteiro fechado por ele, no **molde clássico do kit** (estilo do `13-video-tc-cranio/`): gancho, a lista dos 5 passos que voa para a barra, regra de ouro, 5 capítulos, resumo e fim. Linguagem técnica, expositivo, sem quiz. Em verde-lima, com o 5º passo (3 séries) em vermelho; o fim diz "Segue @omedbot", sem a logo da Medfye.

- `out/hemograma.mp4`: o vídeo pronto.
- `out/hemograma-instagram.mp4`: a mesma coisa em 720p (`python -I ferramentas/instagram.py videos/31-video-hemograma/out/hemograma.mp4`, na raiz do kit).
- `out/capa.png` e `out/capa.jpg`: a capa ("Decifre qualquer hemograma em 5 passos", o laudo modelo em pancitopenia com blastos e os 5 passos), de `src/capa.html` por `node tools/capa.cjs`; o laudo vem do próprio vídeo por `node tools/esquema-capa.cjs 59.4`.
- `out/folha-stills.jpg`: a folha de stills para conferência.
- `LEGENDA.txt`: o texto do post.

## Estrutura

Dois elementos amarram o vídeo: um **laudo de hemograma desenhado** (paciente fictício, carimbo MODELO), com eritrograma, leucograma e plaquetas, cujos valores mudam a cada capítulo (`CASOS` em `src/cena.js`), e um **visor de microscópio** (100×) com fotos reais de lâmina, recortadas e com a célula marcada por anel.

- **Gancho**: o laudo com várias linhas alteradas; no "leucemia", o visor abre com blastos (selo vermelho BLASTOS).
- **Lista** (gancho-2): os 5 passos se montam no ritmo da fala e voam para a barra de cima.
- **Regra de ouro**: o laudo se separa em três blocos coloridos (série vermelha, branca e plaquetária); no "absoluto", o percentual é riscado e o número absoluto acende; no "junte", os blocos voltam a ser um só.
- **1 · Hb**: a linha da hemoglobina acende com a referência por sexo (H < 13, M < 12).
- **2 · VCM + RDW**: régua do VCM (80 e 100 fL) sob o laudo; no "microcítica", lâmina de ferropenia (hemácias pequenas e hipocrômicas, marcadas); no "macrocítica", o neutrófilo hipersegmentado; no "RDW", dois selos: FERROPENIA · RDW ALTO e TRAÇO TALASSÊMICO · RDW NORMAL.
- **3 · Leucócitos**: o diferencial com o absoluto em destaque; bastão (desvio à esquerda), linfócito e eosinófilo no visor, cada um no seu termo.
- **4 · Plaquetas**: o Medbot desconfiado; plaquetas em 92 mil; no "Mas", grumos plaquetários na lâmina e o selo PSEUDOPLAQUETOPENIA; no "EDTA", o tubo roxo riscado e, no "citrato", o tubo azul.
- **5 · 3 séries**: o Medbot preocupado; o laudo em pancitopenia com blastos (12%) piscando, o chip PANCITOPENIA, o blasto com bastonete de Auer no visor e o selo vermelho MEDULA · esfregaço + hematologista.
- **Resumo e fim**: os 5 itens da barra acendem na fala sobre o laudo; o Medbot feliz e o selo "qualquer hemograma em 5 passos"; "Salva pro plantão" e "Segue @omedbot".

## Imagens

Fotos reais de lâmina do Wikimedia Commons, baixadas pelo dono pelo navegador (o Commons respondeu 429 ao script). Créditos em `assets/fotos/creditos.json`; configuração e marcas em `src/fotos.js`. Nada foi alterado, só recortado.

| Uso | Imagem | Autor e licença |
|---|---|---|
| gancho e 3 séries (blasto) | `File:Myeloblast with Auer Rod smear 2009-11-23.JPG` | Paulo Henrique Orlandi Mourão, CC BY-SA 3.0 |
| microcítica | `File:Iron-deficiency Anemia, Peripheral Blood Smear (4422704616).jpg` | Ed Uthman, CC BY 2.0 |
| macrocítica | `File:Hyperlobated Neutrophil (8612790151).jpg` | Ed Uthman, CC BY 2.0 |
| desvio à esquerda | `File:Band neutrophil (16694694661).jpg` | Hanna Sörensson, CC BY-SA 2.0 |
| linfocitose | `File:Blood-lymphocyte2.jpg` | Echinaceapallida, CC BY-SA 4.0 |
| eosinofilia | `File:Blood-eosinophil1.jpg` | Echinaceapallida, CC BY-SA 4.0 |
| pseudoplaquetopenia | `File:Platelet Clumping 8.jpg` | Prof. Erhabor Osaro, CC BY-SA 4.0 |

A prancha da Wellcome de leucemia linfoblástica, enviada pelo dono, não foi usada: é desenho (prancha ilustrada), não foto de lâmina. Se alguma foto faltar, `esquemaLamina` desenha a célula em esquema (marcado ESQUEMA). O laudo e os tubos são desenhos feitos para o vídeo.

## Como foi feito

Voz do Eleven v3 (Diego), conferida com o Scribe sem troca de siglas ("VCM", "RDW" e "EDTA" vieram certos); `voz_rapida` a 1,2x com pausas de 0,07 s (97 s viram 75 s; 77 s de vídeo). Trilha do Eleven Music com os instantes reais (`roteiro/trilha.txt`: impacto no "leucemia", acento no "Mas" das plaquetas, trecho mais escuro no passo 5 e resolução no resumo). Render no Chromium com WebGL por software.

## Conteúdo

**Hemoglobina.** A OMS define anemia no adulto não gestante por Hb abaixo de 13 g/dL no homem e de 12 g/dL na mulher. Os cortes mudam na gestação, na infância e na adolescência, com a altitude e com o tabagismo (a revisão da OMS de 2024 atualizou alguns, por exemplo 10,5 g/dL no 2º trimestre da gestação e ajuste para altitude a partir de 500 m).

**VCM e RDW.** VCM abaixo de 80 fL define microcitose (ferropenia, talassemia; também anemia de doença crônica e sideroblástica) e acima de 100 fL macrocitose (B12, folato, álcool; também hepatopatia, hipotireoidismo, drogas e mielodisplasia). O RDW alto com microcitose favorece ferropenia e o RDW normal favorece traço talassêmico, mas há sobreposição: é regra prática. A confirmação é pela cinética do ferro (ferritina, saturação da transferrina) e pela eletroforese de hemoglobina, lembrando que a ferropenia pode baixar a HbA2 e mascarar o traço beta.

**Leucócitos.** O diferencial se lê em número absoluto, porque o percentual muda quando outra série sobe ou desce. Neutrofilia com desvio à esquerda sugere infecção bacteriana; linfocitose, infecção viral; eosinofilia, parasitose ou alergia. São padrões sugestivos, não diagnósticos (neutrofilia também vem de corticoide, estresse e tabagismo; linfocitose persistente em idoso pede pensar em leucemia linfocítica crônica).

**Plaquetas.** Plaquetopenia é contagem abaixo de 150 mil/µL. A pseudoplaquetopenia induzida pelo EDTA (aglutinação in vitro) dá contagem falsamente baixa: procura-se grumos no esfregaço e repete-se a contagem em outro anticoagulante, classicamente o citrato.

**As três séries.** Bicitopenia, pancitopenia ou blastos no sangue periférico sugerem doença medular (leucemia aguda, aplasia, mielodisplasia, infiltração) e pedem esfregaço e hematologista. Há causas fora da medula: hiperesplenismo, deficiência de B12 ou folato, drogas, sepse e infecções virais.

### Revisão médica (para o dono)

- **Hb < 13 no homem e < 12 na mulher**: confere com a OMS para adultos não gestantes. Os cortes variam com gestação, idade, altitude e tabagismo (OMS 2024); o vídeo não diz isso, e a legenda diz.
- **VCM < 80 e > 100**: confere como corte usual (alguns laboratórios usam limites próprios, e a anemia de doença crônica pode ser microcítica).
- **RDW desempata**: confere como regra prática. Há sobreposição entre ferropenia e traço talassêmico (o RDW pode subir no traço, e índices como o de Mentzer também falham); a confirmação é por ferritina e eletroforese de Hb. A legenda registra isso.
- **Diferencial absoluto, "sugere"**: confere; o roteiro já usa "sugere", o que mantém os padrões como sugestivos e não diagnósticos.
- **Plaquetopenia < 150 mil e pseudo do EDTA**: confere. **Divergência a avaliar**: a fala diz "nova coleta em citrato" como solução; o citrato é o recurso clássico, mas nem sempre desfaz os grumos (há casos que persistem em citrato e heparina, e um estudo francês de 2024 favoreceu tubos com sulfato de magnésio ou CTAD). A contagem em citrato também precisa de correção pela diluição (cerca de 10%). O texto não foi alterado.
- **Duas ou três séries ou blasto → medula**: confere com o "costuma" da fala. Exceções que não são da medula: hiperesplenismo, deficiência de B12 ou folato, drogas, sepse e infecções.
