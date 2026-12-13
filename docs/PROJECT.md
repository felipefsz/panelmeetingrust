# Painel OBS - Documentação Completa do Projeto

## Visão Geral

- **Nome do Projeto**: Painel OBS - Reunião do Meio de Semana e Fim de Semana
- **Versão Atual**: 1.1.0
- **Objetivo**: Painel local para OBS Studio exibir conteúdo de reuniões
- **Público‑alvo**: Condutores de reuniões nas congregações
- **Principais Funcionalidades**:
  - Reunião de meio de semana
  - Reunião de fim de semana
  - Reprodutor de vídeo
  - códigos QR
  - Timer
  - Lower thirds
  - Importação de playlist da JW Library
  - Busca local e operação assistida (próxima deixa, timeline, multiview e checklist)
- **Tecnologias**: PowerShell (backend) + HTML/CSS/JS (frontend), sem frameworks de runtime; npm é usado somente para validação e testes
- **Porta**: 9387 (apenas loopback, 127.0.0.1)
- **Repositório**: `<repo-root>`

## Arquitetura

```
+-----------+      HTTP      +-----------+      polling + BC opcional    +-----------+
| panel.html| <------------> | Start-    | <-----------------------> | overlay   |
|  + JS/CSS |   POST/GET    | Panel.ps1|                         | .html +   |
+-----------+      API      +-----------+                         | JS/CSS    |
        ^                                                    ^
        |                                                    |
        +-------------------- cache/ -----------------------+
```

**Responsabilidades dos Componentes**
- `Start-Panel.ps1`: bootstrap e laço principal; servidor HTTP, estado, sincronização WOL, cache e resolução de URLs vivem em `src/server/*.ps1`
- `WolCatalog.ps1`: metadados bibliográficos WOL por idioma, usados apenas para complementar referências reconhecidas
- `panel.html` + `panel.js` + `panel.css`: dock de controle (OBS custom dock ou navegador)
- `overlay.html` + `overlay.js` + `overlay.css`: fonte de navegador OBS (saída visual)
- `vendor/plyr/`: reprodutor de vídeo offline (MIT)
- `vendor/qrcode/`: gerador de QR code offline (MIT)

**Fluxo de Dados**
1. painel → `POST /api/state` → servidor → salva em `state.json`
2. servidor → `GET /api/state` → todos clientes leem estado atual

**Fluxo de Vídeo**
- arquivo/URL → upload para `cache/weeks/` ou `cache/external/`
- ação `videoAction play` → servidor grava o estado → overlay Plyr reproduz; BroadcastChannel apenas acelera a atualização

**Estratégia de Cache**
- `cache/weeks/` : dados e mídias oficiais, separados em `midweek/` e `weekend/` por idioma e semana
- `cache/external/` : mídias manuais e playlists importadas, separadas da fonte oficial
- `cache/shared/runtime/`: logos, fontes e runtime; `cache/shared/covers/`: capas reutilizáveis
- `state.json` : estado em tempo de execução

## Instalação

### Requisitos
- Windows 10 ou superior
- PowerShell 5.1 ou superior
- .NET Framework 4.5 ou superior
- Espaço livre ≈ 100 MB
- Conexão à internet para primeira sincronização

### Passos de Instalação
1. Extrair o conteúdo para `<repo-root>`.
2. Dar duplo‑click em `Start-Panel.cmd`
3. Servidor inicia na porta 9387
4. Navegador abre automaticamente `panel.html`

### Configuração no OBS
1. **Tools → Docks → Custom Browser Docks** → adicionar `http://127.0.0.1:9387/panel.html` (controle)
2. **Sources → Browser Source** → adicionar `http://127.0.0.1:9387/overlay.html` (saída)
3. Definir resolução 1920×1080

### Primeira Execução
- Servidor busca automaticamente dados da semana corrente, exibe barra de progresso

### Modo Offline
- Dados em cache funcionam sem internet; nova semana requer conexão para sincronizar

## Uso Diário

