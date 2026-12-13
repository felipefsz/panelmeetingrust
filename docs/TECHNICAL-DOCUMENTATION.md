# Documentacao tecnica - Painel OBS Reuniao

Este documento descreve a arquitetura local, os contratos entre arquivos e as convencoes de nomes. Ele complementa o `README.md`, que e o guia de uso no dia da reuniao.

## Principios

- O projeto roda somente em `127.0.0.1:9387`; `PANEL_HOST` e reservado para futura rede autenticada, mas qualquer valor fora do loopback ainda e recusado.
- HTML, CSS, JavaScript e PowerShell nativos sao a base. Nao ha React, jQuery, banco de dados, plugin ou dependencia de Node em tempo de execucao.
- Os perfis `low`, `normal` e `full` aplicam presets de animacao, fontes e polling. `custom` usa `settings.performanceOptions`; alterar uma opcao individual no painel seleciona esse perfil automaticamente.
- O painel e a saida do OBS leem o mesmo estado JSON. O painel envia comandos; a saida nunca controla o programa. `BroadcastChannel` e apenas uma otimizacao; o servidor continua sendo a fonte de verdade.
- Conteudo principal e lower thirds sao modos exclusivos: ativar um LT oculta capa, parte ou relogio; ativar uma apresentacao remove todos os LT.
- A versao publica segue semver e hoje e `1.1.0`. O campo interno `version` do JSON e apenas a versao do esquema persistido e pode crescer independentemente.

## Arquivos e responsabilidades

| Arquivo | Responsabilidade |
| --- | --- |
| `Start-Panel.ps1` | Bootstrap e laço principal do servidor HTTP local; a lógica fica nos módulos de `src/server/`. |
| `Start-Panel.cmd` | Atalho Windows para iniciar o servidor e abrir o painel. |
| `Control-Panel.ps1` | Consulta, abertura do painel ou overlay, atualizacao e encerramento seguro de um servidor ativo. |
| `config/source-languages.json` | Perfil central de idioma para URLs WOL/JW, localidade e codigo escrito da publicacao. |
| `src/server/WolCatalog.ps1` | Catalogo bibliografico WOL por idioma. Complementa referencias sem substituir dados da reuniao. |
| `src/server/` | Módulos PowerShell, integração JW, mídia, playlist e servidor de arquivos. |
| `src/web/panel.html` | Estrutura semantica do dock operado dentro ou fora do OBS. |
| `src/web/panel.css` | Aparencia responsiva do dock, incluindo largura estreita de um dock do OBS. |
| `src/web/panel.js` | Renderizacao do estado, botoes, formularios, avisos e reordenacao das secoes. |
| `src/web/overlay.html` | Estrutura 1920 x 1080 consumida pela fonte Navegador do OBS. |
| `src/web/overlay.css` | Telas de capa, parte, relogio e lower thirds; animacoes e adaptacao do texto. |
| `src/web/overlay.js` | Poll local, atualizacao da saida e calculo de encaixe do texto na tela. |
| `src/web/jw-remote.css` | Fontes publicas oficiais, usadas apenas pelo perfil Completo. |
| `.env.example` | Modelo opcional para porta e futura configuração externa; nunca contém segredos. |
| `storage/state.json` | Estado de execucao. E criado e migrado automaticamente; nao e codigo-fonte. |
| `cache/weeks/week-AAAA-SS/<idioma>/midweek/midweek.json` | Cópia de meio de semana validada por semana e idioma. |
| `cache/weeks/week-AAAA-SS/<idioma>/weekend/weekend.json` | Cópia de fim de semana validada por semana e idioma. |
| `cache/weeks/week-AAAA-SS/<idioma>/{midweek,weekend}/*` | Imagens e outras mídias oficiais separadas pelo tipo de reunião. |
| `cache/shared/runtime/` e `cache/shared/covers/` | Runtime reutilizável e capas oficiais separadas. |
| `cache/external/week-AAAA-SS/<idioma>/<midweek|weekend>/<playlist>/` | Mídias manuais e playlists importadas, separadas da fonte oficial e organizadas por semana, idioma, tipo e playlist. |
| `seed/week-2026-36.json` | Semana de contingencia para primeiro uso sem internet. |

## Estado compartilhado

O servidor entrega `GET /api/state`. Todo campo abaixo tem um unico dono: o servidor (`src/server/State.ps1` e `StateUpdates.ps1`). O navegador nunca grava o arquivo JSON diretamente.

