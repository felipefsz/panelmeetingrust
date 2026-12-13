# Painel OBS - Reuniões de Meio de Semana e Fim de Semana

**v1.1.0**

Painel local para anunciar, no OBS Studio, a capa da semana, as partes das reuniões, o relógio, mídia e até quatro pessoas. O conteúdo oficial pode ser carregado em português ou inglês.

## Como iniciar

1. Abra `Start-Panel.cmd`. O CMD inicia o servidor em segundo plano, espera a confirmação de que ele está pronto e só então oferece o painel; nenhuma tecla precisa ser digitada para liberar o navegador. A primeira sincronização acontece depois que o listener local sobe, com uma cópia disponível e uma barra de progresso no painel. O terminal mostra semana, leitura, apostila, URLs e o aviso de independência, pergunta se deseja abrir o painel e oferece o menu `[1] abrir painel`, `[2] abrir saída do OBS para teste`, `[3] atualizar`, `[4] informações` e `[0] encerrar servidor`. Se o servidor já estiver ativo, o mesmo menu continua disponível.
2. No OBS, adicione uma fonte Navegador com a URL http://127.0.0.1:9387/overlay.html.
3. Defina 1920 x 1080. Para o perfil Leve use 30 FPS; o perfil Completo pode usar 60 FPS em um PC confortável.
4. Mantenha o CSS personalizado vazio e não marque Arquivo local.
5. Para operar dentro do OBS, abra Exibir > Docks > Docks de navegador personalizados e crie um dock com http://127.0.0.1:9387/panel.html.
6. Use a engrenagem para abrir as categorias Geral, Painéis, Grade e painel, Lower thirds, Códigos QR, Gráficos, Atalhos e Restaurar. As alterações desse menu só são salvas ao clicar em Aplicar; Cancelar ou fechar descarta o rascunho.

O painel e a fonte funcionam no mesmo PC, usando somente a rede local de loopback. Nenhuma outra máquina acessa a porta 9387.

## Vídeos

O painel suporta reprodução de vídeos das reuniões (cânticos e partes com vídeo). O player aparece como barra inferior no painel e pode ser expandido para tela cheia.

- Qualidade padrão: 1080p (configurável: 1080p, 720p, 480p, 360p, 240p)
- Vídeos são carregados automaticamente quando disponíveis
- Suporte a importação de playlists do JW Library (.jwlplaylist)
- Plyr é o player padrão no painel e no overlay; o player nativo pode ser escolhido separadamente em Gráficos.

### Reunião de fim de semana

O sistema detecta automaticamente sábados e domingos e carrega a programação da Sentinela. O discurso público pode ser configurado manualmente no painel.

## Uso no dia da reunião

1. Confira o quadro de atualizações: ele diferencia dados oficiais online, cópia local, última sincronização, última alteração do operador e última gravação local.
2. Clique em Atualizar agora enquanto o computador estiver conectado. Isso busca o programa no WOL e deixa as imagens oficiais guardadas no cache local.
3. Em Escolher semana, use Número da semana ou Calendário. Uma data é convertida automaticamente para a semana ISO correspondente; a troca automática continua acontecendo na segunda-feira.
4. Use Capa para a composição 16:9 com a capa oficial, período e leitura bíblica.
5. Escolha uma parte e use Parte ou Exibir no OBS dentro do bloco Programa. A chave do cabeçalho do Programa controla a mesma saída. Partes com ilustração oferecem Imagem oficial, estudos bíblicos oferecem Detalhes do estudo e partes com referência oferecem QR: as três chaves são independentes. Assim, é possível exibir somente o título, título com QR, estudo detalhado, foto, ou qualquer combinação que caiba na tela. Clicar novamente no botão ativo oculta a apresentação.
6. Em Slots no painel, escolha 2 para uma operação compacta ou expanda para 4. Preencha um slot e use Exibir; cada lower third so aparece por esse comando e mais de um pode ficar no ar ao mesmo tempo. A chave do cabeçalho remove ou publica a seleção conjunta. Ao exibir uma LT, capa, parte ou relogio saem da tela.
7. Em Distribuição, mantenha Dividir espaço automaticamente para ocupar a largura em colunas, ou use Posições manuais e escolha esquerda, centro ou direita. Em Nomes longos, escolha reduzir a fonte ou aumentar a altura do cartao.
8. Use Ocultar quando não houver texto na tela. O comando remove a apresentação e todas as lower thirds ativas.

