---
name: "Painel OBS - Reuniões"
description: "Controle editorial local para reuniões JW no OBS Studio"
colors:
  paper: "#f6f5f2"
  surface: "#ffffff"
  surface-soft: "#fbfaf8"
  ink: "#292929"
  ink-soft: "#66625d"
  line: "#d9d5cf"
  cover-ink: "#4f2b0f"
  cover-teal: "#577375"
  teal: "#2a6b77"
  teal-soft: "#e7f0f1"
  gold: "#ab7800"
  gold-soft: "#f7f0dc"
  wine: "#942924"
  wine-soft: "#f7e7e5"
  overlay-line-soft: "#d9e0df"
  overlay-meta: "#686868"
  overlay-soft: "#f7efe8"
  dark-title: "#f1d5b9"
  dark-line: "#b8d4d2"
  dark-line-soft: "#536766"
  dark-accent-soft: "#345050"
typography:
  display:
    fontFamily: "Segoe UI, Helvetica Neue, Arial, sans-serif"
    fontSize: "calc(clamp(58px, 5.5vw, 100px) * var(--type-scale))"
    fontWeight: 700
    lineHeight: 1.04
  headline:
    fontFamily: "Segoe UI, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(1.72rem, 2.9vw, 2.52rem)"
    fontWeight: 700
    lineHeight: 1.04
  title:
    fontFamily: "Segoe UI, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.12rem"
    fontWeight: 700
    lineHeight: 1.24
  body:
    fontFamily: "Segoe UI, Helvetica Neue, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.35
  label:
    fontFamily: "Segoe UI, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.71rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.13em"
rounded:
  control: "2px"
  pill: "20px"
  circle: "50%"
spacing:
  xs: "5px"
  sm: "8px"
  md: "13px"
  lg: "18px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.teal}"
    textColor: "#ffffff"
    typography: "{typography.title}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
  button-danger:
    backgroundColor: "{colors.wine}"
    textColor: "#ffffff"
    typography: "{typography.title}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
  panel-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "24px"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px 11px"
---

# Design System: Painel OBS - Reuniões

## Overview

**Creative North Star: "Controle editorial refinado"**

Este é um sistema visual de operação, não uma página de marketing. Ele combina
a precisão de uma central de transmissão com a hierarquia de uma publicação:
o operador precisa localizar a semana, a seção, a parte e a ação correta sem
perder o estado que está no ar. A inovação deve aparecer em composição,
ritmo, estados e transições curtas, nunca em decoração que compete com a
reunião.

O painel é denso, claro e manipulável; o overlay é amplo, silencioso e legível
à distância. As duas superfícies compartilham a mesma linguagem editorial,
mas não a mesma densidade: o painel pode expor controles e diagnósticos,
enquanto o overlay mostra somente a cena da reunião.

**Key Characteristics:**

- Hierarquia editorial com contexto de seção, parte, publicação e referência.
- Camadas tonais, linhas finas e acentos de seção em vez de ornamentos genéricos.
- Estados ativos claros para operação ao vivo e recuperação segura.
- Inovação controlada em espaçamento, composição e microinterações.
- Saída OBS limpa, responsiva e protegida contra overflow.

## Colors

A paleta é sóbria e editorial, com neutros para leitura e três acentos
semânticos para orientar rapidamente a reunião. O painel mantém tratamentos de
tema claro e escuro; o overlay usa a paleta editorial da reunião e pode receber
valores derivados da apostila ou de A Sentinela.

As chaves do frontmatter correspondem aos tokens CSS reais: `--paper`,
`--surface`, `--surface-soft`, `--ink`, `--ink-soft`, `--line`, `--cover-ink`,
`--cover-teal`, `--teal`, `--gold`, `--wine`, `--treasures`, `--ministry`,
`--life` e à família dinâmica `--month-*`.

### Primary

- **Teal editorial:** `teal` é o destaque operacional principal, usado em ações
  de apresentação, foco e elementos de navegação.
- **Teal suave:** `teal-soft` apoia estados de seleção sem dominar a tela.

### Secondary

- **Dourado de Ministério:** `gold` identifica Ministério e ações de atenção.
- **Dourado suave:** `gold-soft` cria suporte tonal para o mesmo contexto.

### Tertiary

- **Vinho de Nossa Vida Cristã:** `wine` identifica a seção Life e estados
  destrutivos ou de erro.
- **Vinho suave:** `wine-soft` reduz a intensidade de avisos relacionados.

### Neutral