1. **Iniciar servidor** – executar `Start-Panel.cmd`; janela PowerShell inicia e indica porta 9387.
2. **Verificar status** – painel mostra “online” ou “cached” no canto superior direito.
3. **Navegar semanas** – inserir número ISO da semana ou data calendário; painel carrega programa correspondente.
4. **Exibir partes do programa** – selecionar parte na lista para mostrar no overlay.
5. **Mostrar QR codes** – botão “QR” gera código para recursos da parte selecionada.
6. **Utilizar timer** – escolher modo *contagem regressiva*, *cronômetro* ou *relógio*; iniciar/pausar com `Space`.
7. **Controlar lower thirds** – escolher entre 2 ou 4 slots; preencher títulos e subtítulos.
8. **Exibir/ocultar no OBS** – tecla `Esc` oculta overlay; `C` e `P` alternam cobertura e parte.
9. **Importar playlist JWL** – o fluxo analisa arquivos `.jwlplaylist`, preserva mídia interna e resolve referências oficiais quando possível.
10. **Reproduzir vídeos** – selecionar vídeo da cache ou upload externo; o painel controla a reprodução e o Plyr do overlay fica sem controles visíveis no OBS.
11. **Alternar reunião** – detector automático troca entre meio‑semana e fim‑de‑semana conforme data.
12. **Atalhos de teclado** – `C` = capa, `P` = parte, setas = navegação, `Space` = play/pausar, `Esc` = esconder overlay.
13. **Encerrar servidor** – escolher opção `0` no menu CLI ou fechar janela PowerShell.

## Configurações

### Geral
- **Perfil do computador** – Leve | Normal | Completo | Personalizado
- **Fonte do painel** – Pequena | Normal | Grande
- **Fonte da tela OBS** – Pequena | Normal | Grande
- **Tema do painel** – Claro | Escuro
- **Semanas no cache** – 3‑52 (padrão 3)
- **Qualidade de vídeo** – 240p | 360p | 480p | 720p | 1080p (padrão)
- **Atraso para mostrar capa** – 0‑120 s

### Painéis
- **Mostrar/Ocultar seções** – Apresentação, Temporizador, Programa, Lower thirds, Códigos QR

### Grade e painel
- **Colunas** – 2‑6
- **Altura mínima por cartão** – auto, 1‑4 blocos

### Lower thirds
- **Slots** – 2 ou 4
- **Distribuição** – Automática ou Manual
- **Nomes longos** – Reduzir fonte ou aumentar altura

### Códigos QR
- **Ativar/Ocultar cartão**
- **Modo** – Simples ou Detalhado
- **Gerenciar materiais** – Adicionar, Editar, Excluir
- **Filtrar por parte** – seleção por segmento do programa

### Atalhos
- **C, P, setas, Espaço, Esc**
- **Editáveis** – configurados no estado persistido pelo painel

### Restaurar
- **Atalhos** – restaura apenas teclas
- **Ordem e grade** – restaura posições dos cartões
- **Todas as configurações** – restaura tudo + limpa cache

## Estrutura de Arquivos