O relógio tem três modos: Temporizador (conta para trás), Cronômetro (conta para cima) e Hora atual. A duração aceita minutos, `mm:ss` ou `hh:mm:ss`; os atalhos `-10`, `-5`, `-2`, `+2`, `+5` e `+10 min` ajustam o temporizador ou cronômetro sem permitir tempo negativo. No modo Hora atual, os campos e atalhos de duração desaparecem. A chave no cabeçalho do cartão e o botão Exibir no OBS controlam a mesma saída. O temporizador começa em 5:00 e, quando chega a 0:00, aguarda o atraso configurado em Geral antes de exibir a capa automaticamente.

No bloco Programa, use Adicionar, Editar ou Apagar. Arraste `⋮⋮` para reorganizar o dock; o cartão acompanha o ponteiro e um marcador reserva o destino. O controle `↔` percorre as larguras de `1` até o máximo da grade e então volta para `1`. Em Grade e painel, escolha de 2 a 6 divisões invisíveis, a largura e a altura mínima de cada cartão. A altura automática mede apenas o conteúdo real, ignorando o espaço reservado por reorganizações anteriores; uma altura mínima maior apenas reserva espaço e nunca corta informação. O painel reduz automaticamente a quantidade efetiva de colunas quando a janela não comporta cartões legíveis.

As teclas no painel ajudam durante a operação: C alterna a capa, P alterna a parte, as setas navegam pelas partes, Espaço inicia ou pausa o relógio e Esc oculta. Atalhos não são executados enquanto um campo ou modal está ativo, e uma tecla não pode ser atribuída a dois comandos. O indicador vermelho mostra que há capa, parte, relógio ou LT no ar; nas configurações ele pode ser símbolo, VIVO ou LIVE e ocupar qualquer canto.

O cartão Apresentação preserva o preview completo da cena no ar em qualquer largura de grade. Quando esse cartão sai da área visível, uma faixa compacta com ponto vermelho permanece no topo e leva de volta ao controle correto. Os avisos flutuantes são limitados a cinco. O ícone de histórico no cabeçalho conserva até cem ações com data, hora, minuto e segundo durante a sessão atual do servidor.

## Operação assistida

Na faixa de operação, `Próxima deixa` segue a ordem editorial sem voltar ao
primeiro item. Em `Configurações > Operação`, escolha se a ação apenas prepara
(`preview`) ou também coloca a próxima parte no ar (`air`); o padrão é preparar.
`Ctrl+K` abre a busca local, que encontra partes, cânticos, mídias, pessoas,
QR, configurações e comandos sem enviar o texto para a rede.

O `Multiview` mostra imagens e metadados de `Prévia` e `Programa`, sem duplicar
players. A linha do tempo só calcula adiantamento ou atraso depois de
`Iniciar linha do tempo`, usando durações conhecidas. O `Checklist` verifica a
semana, cache, fontes, mídias, oradores e servidor; o estado do OBS aparece
como não verificável quando não há integração real.

Gestos são opcionais e começam desativados: arrastar a seleção para a direita
anuncia, para a esquerda oculta e toque longo acrescenta um minuto ao timer.
Eles ignoram campos, botões e arrastos curtos. Marcadores de áudio só aparecem
quando são fornecidos por metadados reais.

## Perfis

Completo é o padrão visual inicial. Os perfis Leve, Normal e Completo ajustam automaticamente animações, fontes online e frequência de atualização; ao alterar qualquer item individual, o perfil passa para Personalizado, como em um menu de jogo. O modo Leve usa apenas os recursos locais, remove animações e consulta o servidor com menor frequência.