| Caminho | Tipo | Significado |
| --- | --- | --- |
| `version` | numero | Versao interna da estrutura persistida. A versao atual e `8`; nao e a versao publica do aplicativo. |
| `revision` | numero | Incrementa a cada mudanca observavel. Os navegadores so redesenham quando ela muda. |
| `meeting` | objeto | Semana selecionada, publicacao, programa e URL oficial. |
| `meeting.publication.theme` | objeto | Paleta calculada da capa: `title` para titulos e `line` para tracos, alem de variantes de contraste. |
| `meeting.program[].study` | objeto/null | Dados opcionais do estudo: livro, capitulo, assunto, titulo, fonte e imagem oficial principal. |
| `overlay.visible` | booleano | Mostra ou oculta somente o conteudo principal: capa, parte ou relogio. |
| `overlay.mode` | texto | `cover`, `part`, `timer` ou `qr`. O valor legado `speaker` ainda e aceito pelo servidor, mas os lower thirds nao dependem dele. |
| `overlay.selectedPartId` | texto | `id` da parte atualmente selecionada/preparada para a prévia do operador. |
| `overlay.activePartId` | texto | `id` da parte que foi colocada no ar; separado da seleção para manter PREVIEW e PROGRAM fiéis. |
| `overlay.performanceMode` | texto | `low`, `normal`, `full` ou `custom`. |
| `overlay.resource` | objeto | Titulo, subtitulo e URL da tela de codigo QR. |
| `overlay.speakers` | lista de 4 objetos | Nome, descricao e preferencia de descricao de cada LT. |
| `overlay.activeSpeakerIndices` | lista de numeros | Slots de LT no ar, de `0` a `3`. Sempre inicia vazio e so e preenchido por uma acao explicita. |
| `timer` | objeto | Modo, duracao, tempo restante, tempo decorrido, status e retorno automatico a capa. |
| `settings.panelScale` | texto | Escala do dock: `small`, `normal` ou `large`. |
| `settings.overlayScale` | texto | Escala independente para o overlay: `small`, `normal` ou `large`. |
| `settings.sectionOrder` | lista | Ordem persistida das secoes do dock. |
| `settings.lowerThirdLayout` | texto | `split` distribui LT ativos igualmente; `manual` usa a posicao de cada slot. |
| `settings.speakerPositions` | lista de 4 textos | Posicao manual de cada LT: `left`, `center` ou `right`. |
| `settings.speakerSlotCount` | numero | Quantidade de editores visiveis no painel: `2` ou `4`. |
| `settings.lowerThirdLongName` | texto | `shrink` reduz a fonte; `grow` preserva a fonte e permite maior altura. |
| `settings.sectionLayout` | objeto | Largura de cada secao: de `1` a `6` divisoes ou `full`. |
| `settings.shortcuts` | lista | Atalhos editaveis com `id`, `action` e `key`; acoes validas incluem capa, parte, navegacao, temporizador, LTs, busca, proxima deixa, reset do ritmo, checklist, multiview e comandos contextuais da midia ativa. |
| `settings.panelTheme` | texto | Tema visual do painel: `light` ou `dark`; nao altera a saida do OBS. |
| `settings.panelVideoEngine` / `overlayVideoEngine` | texto | Player independente em cada tela: `native` ou `plyr`; o padrao atual e `plyr` nos dois. |
| `settings.cacheWeeks` | numero | Quantidade de pastas de semanas preservadas, entre `1` e `52`; o padrao e `3`. |
| `settings.sectionHeight` | objeto | Altura minima por secao (`auto` ou `1` a `4` blocos); a medicao automatica usa somente o conteudo real e nunca reduz a altura necessaria. |
| `settings.performanceOptions` | objeto | Animacoes (`off`, `reduced`, `full`), fontes online e atualizacao rapida no perfil personalizado. |
| `settings.qrPanelEnabled` | booleano | Mostra o cartao opcional de QR na tela inicial. |
| `settings.qrSelectionMode` / `qrPartIds` | texto/lista | Libera todas as referencias reconhecidas ou somente as partes selecionadas. |
| `settings.qrDisplayMode` | texto | `simple` oculta a descricao; `detailed` mostra titulo, descricao e QR. |
| `settings.qrCustomItems` | lista | Materiais personalizados com `id`, `label`, `title`, `subtitle`, `url` e `caption`; sao editaveis no painel e persistidos localmente. |
| `settings.qrInPartEnabled` / `partQrIds` | booleano/lista | Habilita o controle operacional e identifica as partes que exibem QR junto do texto e, quando ativa, da imagem. |
| `settings.partImageHiddenIds` | lista | IDs das partes cuja ilustracao oficial foi ocultada explicitamente; ausencia na lista significa imagem visivel por padrao. |
| `settings.partStudyDetailsIds` | lista | IDs dos estudos biblicos que mostram livro, capitulo, pessoa/assunto e titulo alem do titulo principal da parte. |
| `settings.autoCoverDelaySeconds` | numero | Espera entre o temporizador chegar a zero e a capa entrar no ar, de `0` a `120` segundos. |
| `settings.gridColumns` | numero | Grade solicitada, de `2` a `6`; o navegador calcula uma quantidade efetiva menor se faltar largura. |
| `settings.liveIndicatorStyle` | texto | `dot`, `vivo` ou `live`. |
| `settings.liveIndicatorPosition` | texto | Canto do indicador: `top-right`, `top-left`, `bottom-right` ou `bottom-left`. |
| `settings.nextCueBehavior` | texto | Comportamento de `nextCue`: `preview` prepara a proxima parte; `air` tambem a coloca no ar. O padrao seguro e `preview`. |
| `settings.timelineEnabled` / `multiviewEnabled` / `preflightEnabled` | booleano | Ativam as ferramentas opcionais de operacao sem alterar a reproducao. |
| `settings.touchGestures` | booleano | Habilita gestos opt-in no preview; o padrao e `false`. |
| `settings.touchLongPressMs` / `touchSwipeThreshold` | numero | Limiares dos gestos, limitados pelo servidor para evitar acionamentos acidentais. |
| `settings.waveformMarkers` | texto | `auto` mostra somente marcadores fornecidos por metadados reais; `off` os oculta. |
| `operation.timeline` | objeto | Sessao automatica do ritmo: `sessionId`, `phase` (`idle`, `running`, `paused`, `ready`, `waiting`, `media`, `complete`), `activeItemId`, `expectedItemId`, `startedAt`, `anchorPartId`, `elapsedSeconds`, `completedSeconds`, `actualCompletedSeconds`, `unknownSegmentCount`, `pendingPartId`, `pendingPrepareAt`, `lastTransitionAt` e `lastCompletedPartId`. O HUD nao cria uma revisao por segundo exclusivamente para calcular o ritmo. |
| `activity` | objeto | Auditoria de sincronizacao online, ultima gravacao local e ultima acao do operador. |
| `notifications` | lista | Historico em memoria da sessao atual do servidor; reinicia vazio e conserva ate cem avisos. |
| `lastError` | texto | Ultimo erro que impede atualizar a semana; vazio quando nao ha erro atual. |
| `startup` | objeto | Progresso da sincronizacao inicial em segundo plano: `status`, `progress` e `message`. |
| `video` | objeto | Estado do player de vídeo: `url`, `playing`, `currentTime`, `duration`, `quality`. |
| `video.url` | texto | URL do vídeo atual (obtida via GETPUBMEDIALINKS). |
| `video.playing` | booleano | Indica se o vídeo está reproduzindo. |
| `video.currentTime` | numero | Posição atual em segundos. |
| `video.duration` | numero | Duração total em segundos. |
| `video.quality` | texto | Qualidade selecionada: `1080p`, `720p`, `480p`, `360p` ou `240p`. |
| `weekendMeeting` | objeto | Dados da reunião de fim de semana: `isWeekend`, `talkTitle`, `talkManual`. |
| `weekendMeeting.isWeekend` | booleano | Indica se é sábado ou domingo. |
| `weekendMeeting.talkTitle` | texto | Título do discurso público (configurado manualmente). |
| `weekendMeeting.talkManual` | booleano | Indica se o título foi inserido manualmente. |
| `playlist` | objeto | Estado da playlist importada: `items`, `currentTrack`, `source`. |
| `playlist.items` | lista | Itens da playlist com `id`, `title`, `url`, `thumbnail`, tipo, origem e disponibilidade. |
| `playlist.currentTrack` | numero | Índice da faixa atual. |
| `playlist.source` | texto | Origem: `jwlplaylist` ou `manual`. |

