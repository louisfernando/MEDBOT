# Intubação orotraqueal em raciocínio em cadeia (vídeo com o Medbot)

Vídeo vertical de 2 min 7 s (127 s, 1080 × 1920, 30 fps) para o TikTok e o Reels: por que existe cada peça da intubação orotraqueal (laringoscópio, pré-oxigenação, balonete, cufômetro, capnografia e marca do tubo), contada como uma cadeia de falhas e soluções. Feito em 29/11/2026 a pedido do dono, com roteiro fechado por ele, para testar um **formato novo, o raciocínio em cadeia**, inspirado num vídeo de engenharia sobre muro de arrimo: falha, "Então você...", solução, "Esse é o [nome]", "E é por isso que...", "Mas..." (a próxima falha). Linguagem técnica, expositivo, sem quiz. Em verde-lima; o fim diz "Segue @omedbot", sem a logo da Medfye.

Exceções às regras aprovadas pelo dono só para este vídeo: sem macete nem regra de ouro (a barra de cima guarda as 6 peças), gancho com a consequência absurda ("você não vai ter um paciente, vai ter uma parada cardíaca"), duração de cerca de 2 min 10 s e o esquema como visual principal (marcado ESQUEMA).

- `out/intubacao.mp4`: o vídeo pronto.
- `out/intubacao-instagram.mp4`: a mesma coisa em 720p (`python -I ../../ferramentas/instagram.py videos/28-video-intubacao/out/intubacao.mp4`, na raiz do kit).
- `out/capa.png` e `out/capa.jpg`: a capa ("Cada peça da intubação existe por uma falha", o esquema do tubo com o balonete e as seis peças), de `src/capa.html` por `node tools/capa.cjs`; o esquema vem do próprio vídeo, sem o laser nem as etiquetas, por `node tools/esquema-capa.cjs 58.75` em `out/capa-esquema.jpg`.
- `LEGENDA.txt`: o texto do post, com as 6 peças e a falha que cada uma resolve.

## Estrutura (um cenário só, que ganha peças)

O cenário é um corte sagital esquemático (cabeça de perfil para a direita, coluna cervical, palato, língua, valécula e epiglote, pregas vocais, traqueia na frente e esôfago atrás) que desce até um tórax com os dois pulmões, a carina, os brônquios principais (o direito mais vertical), o diafragma e o estômago. A "câmera" é um zoom do esquema em função do tempo (`PLANOS` e `CAM` em `src/cena.js`): plano aberto, faringe, laringe, traqueia, tórax, boca. Um monitor desenhado (FC e ECG, SpO₂, cronômetro da apneia e capnografia) entra quando a fala pede.

- **Gancho**: monitor grande com alarme, SpO₂ caindo em vermelho, flash e tremor; pulmões parados, lábios cianóticos, etiqueta APNEIA; no "parada cardíaca", o ECG vira linha reta, flash vermelho forte e `tum`. Título INTUBAÇÃO OROTRAQUEAL.
- **Regra** ("Porque sem ventilação..."): a barra "O₂ no sangue" esvaziando ao lado do monitor; "alguém respira por ele".
- **Máscara**: máscara e bolsa no rosto; a cada compressão, partículas de ar para a traqueia e para o esôfago; o estômago infla; no "devolve", o conteúdo gástrico sobe pelo esôfago e desce pela traqueia até o pulmão direito (mancha escura), BRONCOASPIRAÇÃO.
- **Encruzilhada**: zoom na faringe, traqueia acesa em lima e esôfago em laranja, seta que bifurca, pílulas TRAQUEIA e ESÔFAGO.
- **Tubo às cegas**: o tubo desce, hesita na bifurcação e escorrega para o esôfago (tremor, alerta).
- **1 · Laringoscópio**: a lâmina entra, a ponta vai à valécula, levanta a língua e a epiglote; quadro com a glote real (pregas vocais em V); o tubo passa entre as pregas.
- **Apneia**: monitor com a SpO₂ despencando e o cronômetro correndo.
- **2 · Pré-oxigenação**: ícone de rewind ("ANTES"), máscara com O₂ a 100% e 3 minutos; inserção do alvéolo com o N₂ saindo e o O₂ entrando; depois a apneia com o cronômetro em 4 min e a SpO₂ segurando alta.
- **Vazamento**: zoom na traqueia, a folga entre tubo e parede, o ar voltando pela folga e as gotas de secreção descendo até o pulmão.
- **3 · Balonete**: o balonete infla e sela; as gotas param em cima dele; BALÃO PILOTO.
- **Isquemia**: o balonete cresce demais, a parede abaula, a mucosa empalidece; inserção do corte transversal da traqueia se estreitando, ESTENOSE.
- **4 · Cufômetro**: o manômetro ligado ao balão piloto, ponteiro de 58 para 25 cmH₂O, faixa verde de 20 a 30 no mostrador; no "é por isso que", dedos apertando o balão piloto com um X vermelho (esquema).
- **Esôfago**: o tubo volta ao esôfago, SpO₂ ainda 99 (SATURAÇÃO TARDIA), fast-forward "minutos depois" e a queda; o Medbot ausculta o tórax com cara desconfiada.
- **5 · Capnografia** (o clímax, com o `riser`): monitor grande, CO₂ saindo pelo tubo, ondas quadradas com platô a cada 3 s; no "sem curva", a linha reta vermelha e o selo SEM CURVA, LUGAR ERRADO.
- **Seletiva**: plano do tórax, o tubo passa da carina e entra no brônquio principal direito com a radiografia real do tubo no brônquio direito; depois os ângulos de ~25° e ~45° desenhados e o pulmão esquerdo cinza e colapsado.
- **6 · Marca do tubo**: close na comissura com a régua em cm no tubo, MULHER ~21 cm e HOMEM ~23 cm; o Medbot ausculta os dois hemitórax; no "é por isso que", a radiografia real com a ponta do tubo marcada e "cerca de 5 cm acima da carina".
- **Resumo e fim**: plano aberto com todas as peças (tubo com balonete, balão piloto, monitor com capnografia, marca na comissura), cada item da barra acendendo na fala e o selo "cada peça, uma falha resolvida"; "Salva pro plantão" e "Segue @omedbot".