Em Configurações > Códigos QR é possível ativar ou ocultar o cartão opcional, permitir ou esconder a chave de QR nas partes compatíveis, escolher todas as referências ou somente algumas e selecionar uma apresentação simples ou detalhada. A seção Mídia por parte reúne menus para imagem, detalhes do estudo e QR de cada parte compatível. O painel reconhece referências da leitura bíblica e capítulos de `wcg`, exibe o nome completo da publicação e também aceita qualquer título e link personalizado. O QR é gerado localmente, portanto a exibição no OBS não depende de um serviço externo; apenas o aparelho que lê o código precisa acessar o link.

No cartão Lower thirds, os botões `LT 1` a `LT 4` permitem selecionar várias pessoas e `Exibir selecionadas` coloca todas no ar simultaneamente. Os botões `Exibir` de cada slot continuam funcionando individualmente.

Completo usa as fontes web públicas Noto Sans e Noto Serif entregues pelo próprio JW.ORG e ativa transições curtas por GPU. Ele não usa jQuery, plugins nem fontes de terceiros: JavaScript nativo mantém o painel menor, mais rápido e mais fácil de manter. Se a internet falhar, o navegador usa automaticamente as fontes do Windows. As opções Fonte do painel e Fonte da tela OBS são independentes e podem ser Pequena, Normal ou Grande.

O tema Escuro altera somente o painel de operação. O botão ao lado da engrenagem alterna Claro/Escuro imediatamente; dentro das configurações a mudança aguarda Aplicar. Redefinir Atalhos restaura somente as teclas; Redefinir Ordem e grade restaura a disposição; Todas as configurações restaura aparência, cache, layout de lower thirds e perfil, sem apagar o programa ou os nomes.

## Visual

As telas seguem a organização editorial da apostila: fundo claro, margens amplas, cabeçalho de seção com traço fino e as cores do PDF. A paleta é extraída de regiões estáveis da capa: tinta do título, traço/divisor, texto auxiliar e período inferior. Essas quatro funções alimentam a capa, os títulos, os nomes de LT, as linhas e os detalhes do painel sem deixar a ilustração contaminar as cores.

A capa e o relógio são cenas 16:9 opacas, dimensionadas para uma fonte Browser de 1920 x 1080. As lower thirds entram suavemente na parte inferior, sem o texto “Agora”: a linha fica entre o nome e a descrição. O limite de quatro slots evita poluição visual em uma tela grande.

As ilustrações de partes são obtidas do WOL em 1200 x 675 e são exibidas em uma moldura 16:9, sem barras cinzas acima ou abaixo. Quando a descrição é muito extensa, o painel prioriza a leitura: aumenta a área de texto, reduz a tipografia dentro de limites seguros e, somente se necessário, recolhe a imagem em vez de cortar o conteúdo.

A tipografia exata da capa fica incorporada ao PDF oficial e não é extraída nem redistribuída pelo painel. O perfil Completo usa as fontes públicas oficiais do site como alternativa visual natural.

## Atualização semanal

O script calcula a semana ISO no horário do próprio computador. Ele verifica a cada cinco minutos e, ao chegar uma segunda-feira, passa para a nova semana automaticamente. O botão de atualização também permite informar ano e número da semana para testar uma semana específica.

Os dados vêm da página semanal do WOL. A capa sem marca é extraída uma única vez do JWPUB oficial oferecido pela página das apostilas e fica no cache local para não depender da internet durante a exibição. A paleta separa a tinta do título, o traço/divisor, o texto auxiliar e o período inferior; títulos, linhas, lower thirds e detalhes acompanham a apostila correta sem coletar cores da ilustração.

O catálogo bibliográfico WOL é uma fonte complementar de metadados. Ele atualiza abreviaturas atuais e históricas por idioma em segundo plano, para reconhecer publicações, edições, capítulos, histórias, artigos e páginas. A programação semanal, os documentos da semana e alterações manuais continuam sendo a autoridade; o catálogo nunca substitui uma URL, título ou mídia oficial já validada.

