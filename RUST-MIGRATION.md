# Migração do backend para Rust — estado da implementação

## Arquitetura definida

Um único processo servidor local Rust será o núcleo: HTTP/REST, WebSocket, estado, persistência, arquivos estáticos, cache e serviços de reunião. O painel executável futuro e o overlay do OBS serão clientes desse mesmo servidor. O overlay permanece Browser Source por enquanto.

O PowerShell original é mantido como referência operacional até que cada contrato seja migrado e validado. A experiência final não deve exigir terminal: a camada desktop iniciará e encerrará o servidor Rust automaticamente, abrirá o painel e poderá permanecer na bandeja do sistema.

## Etapas já implementadas no código

- **Etapa 1:** servidor Axum, persistência JSON, `/api/health`, `/api/state`, WebSocket e arquivos estáticos/cache.
- **Etapa 2:** temporizador, ações básicas de apresentação, notificações e diagnóstico inicial.
- **Etapa 3:** CRUD do programa, preferências, lower thirds, seleção da próxima parte e controles iniciais da timeline.
- **Etapa 4:** redução de escrita em disco no tick do temporizador e testes adicionais de contratos/validações.
- **Etapa 5:** endpoint `GET /api/languages` integrado a `config/source-languages.json`, sem duplicar perfis.

Consulte `ETAPA-1-RUST.md` até `ETAPA-4-RUST.md` para o escopo detalhado.

## Compatibilidade ainda incompleta

O servidor legado define outras rotas em `src/server/Routes.ps1`, incluindo refresh/preparação da reunião, vídeo, mídia, uploads, catálogo de cânticos, playlists, fontes, idiomas e shutdown. Essas partes ainda não foram migradas integralmente. O motor da timeline também não está completo: a implementação atual cobre controles iniciais, não a geração oficial do cronograma e seus eventos automáticos.

A API Rust ainda não substitui o servidor PowerShell. Não operar reuniões reais somente com o backend Rust até concluir a migração e os testes de integração com OBS.

## Segurança

O padrão é `127.0.0.1`. Acesso por celular na rede local só será habilitado após implementar autenticação/token, validação de origem, limites de requisição e documentação de exposição LAN. Não configurar `0.0.0.0` antes disso.

## Validação

Os testes JavaScript estáticos e os testes Node que não exigem servidor/Playwright foram executados nesta entrega. O ambiente não tem `cargo`, `rustc`, Playwright instalado nem resolução DNS para baixar dependências. Portanto `cargo check` e `cargo test` continuam pendentes e não há alegação de compilação Rust aprovada.


### Etapa 6 — Diagnóstico de fontes e catálogo WOL

- Portados `GET /api/sources/status` e `GET /api/catalog/status`, com leitura do perfil de idioma e do cache WOL compartilhado. A interface desabilita a ação de atualização enquanto o worker remoto não estiver migrado.
- A API expõe limitações restantes sem fingir que JW Library ou atualização remota já funcionam no Rust.
- O worker de atualização e o resolvedor HTTP permanecem no legado até uma migração específica e testada.


## Etapa 7 — Atualização remota do catálogo WOL

Implementado `POST /api/catalog/refresh` em Rust com candidatos derivados do perfil de idioma, requisições HTTPS limitadas aos domínios oficiais, validação de identidade/idioma, parser de tabelas e parágrafos históricos, deduplicação, checksum e gravação atômica do cache compartilhado. A interface agora aguarda até quatro minutos para essa operação. A integração local JW Library e a resolução de programas semanais continuam fora desta etapa. Ver `ETAPA-7-RUST.md`.

### Etapa 8 — prévia estrutural do programa semanal

Foi adicionada `POST /api/meeting/preview` para buscar uma semana nas fontes oficiais e extrair data, leitura bíblica, seções e partes numeradas. A resposta é explicitamente parcial (`complete: false`) e não altera o estado nem a reunião ativa. O fluxo atual `/api/refresh` permanece preservado até que mídia, publicação, músicas, cache e fallback sejam migrados e testados.


## Etapa 9 — Cânticos e comentários iniciais

A prévia semanal Rust extrai ocorrências de cânticos e a duração dos comentários iniciais conforme os padrões semânticos do perfil de idioma. A resposta declara que mídias ainda não foram resolvidas; a rota não altera a reunião ativa e não substitui o fluxo PowerShell. Consulte `ETAPA-9-RUST.md`.


