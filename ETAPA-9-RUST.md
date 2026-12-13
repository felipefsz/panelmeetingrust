# Etapa 9 — Cânticos e comentários iniciais na prévia semanal Rust

## Implementado

- A prévia `POST /api/meeting/preview` agora extrai as ocorrências de cânticos diretamente do HTML do artigo semanal, usando `semantic.songPatterns` e o rótulo `labels.song` do perfil de idioma.
- Cada ocorrência preserva número, ordem editorial, ocorrência, título, URL de origem e os campos de mídia no mesmo formato básico esperado pelo modelo de reunião. A duração e os links de mídia permanecem vazios/zero porque o resolvedor de mídia JW ainda não foi migrado.
- A prévia identifica a duração dos comentários iniciais a partir de `semantic.openingCommentsPatterns`, aceitando `min`, `minutos` e `minutes`, e converte minutos em segundos.
- Cabeçalhos classificados pelo perfil como conteúdo não programático deixam de ser confundidos com a leitura bíblica, evitando que “Opening Comments”/“Comentários iniciais” seja tratado como capítulo bíblico.
- A resposta agora informa `mediaResolved: false` e identifica o parser como `rust-preview-v2`.
- Foram ampliados os testes unitários Rust para validar cânticos repetidos, ordem/ocorrência, duração dos comentários iniciais e semântica de cabeçalhos.

## Limites

- Não resolve vídeo/áudio, posters, duração real dos cânticos, imagens, publicação/capa, estudo bíblico enriquecido ou cache semanal.
- Não altera a reunião ativa nem substitui `/api/refresh`; o PowerShell legado continua responsável pelo fluxo completo.
- A extração usa os padrões semânticos existentes por idioma, mas ainda precisa de validação com páginas oficiais reais de mais idiomas e variações de HTML.

## Verificação

- `node tests/rust-contract.cjs` e verificações JavaScript/estrutura são executáveis sem toolchain Rust.
- `cargo fmt --check`, `cargo test` e `cargo check` continuam pendentes em ambiente com Rust instalado.