O cache é organizado em `cache/weeks/week-AAAA-SS/<idioma>/<midweek|weekend>/`, com dados e imagens validados para uma língua e tipo de reunião, e `cache/shared/runtime/`, `cache/shared/covers/` e `cache/shared/wol-catalog/`, com recursos reutilizados. O padrão conserva três semanas e permite escolher de 3 a 52. Ao remover semanas excedentes, a limpeza também apaga capas que deixaram de ser referenciadas e arquivos temporários antigos. `jw-icons-all-ad2eb6a.woff` permanece no runtime porque fornece os símbolos oficiais offline.

## Convenção de nomes

Identificadores internos, nomes de arquivos e pastas ficam em inglês. Somente os textos apresentados ao operador permanecem em português. As rotas e códigos de idioma da fonte ficam centralizados em `config/source-languages.json`, preparando o projeto para outros idiomas sem duplicar URLs pelo servidor.

## Versões

A versão pública atual é `1.1.0`. As versões públicas seguem o formato `x.y.z` (semver). O número inteiro `version` em `storage/state.json` é uma migração interna do formato dos dados e pode mudar independentemente.

Versões aprovadas ficam na pasta `releases/` do repositório, seguindo o padrão GitHub:

```
releases/
├── v1.0.0/
│   └── Painel-OBS-Reuniao-v1.0.0.zip
└── ...
```

Para atualizar: substitua os arquivos do projeto pela versão desejada e reinicie o servidor.


## Imagem do Estudo Bíblico

Para a parte do Estudo Bíblico, o sistema tenta obter uma imagem em ordem de preferência:

1. **Imagem do capítulo** — ilustração official do WOL (figuras `/wol/mp/`).
2. **Capa do livro** — extraída do JWPUB via API JW CDN, usando mapeamento de título → pub code.
3. **CDN de capas** — padrões `cms-imgp.jw-cdn.org` ou `assetsnffrgf-a.akamaihd.net`.
4. **og:image** — meta tag da página do artigo ou da publicação.
5. **Logo JW** — fallback final para nunca mostrar ícone quebrado.

Capas de publicação ficam em `cache/shared/covers/`; imagens editoriais ficam no cache semanal do idioma e não são reutilizadas entre línguas.

## Atualização da aplicação (futura)

Não existe atualização automática da aplicação neste momento. Para trocar de
versão, substitua os arquivos manualmente, preserve o estado necessário e
reinicie o servidor na mesma porta. O endpoint `/api/refresh` atualiza apenas
os dados da reunião selecionada.

## Estrutura

- `Start-Panel.ps1`: bootstrap e laço principal do servidor local; a lógica (atualização WOL/JW, cache, troca de semana, rotas) fica em `src/server/`.
- `src/web/vendor/qrcode/`: gerador de QR local `qrcode-generator`, distribuído sob licença MIT.
- `src/web/vendor/plyr/`: player offline Plyr, distribuído sob licença MIT.
- `THIRD-PARTY-NOTICES.md`: avisos e textos de licença das dependências distribuídas.
- `Control-Panel.ps1`: comandos seguros para saúde, abertura, atualização, informações e encerramento do servidor já ativo.
- `config/source-languages.json`: perfis centrais de idioma, caminhos atuais e legados WOL/JW, semântica, localidade, catálogo bibliográfico e aliases de mídia.
- `src/server/WolCatalog.ps1`: catálogo WOL compacto por idioma, interpretação de referências e metadados para reuniões e playlists.
- `src/web/project-notice.txt`: texto único compartilhado pelo rodapé do painel e pelo menu do CMD.
- `src/web/panel.html`: dock de controle do OBS.
- `src/web/overlay.html`: fonte Browser 1920 x 1080 do OBS; fica transparente quando ocultada.
- `src/web/jw-remote.css`: fontes oficiais carregadas somente no perfil Completo.
- `package.json`: comandos reprodutíveis de validação e testes; não é uma dependência de execução do painel.
- `.env.example`: valores opcionais para desenvolvimento futuro; `.env` permanece local e ignorado pelo Git.
- `seed/week-2026-36.json`: contingência offline para a semana de exemplo.
- `docs/TECHNICAL-DOCUMENTATION.md`: contratos de estado, rotas, classes, IDs, variáveis e convenções para auditoria e manutenção.
- `docs/PROJECT.md`: escopo, arquitetura e decisões do projeto.
- `docs/ROADMAP.md`: funcionalidades concluídas e próximos incrementos.
- `AGENTS.md` e `CLAUDE.md`: orientação para contribuidores e agentes.
- `SECURITY.md` e `LICENSE`: segurança e licença do código original.
- `cache/weeks/week-AAAA-SS/<idioma>/midweek/`: programa de meio de semana e suas mídias (`midweek.json`).
- `cache/weeks/week-AAAA-SS/<idioma>/weekend/`: reunião de fim de semana e suas mídias (`weekend.json`).
- `cache/shared/runtime/`: fontes, logo e arquivos transitórios; `cache/shared/covers/`: capas reutilizáveis.
- `cache/external/week-AAAA-SS/<idioma>/<midweek|weekend>/<playlist>/`: mídias manuais e playlists importadas, organizadas por semana, idioma e tipo.
- `storage/state.json`: estado de execução (criado automaticamente, não é código-fonte).