```
painel-obs-reuniao/
├── Start-Panel.ps1          # Servidor principal, roteamento API, gestão estado
├── Start-Panel.cmd          # Atalho Windows, inicia PowerShell com perfil correto
├── Control-Panel.ps1        # Interface CLI para comandos administrativos
├── README.md                # Guia de uso rápido para operadores
├── AGENTS.md                # Guia de contribuidores e agentes
├── CLAUDE.md                # Entrada curta para Claude Code
├── LICENSE                  # Licença do código original
├── SECURITY.md              # Práticas e reporte de segurança
├── THIRD-PARTY-NOTICES.md   # Licenças e limites de terceiros
├── .editorconfig            # Convenções de edição
├── .env.example             # Variáveis futuras, sem segredos
├── package.json              # Scripts de validação e testes
├── package-lock.json         # Dependências de desenvolvimento fixadas
├── docs/                    # Documentação detalhada do projeto
│   ├── TECHNICAL-DOCUMENTATION.md  # Contratos, dependências e arquitetura
│   ├── ROADMAP.md             # Roadmap de versões e funcionalidades
│   └── PROJECT.md             # Documentação completa do projeto
│
├── config/
│   └── source-languages.json  # Definições de idioma e perfis de legendas
│
├── seed/
│   └── week-2026-36.json     # Dados de semana de contingência para testes
│
├── storage/
│   └── state.json           # Estado em tempo de execução, sincronizado via BroadcastChannel
│
├── cache/
│   ├── weeks/                # Vídeos e assets das semanas cacheados
│   ├── shared/               # Logos, ícones e imagens comuns
│   └── external/             # Vídeos enviados pelo usuário
│
├── releases/
│   └── v1.0.0/               # Versão estável inicial
│
└── src/
    ├── server/               # Módulos PowerShell e servidor de arquivos
    └── web/
        ├── panel.html        # Interface de controle (dock OBS ou navegador)
        ├── panel.js          # Lógica UI, chamadas API ao servidor
        ├── panel.css         # Estilos visual da área de controle
        ├── overlay.html      # Fonte de navegador OBS (exibição pública)
        ├── overlay.js        # Atualiza overlay conforme estado via BroadcastChannel
        └── overlay.css       # Estilos do overlay visível no OBS
    ├── jw-remote.css         # Fontes específicas do perfil Completo
    ├── project-notice.txt    # Aviso de independência de JW.org
    └── vendor/
        ├── qrcode/           # Gerador QR offline (MIT)
        └── plyr/             # Player de vídeo offline (MIT)
            ├── plyr.min.js
            ├── plyr.css
            └── plyr.svg
```
- Dados em cache funcionam sem internet; nova semana requer conexão para sincronizar

## 7. APIs e Rotas HTTP

Principais rotas HTTP; o contrato completo e os tipos de resposta estão em
`docs/TECHNICAL-DOCUMENTATION.md`:

### GET /api/health
- Propósito: Verificação de saúde
- Resposta: `{ ok: true, appId, port, releaseVersion, apiVersion, schemaVersion, capabilities }`

### GET /api/state
- Propósito: Obter estado completo
- Resposta: objeto completo de estado

### GET /api/languages
- Propósito: Listar idiomas disponíveis e metadados de conteúdo

### GET /api/video/state
- Propósito: Obter o estado compacto de reprodução

### GET /api/sources/status
- Propósito: Obter o diagnóstico das fontes e fallbacks

### GET /api/catalog/status
- Propósito: Obter o estado do catálogo WOL

### POST /api/catalog/refresh
- Propósito: Solicitar atualização do catálogo WOL em segundo plano

### POST /api/state
- Propósito: Atualizar estado do overlay
- Corpo: `{ overlay: { visible, mode, selectedPartId, resource, speakers, ... } }`

### POST /api/notification
- Propósito: Adicionar notificação
- Corpo: `{ id, message, tone }`

### POST /api/settings
- Propósito: Atualizar configurações
- Corpo: `{ settings: { ... }, performanceMode, reset }`

### POST /api/timer
- Propósito: Ações do timer (start, pause, reset, setDuration, adjust, autoCover, displayMode)

### POST /api/speaker
- Propósito: Alternar lower thirds
- Corpo: `{ action: 'toggle'|'set', index, indices }`

### POST /api/program
- Propósito: Adicionar/editar/excluir partes do programa
- Corpo: `{ action: 'add'|'update'|'delete', id, ... }`

### POST /api/action
- Propósito: Ações principais do overlay
- Corpo: `{ action: 'cover'|'part'|'timer'|'qr'|'speaker'|'hide', ... }`

### POST /api/refresh
- Propósito: Atualizar reunião
- Corpo: `{ year, week }` (opcional)

### POST /api/video
- Propósito: Controle de vídeo
- Corpo: `{ action: 'play'|'stop'|'pause'|'resume'|'sync'|'volume'|'seek', ... }`

### POST /api/video/upload
- Propósito: Upload de arquivo de vídeo local
- Corpo: `{ filename, data (base64) }`

### POST /api/meeting-type
- Propósito: Selecionar `midweek` ou `weekend`