## Etapa 10 — catálogo oficial de cânticos

- `GET /api/songs/catalog`: entrega o catálogo do idioma ativo a partir do cache local, com idade e indicação de atualização.
- `POST /api/songs/catalog`: consulta a API oficial JW CDN para `sjjm`, seleciona variantes de qualidade, exclui faixas alternativas de audiodescrição e preserva o catálogo válido anterior se a atualização falhar.
- Cache compatível com o legado em `cache/shared/runtime/song-catalog-<idioma>.json`, com escrita temporária e publicação atômica.
- A resolução de URLs de vídeo por faixa, posters, downloads e associação ao programa semanal continuam pendentes.


## Etapa 11 — Download de mídia oficial

Foi adicionada a rota `POST /api/media/download`, com streaming para cache compartilhado, validação de HTTPS/domínio JW CDN, redirecionamentos restritos, limite de 1,5 GiB, assinatura de arquivo MP4/WebM e nomenclatura de cache compatível com o legado. O endpoint retorna URLs locais por item, mas ainda não substitui o worker automático nem atualiza `meeting.mediaLibrary`. Consulte `ETAPA-11-RUST.md`.


## Etapa 13 — biblioteca oficial de mídia

- `GET /api/media/library` consulta separadamente `meeting.mediaLibrary` (mídias oficiais derivadas da reunião) e `state.mediaItems` (itens manuais/playlists), sem misturar ou sobrescrever as duas coleções.
- `POST /api/media/library` reconstrói e persiste a biblioteca oficial a partir dos metadados da reunião: imagens/vídeos das partes, materiais de estudo, cânticos, conteúdo de A Sentinela e capa da edição. Preserva referências editoriais como `partId`, `materialId`, `documentId`, `paragraphId`, `role`, `sourceOrder`, `groupId`, `occurrence`, `poster` e `canonicalUrl`, deduplica mídias repetidas e ordena por posição editorial.
- `POST /api/program` reconstrói a biblioteca depois de adicionar/editar/excluir uma parte. A alteração da biblioteca é distribuída no mesmo fluxo WebSocket de estado.
- A rota de download ainda é uma operação separada: esta etapa associa referências e URLs existentes, mas não agenda downloads automáticos nem substitui URLs remotas por arquivos locais. A extração completa de todas as variações históricas do PowerShell ainda precisa de validação comparativa.


## Etapa 14 — Fila de download em segundo plano

A rota `POST /api/media/download` agora inicia um worker assíncrono em vez de manter a requisição HTTP aberta durante todos os downloads. `GET /api/media/download` expõe o progresso; o campo `mediaDownload` é salvo no estado e emitido por WebSocket. A fila é exclusiva (HTTP 409 quando já existe uma execução) e processa até 100 itens por solicitação. O progresso desta etapa é por quantidade de arquivos concluídos; progresso por bytes, velocidade e ETA ainda não foram portados.


## Etapa 15 — Integração automática da biblioteca de mídia

A reconstrução da biblioteca oficial agora seleciona vídeos elegíveis hospedados na CDN JW, respeita `settings.mediaDownloadEnabled`, inicia a fila da Etapa 14 e registra `localPath`, `localUrl` e `playbackUrl` após o download. A URL oficial em `url` permanece intacta como fallback. Ver `ETAPA-15-RUST.md` para limites e validações.


## Etapa 16 — Reprodução local no overlay OBS

- O overlay procura a mídia ativa na `meeting.mediaLibrary`, priorizando associação por `sourceId` e, como fallback, por URL de origem/canônica.
- Quando existe `playbackUrl` ou `localUrl`, usa o caminho servido pelo servidor local.
- A URL remota original permanece como fallback se a mídia local emitir erro de carregamento.
- Se o cache local for atualizado durante uma sessão, o overlay troca a fonte mantendo a posição aproximada de reprodução.
- A falha local é memorizada durante a sessão para evitar alternância repetida entre cache e URL remota.
- A reprodução de imagens e o contrato legado de `overlay.video.url` permanecem inalterados.

## Etapa 17 — Consolidação do ciclo de vida de mídia