- **Papel:** `paper` é o fundo claro do painel.
- **Superfície:** `surface` separa cartões, campos e diálogos do papel.
- **Superfície suave:** `surface-soft` cria agrupamento sem sombra pesada.
- **Tinta:** `ink` é o texto principal; `ink-soft` é metadado e ajuda.
- **Linha:** `line` estrutura cartões, divisores e campos.
- **Tinta de capa:** `cover-ink` é a referência quente da composição editorial.
- **Linha de capa:** `cover-teal` e `overlay-line-soft` sustentam divisores e
  molduras do overlay.

**The Semantic Section Rule.** As cores `treasures`, `ministry` e `life` são
identidades semânticas, não escolhas decorativas. Cada parte herda a cor real
da seção; o idioma nunca decide a cor.

## Typography

**Display Font:** Segoe UI, Helvetica Neue, Arial, sans-serif

**Body Font:** Segoe UI, Helvetica Neue, Arial, sans-serif

**Label/Editorial Font:** Cambria, Georgia, serif quando a composição exigir a
referência serifada; fontes públicas JW podem substituir as famílias quando a
opção de fontes online estiver ativa.

**Character:** A tipografia é direta, forte e funcional, com títulos compactos
e metadados claramente secundários. O overlay aumenta a escala por resolução e
mantém quebra segura para leitura em 720p, 1080p e 4K.

### Hierarchy

- **Display** (700, `calc(clamp(58px, 5.5vw, 100px) * var(--type-scale))`,
  1.04): títulos grandes de capa e partes no overlay.
- **Headline** (700, `clamp(1.72rem, 2.9vw, 2.52rem)`, 1.04): título principal
  do painel e resumo da reunião.
- **Title** (700, `1.12rem`, 1.24): cartões, controles e títulos de mídia.
- **Body** (400, `1rem`, 1.35): instruções, descrições e conteúdo auxiliar.
- **Label** (700, `0.71rem`, 1.2, `0.13em`, uppercase): seção, estado,
  categoria e metadados curtos.

**The Readable Scale Rule.** A escala pode crescer para o OBS, mas nunca deve
forçar texto para fora da cena, esconder o contexto ou substituir informação
por reticências quando a quebra segura resolver o problema.

## Layout

O painel usa um shell central de até `1260px`, com margens fluidas e cartões
organizados em uma grade que reduz colunas quando a janela fica estreita. O
ritmo parte de pequenos intervalos de controle (`5–13px`), espaços de bloco
(`18–24px`) e separadores de `1px`.

Uma navegação lateral estreita ocupa uma coluna própria à direita da grade.
Ela segue a ordem e a visibilidade das seções, usa alvos mínimos de `44px` e
mantém um marcador móvel para a seção atual. Ela nasce alinhada à prévia da capa
e, ao rolar, se acomoda no centro visual da viewport. Nunca sobrepõe cartões,
HUD, notificações ou o indicador `No ar`; no mobile continua em uma coluna
dedicada, sem virar barra inferior nem reduzir a área
útil com rótulos permanentes.

O resumo da reunião aparece antes dos cartões operacionais. Mídia, programa,
QR, timer e lower thirds usam agrupamentos com cabeçalho, conteúdo e ação
primária clara. Modais respeitam `100vw` e `100dvh`, mantêm foco e deixam o HUD,
notificações e indicador `No ar` acima da camada de diálogo.

O overlay é uma composição absoluta de cenas 16:9. Capa e partes usam grades
assimétricas, textos com `clamp()` e áreas de imagem que não cortam conteúdo
essencial. Cenas de vídeo e imagem são exclusivas; a saída não recebe
navegação, breadcrumbs, paginação ou controles de operação.

Breakpoints observados em `panel.css` e `overlay.css` incluem `1260px`,
`860px`, `760px`, `560px`, `520px` e `460px`. Eles reduzem densidade e
reorganizam controles, sem criar uma segunda identidade mobile.

**The Safe Frame Rule.** Toda composição do overlay deve permanecer dentro da
área segura em 720p, 1080p e 4K, incluindo títulos longos, lower thirds, QR e
imagens.

## Elevation & Depth

O sistema privilegia camadas tonais e bordas finas. A superfície define o
agrupamento principal; sombras aparecem apenas para separar menus, diálogos,
pré-visualizações e estados que realmente precisam flutuar. O overlay mantém
imagens e cenas sem sombras decorativas para preservar contraste e reduzir
distração.

### Shadow Vocabulary

- **Painel flutuante:** `0 10px 24px rgba(34, 31, 28, 0.12)` para menus e
  diálogos do painel.