### POST /api/import-playlist/upload
- Propósito: Analisar playlist escolhida e criar uma revisão

### POST /api/import-playlist/commit
- Propósito: Persistir somente os itens selecionados da revisão

### POST /api/import-playlist
- Propósito: Importar playlist da JW Library
- Corpo: `{ path }` (caminho para .jwlplaylist)

### GET /cache/*
- Propósito: Servir arquivos cacheados
- Validação de caminho: deve estar dentro da raiz cache

### Rotas estáticas
- `/` e `/panel.html`: painel de controle
- `/overlay.html`: saída para Browser Source do OBS
- `/robots.txt`: bloqueio de indexação
- `/favicon.ico`: ícone local ou resposta `204`
- Rotas desconhecidas: 404 HTML; `/api/*` desconhecidas: 404 JSON

## 8. Funções Backend PowerShell

Principais funções:

### Vídeo
- `Get-MediaUrl`: Resolve mídia oficial via API JW
- `Resolve-JWLank`: Analisa URL finder JW.org com parâmetro lank
- `Save-PublicationCover`: Extrai capa de JWPUB
- `Get-StudyCoverFromJwpub`: Extrai capa de livro de JWPUB
- `Import-JwlPlaylist`: Analisa ZIP+SQLite de `.jwlplaylist`

### Meeting
- `Get-IsoWeekIdentity`: Calcula semana ISO atual
- `Get-MeetingData`: Faz scraping da página da reunião WOL
- `Get-StudyDetails`: Faz scraping da página de estudo individual
- `Get-WeekendMeeting`: Obtém dados da reunião de fim de semana
- `Get-WeekendWatchtower`: Obtém artigo de estudo Watchtower

### State
- `New-DefaultState`: Cria objeto de estado padrão
- `Initialize-State`: Carrega e valida `state.json`
- `Set-ActiveMeeting`: Troca reunião ativa
- `Save-State`: Persiste estado em disco

### Cache
- `Remove-OldWeekCache`: Limpa pastas de semanas antigas
- `Remove-UnusedWeekAssets`: Remove imagens não usadas da semana
- `Remove-UnusedSharedCache`: Limpa capas não utilizadas
- `Save-RemoteAsset`: Baixa e salva arquivo externo
- `Get-WeekCacheDirectory`: Obtém/cria caminho de cache da semana

## 9. Frontend

Estrutura principal:

### panel.js
- Estado: objeto completo recebido do servidor
- `request()` helper: fetch seguro com parsing JSON
- `renderState()`: renderiza UI a cada atualização de estado
- `loadState()`: poll `/api/state` a cada 260‑650 ms
- Padrão de rascunho de Settings: alterações só aplicam ao clicar em “Aplicar”
- `localStorage`: salva tema, ordem de seções, etc.
- Módulos chave: `renderProgramOptions()`, `renderPartPreview()`, `renderMediaSource()`, `renderVideoPlayer()`, `openFullscreenModal()`, `videoAction()`, `sendOutputAction()`, `togglePresentation()`, `videoBC` (BroadcastChannel)

### overlay.js
- Loop principal `poll()` a cada 200 ms
- `setPresentationVisibility()`: mostra/oculta overlay
- `videoSyncTimer`: intervalo 1 s envia sync ao servidor
- `BroadcastChannel`: recebe controle do panel
- Cenas principais: `coverScene`, `partScene`, `timerScene`, `qrScene`, `speakerScene`, `videoScene` (usa Plyr)

### Fluxo de Dados
1. Panel poll `/api/state` (260‑650 ms)
2. Servidor devolve estado atual
3. `renderState()` atualiza DOM
4. Ação usuário → POST → servidor grava → próximo poll traz novo estado
5. Sync vídeo: BroadcastChannel + intervalo 1 s → `/api/video` sync

## 10. Vídeo Player

Documenta arquitetura completa de vídeo.

### Componentes
- Plyr (vendor/plyr/): reprodutor de vídeo, MIT, 150KB, offline
- BroadcastChannel: sincronização direta entre painel e overlay (mesma origem)
- Reprodução em duas camadas: overlay (OBS) + modal fullscreen no painel (fallback)

