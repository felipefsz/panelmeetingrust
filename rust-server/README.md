# MeetingPanel — servidor local Rust

Servidor Axum em migração incremental. O backend PowerShell original permanece no projeto e continua sendo a referência operacional até a migração integral.

## Rotas implementadas parcialmente

- `GET /api/health` — identidade e versão lidas de `config/app.json`.
- `GET /api/state` e `POST /api/state` — leitura e atualização parcial do overlay.
- `GET /api/ws` — snapshot inicial e eventos de estado em tempo real.
- `POST /api/timer` — comandos do temporizador e atualização em tempo real.
- `POST /api/action` — ações de apresentação, timer, lower thirds e controles iniciais da timeline.
- `POST /api/speaker` — seleção/alternância de lower thirds.
- `POST /api/program` — adicionar, editar e excluir partes.
- `POST /api/settings` — merge de configurações.
- `POST /api/notification` — inclusão de notificações.
- `POST /api/media/download` — download validado de mídias oficiais para cache local.
- `GET /api/media/library` — consulta a biblioteca oficial e a coleção de mídias personalizadas separadamente.
- `POST /api/media/library` — reconstrói a biblioteca oficial derivada da reunião e persiste seus metadados editoriais.
- `GET /api/preflight` — diagnóstico inicial, ainda parcial.
- `GET /api/languages` — perfis de idioma lidos de `config/source-languages.json`.
- Arquivos estáticos de `src/web` e cache em `/cache`.

## Execução de desenvolvimento

Na raiz do projeto:

```bash
cargo run --manifest-path rust-server/Cargo.toml
```

Por padrão, escuta somente em `127.0.0.1:3210`, usa `storage/state.json`, serve `src/web` e serve `cache/` em `/cache/`.

Variáveis opcionais: `MEETINGPANEL_HOST`, `MEETINGPANEL_PORT`, `MEETINGPANEL_ROOT`, `MEETINGPANEL_STATE_FILE`, `MEETINGPANEL_WEB_DIR`, `MEETINGPANEL_CACHE_DIR` e `RUST_LOG`.

## WebSocket

Endpoint: `ws://127.0.0.1:3210/api/ws`. Envia snapshot inicial e estado atualizado após comandos HTTP e mudanças do temporizador. Comandos entram por HTTP; o WebSocket distribui atualizações.

## Testes

```bash
cargo test --manifest-path rust-server/Cargo.toml
```

Também existe uma verificação estática de contratos executável com Node:

```bash
npm run test:rust-contract
```

A verificação estática não substitui `cargo check` nem `cargo test`.

## Atenção

**Não use o servidor Rust isoladamente em uma reunião real ainda.** Não foram migrados integralmente: carregamento/preparação automática da semana, fontes oficiais, cronograma completo da timeline, mídias/vídeos, uploads gerais, downloads, catálogos JW/WOL, playlists, idiomas, shutdown e integração completa com OBS. `preflight` não verifica conexão real com OBS.

Não configure `MEETINGPANEL_HOST=0.0.0.0` para uso por celular antes de implementar autenticação, validação de origem e controles de acesso LAN.

## Aplicativo final sem terminal

`cargo run` é somente uma forma de desenvolvimento. A distribuição final será um aplicativo desktop que gerencia o servidor Rust internamente: abrir por duplo clique, iniciar o painel, permitir minimizar para a bandeja e encerrar o servidor de forma controlada. A camada desktop será adicionada depois que os contratos centrais estiverem estáveis.


### Diagnóstico de fontes

- `GET /api/sources/status`: perfil selecionado, diagnósticos recentes e situação das integrações de fonte.
- `GET /api/catalog/status`: situação do cache WOL para o idioma selecionado.

Essas rotas são de consulta. Atualização remota do catálogo e integração JW Library ainda dependem do backend legado.


### Atualização do catálogo WOL

`POST /api/catalog/refresh` resolve e baixa os índices bibliográficos configurados para o idioma selecionado. O resolvedor usa somente HTTPS em `wol.jw.org` e `www.jw.org`, valida a identidade do documento quando declarada, preserva o catálogo anterior quando uma das categorias falha e grava o cache compartilhado de forma atômica.

### Prévia do programa semanal

`POST /api/meeting/preview` aceita `{"year":2026,"week":12}` (ou `{}` para a semana ISO atual) e consulta as páginas oficiais WOL/JW do idioma selecionado. Retorna uma estrutura parcial com data, leitura bíblica, seções e partes numeradas. A resposta inclui `complete: false`: não contém ainda o enriquecimento de mídia/publicação/músicas e não substitui a reunião ativa nem grava o estado.