No repositório pai:
- `releases/`: versões aprovadas em ZIP, seguindo padrão GitHub.

## Integração futura

O servidor local possui endpoints simples para automações, incluindo Stream Tools ou outro controlador HTTP no mesmo PC. Eles aceitam POST com JSON e retornam o estado atualizado:

- `http://127.0.0.1:9387/api/action` com `{ "action": "cover" }`, `{ "action": "part", "partId": "part-1" }`, `{ "action": "speaker-toggle", "index": 0 }` ou `{ "action": "hide" }`.
- `http://127.0.0.1:9387/api/timer` com `{ "action": "start" }`, `{ "action": "pause" }`, `{ "action": "reset" }`, `{ "action": "displayMode", "value": "timer|stopwatch|clock" }`, `{ "action": "setDuration", "value": 300 }`, `{ "action": "adjust", "value": 120 }` ou `{ "action": "autoCover", "value": true }`.
- `http://127.0.0.1:9387/api/speaker` com `{ "action": "toggle", "index": 0 }` alterna um lower third sem sobrescrever os demais e oculta a apresentação principal.
- `http://127.0.0.1:9387/api/program` com `{ "action": "add|update|delete", ... }` mantém o programa local editável.
- `http://127.0.0.1:9387/api/state` para leitura do estado atual.
- `http://127.0.0.1:9387/api/health` para versão, capacidades, idiomas e layout de cache.
- `POST /api/video` recebe comandos como `{ "action": "play", "id": "<id-da-midia>" }` e retorna o estado atualizado. Pausa, retomada, busca e parada usam o `sessionId` da mídia ativa.
- `http://127.0.0.1:9387/api/import-playlist` aceita o caminho local de um arquivo `.jwlplaylist`; `/api/import-playlist/upload` recebe o arquivo escolhido no painel e retorna uma revisão antes de adicionar mídias.
- `http://127.0.0.1:9387/api/shutdown` com POST vazio encerra somente o servidor local; o menu `[0]` usa essa rota.

Assim, uma automação futura pode acionar as telas sem controlar o dock visualmente.

As marcas, publicações, ilustrações, fontes e ícones JW.ORG/WOL pertencem aos seus respectivos titulares. O painel é uma ferramenta local independente e usa somente recursos públicos oficiais solicitados.


### Reprodução de mídia local no OBS (Etapa 16)

O overlay agora prioriza `playbackUrl`/`localUrl` de itens de vídeo correspondentes na biblioteca oficial. Se o arquivo local não puder ser reproduzido, tenta a URL oficial original preservada em `overlay.video.url`.

### Prévia semanal Rust (Etapa 19)

A rota `POST /api/meeting/preview` mantém uma prévia estrutural separada do estado ativo e agora usa cache por semana/idioma/tipo. Envie `{"year":2026,"week":12,"type":"midweek"}` para consultar; use `"force":true` para tentar atualizar a fonte oficial mesmo quando há cache recente. A prévia expira após seis horas e pode ser devolvida como stale quando a fonte oficial falhar. Ela permanece `complete:false` e `canActivate:false`: não substitui `POST /api/refresh` nem a reunião ativa. O tipo `weekend` ainda retorna `meetingTypeNotMigrated`.