### Auditoria e estado de conexao

`activity.onlineStatus` pode ser `online`, `cached`, `offline` ou `unknown`.

- `lastOnlineSuccess`: ultimo momento em que WOL/JW respondeu e uma semana foi salva.
- `lastOnlineAttempt`: ultima tentativa de consultar uma fonte oficial.
- `lastOnlineError`: erro da tentativa, preservado quando uma copia local assume o lugar.
- `lastLocalSave`: ultima gravacao efetiva do arquivo de estado, inclusive atualizacao do relogio.
- `lastOperatorChange` e `lastOperatorAction`: ultima acao intencional no painel, como programa, temporizador, lower third ou preferencias.

O indicador verde do cabecalho confirma a comunicacao com o servidor local. Ele nao afirma que a internet esta disponivel. O quadro `Fonte` mostra separadamente se os dados vieram online ou da copia local.

## Rotas HTTP

As rotas `/api/*` retornam JSON e aceitam somente `127.0.0.1`. As rotas de
interface e arquivos estáticos retornam HTML, texto ou mídia conforme o caso.

| Rota | Metodo | Corpo | Uso |
| --- | --- | --- | --- |
| `/api/health` | GET | - | Teste simples do servidor. |
| `/api/languages` | GET | - | Lista perfis de idioma, localidade, publicacao e disponibilidade. |
| `/api/state` | GET | - | Leitura do estado inteiro. |
| `/api/state` | POST | `{ "overlay": { ... } }` | Altera selecao, visibilidade, perfil e textos de LT. |
| `/api/settings` | POST | `{ "settings": { ... }, "performanceMode": "low|normal|full|custom" }` | Altera escalas, tema, retencao, ordem, distribuicao visual e perfil sem reenviar o estado do overlay. |
| `/api/notification` | POST | `{ "id": "...", "message": "...", "tone": "info|error" }` | Registra um aviso no historico temporario desta sessao. |
| `/api/refresh` | POST | Opcional: `{ "year": 2026, "week": 37 }` | Atualiza uma semana. Sem corpo usa a semana ISO atual. |
| `/api/timer` | POST | `{ "action": "...", "value": ... }` | Controla temporizador, cronometro e relogio. |
| `/api/speaker` | POST | `{ "action": "toggle", "index": 0 }` ou `{ "action": "set", "indices": [0, 1] }` | Ativa/remover um LT ou publica varios slots juntos; ao ativar, oculta a cena principal. |
| `/api/program` | POST | `{ "action": "add|update|delete", ... }` | Mantem alteracoes locais do programa. |
| `/api/action` | POST | `{ "action": "cover|part|timer|hide|nextCue|timelineStart|timelineReset" }` | Atalho para automacao, Stream Tools ou outro controlador local. `nextCue` respeita a preferencia `preview|air`; o ritmo inicia com o primeiro timer. `timelineReset` continua explicito e `timelineStart` e aceito somente para compatibilidade. |
| `/api/preflight` | GET | - | Checklist pontual de reuniao, cache, fontes, midias locais, oradores, servidor e estado nao verificavel do OBS. |
| `/api/shutdown` | POST | `{}` | Encerra o servidor local de forma controlada; usado pelo menu `[0]`. |
| `/api/video` | POST | `{ "action": "play", "id": "<media-id>" }` | Controla mídia e retorna o estado. Comandos sobre a mídia ativa incluem `sessionId`; telemetria inclui também `commandRevision`. |
| `/api/video/state` | GET | - | Estado observado da mídia ativa. |
| `/api/video/upload` | POST | FormData | Recebe arquivo de vídeo local validado. |
| `/api/meeting-type` | POST | `{ "meetingType": "midweek|weekend" }` | Troca o tipo de reunião selecionado. |
| `/api/import-playlist` | POST | FormData com arquivo `.jwlplaylist` | Importa playlist do JW Library. Extrai itens, imagens e metadados para o painel. |
| `/api/import-playlist/upload` | POST | FormData com arquivo `.jwlplaylist` | Analisa um arquivo escolhido no painel e cria uma revisão. |
| `/api/import-playlist/commit` | POST | `{ "reviewToken": "...", "selectedIds": [] }` | Grava somente os itens selecionados após validação. |