- A reconstrução da biblioteca preserva os metadados de cache local de itens ainda identificáveis por URL/canonicalUrl.
- O worker aplica os resultados de download à biblioteca atual sob o lock do estado, evitando sobrescrever reconstruções recentes com snapshots antigos.
- URLs repetidas são deduplicadas antes do enfileiramento; o limite de 100 itens permanece.
- Reativar `mediaDownloadEnabled` por `POST /api/settings` reconcilia a biblioteca já carregada; `POST /api/program` continua reconstruindo após alterações do programa.
- Limite: o fluxo integral de carregamento semanal ainda é o legado `/api/refresh`, portanto a troca de semana via PowerShell não está comprovadamente conectada ao worker Rust. Também não há fila pendente para anexar itens a um job já em execução. Ver `ETAPA-17-RUST.md`.


## Etapa 18 — Reconciliação na inicialização

- Ao iniciar, após vincular o listener, o servidor reconstrói a biblioteca da reunião persistida e aciona a fila existente para vídeos oficiais ausentes.
- Falhas são registradas sem impedir a inicialização nem descartar o estado persistido.
- Limites mantidos: `/api/refresh` ainda é legado; não há fila pendente agregadora nem progresso real por bytes. Ver `ETAPA-18-RUST.md`.


## Etapa 19 — cache semanal seguro da prévia

- `POST /api/meeting/preview` agora valida semanas ISO reais e mantém o parser explicitamente restrito a `midweek`; fim de semana retorna `meetingTypeNotMigrated` em vez de tentar produzir dados incorretos.
- A prévia estrutural é armazenada separadamente por semana/idioma/tipo em `cache/weeks/.../preview.json`, com envelope de identidade validado e gravação temporária.
- A rota pode servir cache recente sem rede (validade de seis horas), revalida cache vencido e preserva a última prévia quando a fonte oficial falha. `force:true` solicita nova consulta mesmo com cache recente.
- A prévia continua `complete:false` e `canActivate:false`; não altera a reunião ativa nem o cache oficial de reuniões. O endpoint legado `/api/refresh`, o parser completo de meio de semana/fim de semana e o worker de preparação ainda não foram migrados. Consulte `ETAPA-19-RUST.md`.

## Etapa 20 — Parser semanal parcial de mídias e referências

A prévia de meio de semana agora extrai, por parte, imagens e URLs de vídeo oficiais do fragmento HTML correspondente, preserva a ordem editorial e registra links de estudo como `studyReference` não resolvida. URLs relativas são normalizadas e limitadas a HTTPS em domínios oficiais JW autorizados. A prévia continua incompleta e não ativável: publicação, estudo enriquecido, download/validação de binários, parser legado de partes e reunião de fim de semana permanecem pendentes. Consulte `ETAPA-20-RUST.md`.

## Etapa 21 — resolução inicial dos detalhes de estudo

- O resolver consulta páginas `/wol/pc/` associadas às partes e extrai livro/publicação, ID do documento, capítulo, assunto, título e URL candidata da ilustração do capítulo.
- A extração respeita a hierarquia de metadados do legado e evita imagens de flipbook/galeria e hosts não oficiais. O resultado é exposto em `program[].study`, com `studyPagesResolved` para diagnóstico.
- A etapa não baixa nem valida o arquivo de imagem; por isso `studyDetailsResolved` continua `false`, e a prévia permanece não ativável. Consulte `ETAPA-21-RUST.md`.


## Etapa 22 — download e validação das ilustrações de estudo

- A prévia baixa a ilustração candidata do capítulo somente de caminhos oficiais `/wol/mp/`, em HTTPS e com redirecionamentos limitados a domínios JW autorizados.
- O conteúdo é limitado a 32 MiB e validado pela assinatura binária JPEG, PNG, GIF ou WebP; HTML, SVG e respostas incompatíveis são rejeitados.
- Arquivos aprovados são gravados atomicamente em `cache/study-images/`, com nome derivado da URL e sidecar de auditoria, e expostos como `/cache/study-images/...` em `study.imagePath`, `program[].imagePath` e `study.images`.
- `studyImagesDownloaded` informa quantas ilustrações foram disponibilizadas. A prévia segue `complete:false` e `canActivate:false`: imagens secundárias, vídeos das partes, publicação/capa, enriquecimento WOL integral e parser de fim de semana ainda faltam.
- A validação binária é estrutural; não faz análise visual, sanitização de pixels ou verificação semântica da ilustração.

## Etapa 25 — metadados da publicação semanal