### Migração Rust

Etapas 55–60: compatibilidade HTTP básica, alias do catálogo de cânticos, preferência de tipo de reunião sem ativação automática, bloqueio explícito da atualização legada ainda não portada e testes estáticos de contrato. Consulte `ETAPA-55-RUST.md` até `ETAPA-60-RUST.md`.

 — Etapa 20

A prévia semanal Rust passou a extrair referências de imagens, vídeos e links de estudo por parte, mantendo a validação de hosts oficiais e o estado não ativável enquanto publicação e materiais enriquecidos não forem resolvidos. Detalhes em `ETAPA-20-RUST.md`.

### Migração Rust — Etapa 21

A prévia semanal agora consulta as páginas oficiais de estudo associadas às partes e extrai metadados de publicação/capítulo e uma URL candidata da ilustração, sem declarar o arquivo validado. A prévia segue incompleta e não ativável. Detalhes: `ETAPA-21-RUST.md`.


### Migração Rust — Etapa 22

As ilustrações candidatas de capítulo agora são baixadas para `cache/study-images/`, limitadas a 32 MiB e validadas por assinatura JPEG/PNG/GIF/WebP antes de serem disponibilizadas ao painel/overlay. SVG e conteúdo HTML são rejeitados. A prévia continua incompleta e não ativável enquanto as demais mídias e os parsers integrais não forem migrados. Detalhes: `ETAPA-22-RUST.md`.

### Migração Rust — Etapas 25 e 26

A prévia semanal passou a identificar os metadados da apostila conforme o calendário bimestral configurado e a enriquecer referências de estudo usando o catálogo WOL já armazenado localmente. A capa JWPUB ainda não é extraída, e a correspondência de catálogo por título é apenas indicativa. A prévia continua `complete:false` e `canActivate:false`. Detalhes: `ETAPA-25-RUST.md` e `ETAPA-26-RUST.md`.


### Migração Rust — Etapas 27 e 28

A prévia semanal pode baixar e extrair a capa sem marca do pacote JWPUB oficial, validar o arquivo, armazená-lo no cache compartilhado e derivar a paleta editorial compatível com o tema legado. A prévia continua incompleta e não ativável até a migração integral do parser e dos demais fluxos. Consulte `ETAPA-27-RUST.md` e `ETAPA-28-RUST.md`.

### Migração Rust — Etapas 29 a 31

O catálogo WOL agora prioriza identidade documental exata e evita correspondências por prefixo. A prévia Rust também possui uma primeira rota específica para reuniões de fim de semana, separada do parser de meio de semana, com extração estrutural do estudo de A Sentinela. Ambas continuam incompletas e não ativáveis; consulte `ETAPA-29-RUST.md`, `ETAPA-30-RUST.md`, `ETAPA-31-RUST.md` e `RUST-MIGRATION.md`.

### Migração Rust — etapas 32 a 34

O resolvedor de fim de semana agora pode enriquecer ocorrências de cânticos com duração e URL de vídeo do catálogo oficial, além de registrar referências candidatas da edição de A Sentinela e contexto do discurso público. Esses dados são parciais e não habilitam ativação da prévia.

### Migração Rust — Etapas 35 e 36

- Etapa 35: posters oficiais dos cânticos extraídos de `trackImage`, validados e armazenados no cache compartilhado.
- Etapa 36: referência WOL candidata para o discurso público, com título do link preservado sem declarar resolução documental.
- A prévia de fim de semana permanece não ativável até a paridade completa com o legado.


### Migração Rust — Etapas 37 a 39

A edição de A Sentinela agora pode ser identificada por URL oficial com ano/mês, e sua capa pode ser resolvida por JWPUB (`pub=w`) com cache separado e paleta editorial. O discurso público consulta o artigo WOL vinculado, usa o `h1` como título e só informa o orador quando há autoria explícita. A prévia continua incompleta e não ativável; consulte `ETAPA-37-RUST.md` a `ETAPA-39-RUST.md`.