Rotas de interface e arquivos estáticos:

| Rota | Resposta | Uso |
| --- | --- | --- |
| `/` e `/panel.html` | HTML | Painel de controle. |
| `/overlay.html` | HTML | Saída transparente para Browser Source do OBS. |
| `/robots.txt` | texto | Bloqueia indexação por padrão. |
| `/favicon.ico` | ícone ou `204` | Evita 404 próprio do navegador. |
| `/cache/*` | arquivo local | Serve somente cache dentro da raiz permitida. |
| `/unknown` | 404 HTML | Página controlada para rotas de navegador desconhecidas. |
| `/api/unknown` | 404 JSON | Erro estruturado para APIs desconhecidas. |

Para redefinir preferencias, envie `{ "settings": { "reset": "shortcuts|layout|all" } }`. O servidor valida a opcao, incrementa a revisao e nao modifica o programa da semana.

`/api/timer` aceita `start`, `pause`, `reset`, `displayMode`, `setDuration`, `adjust` e `autoCover`. O valor de `adjust` pode ser positivo ou negativo e e limitado pelo servidor. O modo `clock` ignora esses ajustes porque acompanha a hora local.

## Funções de mídia e reunião

### Get-MediaUrl
Busca URL de vídeo via API GETPUBMEDIALINKS.
```powershell
Get-MediaUrl -Pub "sjjm" -Track 1 -Quality "1080p"
```
- `Pub`: Código da publicação (sjjm, mwbv, etc.)
- `Track`: Número da faixa
- `Quality`: 1080p, 720p, 480p, 360p ou 240p (padrão: 1080p)
- Retorna hashtable com URL e metadados

### Get-WeekendWatchtower
Faz scraping da Sentinela para reunião de fim de semana.
```powershell
Get-WeekendWatchtower -Date (Get-Date)
```
- Detecta automaticamente sábado/domingo
- Retorna artigo com parágrafos, imagens e referências
- Cache local para reuso

### Get-WeekendMeeting
Monta estrutura completa da reunião de fim de semana.
```powershell
Get-WeekendMeeting -Date (Get-Date)
```
- Combina discurso público (manual ou automático) com estudo da Sentinela
- Retorna JSON compatível com o formato do painel

### Import-JwlPlaylist
Importa playlist do JW Library (.jwlplaylist).
```powershell
Import-JwlPlaylist -FilePath "caminho/para/arquivo.jwlplaylist"
```
- Extrai itens do SQLite (Location, PlaylistItem)
- Processa imagens UUID-named
- Retorna estrutura para o painel

## DOM do painel

IDs sao contratos entre `panel.html` e `panel.js`; nao devem ser renomeados em apenas um arquivo.

