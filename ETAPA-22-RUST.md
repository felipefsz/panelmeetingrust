# Etapa 22 — Download e validação de ilustrações de estudo

## Implementado

- Download da imagem candidata identificada na página oficial de estudo.
- Restrição a HTTPS, caminho `/wol/mp/` e domínios JW oficiais, com redirecionamentos limitados.
- Limite de 32 MiB por imagem.
- Validação por assinatura binária JPEG, PNG, GIF ou WebP; HTML, SVG e conteúdo desconhecido são recusados.
- Escrita em arquivo temporário e publicação no cache `cache/study-images/`.
- Nome estável derivado da URL e sidecar JSON com origem, tamanho, MIME, data e indicador de validação.
- Integração do caminho local em `study.imagePath`, `program[].imagePath` e `study.images`.
- Métrica `studyImagesDownloaded` na resposta da prévia.

## Limites

- A validação confirma formato binário e MIME, não analisa o conteúdo visual nem garante que a imagem seja a ilustração editorial correta.
- Não foram migrados imagens secundárias, capas/publicação, vídeos das partes, catálogo WOL completo, ativação segura da reunião nem o parser de fim de semana.
- A prévia permanece `complete:false` e `canActivate:false`; o estado da reunião ativa não é alterado.
- `cargo check` e `cargo test` precisam ser executados em ambiente com toolchain Rust instalado.