A legenda acende em destaque os nomes das peças (pílula lima) e os termos das falhas (pílula vermelha: estômago, esôfago, apneia, estenose, brônquio principal direito e parada cardíaca).

## Imagens

O visual principal é o esquema feito por código (`src/cena.js`), com a etiqueta ESQUEMA por cima do desenho (ela sai quando uma radiografia real cobre o visor). As imagens reais entram nos momentos de "mundo real", em quadros com o crédito (`foto` em `src/cena.js`, configuradas em `src/fotos.js`). O Commons respondeu 429 ao script (12 tentativas); o dono baixou os arquivos pelo navegador e os créditos estão em `assets/fotos/creditos.json`. Nada foi alterado nas imagens, só recortado.

| Fala | Imagem | Recorte e marcação |
|---|---|---|
| `laringoscopio` | `File:Larynx endo 2.jpg`, Samir (en.wikipedia), CC BY-SA 3.0: a laringe vista de cima numa endoscopia, a glote em V com o ápice anterior em cima (como na laringoscopia direta) | quadro pequeno "glote real" no canto do visor, do "enxergar" ao "laringoscópio" |
| `seletiva` | `File:Tubusspitze im rechten Hauptbronchus 64W - CR ap - 001.jpg`, Hellerhoff, CC BY-SA 4.0: radiografia com a ponta do tubo no brônquio principal direito | sem o texto "Thorax auf Station" e a marca R; anel vermelho na ponta do tubo, do "brônquio" até o "vertical", quando o esquema volta para os ângulos e o pulmão colapsado |
| `marca` | `File:ETtubeGoodPositionNo.png`, James Heilman, MD, CC BY-SA 4.0: tubo bem posicionado | sem o texto do canto superior e a marca de lado; anel lima na ponta do tubo (fim da linha radiopaca) e a pílula "cerca de 5 cm acima da carina". A carina não é nítida nesta radiografia, por isso não foi marcada com um ponto |

Ficaram em esquema: a **curva de capnografia** (a imagem do Commons não foi enviada; o monitor desenhado mostra a curva) e o **cufômetro** (nenhuma foto aberta no Commons; a foto de produto enviada pelo dono não tem licença conhecida e mostra a marca do fabricante, então não foi usada; no lugar, dedos apertando o balão piloto com um X vermelho).

## Como foi feito

Voz do Eleven v3 (Diego, estabilidade 0), conferida com o Scribe sem troca de palavras; `voz_rapida` a 1,2x com pausas de 0,07 s (155 s viram 125 s; 127 s de vídeo). Trilha do Eleven Music pedida com os instantes reais das falas (`roteiro/trilha.txt`: tensão desde o primeiro segundo, impacto no "parada cardíaca", groove médio, subida antes da capnografia e resolução no resumo). Render no Chromium do Playwright com WebGL por software (SwiftShader), num ambiente na nuvem sem GPU.