| Grupo | IDs e classes | Papel |
| --- | --- | --- |
| Aplicacao | `.app-shell`, `.app-header`, `.connection-menu`, `#connectionStatus` | Moldura, titulo e menu recolhivel de saude do servidor local. |
| Semana | `.meeting-summary`, `#meetingTitle`, `#meetingScripture`, `#meetingPublication` | Resumo da semana atualmente preparada. |
| Auditoria | `.connection-menu .sync-status`, `#onlineStatusText`, `#lastOnlineUpdate`, `#lastOperatorChange`, `#lastLocalUpdate` | Dados sob o texto `Painel local`; abrem sem ocupar o resumo da semana. |
| Seletor de semana | `.week-picker`, `[data-week-mode]`, `[data-week-pane]`, `#weekYear`, `#weekNumber`, `#weekDate`, `#loadWeek` | Escolha por numero ISO ou data de calendario. |
| Cenas | `.scene-actions`, `.scene-button`, `#showCover`, `#showSelectedPart`, `#hideOverlay`, `#onAirPreview`, `#onAirRibbon` | Alternancia, preview compacto e faixa fixa temporaria da apresentacao principal. Classes `is-active` indicam a cena no ar. |
| Temporizador | `#timerDisplayMode`, `#timerDuration`, `#timerDisplay`, `#timerPresets`, `#showTimer`, `#timerVisibilityToggle` | Controles, estado e chave de exibicao do relogio. |
| Programa | `#programSelect`, `#showProgramPart`, `#programVisibilityToggle`, `#partPreview`, `#programImageToggle`, `#programStudyToggle`, `#programQrToggle`, `#programDialog`, `#confirmDialog` | Selecao, exibicao, chaves independentes de imagem, detalhes do estudo e QR, edicao e confirmacao de partes. |
| Lower thirds | `.speaker-grid`, `.speaker-slot`, `#speakerSlotCount`, `#speakersVisibilityToggle`, `[data-slot-action]`, `[data-speaker-field]` | Dois ou quatro slots editaveis, chave de saida conjunta e botoes individuais. |
| QR | `#resourceSource`, `#showResource`, `#resourceVisibilityToggle`, `#resourceTitle`, `#resourceUrl` | Material QR, chave de saida e campos para uma referencia oficial ou personalizada. |
| Layout LT | `#lowerThirdLayout`, `#lowerThirdLongName`, `[data-speaker-position]`, `#applySpeakerPositionToAll` | Distribuicao, tratamento de nome longo e posicoes manuais. |
| Operacao | `#operationStrip`, `#smartNextCue`, `#meetingTimeline`, `#multiviewPanel`, `#openPreflight`, `#commandPaletteDialog` | Busca, proxima deixa, timeline, preview/program, checklist e atalhos locais; nao duplica player. |
| Preferencias | `#settingsDialog`, `[data-settings-page]`, `#gridColumns`, `#liveIndicatorStyle`, `#liveIndicatorPosition`, `#quickAutoCoverDelay`, `#shortcutList`, `#nextCueBehavior`, `#touchGestures` | Rascunho em categorias; so grava ao enviar `#settingsForm`. |
| Carregamento | `#loadingLayer`, `.loading-card`, `.loading-progress`, `#startupStatus` | Bloqueia cliques duplicados e comunica atualizacao de semana, aplicacao das preferencias e sincronizacao inicial sem travar o listener. |
| Indicador | `#liveIndicator`, `#themeToggle` | Estado real de conteudo no ar e alternancia rapida do tema. |
| Reordenacao | `.dock-sections`, `.dock-section`, `.section-drag-handle`, `.section-resize-handle`, `.dock-placeholder` | Ordenacao e largura de uma a seis divisoes; a altura natural e equalizada com o proximo cartao que cruza as mesmas colunas. |
| Avisos | `#toastRegion`, `.toast`, `.notification-menu`, `#notificationHistoryList` | Ate cinco avisos simultaneos e historico da sessao no cabecalho. |

### Variaveis principais de `panel.js`

| Variavel | Papel |
| --- | --- |
| `elements` | Registro central de elementos do DOM. Evita seletores espalhados pelo codigo. |
| `state` | Ultima copia valida de `/api/state` usada pelo painel. |
| `lastKnownRevision` | Evita redesenhar a interface quando o estado nao mudou. |
| `overlaySaveQueue`, `timerActionQueue`, `settingsSaveQueue`, `outputActionQueue` | Filas Promise que impedem edicoes e comandos de saida rapidos de gravarem fora de ordem. |
| `overlayWritesPending` | Mantem alteracoes otimistas dos campos de LT ate o servidor responder. |
| `textSaveTimers` | Debounce de 260 ms para salvar texto sem uma requisicao por tecla. |
| `weekPickerMode` | Metodo de selecao atual: `number` ou `date`. |
| `reorderState` | Secao, ponteiro e distancia usados pela reordenacao por arraste. |
| `sectionResizeState` | Estado temporario do controle `↔`; so grava ao terminar o gesto. |
| `dockLayoutInitialized` | Evita recalcular a alvenaria a cada atualizacao do temporizador e reduz flicker no painel. |
| `dockResizeObserver` | Observa a altura intrinseca dos cartoes e agenda a grade no proximo quadro, sem zerar os spans durante a medicao. |
| `data-height-rows` / `--section-height-rows` | Altura logica calculada para cada cartao. Antes de medir, `layoutDockMasonry` remove o span anterior, impedindo que altura reservada vire uma nova medida. A grade usa linhas internas de 8 px e ocupa apenas as linhas necessarias para o conteudo, mantendo os cartoes alinhados e sem sobreposicao. |
| `settingsDraft`, `settingsDraftDirty` | Copia temporaria editada no modal; nunca altera o estado persistido antes de Aplicar. |
| `presentationInViewport`, `presentationObserver` | Controlam a faixa compacta `#onAirRibbon`, exibida apenas quando ha conteudo no ar e o cartao de apresentacao saiu da tela. |
| `commandPaletteResults` | lista | Indice local limitado de resultados; renderizado com `DocumentFragment` e texto seguro. |
| `timelineClockTimer` | timer | Reflete o estado do ritmo automatico no cliente sem gravar uma revisao por segundo exclusivamente para o HUD. |
| `touchGestureBindings` | lista | Listeners opt-in do preview; removidos no encerramento e ignoram controles. |