### Fluxo
1. Usuário escolhe arquivo local ou URL
2. panel.js: arquivo → base64 → POST /api/video/upload → URL pública
3. Usuário clica play
4. panel.js: POST /api/video {action: "play", url, title, poster}
5. Servidor: armazena em $script:State.overlay.video
6. overlay.js: poll detect video.url → initOverlayPlyr() → Plyr source = url → play()
7. A cada 1s: Plyr envia {action: "sync", currentTime, duration, playing} via POST
8. Panel: renderVideoPlayer() exibe tempo a partir do sync
9. Botões do painel: BroadcastChannel → overlay Plyr executa comando
10. Seek: Plyr.currentTime = newTime

### Modal fullscreen no painel
- Usa o engine selecionado em Gráficos; o painel permanece permanentemente mudo
- Sincroniza play/pause, seek, posição e volume do overlay via BroadcastChannel; a prévia local permanece sem áudio
- Exibe poster + título + tempo quando nenhum vídeo em reprodução

### Configuração overlay Plyr
- controls: ['play-large','play','pause','restart','progress','current-time','duration','mute','volume','fullscreen']
- autoplay: true
- clickToPlay: true
- seekTime: 10
- fullscreen: {enabled: false}

### Sincronização de volume
- Painel: slider → videoAction("volume", {volume: N})
- Servidor: armazena em $script:State.overlay.video.volume
- Overlay: render() poll → plyrOverlay.volume = N/100
- Bidirecional: mudança de volume no overlay → /api/video sync → mini-player do painel

### Qualidade de vídeo
- Configurações: videoQuality (1080p,720p,480p,360p,240p)
- Padrão: 1080p
- Servidor: Resolve-JWLank usa essa qualidade
- Cliente: sem selector, usa 1080p padrão

## 11. Cache e Estado

### Estado persistido (state.json)
- Local: storage/state.json
- Formato: JSON, version 8
- Atualizado: a cada chamada Save-State()
- Lido: Initialize-State()

### Cache de semanas
- Local: `cache/weeks/week-YYYY-SS/<idioma>/midweek/midweek.json` ou `weekend/weekend.json`
- Conteúdo: `midweek/midweek.json` ou `weekend/weekend.json`, imagens e thumbnails validados por idioma
- limpeza: Remove-OldWeekCache mantém últimas N semanas (config: cacheWeeks)

### Cache compartilhado
- Local: cache/shared/runtime/ e cache/shared/covers/
- Conteúdo:
  - cover-IDIOMA-YYYYMM-jwpub.jpg: capa de apostila
  - mwb-IDIOMA-YYYYMM.jwpub: apostila baixada (temporária)
  - jw-logo.svg: logo JW (Ensure-JwLogoCache)
  - jw-icons-all-ad2eb6a.woff: fonte de ícones JW
  - study-cover-IDIOMA-DOCID.jpg: capas de estudo

### Cache externo
- Local: cache/external/
- Conteúdo: arquivos de mídia enviados e playlists importadas
- Nomeação: identificadores gerados pelo servidor
- Retenção: acompanha a política de semanas configurada

### Estado em memória
- $script:State: objeto completo
- $script:State.overlay.video: estado do vídeo (url, poster, duration, currentTime, playing, title, volume)
- $script:State.meeting: reunião atual (partes do programa, publicação, tipo)
- $script:State.settings: todas config
- $script:State.overlay.resource: material QR
- $script:State.overlay.speakers: 4 slots lower‑third
- $script:State.activity: status sync, último online
- $script:State.notifications: mensagens toast

## 12. Bugs Conhecidos e Fixes

### Bug 1: Vídeo aparece no overlay mas não pode ser fechado
- Sintoma: vídeo toca ao iniciar servidor, usuário não consegue fechar
- Causa raiz: overlay.video não resetado em Initialize-State
- Fix: Reset overlay.video (url, poster, duration, playing, title) em Initialize-State e Set-ActiveMeeting