A rota `POST /api/meeting/preview` inclui extração estrutural de partes, cânticos e duração dos comentários iniciais. Mídias, publicação/capa e cache semanal continuam pendentes; a prévia não substitui a reunião ativa.


### Catálogo de cânticos

`GET /api/songs/catalog` devolve o catálogo local do idioma ativo e informa se o cache tem menos de seis horas. `POST /api/songs/catalog` consulta `GETPUBMEDIALINKS` para a publicação `sjjm`, usa os códigos de idioma definidos em `config/source-languages.json`, seleciona variantes MP4 conforme `settings.videoQuality` e a qualidade disponível e aplica a regra de numeração/contiguidade do catálogo legado. O resultado é gravado em `cache/shared/runtime/song-catalog-<idioma>.json` por substituição atômica. Se a fonte falhar, um cache anterior válido continua disponível. Esta rota ainda não resolve os arquivos de vídeo individuais nem substitui o fluxo completo de mídia da reunião.


### Download de mídia oficial

`POST /api/media/download` aceita `{"items":[{"id":"song-1","title":"Cântico 1","url":"https://...jw-cdn.org/...mp4"}]}` com 1 a 10 itens por chamada. Cada URL deve ser HTTPS em `jw-cdn.org` ou subdomínio; redirecionamentos seguem a mesma política. O download é transmitido em blocos para `cache/shared/media`, limitado a 1,5 GiB por arquivo, validado por assinatura MP4/WebM e publicado após validação. O nome usa o mesmo hash SHA-1 do caminho da URL empregado pelo PowerShell legado, preservando a compatibilidade do cache. A resposta inclui `localUrl` para cada item concluído e informa falhas individualmente. Esta rota ainda não agenda downloads em background nem atualiza automaticamente `meeting.mediaLibrary`; essa integração fica para a próxima etapa.


### Biblioteca oficial de mídia

`GET /api/media/library` devolve `official` (itens derivados da reunião em `meeting.mediaLibrary`) e `custom` (itens manuais/playlist em `state.mediaItems`) como coleções distintas. `POST /api/media/library` reconstrói a coleção oficial a partir das partes, materiais de estudo, cânticos e conteúdo de A Sentinela; preserva IDs e metadados editoriais, remove duplicatas e ordena os itens pela posição de origem. A edição do programa por `POST /api/program` atualiza a biblioteca automaticamente. A resolução/download automático e o fallback de cada mídia ainda não estão ligados a essa reconstrução.


### Fila de download de mídias (Etapa 14)

- `POST /api/media/download` valida e inicia uma fila em segundo plano (1 a 100 vídeos oficiais JW CDN).
- `GET /api/media/download` retorna o progresso atual; o campo `mediaDownload` também é persistido no estado e publicado por WebSocket.
- Uma segunda fila simultânea recebe HTTP 409. O worker processa os itens sequencialmente, reutiliza arquivos válidos do cache e mantém o fallback remoto no estado da biblioteca.
- O percentual atual representa a quantidade de arquivos concluídos, não bytes transferidos; ETA e velocidade detalhados ainda não são calculados nesta etapa.

### Biblioteca e cache automático de mídia

`POST /api/media/library` reconstrói a biblioteca oficial e enfileira automaticamente vídeos da CDN oficial quando `settings.mediaDownloadEnabled` estiver ativo. Os itens mantêm `url` como endereço remoto e recebem `localPath`, `localUrl` e `playbackUrl` quando o arquivo estiver disponível no cache local.

### Ciclo de vida da biblioteca e cache (Etapa 17)

A reconstrução da biblioteca preserva os campos de cache local de itens que continuam correspondendo à mesma URL/canonicalUrl. O worker atualiza os metadados de cada download na biblioteca atual sob o lock do estado. A reativação de `mediaDownloadEnabled` por `POST /api/settings` reconcilia a biblioteca já carregada; alterações via `POST /api/program` também acionam a reconstrução. URLs repetidas são deduplicadas antes da fila.

O refresh semanal completo ainda usa o endpoint legado `/api/refresh`; a integração automática desse caminho com o servidor Rust não está concluída. A fila também não agrega itens novos a um job já em execução. O progresso continua baseado em arquivos concluídos.


### Reconciliação de mídia no startup (Etapa 18)

Quando `storage/state.json` contém uma reunião, o servidor Rust reconstrói a biblioteca oficial depois de abrir o listener e solicita o download dos vídeos oficiais ausentes, respeitando `settings.mediaDownloadEnabled`. Essa reconciliação não substitui o carregamento semanal `/api/refresh` legado.