Funcoes com prefixo `render` apenas refletem o estado no DOM. Funcoes `save`, `toggle`, `refresh` e `timerAction` enviam comandos. Funcoes `format`, `normalize` e `isoWeekForDate` nao possuem efeito externo e podem ser testadas isoladamente.

## DOM do overlay OBS

| Grupo | IDs e classes | Papel |
| --- | --- | --- |
| Raiz | `#overlay.overlay` | Controla transparencia total e atributos `data-mode`, `data-content-visible` e `data-has-speakers`. |
| Capa | `#coverScene`, `.cover-layout`, `#coverImage` | Cena opaca 16:9 com data, leitura e capa. |
| Parte | `#partScene`, `#partLayout`, `#sectionIcon`, `#partTitle`, `#studyCopy`, `#partImage`, `#partInlineQr` | Cena de programa com icone oficial, ajuste automatico de texto, estudo detalhado opcional, ilustracao opcional e QR opcional. |
| Relogio | `#timerScene`, `#timerSceneDisplay` | Temporizador, cronometro ou hora atual em tela inteira. |
| Video | `#videoScene`, `#videoPlayer`, `.video-controls` | Player de vídeo com controles (play/pause, volume, qualidade). |
| LT | `#speakerScene`, `#speakerStack`, `.speaker-lane`, `.speaker-card` | Saida exclusiva para pessoas; tres faixas reais impedem sobreposicao no modo manual. |

Cada `.speaker-card` recebe `data-active`, `data-position` e `data-has-description`. A regra `.speaker-rule` e removida automaticamente se nao houver descricao. Em `split`, o atributo `data-count` gera uma, duas, tres ou quatro colunas. Em `manual`, os cards sao colocados em `.speaker-lane` de esquerda, centro ou direita, sem `position: absolute`; dois cards no mesmo lado formam uma coluna legivel.

### Variaveis principais de `overlay.js`

| Variavel | Papel |
| --- | --- |
| `nodes` | Registro dos elementos da saida OBS. |
| `currentState` e `stateRevision` | Estado renderizado e revisao recebida. |
| `isDisplayVisible`, `activeMode`, `activeSignature` | Evitam repetir a animacao da cena principal sem necessidade. |
| `pollTimer`, `clockTimer`, `hideTimer`, `layoutFrame` | Agendamentos cancelaveis para consulta, hora, saida e ajuste de texto. |
| `videoTimer`, `videoState` | Controle do player de vídeo: temporizador de atualização e estado atual. |

`setPresentationVisibility` controla a apresentacao e `renderSpeakers` controla os LT. O servidor garante a exclusividade entre eles, e o seletor CSS do overlay repete essa protecao: mesmo um estado antigo ou inconsistente nao exibe LT sobre capa, programa ou relogio.

## Tokens visuais e nomes CSS

| Token | Uso |
| --- | --- |
| `--month-title`, `--month-primary`, `--month-ink` | Cor escura usada no titulo da capa e nos titulos operacionais. |
| `--month-line`, `--month-line-soft`, `--cover-teal` | Cor do traco da capa e suas variantes para linhas, divisorias e destaques. |
| `--month-soft`, `--month-muted` | Fundos suaves derivados da cor de titulo. |
| `--treasures`, `--ministry`, `--life` | Cores semanticas das tres secoes do programa. |
| `--paper`, `--surface`, `--line`, `--ink`, `--ink-soft` | Superficies e contraste neutro. |
| `--type-scale` | Escala da tipografia do overlay, controlada por `overlayScale`. |
| `body[data-panel-theme="dark"]` | Contraste escuro somente para o painel, com aliases dinamicos que preservam a paleta da apostila. |

Classes de estado usam sempre o prefixo `is-`, como `is-active`, `is-visible`, `is-entering`, `is-hidden`, `is-error` e `is-dragging`. Atributos `data-*` representam dados que mudam, como `data-mode`, `data-section`, `data-layout` e `data-position`. Essa separacao evita que CSS de aparencia seja usado como fonte de verdade.