- **Overlay elevado:** `0 13px 28px rgba(30, 25, 20, 0.16)` somente onde uma
  carta de cena precisa se destacar.
- **Foco:** preferência por linha, mudança de cor e anel curto em vez de
  sombras grandes.

**The Tonal Layer Rule.** Se uma borda, contraste ou mudança de superfície
resolver a hierarquia, não adicionar sombra.

## Shapes

Campos, botões, cartões e divisores usam formas compactas e quase retangulares,
com raio de `2px`. O raio de `20px` fica reservado a pílulas de estado e `50%`
a pontos circulares, como conexão e indicador ao vivo. Linhas de `1px` e barras
laterais de seção dão o caráter editorial.

Miniaturas respeitam sua proporção original; imagens editoriais usam molduras
16:9 quando a composição pede, sem compressão permanente. O recorte só é
aceitável quando a função da imagem continua preservada; textos nunca devem
ser cortados para acomodar uma forma.

## Components

### Buttons

- **Shape:** compacto e quase retangular (`2px`), com área de toque adequada.
- **Primary:** teal editorial para apresentar ou confirmar a ação principal.
- **Secondary:** superfície clara ou escura com linha discreta para ações de
  apoio.
- **Danger:** vinho somente para exclusão, erro ou cancelamento destrutivo.
- **Hover / Focus:** mudança curta de cor, linha ou elevação; foco sempre
  visível e navegável por teclado.
- **Active:** texto, cor e `aria-pressed` devem deixar claro quando algo está
  no ar.

### Cards / Containers

- **Background:** `surface` ou `surface-soft`, sobre `paper`.
- **Border:** linha fina com barra lateral ou superior usando a cor contextual.
- **Internal Padding:** escala curta no painel e margens fluidas no overlay.
- **Signature:** o cartão de mídia prioriza miniatura, contexto editorial,
  título/referência e uma ação compacta.
- **Fileiras:** cartões que começam na mesma linha compartilham a altura do
  maior conteúdo, sem recortar conteúdo ou transformar altura manual em teto.
- **Conteúdo estreito:** lower thirds, controles e slots se reorganizam pela
  largura do próprio cartão com container queries; uma divisão nunca força uma
  grade interna ilegível.

### Inputs / Fields

- **Style:** campo de superfície, borda fina, raio pequeno e label associado.
- **Focus:** linha ou anel usando o acento da seção sem deslocar o layout.
- **Error / Disabled:** erro em vinho, estado indisponível textual e nunca uma
  imagem quebrada ou URL exposta como placeholder.

### Navigation

O painel usa cabeçalho, seletor de reunião, escolha de semana, menus de
configuração e histórico. A navegação serve à operação e mantém CTAs claros;
o overlay não possui navegação visível.

Para a reunião de fim de semana, o controle `Cântico inicial` abre uma lista
editorial pesquisável de `Cante de Coração para Jeová — Reuniões`. O diálogo tem
um único contêiner de rolagem, usa seleção por rádio e preserva a programação
quando a escolha é removida. O controle não aparece para a reunião de meio de
semana.

### Section Headers

Cabeçalhos de Tesouros, Ministério e Nossa Vida Cristã exibem a seção, parte e
referência com a cor semântica herdada do programa. Cânticos permanecem na
ordem editorial e não desaparecem quando um grupo é recolhido.

### Media Overview

A Visão geral usa lista contextual com miniatura ou poster, seção, parte,
livro/publicação, título, descrição, referência, disponibilidade e anúncio.
Modo normal mostra ações; modo de exclusão mostra somente seleção segura e
confirmação.

### Overlay Scenes

Capa, parte, QR, timer, imagem, vídeo e lower third são cenas exclusivas. A
lower third de imagem segue o mesmo sistema de nomes, cores, escala, quebra e
posição inferior esquerda das lower thirds existentes.

### Player / HUD

Plyr é a aparência padrão configurável, com player nativo como alternativa.
O painel pode exibir controles; o overlay não mostra poster inicial nem
controles de operação. Progresso, estado `No ar`, notificações e carregamento
usam camadas prioritárias e não são escondidos por modais.

## Motion Design

### Auditoria De Movimento

Toda transição comum deve comunicar uma mudança real e usar somente
`transform` e `opacity`. A sequência editorial usa `150ms` para foco e
microfeedback, `240ms` para listas, cards e estados do painel, `460ms` para
cenas e lower thirds e `300ms` para saídas. A entrada usa
`cubic-bezier(0.22, 0.72, 0.28, 1)`; a saída usa
`cubic-bezier(0.55, 0, 0.75, 0.25)`.