- A prévia identifica a apostila pelo link da listagem e pelos caminhos configurados em `source-languages.json`; se o link não existir, usa a quinta-feira da semana ISO, nunca a data atual.
- A regra de mês/edição respeita `periodPairs`, replicando o ajuste para períodos bimestrais de `Get-WorkbookIssueMonth`.
- `publication` informa símbolo, edição, período, título, idioma escrito e URL da fonte. A capa não é declarada resolvida: `coverPath` fica vazio e `coverResolved:false` até a extração JWPUB ser portada. Consulte `ETAPA-25-RUST.md`.

## Etapa 26 — enriquecimento com catálogo WOL em cache

- A prévia lê o catálogo WOL local do idioma e associa referências a estudos quando o título do livro/publicação corresponde a `shortTitle`, `fullTitle` ou `mnemonic`.
- `catalogReference` é anexado à parte e ao estudo sem sobrescrever os metadados já extraídos. `wolCatalog` informa disponibilidade, checksum e total enriquecido.
- O catálogo não é atualizado pela prévia; a correspondência por título é heurística e não substitui validação documental. Capa JWPUB, parser de fim de semana e ativação permanecem pendentes. Consulte `ETAPA-26-RUST.md`.


## Etapa 27 — extração da capa JWPUB

- Consulta `GETPUBMEDIALINKS` para `mwb`/edição/idioma escrito e baixa o JWPUB somente de HTTPS em domínio JW CDN.
- Limites de 512 MiB para pacote e `contents`, 128 MiB para capa; extração em memória sem gravar caminhos arbitrários do ZIP.
- Abre o ZIP externo e o ZIP interno `contents`, prioriza `_<idioma>_cvr` e usa `cover`/`cvr` como fallback.
- Valida assinatura JPEG/PNG e publica atomicamente em `cache/shared/covers`; cache é revalidado. `publication.coverPath`/`coverResolved` refletem apenas arquivo validado. Consulte `ETAPA-27-RUST.md`.

## Etapa 28 — paleta editorial da publicação

- Calcula as cores `primary/title`, `line`, `accent`, `meta` a partir das mesmas regiões relativas da capa usadas pelo legado `Get-PublicationTheme`.
- Preserva o contrato dos tons derivados `soft`, `muted`, `ink`, `lineSoft` e `accentSoft`; `publicationThemeResolved` diagnostica sucesso.
- Sem capa decodificável, mantém `theme:null`. A prévia segue não ativável. Consulte `ETAPA-28-RUST.md`.

## Etapa 29 — correspondência documental WOL rigorosa

- O catálogo prioriza `documentId` exato; sem ID, exige igualdade de título normalizado, removendo correspondências por prefixo.
- `catalogReference.confidence` diferencia `document-id-exact` e `title-exact`. Dados originais do estudo não são sobrescritos. Consulte `ETAPA-29-RUST.md`.

## Etapa 30 — parser inicial de fim de semana

- `/api/meeting/preview` passa a aceitar `type: "weekend"`, localizar o artigo de A Sentinela na listagem WOL e extrair título, objetivo, texto bíblico, mídias editoriais e referências a cânticos.
- Monta duas partes estruturais: discurso público e estudo de A Sentinela. Cânticos e mídias ainda não têm resolução completa; capa, edição e dados do discurso também estão pendentes.
- A prévia permanece explicitamente incompleta e não ativável. Consulte `ETAPA-30-RUST.md`.

## Etapa 31 — roteamento e proteção do ciclo de prévia

- O endpoint seleciona o parser pelo tipo de reunião e rejeita tipos desconhecidos com `400 invalidMeetingType`.
- Cache é separado por semana, idioma e tipo; dados stale são preservados sem tocar na reunião ativa.
- A leitura do cache exige `complete:false` e `canActivate:false`. Nenhuma ativação foi habilitada. Consulte `ETAPA-31-RUST.md`.

## Etapas 32–34 — fim de semana: cânticos e referências

As etapas 32–34 avançam a resolução de cânticos com URLs oficiais do JW CDN, registram referências candidatas à edição de A Sentinela e preservam o contexto da listagem para o discurso público. Essas informações ainda não tornam a prévia ativável: posters, capa/edição confirmada e tema/orador do discurso continuam pendentes.

## Etapas 35–36

A migração do fim de semana passou a preservar e baixar posters oficiais dos cânticos (`trackImage`) com validação binária e cache compartilhado. A leitura do discurso público também registra um link WOL oficial candidato e seu texto âncora quando presentes no bloco correspondente. Tema e orador não são inferidos; a prévia continua bloqueada para ativação.


## Etapas 37–39 — edição de A Sentinela e discurso público