A funcao `Save-HighResCover` complementa `Save-PublicationCover`: ela tenta uma capa de alta resolucao pelos padroes de CDN e, se necessario, pelo `og:image` da pagina publica da apostila. E usada no pos-processamento da semana para garantir que a parte do Estudo Biblico use a melhor imagem disponivel, mantendo o fallback para a capa do JWPUB ou para a primeira imagem do WOL.

## Manutencao segura

1. Altere primeiro a estrutura em `panel.html` ou `overlay.html`.
2. Atualize o registro `elements` ou `nodes` do JavaScript no mesmo commit.
3. Prefira criar um token CSS quando uma cor ou espacamento e reutilizado em mais de uma regra.
4. Toda nova opcao persistente precisa de tres pontos: valor padrao em `New-DefaultState`, migracao em `Initialize-State` e validacao no endpoint correspondente.
5. Para nova acao externa, valide no PowerShell antes de gravar e documente o JSON nesta pagina e no README.
6. Teste em pelo menos duas larguras: navegador normal e dock estreito do OBS. Depois teste a fonte Browser em 1920 x 1080 com um titulo longo e quatro LT ativos.
7. Teste as tres redefinicoes, tema escuro e `cacheWeeks`; confirme que semanas excedentes e capas sem referencia sao removidas, mas a fonte `jw-icons` permanece.

## Versionamento e Releases

O projeto usa numeracao semantica (`MAJOR.MINOR.PATCH`). A versao publica (e o nome do projeto) vem de um unico lugar, `config/app.json`, e o servidor, o rodape do painel, o console e `/api/health` a leem de la. O campo `version` em `storage/state.json` e uma versao interna do esquema de dados, independente da versao publica.

Versoes aprovadas ficam na pasta `releases/` do repositorio pai:

```
releases/
├── v1.0.0/
│   └── Painel-OBS-Reuniao-v1.0.0.zip
└── ...
```

Para bumpar a versao:
1. Editar `version` em `config/app.json` (unico ponto manual)
2. Rodar `npm run sync:app`: propaga para package.json, package-lock.json, README, docs e o rodape de fallback do panel.html (o User-Agent e o servidor leem o arquivo em tempo de execucao)
3. `npm run test:appinfo` falha se algum arquivo estatico ficar fora de sincronia
4. Criar pasta `releases/vX.Y.Z/` com o ZIP somente apos aprovacao

## Limites e integracao futura

O limite visual e de quatro lower thirds ativos. O cache de semanas e limitado por `settings.cacheWeeks`; em `cache/shared`, a limpeza preserva somente recursos de execucao e capas ainda referenciadas. Integracoes com Stream Tools devem chamar as rotas locais existentes; elas nao precisam simular cliques nem receber acesso a internet.

## Idiomas e convencao de nomes

Codigo, classes, propriedades JSON, rotas, arquivos e pastas usam ingles por compatibilidade com JavaScript, CSS e APIs. Os rotulos apresentados ao operador usam os catalogos `pt-BR` e `en-US`; o idioma do conteudo oficial segue a fonte selecionada. Nao misturar os dois dentro do mesmo contrato: um `id` interno continua estavel mesmo quando o texto visivel e refinado.

O arquivo `config/source-languages.json` guarda os perfis `pt` e `en`: `interfaceLocale`, caminhos do JW/WOL, biblioteca WOL e codigo `writtenLanguage`. Novos idiomas entram como perfis adicionais e recebem um adaptador de parser indicado por `parser`; assim as diferencas de titulos, meses e secoes nao contaminam as rotas nem o layout. O JavaScript usa o atributo `lang` do HTML para formatar data e hora, portanto a localidade da interface pode mudar sem editar as funcoes de relogio.

O projeto e independente e nao possui vinculo com JW.ORG, as Testemunhas de Jeova ou a Watch Tower Bible and Tract Society. Recursos oficiais em cache pertencem aos respectivos titulares e sao obtidos de fontes publicas.

## Catalogo WOL

`WolCatalog.ps1` baixa somente as tabelas publicas de abreviaturas WOL por idioma e grava metadados compactos em `cache/shared/wol-catalog/<idioma>.json`. O catalogo conserva os registros atuais e historicos em escopos separados, valida o idioma antes de ler o cache e nunca armazena HTML nem texto integral dos indices.

O modo `suggest` e o intervalo de atualizacao ficam em Fontes. A atualizacao ocorre em processo separado, preserva o JSON anterior em falha e nao bloqueia a reuniao. Ao concluir, ela complementa somente metadados da semana ativa do mesmo idioma. `off` deixa o comportamento do parser inalterado. A camada apenas adiciona `catalogReference` e metadados a referencias reconhecidas; titulos, URLs, imagens, videos, QR e edicoes manuais continuam prioritarios.

Rotas relacionadas:

- `GET /api/catalog/status`: disponibilidade, idade, idioma, quantidade e diagnosticos.
- `POST /api/catalog/refresh`: solicita atualizacao assincrona em segundo plano.
- `GET /api/sources/status`: inclui o resumo do catalogo junto das fontes.

O runtime nao acessa, copia ou exige Watchtower Library nem arquivos locais proprietarios. Material externo de pesquisa pode orientar fixtures e fallbacks, mas toda entrada de producao deve ser confirmada em HTTPS oficial WOL/JW.