### Migração Rust — Etapas 40 a 42

O preview de fim de semana agora lê a seleção persistida do cântico de abertura por ano/semana/idioma e resolve os dados pelo catálogo oficial. Foi adicionada auditoria estrutural preliminar de paridade, sem liberar ativação. Consulte `ETAPA-40-RUST.md`, `ETAPA-41-RUST.md` e `ETAPA-42-RUST.md`.


### Migração Rust — Etapas 43 a 45

Foram adicionados utilitários para capturar saídas reais do PowerShell e Rust, comparar objetos da mesma semana/idioma/tipo e produzir relatórios de divergências. Não há fixtures reais nesta etapa; a equivalência não foi presumida e a ativação permanece bloqueada. Consulte `tests/fixtures/meeting-parity/README.md`.

### Migração Rust — Etapas 46 a 48

O repositório agora inclui captura direta da prévia Rust (`scripts/capture-rust-meeting.cjs`), validação dos envelopes de captura e comparação classificada com capturas exportadas do PowerShell. As fixtures incluídas são sintéticas e servem apenas para testar o comparador; não demonstram paridade real. Consulte `ETAPA-46-RUST.md`, `ETAPA-47-RUST.md` e `ETAPA-48-RUST.md`.

### Auditoria de paridade Rust × PowerShell (Etapas 49–51)

O fluxo exige uma exportação JSON explícita do legado e uma captura do preview Rust. Exemplo de pareamento e relatório:

```bash
node scripts/prepare-meeting-parity-pair.cjs --legacy-input captures/legacy-export.json --legacy-out captures/meeting-powershell.json --year 2026 --week 12 --type weekend --language pt
node scripts/capture-rust-meeting.cjs --year 2026 --week 12 --type weekend --out captures/meeting-rust.json
node scripts/meeting-parity.cjs --legacy captures/meeting-powershell.json --rust captures/meeting-rust.json --out reports/parity.json
node scripts/meeting-parity-report.cjs --input reports/parity.json --out reports/parity.md
```

O adaptador legado não inicia o PowerShell nem altera a reunião ativa. A auditoria semântica é deliberadamente limitada e não substitui revisão humana. A ativação Rust continua bloqueada.

### Auditorias da migração Rust

- `npm run audit:rust-migration` — compara rotas legadas e Rust.
- `npm run audit:integration` — inventaria endpoints usados pelo painel/overlay.
- `npm run acceptance:platforms` — gera a bateria de aceitação Windows/Linux/macOS.
- `npm run test:migration-audits` — regressão dessas auditorias.

Os relatórios são gravados em `reports/`. Resultados estáticos não comprovam equivalência funcional nem substituem testes de execução com OBS em cada sistema operacional.

### Migração Rust — Etapas 61 a 66

O servidor Rust agora declara `POST /api/video`, uploads binários em `/api/media/upload` e `/api/video/upload`, e gerenciamento básico em `POST /api/media`. Os endpoints de importação `.jwlplaylist` respondem `501 Not Implemented` até que o parser SQLite, staging e commit seletivo sejam portados com equivalência. Consulte `ETAPA-61-RUST.md` a `ETAPA-66-RUST.md` para escopo e limitações.


## Etapas 67–72 — Playlists JW Library

Consulte `ETAPAS-67-72-RUST.md`. A ferramenta somente leitura `scripts/inspect-jwlplaylist.py` inspeciona estrutura ZIP/SQLite e integridade de anexos; não executa importação/commit.


## Etapas 73–80 — Importação JW Library

Consulte `ETAPAS-73-80-RUST.md` para o fluxo Rust de upload, prévia, staging, extração de anexos, thumbnails (`ThumbnailFilePath`) e commit seletivo. Referências oficiais online ainda são reconhecidas, mas não importadas até existir resolução reproduzível.

### Importação JW Library no servidor Rust