- Etapa 37: identificação da edição por URL oficial da biblioteca, com ano/mês validados pelo perfil de idioma; identidade documental não é confundida com download da capa.
- Etapa 38: reaproveita a extração JWPUB para `pub=w`, com cache próprio por idioma/edição e paleta editorial calculada a partir da capa validada.
- Etapa 39: consulta o artigo WOL vinculado ao discurso público, extrai o título de `h1` e só registra o orador quando há metadado explícito de autoria.
- A prévia continua `complete:false` e `canActivate:false`; cânticos e paridade integral com o PowerShell permanecem pendentes. Consulte `ETAPA-37-RUST.md`, `ETAPA-38-RUST.md` e `ETAPA-39-RUST.md`.

## Etapas 40–42 — Cântico de abertura e paridade estrutural

- Etapa 40: o preview Rust de fim de semana consome a seleção persistida `weekendOpeningSongs` por semana e idioma, resolve metadados e mídia pelo catálogo oficial e invalida cache incompatível.
- Etapa 41: auditoria estrutural dos campos essenciais dos objetos de reunião.
- Etapa 42: gate de diagnóstico mantém `parityReady:false` e `activationAllowed:false` até comparação real com saídas PowerShell equivalentes.
- A seleção persistida não é alterada pelo preview. PowerShell segue preservado.


## Etapas 43–45 — Capturas e comparação de paridade

- Etapa 43: convenção de fixtures e exportador de capturas JSON com identidade de semana, idioma e tipo; nenhuma saída real foi simulada.
- Etapa 44: comparador recursivo Rust × PowerShell, preservando a ordem de arrays e gerando relatório JSON de divergências.
- Etapa 45: testes de regressão do comparador e código de saída próprio para divergências; correções de conteúdo aguardam capturas reais correspondentes.
- O comparador não libera ativação. `complete:false` e `canActivate:false` permanecem como proteção até validação funcional real.

## Etapas 46–51 — fluxo de auditoria de paridade

- Etapas 46–48: captura da prévia Rust, validação de envelopes e regressão do comparador; fixtures são explicitamente sintéticas.
- Etapa 49: adaptador de exportação PowerShell para envelope comum, com validação da identidade solicitada. Não automatiza acesso ao estado em memória do painel.
- Etapa 50: auditoria semântica restrita a formatos explícitos de duração e instantes ISO; divergências brutas continuam visíveis.
- Etapa 51: severidade das divergências e relatório Markdown para revisão. Nenhum resultado libera ativação.
- Dependência ainda aberta: obter capturas reais PowerShell e Rust da mesma reunião, semana, idioma e tipo, executar a comparação e revisar os resultados. A prévia Rust segue não ativável.

## Etapas 52–54 — auditoria de cobertura, integração e aceitação

- **Etapa 52:** inventário estático das rotas PowerShell × Rust, por método e caminho, com relatórios JSON/Markdown. A última execução detectou 34 combinações no legado, 15 correspondências exatas e 19 sem correspondência literal.
- **Etapa 53:** inventário dos endpoints citados pelo painel/overlay e verificação estática da rota WebSocket. A última execução detectou 24 endpoints web, 13 com rota literal Rust e 11 sem correspondência literal.
- **Etapa 54:** bateria de aceitação para Windows/Linux/macOS, distinguindo pré-requisitos observados, itens não executados e testes manuais. O host desta execução é Linux; os outros sistemas não foram testados.
- Relatórios: `reports/rust-migration-audit.md`, `reports/panel-rust-integration.md` e `reports/platform-acceptance.md`.
- Esses números são inventários estáticos e não equivalem a paridade funcional. PowerShell permanece obrigatório como fallback; Rust ainda não está liberado como substituto integral; acesso LAN continua bloqueado até autenticação e validação de segurança.

## Etapas 89–98 — semanas históricas e futuras

Foi adicionado um corpus de 13 semanas oficiais de 2024–2026, validação do intervalo retornado contra a semana ISO solicitada, cobertura da virada de ano e correção do caso 2026-W53. O script `npm run test:weekly-history` roda offline; com `MEETINGPANEL_TEST_BASE_URL`, testa o servidor real e confirma que a reunião ativa não muda. A projeção futura é limitada à leitura bíblica disponível no programa anual e não presume o conteúdo completo de semanas ainda não publicadas. Ver `ETAPAS-89-98-RUST.md`.