Em telas compactas, o adaptador reduz a duração sem reordenar o conteúdo.
Em `prefers-reduced-motion` e `data-motion="reduced"`, deslocamentos e escalas
são removidos, mantendo somente feedback essencial. `data-motion="off"`
desliga transições e animações imediatamente. O fallback CSS segue as mesmas
regras quando Motion não estiver disponível.

Progresso numérico, spinner de operação e pulso limitado do indicador `No ar`
são exceções de estado contínuo. Eles não podem ser usados como decoração nem
substituir texto, foco, cor ou estado acessível. Vídeo, autoplay, play, pause,
seek, volume, polling, telemetria, HUD prioritário e comandos do OBS ficam
fora do sistema de movimento.

O painel pode animar modais, Visão geral, grupos, paginação e estados alterados
de mídia. O overlay pode animar capa, parte, QR, timer, imagens e lower thirds,
mas o elemento `<video>` entra imediatamente e nunca espera uma transição. Uma
nova revisão, sessão ou mídia cancela a animação anterior; polling sem mudança
não inicia animação.

O marcador da navegação e a reorganização dos cartões usam deslocamento por
`transform`, com cancelamento por elemento. Durante um único arraste, o alvo
pode mudar em qualquer direção; o placeholder e os cartões vizinhos respondem
à posição visual atual. O redimensionamento segue a mesma regra contínua e só
persiste a escolha ao concluir o gesto.

A personalidade de movimento é **editorial premium-operacional**: calma,
precisa e previsível, adequada para uma ferramenta usada durante uma reunião.
O easing principal é `cubic-bezier(0.22, 0.72, 0.28, 1)` e o easing de saída é
`cubic-bezier(0.55, 0, 0.75, 0.25)`.

Os tempos são centralizados nos tokens `--motion-duration-quick` (`150ms`),
`--motion-duration-standard` (`240ms`), `--motion-duration-scene` (`460ms`)
e `--motion-duration-exit` (`300ms`). O painel usa feedback rápido para
seleção, botões, listas e modais; o overlay usa entradas mais suaves para
capa, partes, QR, timer, imagens e lower thirds.

Motion só anima mudanças visuais reais e usa `transform` e `opacity`. Listas
podem ter no máximo 16 itens em entrada escalonada, com total inferior a
`400ms`. A cena de vídeo não é animada pelo adaptador: ela aparece sem poster
e a reprodução começa sem aguardar transição.

`src/web/motion.js` é o único adaptador. Ele cancela animações antigas por
elemento ativo, evita trabalho durante polling e oferece fallback CSS quando a
biblioteca não está disponível. `prefers-reduced-motion`, `data-motion="reduced"`
e `data-motion="off"` removem deslocamentos ou desativam o movimento.

Não animar autoplay, play, pause, seek, volume, polling, telemetria, barra de
progresso, HUD prioritário ou comandos do OBS. Movimento nunca será a única
forma de comunicar estado, erro, carregamento ou mídia no ar.

## Referencia Externa De Composicao

