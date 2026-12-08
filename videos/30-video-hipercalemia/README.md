# Hipercalemia no ECG em 5 passos (vídeo com o Medbot)

Vídeo vertical de 69 s (1080 × 1920, 30 fps) para o TikTok e o Reels: como reconhecer a hipercalemia no eletro em 5 passos (T apiculada, P que some, QRS largo, bradicardia e onda sinusoidal) e a conduta imediata (gluconato de cálcio). Feito em 07/12/2026 a pedido do dono, com roteiro fechado por ele, no **molde clássico do kit** (estilo do `13-video-tc-cranio/`): gancho, a lista dos 5 passos que voa para a barra, regra de ouro, 5 capítulos, resumo e fim. Linguagem técnica, expositivo, sem quiz. Em verde-lima, com o 5º passo (sinusoidal) em vermelho; o fim diz "Segue @omedbot", sem a logo da Medfye.

- `out/hipercalemia.mp4`: o vídeo pronto.
- `out/hipercalemia-instagram.mp4`: a mesma coisa em 720p (`python -I ferramentas/instagram.py videos/30-video-hipercalemia/out/hipercalemia.mp4`, na raiz do kit).
- `out/capa.png` e `out/capa.jpg`: a capa ("Hipercalemia no ECG em 5 passos", o eletro real com a T apiculada de V4 marcada e os 5 passos), de `src/capa.html` por `node tools/capa.cjs`; o eletro vem do próprio vídeo por `node tools/esquema-capa.cjs 22.6`.
- `LEGENDA.txt`: o texto do post.

## Estrutura

O visor mostra eletros reais em papel milimetrado, com zoom no achado, ou, quando não há eletro aberto, um traçado desenhado por código (marcado ESQUEMA) que se deforma conforme o potássio sobe (`batimento` e `sinal` em `src/cena.js`). Ao lado, um termômetro de potássio (4 a 9 mEq/L) sobe a cada capítulo, de verde a amarelo e vermelho, e pisca acima de 8.

- **Gancho**: o eletro real de potássio 8,2 (T enormes nas precordiais) com zoom em V3 e V4, flash e alarme no primeiro quadro, selo vermelho K⁺ ALTO e o ícone de telefone tocando ("laboratório"). Título HIPERCALEMIA NO ECG.
- **Lista** (gancho-2): os 5 passos se montam no ritmo da fala e voam para a barra de cima.
- **Regra de ouro**: um complexo P-QRS-T grande (esquema); no "de trás pra frente", a seta volta da T até a P, e os realces acendem na ordem: T (repolarização), P (átrio), QRS (ventrículo).
- **1 · T apiculada**: o eletro real com zoom em V3 e V4; a T de V4 contornada, a "tenda" desenhada e a régua da BASE ESTREITA; anel na T de V3 no "V2 a V4". Termômetro em 5,5.
- **2 · P some**: o esquema mostra a P achatando, alargando e sumindo, e a régua do PR longo; no "é o átrio parando", o eletro real em DII com a P ausente (anéis onde a P deveria estar, nas setas do autor). Termômetro em 6,5.
- **3 · QRS largo**: o eletro real do paciente em hemodiálise, com zoom em V3; a moldura no QRS bizarro, a régua e IMITA BLOQUEIO DE RAMO. Termômetro em 7.
- **4 · Bradi**: esquema, a frequência caindo até cerca de 38 bpm com as distâncias R-R marcadas; ritmo juncional lento e BAV ALTO GRAU.
- **5 · Sinusoidal**: esquema, o QRS e a T se fundindo numa onda só contornada em vermelho; termômetro acima de 8, piscando; no "fibrilação ventricular", o traçado vira caos, e no "assistolia", linha reta, com flash vermelho, tremor, `tum` e `alarme`.
- **Resumo e fim**: as 5 tiras do potássio subindo, uma por passo, os itens da barra acendendo na fala, e o cartão GLUCONATO DE CÁLCIO · ESTABILIZA A MEMBRANA (`ding`); "Salva pro plantão" e "Segue @omedbot".

## Imagens

Eletros reais do Wikimedia Commons, baixados pelo dono pelo navegador (o Commons respondeu 429 ao script). Créditos em `assets/fotos/creditos.json`; configuração em `src/fotos.js`. Nada foi alterado, só recortado.