### Bug 2: Modal fullscreen sempre visível
- Sintoma: <div id="videoFullscreenModal"> sempre visível
- Causa raiz: CSS .video‑fullscreen‑modal {display: flex} sobrescrevia [hidden]
- Fix: Adicionado [hidden] {display: none !important} e removido display:flex

### Bug 3: Mini‑player sempre visível
- Causa raiz: .video‑mini‑player {display: flex} sem regra [hidden]
- Fix: [hidden] override

### Bug 4: Play não funciona com URL direta
- Sintoma: POST /api/video rejeita URLs
- Causa raiz: handler aceitou apenas pub+track
- Fix: Adicionado branch que aceita url+title+poster diretamente

### Bug 5: Vídeos da apostila não detectados
- Sintoma: regex data‑jsonurl não corresponde HTML WOL
- Causa raiz: mudança de formato WOL
- Fix: Fallback para data‑video formato alternativo

### Bug 6: Capítulo duplicado "27 capítulo 27"
- Causa raiz: chapter e subject continham "capítulo 27"
- Fix: chapter agora setado para subject completo se for "capítulo N"

### Bug 7: LANK URLs não resolviam
- Causa raiz: handler não parseava formato lank=
- Fix: Implementado Resolve-JWLank() que faz GETPUBMEDIALINKS

### Bug 8: blob: URLs locais não funcionavam no overlay
- Causa raiz: blob URLs são locais ao painel, overlay contexto diferente
- Fix: Upload base64 ao servidor, retorna URL pública

### Bug 9: Dois players dessincronizados
- Causa raiz: painel e overlay podiam manter instâncias com comandos divergentes
- Fix atual: engines independentes, estado do servidor como fonte de verdade e BroadcastChannel apenas como aceleração

### Bug 10: Plyr no overlay não clicável
- Fix: clickToPlay: true, controls configurados

### Bug 11: JSON.parse error em videoAction
- Causa raiz: servidor retornava corpo vazio
- Fix: resp.text() + try/catch ao parsear

### Bug 12: Vídeo time não sincronizava
- Causa raiz: ação sync não incrementava revision, painel ignorava update
- Fix: Painel atualiza videoState em todo poll se video.url existe, mesmo sem mudança de revision

### Bug 13: Thumbnail URL jw.org/thumbnail extraído
- Fix: Adicionado filtro "thumbnail" e "/publication/" no regex

## 13. Roadmap Futuro

### Fase 1 - Concluída (v1.0.0)
- Reunião de meio de semana completa
- Timer, lower thirds, QR codes
- Capa, programa, parte
- Cache local

### Fase 2 - Concluída (v1.0.0)
- Vídeo player com Plyr
- Reunião de fim de semana (Sentinela)
- Importação JWLPLAYLIST
- Upload de vídeos locais
- BroadcastChannel sync

### Fase 3 - Próxima (versão futura)
- [ ] JW Library-like interface: seleção de publicações, navegador de Bíblia
- [ ] Notas de estudo da Bíblia
- [ ] Galeria de imagens por parte
- [ ] Áudio de músicas via API
- [ ] Sincronização de áudio com marcadores
- [ ] Modo apresentação (slides com texto + mídia)
- [ ] Player de áudio para cânticos (sem vídeo)
- [ ] Legendas automáticas (VTT do JW)

### Fase 4 - Médio Prazo
- [x] Interface e conteúdo base em português e inglês
- [ ] Perfis adicionais de idioma conforme disponibilidade oficial
- [ ] Perfil dinâmico baseado no dia da semana
- [ ] Configurações avançadas de tema
- [ ] Atalhos customizáveis
- [ ] Histórico expandido
- [ ] Exportação para JW Library (.jwlplaylist)
- [ ] Picker de data no calendário
- [ ] Modo de apresentação automática (timer + slides)

### Fase 5 - Longo Prazo (v2.0.0+)
- [ ] JW Library-like completo
- [ ] Notas pessoais por reunião
- [ ] Compartilhamento em rede local
- [ ] Multi-monitor (projetor + TV)
- [ ] Plugin system
- [ ] Temas customizáveis
- [ ] Múltiplas congregações