A resolução de referências oficiais de playlists e o fallback opcional de cache offline estão documentados em `ETAPAS-81-88-RUST.md`. Para habilitar a busca por SHA-256 em uma pasta de mídia local do JW Library, configure `MEETINGPANEL_JW_LIBRARY_MEDIA_DIRS` com uma ou mais pastas existentes, usando o separador nativo de caminhos do sistema. A busca é limitada e não percorre o disco inteiro. A prévia de playlist mantém a thumbnail local exportada como prioridade sobre `trackImage` remoto.

## Auditoria histórica semanal

- `npm run test:weekly-history` — valida o corpus histórico de semanas (2023–2026), incluindo referências dos dois tipos; com `MEETINGPANEL_TEST_BASE_URL`, também testa prévias no servidor Rust sem alterar a reunião ativa.

## Etapas 99–110 — mídias das partes de meio de semana

Corrigida a associação de posters declarados no elemento `<video>` com a URL do `<source>` filho; a interface agora combina `part.media`, `part.images` e `part.videoUrl` em vez de descartar representações alternativas. A biblioteca Rust também mescla posters ao deduplicar a mesma URL, e o overlay aplica o poster ao player. Consulte `ETAPAS-99-110-RUST.md`. Os testes executados aqui são estáticos/JavaScript; a compilação Rust e a validação ao vivo com OBS ainda precisam ser feitas.

### Auditoria histórica e previsão conservadora (Etapas 99–122)

- `npm run test:weekly-history` — valida o corpus semanal e as datas ISO; com `MEETINGPANEL_TEST_BASE_URL`, tenta prévias reais sem ativar a reunião.
- `npm run test:weekly-program-corpus` — valida amostras de meio de semana e estudos de fim de semana de 2023, referências pt-BR/en e eventos especiais.
- `npm run weekly:readiness -- --year 2026 --week 52 --type midweek` — informa o que tem referência oficial no corpus local e o que permanece desconhecido; não inventa partes ou mídia.
- `npm run diagnose:weekly-html -- caminho/para/pagina.html` — diagnostica estrutura, partes duplicadas/fora de ordem, imagens, vídeos, fontes e posters de um HTML salvo.
- `npm run test:weekly-html-diagnostic` — testa o diagnóstico com fixture sintética explicitamente identificada.
- `npm run report:migration-readiness` — atualiza `reports/migration-readiness.md` e `.json` com cobertura e bloqueios reais.

O corpus de 2023 inclui seis programas de meio de semana, quatro referências de estudo da Sentinela para fim de semana, duas comparações pt-BR/en e uma data oficial do Memorial. Os estudos da Sentinela não são apresentados como programas completos de fim de semana; não incluem automaticamente o discurso público. A data do Memorial não implica cancelamento da reunião semanal.

## Histórico, calendário anual e auditoria WOL (Etapas 123–136)

O corpus histórico é deliberadamente baseado em evidências oficiais. Sem referência ou captura HTML, a semana é marcada como não verificada; o sistema não inventa programa, mídia ou tradução.

Comandos adicionais:

```bash
node scripts/weekly-history-regression.cjs
node tests/weekly-program-corpus.cjs
node scripts/meeting-calendar-events.cjs
node scripts/wol-publication-resolver.cjs midweekWorkbook pt-BR 2022
node scripts/wol-publication-resolver.cjs dailyText pt-PT 2026 4 2
node scripts/capture-weekly-html.cjs https://wol.jw.org/pt/wol/d/r5/lp-t/202022001 2022 1 pt-BR
node scripts/diagnose-weekly-html.cjs tests/fixtures/wol-html-drift/captures/2022/2022-W01-pt-BR.html
node scripts/weekly-media-audit.cjs
node scripts/weekend-program-audit.cjs
node scripts/weekly-real-parity-readiness.cjs
node scripts/capture-wol-publication.cjs <url-oficial> pt-BR 2026 daily-text
node scripts/inspect-daily-text-edition.cjs <arquivo.html> pt-BR 2026
node scripts/migration-readiness.cjs
```

Veja `ETAPAS-123-136-RUST.md` para a cobertura real, as limitações e os critérios que ainda impedem a ativação da migração.