O componente [Expandable Cards do Aceternity UI](https://ui.aceternity.com/components/expandable-card)
e usado somente como referencia de composicao para transformar uma linha em um
cartao que revela detalhes e para oferecer uma alternativa de grade. A
implementacao deste projeto e original, feita com HTML, CSS e JavaScript
vanilla, usando o Motion local e fallback CSS.

O modo Lista continua sendo o padrao operacional. O modo Grade e uma
preferencia local isolada por semana, idioma e tipo de reuniao; o modo de
exclusao sempre volta para Lista. Cada cartao possui uma superficie semantica
com `aria-expanded` e `aria-controls`, acoes fora da superficie e no maximo um
cartao expandido por vez. A tecla `Esc` recolhe primeiro o cartao antes de
fechar a Visao geral. Canticos permanecem na ordem editorial e nao sao
recolhidos junto com uma secao.

A mesma linguagem de detalhes pode aparecer nas pre-visualizacoes do programa
e da midia no painel, mas nunca esconde player, barra, notificacoes, indicador
`No ar` ou controles operacionais. O overlay nao recebe expansao estrutural.

Esta referencia nao adiciona dependencia, CDN, fonte, imagem, icone, chamada
de rede ou codigo-fonte do Aceternity ao runtime. Nenhum snippet React, Tailwind,
shadcn ou asset externo e executado ou redistribuido. O site e material de
inspiracao visual nao confiavel para dados e nao recebe informacoes do projeto.

## Do's and Don'ts

Os editores de parte, material QR e mídia mantêm cabeçalho e ações fora de
`.modal-body`, seu único contêiner de rolagem. Salvar indica atividade, bloqueia
envio duplicado e volta a ficar disponível após falha. Erros são anunciados no
formulário sem apagar o conteúdo; uploads pertencem à sessão do editor e são
cancelados ao fechá-lo.

A entrada dos editores usa o botão acionado como origem direcional, com escala
de 0,92 a 1 em 240ms e deslocamento limitado à margem dessa escala. Não é uma
cópia que atravessa a tela: toda a animação permanece dentro da moldura. Detalhes
dos cards usam seta de expansão e entrada curta de opacidade/transform; a saída
é cancelável. Movimento reduzido remove deslocamentos; desligado é imediato.

### Do:

- **Do** reutilizar os tokens existentes e a cor semântica real da seção.
- **Do** tornar o estado ativo, o foco, o carregamento e o erro visíveis.
- **Do** usar Motion somente em mudanças visuais reais e manter fallback CSS.
- **Do** tratar painel e overlay como superfícies diferentes do mesmo sistema.
- **Do** validar leitura, overflow, teclado e toque antes de aceitar uma
  inovação visual.
- **Do** preservar a ordem editorial de partes, imagens, vídeos e cânticos.

### Don't:

- **Don't** transformar o painel operacional em landing page ou dashboard SaaS.
- **Don't** usar gradientes roxos, excesso de cartões, sombras pesadas ou
  ícones aleatórios.
- **Don't** usar idioma, título livre ou URL como identidade de seção.
- **Don't** animar polling, autoplay, seek, volume ou sincronização de vídeo.
- **Don't** colocar controles, navegação ou diagnósticos no overlay do OBS.
- **Don't** copiar ou redistribuir ícones, imagens, fontes ou conteúdo
  proprietário do JW.

## Operacao Avancada

A busca e uma ferramenta de localizacao, nao uma segunda tela de comando. Ela
indexa localmente partes, secoes, canticos, midias, pessoas, lower thirds, QR,
configuracoes e acoes. O resultado prepara ou leva o operador ao controle; nao
coloca uma midia no ar sem uma acao explicita. A paleta usa `textContent`, tem
debounce, limite de resultados, foco, teclado e Escape.

O cartao operacional pode mostrar `PREVIEW` e `PROGRAM` sem duplicar players.
O preview e uma intencao selecionada; o program e o estado real do servidor.
`Take` e uma confirmacao visivel e nunca e acionado por polling. A linha do
tempo mostra a sequencia editorial e duracoes somente quando conhecidas. O
ritmo comeca automaticamente com o primeiro timer, usando `Comentarios
iniciais` como bloco inicial de cinco minutos; pausa congela o calculo e reset
limpa a sessao. O fim do timer conserva a auto-capa existente e prepara apenas
a proxima parte. Cânticos com duracao oficial podem preparar o proximo bloco
perto do fim; duracoes ausentes mantem o HUD indeterminado, sem atraso falso.
`timelineStart` e apenas compatibilidade do servidor e nao aparece na UI. O
checklist e pontual e classifica o OBS como nao verificavel quando nao existe
integracao real.

Gestos de toque sao uma extensao opt-in do preview, desativada por padrao. Os
limiares configuraveis ignoram campos, botoes, controles e arrastos curtos; o
mouse e o teclado continuam sendo caminhos completos. Marcadores de audio sao
condicionais e nunca resultam de analise ou inferencia local.

O rodape do painel e uma faixa editorial discreta para status, versao,
independencia e fonte oficial. Ele nao copia um rodape comercial, nao compete
com o HUD e nao aparece no overlay.

## Limites De Movimento

Busca, checklist, multiview, linha do tempo e estados explicitos podem usar o
adaptador `PanelMotion`. Polling, telemetria, autoplay, `play`, `pause`,
`seek`, volume, o elemento `<video>` e o HUD sao zonas proibidas. As transicoes
comuns usam somente `opacity` e `transform`, sao cancelaveis e respeitam
`prefers-reduced-motion`, `data-motion="reduced"` e `data-motion="off"`.

As cenas continuam exclusivas: video e imagem sao montados sem poster no
overlay e sem esperar animacao. A lista editorial nao e reordenada para
animar; canticos, partes e fallback permanecem na posicao recebida do
servidor. Qualquer efeito novo deve melhorar a localizacao ou a confirmacao,
nao esconder uma acao operacional.