## 14. Guia para IA

### Project Quick Start
- Path: `<repo-root>`
- Current version: 1.1.0
- Port: 9387
- Language: PowerShell (backend), HTML/CSS/JS (frontend)
- No runtime frameworks; npm is used for checks and tests only

### If user asks to "add a new feature"
1. Check section 9 for existing patterns
2. Backend: add route in Handle-Request
3. Frontend: add to panel.js or overlay.js
4. Test in browser

### If user asks to "fix a bug"
1. Check section 12 for known bugs and fixes
2. If not in list, trace from panel.js → Start-Panel.ps1 → overlay.js
3. Common causes: CSS [hidden] overrides, async/timing, JSON parsing

### If user asks to "add a new setting"
1. New-DefaultState function in src/server/State.ps1
2. Add to settings object
3. Add migration in Initialize-State
4. Add to Update-SettingsFromRequest validation
5. Add UI in panel.html settings dialog
6. Add to panel.js settings load/save

### If user asks to "add a new API route"
Template in src/server/Routes.ps1 Handle-Request:
```powershell
if ($path -eq '/api/YOUR_ROUTE' -and $method -eq 'POST') {
    $incoming = (Get-RequestBody -Request $request) | ConvertFrom-Json
    # Your logic here
    Send-JsonResponse -Context $Context -Value ([pscustomobject]@{ ok = $true })
    return
}
```

### If user asks to "update version"
1. Edit `version` in config/app.json (the only manual step; the server, health route, panel footer and User-Agent read it at runtime)
2. Run `npm run sync:app` to propagate it to package.json, package-lock.json, README.md, docs and the panel.html fallback
3. Create new release folder: releases/vX.Y.Z/
4. Run backup script: Compress-Archive

### Common Pitfalls
- CSS `display: flex` overrides `[hidden]` attribute - always add [hidden] override
- O servidor é a fonte de verdade; BroadcastChannel só acelera a atualização entre painel e overlay
- blob URLs only work in same browser context - upload to server
- Empty server response causes JSON.parse error - use resp.text()
- WOL is SPA - HTML scraping only, no JSON API
- JW.org LANK URLs need GETPUBMEDIALINKS resolution

### Key File Locations
| Functionality | File |
|---|---|---|
| Main state and HTTP routes | `src/server/State.ps1`, `StateUpdates.ps1`, `Routes.ps1` |
| Source registry | `src/server/SourceRegistry.ps1` |
| WOL bibliography catalog | `src/server/WolCatalog.ps1` |
| Meeting and Watchtower parsers | `src/server/Meetings.ps1` and `MeetingData.ps1` |
| Playlist import | `src/server/Playlist.ps1` |
| Media library and uploads | `src/server/Media.ps1` |
| Panel UI | `src/web/panel.html`, `src/web/panel.js`, `src/web/media-panel.js` |
| OBS overlay | `src/web/overlay.html`, `src/web/overlay.js` |

### Testing Checklist
1. Start server → panel opens, overlay available at /overlay.html
2. Show cover → overlay shows week cover
3. Select part → overlay shows part
4. Start timer → overlay shows countdown
5. Show QR → overlay shows QR
6. Play video → overlay shows video, mini-player in panel syncs
7. Test pause, seek, volume and source changes.
8. Stop server → everything stops.

### Critical Rules
- Never commit state.json or cache/ to git
- Never modify vendor/ files manually
- Always test in both regular browser and OBS browser source
- Always use the `hidden` attribute plus a CSS override for toggleable elements.
- Keep source identity, cache paths and user state validated before replacing data.


### Rust — rotas de vídeo e mídia (Etapas 61–66)

- `POST /api/video`: play, pause, resume, seek, volume, setTitle, stop e telemetria com sessão/revisão.
- `POST /api/media`: save, delete e deleteMany para biblioteca manual.
- `POST /api/media/upload` e `POST /api/video/upload`: upload binário com validação de assinatura.
- `POST /api/import-playlist`, `/upload` e `/commit`: respondem 501 até a migração fiel do parser JW Library; não alteram dados.