## Conteúdo

**Gancho e regra.** Na apneia (anestesia, rebaixamento do nível de consciência), a reserva de oxigênio se esgota em minutos e a hipoxemia leva à parada cardíaca; alguém precisa ventilar pelo paciente.

**Ventilação com bolsa e máscara.** A pressão positiva pela máscara distribui o gás entre a traqueia e o esôfago; a insuflação gástrica aumenta o risco de regurgitação e de broncoaspiração do conteúdo gástrico. A faringe é comum às vias aérea e digestiva: a laringe e a traqueia são anteriores, o esôfago é posterior.

**Laringoscópio.** Na laringoscopia direta com lâmina curva (Macintosh), a ponta é posicionada na valécula; a tração eleva a base da língua e, pelo ligamento hioepiglótico, a epiglote, expondo a glote. O tubo passa sob visão direta pelas pregas vocais.

**Pré-oxigenação.** A inalação de O₂ a 100% por cerca de 3 minutos em volume corrente (ou 8 inspirações profundas em 1 minuto) substitui o nitrogênio da capacidade residual funcional por oxigênio (desnitrogenação), com alvo de fração expirada de O₂ ≥ 90%. A reserva de O₂ prolonga o tempo até a dessaturação na apneia.

**Balonete.** O tubo tem diâmetro menor que o da traqueia; o balonete insuflado veda o espaço entre o tubo e a parede traqueal, permitindo a ventilação com pressão positiva e reduzindo a microaspiração da secreção supraglótica. O balão piloto, fora da boca, indica que o balonete tem ar, mas não mede a pressão.

**Isquemia e cufômetro.** Pressão do balonete acima da pressão de perfusão capilar da mucosa traqueal causa isquemia, ulceração e, depois, estenose traqueal. O alvo usual em adultos é de 20 a 30 cmH₂O, medido com manômetro (cufômetro); a palpação do balão piloto é imprecisa. Abaixo de 20 cmH₂O aumenta o risco de aspiração e de pneumonia associada à ventilação.

**Intubação esofágica e capnografia.** A pré-oxigenação pode manter a SpO₂ normal por minutos depois de uma intubação esofágica e atrasar o diagnóstico; a ausculta pode enganar. A capnografia em forma de onda, com CO₂ expirado sustentado em ciclos sucessivos, é a principal forma de confirmar o tubo na traqueia; sem curva, considera-se o tubo no esôfago até prova em contrário (lembrando que, na parada cardíaca e no baixo débito, o CO₂ expirado pode ser baixo).

**Intubação seletiva e marca do tubo.** O brônquio principal direito é mais curto, mais largo e mais verticalizado (cerca de 25° da linha média, contra cerca de 45° do esquerdo); o tubo introduzido demais costuma entrar nele, ventilando só o pulmão direito. Referência clássica de profundidade em adultos: cerca de 21 cm na mulher e 23 cm no homem, medida classicamente nos incisivos centrais (o roteiro diz comissura labial; ver a revisão abaixo). Confirmação com ausculta dos dois hemitórax e radiografia de tórax: a ponta do tubo cerca de 5 cm acima da carina com o pescoço em posição neutra (3 a 7 cm, variando com a flexão e a extensão do pescoço).

### Revisão médica (para o dono)

- **20 a 30 cmH₂O**: confere com a faixa usual; há trabalhos recentes sugerindo teto um pouco menor (cerca de 25 cmH₂O), mas 20 a 30 segue o alvo de referência.
- **Pré-oxigenação, O₂ a 100% por 3 minutos**: confere (desnitrogenação da CRF; alternativa de 8 inspirações profundas em 1 minuto).
- **21 cm na mulher e 23 cm no homem**: os números conferem, mas a referência mais usada é a **arcada dentária (incisivos centrais)**, não a comissura labial. A fala diz "na comissura labial" e a tela mostra "comissura labial"; o texto não foi mudado. Se o dono quiser, a troca para "nos incisivos" ou "na arcada dentária" pede só essa fala de novo.
- **Capnografia em forma de onda como confirmação padrão**: confere (AARC 2011, ACEP, consenso PUMA).
- **Ponta acima da carina no raio-X**: confere; referência de 5 ± 2 cm acima da carina com o pescoço neutro.
- **Pré-oxigenação atrasando a queda da SpO₂ na intubação esofágica**: confere (McShane e Martin, 1987; revisões de pré-oxigenação).
- **Brônquio principal direito mais verticalizado**: confere (cerca de 25° contra 45°; o direito também é mais curto e mais largo).