## Mapa dos módulos do servidor

| Módulo (`src/server/`) | Responsabilidade |
|---|---|
| `Util`, `Net`, `Http`, `FilePayload` | Helpers, download com validação de fonte, respostas HTTP e validação de arquivos por assinatura. |
| `State`, `StateUpdates` | Estado padrão, persistência, inicialização e aplicação dos pedidos do painel. |
| `Cache`, `Covers`, `MediaDownload` | Layout do cache (semana/compartilhado/externo), limpeza, capas, cores de tema e cópias locais dos vídeos. |
| `MeetingData`, `MeetingLifecycle`, `Meetings` | Leitura das páginas oficiais, escolha/atualização da reunião e reunião de fim de semana (inclui o catálogo de cânticos). |
| `Timer`, `Timeline`, `TimelineMedia`, `Operation` | Cronômetro, linha do tempo, acoplamento cântico–vídeo e ações de operação. |
| `Console`, `Workers`, `Routes` | Menu do console, workers em segundo plano e roteamento HTTP. |
| `SourceRegistry`, `WolCatalog`, `JwLibrary`, `Media`, `Playlist` | Fontes oficiais, catálogo WOL, JW Library, biblioteca de mídia e importação de playlists. |

`Start-Panel.ps1` contém apenas o bootstrap (caminhos e configuração) e o laço principal; todas as funções vivem nos módulos acima. Para testar uma função isolada, use `tests/import-server-functions.ps1`.

## Interface

`src/web/ui-kit.css` e `ui-kit.js` reúnem tokens e primitivas (popover, menu) adaptadas do Astryx; plano e mapa em `docs/ASTRYX-ADOPTION.md`.

## Linha do tempo e cânticos

- O relógio de um cântico pertence ao vídeo que está **tocando no overlay**: só anda quando o overlay informa `playing`, congela em pausa/carregando e acompanha seeks.
- O segmento conta como cumprido ao atingir `timelineSongCompletePercent` (padrão 90) do vídeo ou ao terminar. Se o cântico sair do overlay antes disso, o relógio para, a fase volta a `ready` e nada é contabilizado.
- Sessões da linha do tempo com mais de 8 horas são zeradas ao iniciar o servidor.
- A lista de cânticos vem do catálogo oficial `sjjm` (CDN), sem limite fixo de números: entradas reais são reconhecidas pelo título numerado, e renditions alternativas são ignoradas. A lista é renovada a cada 6 horas; se a rede falhar, a última lista válida continua em uso e uma nova tentativa ocorre em 10 minutos.
- O catálogo WOL (`WolCatalog.ps1`) é um índice de abreviações de publicações e não contém cânticos.

- Ao **ocultar a cena de uma parte** (`hide` com a parte no overlay), o relógio dessa parte começa com a duração oficial do programa (`timelineAutoStartOnHide`, ativado por padrão). Reexibir e ocultar a mesma parte não reinicia a contagem.
- No fim de semana a ordem é fixa: cântico inicial → discurso público → cântico do meio → estudo de A Sentinela → cântico final, e não há "Comentários iniciais". No meio de semana a duração dos comentários iniciais vem da página oficial ("Comentários iniciais (1 min.)"); `timelineOpeningSeconds` é só o valor de reserva.
- O botão "Mostrar próxima parte" (card da linha do tempo) é um atalho para a cena de "Parte selecionada" e vira "Ocultar parte" enquanto ela está no ar.

## Mídias locais

Depois que a semana carrega, um worker em segundo plano baixa os vídeos oficiais (cânticos e vídeos de parte) para `cache/shared/media/`, com um arquivo `.json` de metadados ao lado de cada um. O nome do arquivo inclui um hash do caminho da URL, então um vídeo recodificado nunca reaproveita uma cópia antiga. A reprodução usa a cópia local quando ela existe e é válida; sem cópia, usa o endereço oficial. O progresso (percentual e tempo estimado) aparece como notificação no painel. Só hosts `jw-cdn.org` por HTTPS são aceitos, redirecionamentos para outros hosts são recusados e o conteúdo é validado por assinatura antes de ser publicado. Pode ser desligado em Configurações (`mediaDownloadEnabled`). Cópias não referenciadas por nenhuma semana em cache e com mais de 14 dias são removidas.

## Capas

Capas são validadas por assinatura ao serem lidas e ao iniciar o servidor (arquivos vazios, parciais ou páginas de erro são apagados). Se a capa de uma reunião não existir mais, a reunião passa a usar a primeira imagem do artigo, ou nenhuma, e o cache da reunião deixa de ser considerado atual para que a próxima atualização baixe a capa de novo.


## Estado da migração Rust — mídia e vídeo

O backend Rust implementa comandos de vídeo e telemetria por sessão, upload binário validado e operações básicas da biblioteca manual. A importação `.jwlplaylist` continua explicitamente indisponível (HTTP 501); não tratar a rota declarada como funcionalidade portada. A remoção de itens manuais não apaga arquivos físicos nesta versão para evitar apagar arquivos compartilhados.