| Uso | Imagem | Recorte |
|---|---|---|
| gancho e T apiculada | `File:Hyperkalemia ECG.jpg`, Agbayani e Gonzales, CC BY 4.0: potássio 8,2 em paciente com doença renal | zoom em V3 e V4 (o cabeçalho já vem tarjado no original) |
| P some | `File:ECG demonstrating hyperkalemia with absent P waves.png`, Ecgtocardiology, CC BY-SA 3.0 | DII inteiro, sem o texto do autor embaixo; as setas do autor ficam |
| QRS largo | `File:118 (CardioNetworks ECGpedia).jpg`, Michael Rosengarten (CardioNetworks), CC BY-SA 3.0: paciente em hemodiálise com fraqueza intensa após o fim de semana | zoom em V3 |

Ficaram em esquema: a bradicardia (os eletros abertos de ritmo juncional e BAV total no Commons não são de hipercalemia, e o dono pediu para não usar outra causa) e a onda sinusoidal (sem eletro aberto). O `File:HyperK7.6.jpg` (James Heilman, CC BY-SA 3.0) foi baixado, mas não usado: suas alterações são mais discretas que as do eletro de 8,2.

## Como foi feito

Voz do Eleven v3 (Diego), conferida com o Scribe sem troca de siglas ("QRS", "PR", "V2 a V4" e "gluconato" vieram certos); `voz_rapida` a 1,2x com pausas de 0,07 s (87 s viram 67 s; 69 s de vídeo). Trilha do Eleven Music com os instantes reais (`roteiro/trilha.txt`: pulso de monitor no gancho, intensidade crescente a cada capítulo, corte para quase silêncio no "minutos" e resolução no resumo). Render no Chromium com WebGL por software.

## Conteúdo

**Mecanismo e sequência.** A hipercalemia reduz o potencial de repouso e lentifica a condução. A sequência clássica no eletro é: ondas T apiculadas (altas, estreitas, simétricas, mais evidentes de V2 a V4), depois achatamento e desaparecimento da P com prolongamento do PR, depois alargamento do QRS (que fica bizarro e pode simular bloqueio de ramo), bradiarritmias e bloqueios atrioventriculares, padrão sinusoidal e, por fim, fibrilação ventricular ou assistolia.

**Cortes de potássio.** Os valores costumam ser ensinados como aproximados: T apiculada acima de 5,5 a 6,5 mEq/L, alterações da P e do PR acima de 6,5 a 7,5, QRS largo acima de 7 a 8 e onda sinusoidal acima de 8 a 9. A correlação entre o nível sérico e o eletro é fraca: há pacientes com potássio muito alto e eletro pouco alterado, sobretudo na doença renal crônica, e o eletro normal não exclui hipercalemia.

**Conduta imediata.** Diante de hipercalemia com eletro alterado, o gluconato de cálcio intravenoso é a primeira medida: protege o miocárdio em 1 a 3 minutos (classicamente descrito como estabilização da membrana) por 30 a 60 minutos, mas **não baixa o potássio**. Por isso vem junto das medidas que deslocam o potássio para dentro da célula (insulina com glicose, beta-2-agonista) e das que o removem (diuréticos, resinas ou quelantes, diálise).

### Revisão médica (para o dono)

- **Sequência clássica**: confere com as revisões (T apiculada → P achatada e ausente com PR longo → QRS largo → bradiarritmias e bloqueios → sinusoidal → FV ou assistolia).
- **Cortes de 5,5, 6,5 e 7**: são os valores didáticos clássicos e estão corretos como aproximação; algumas fontes dão faixas um pouco mais altas (por exemplo, T apiculada mais típica a partir de 6,5, QRS largo de 6,5 a 8). Registrado acima que a correlação é fraca e que eletro normal não exclui hipercalemia.
- **T apiculada melhor de V2 a V4**: confere (algumas fontes dizem V2 e V3).
- **QRS largo simulando bloqueio de ramo**: confere (direito ou esquerdo; também pode simular TV).
- **Gluconato de cálcio como primeira medida, sem baixar o potássio**: confere. Observação: um estudo de 2024 questiona o termo "estabilização da membrana" e atribui o efeito à melhora da condução pelos canais de cálcio tipo L; a indicação não muda.
