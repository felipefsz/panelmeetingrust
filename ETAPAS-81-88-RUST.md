# Etapas 81–88 — resolução online, posters e cache offline de playlists

## Etapa 81 — Resolução oficial no Rust
A prévia da playlist agora tenta resolver referências oficiais via `GETPUBMEDIALINKS`, usando HTTPS, idioma escrito, aliases de idioma, qualidade configurada e parâmetros de publicação/faixa ou `DocumentId`. A resposta só é aceita quando o host final é `b.jw-cdn.org` ou subdomínio `jw-cdn.org`, com HTTPS e porta padrão. Falhas de rede, ausência de variante ou resposta inválida mantêm o item indisponível e não bloqueiam a prévia.

## Etapa 82 — Referências JW
A referência extraída do banco continua sendo a fonte de identidade. `KeySymbol`, `Track`, `IssueTagNumber` e `DocumentId` são encaminhados ao serviço oficial. `MepsLanguage` e `Location.Type` ficam preservados no objeto de referência; não são reinterpretados como código de idioma HTTP sem confirmação do schema.

## Etapa 83 — Variante e metadados
O resolvedor seleciona a qualidade configurada com fallback descendente e evita variantes explicitamente marcadas como audiodescrição quando possível. Retorna URL reproduzível, duração e título resolvido sem substituir o rótulo original da playlist.

## Etapa 84 — Poster
A thumbnail local exportada mantém prioridade. Quando não existe, o Rust utiliza `trackImage.url` retornado pelo serviço oficial, validado contra HTTPS e domínio CDN JW. O commit preserva posters locais e remotos oficiais.

## Etapa 85 — Cache offline
Quando uma entrada de mídia não está dentro do ZIP, o leitor pode procurar por SHA-256 em diretórios explicitamente configurados por `MEETINGPANEL_JW_LIBRARY_MEDIA_DIRS` (lista de caminhos nativos do sistema, separada pelo separador de caminhos da plataforma). A busca é limitada a profundidade 8, 20.000 entradas e arquivos de até 512 MiB; ignora links simbólicos e só aceita hash e assinatura compatíveis. Sem configuração, não presume caminhos privados do JW Library.

## Etapa 86 — Segurança e fontes
URLs oficiais são validadas e redirecionamentos HTTP são limitados ao CDN JW. Links de terceiros não são tratados como mídia oficial automaticamente. Fontes externas genéricas continuam dependendo de importação/upload manual e validação de arquivo; não há scraping arbitrário de páginas.

## Etapa 87 — Testes
Adicionado `tests/playlist-rust-resolution.cjs`, cobrindo contratos de endpoint, parâmetros, allowlist, poster local prioritário, commit de URL oficial e fallback por hash. Os dois `.jwlplaylist` anexados permanecem exemplos de diagnóstico/inspeção. Não contêm vídeo local, portanto não comprovam a resolução real de um vídeo de playlist.

## Etapa 88 — Integração
O endpoint de upload agora resolve referências oficiais antes de devolver a prévia. O commit aceita tanto arquivos locais staged quanto URLs oficiais CDN validadas. O fluxo continua seletivo: somente IDs disponíveis escolhidos pelo operador são importados.

## Limitações verificadas
- Não foi executado `cargo check`/`cargo test` se o toolchain Rust não estiver disponível neste ambiente.
- Os exemplos anexados possuem imagens locais e referências de localização, mas não fornecem um vídeo local para teste end-to-end de poster de vídeo.
- A busca de cache offline exige configurar `MEETINGPANEL_JW_LIBRARY_MEDIA_DIRS`; o MeetingPanel não vasculha diretórios privados do JW Library por padrão.
- Não se declara paridade integral com `Resolve-JwMedia`: a seleção do serviço oficial foi portada para o contrato observado, mas ainda requer teste em execução com diferentes idiomas, publicações, edições e tipos de referência.
