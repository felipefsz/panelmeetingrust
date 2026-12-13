# Etapa 13 — Biblioteca oficial de mídia em Rust

## Implementado

- `GET /api/media/library`: retorna separadamente mídias oficiais (`meeting.mediaLibrary`) e mídias manuais/playlist (`state.mediaItems`).
- `POST /api/media/library`: reconstrói e persiste a biblioteca oficial a partir da reunião ativa.
- A extração considera imagens e vídeos das partes, materiais de estudo, cânticos, mídias do estudo de A Sentinela e capa da edição.
- Mantém referências editoriais e de origem: `partId`, `materialId`, `documentId`, `paragraphId`, `role`, `sourceOrder`, `groupId`, `groupOrder`, `occurrence`, `poster`, `canonicalUrl` e `sourceUrl`.
- Deduplica por URL canônica (ou URL de origem) e por ocorrência de cântico, ordenando por posição editorial.
- `POST /api/program` atualiza a biblioteca após adicionar, editar ou remover uma parte e publica o estado resultante pelo WebSocket.
- A persistência restaura o estado anterior em memória se a gravação falhar.

## Limites conhecidos

Esta etapa associa os metadados e as URLs já presentes na reunião; ainda não agenda downloads, não resolve mídia ausente e não altera URLs remotas para caminhos locais. O extrator Rust cobre os formatos estruturais identificados em `src/server/Media.ps1`, mas ainda precisa de comparação automatizada com fixtures reais do PowerShell para garantir equivalência de todas as variantes legadas. O fluxo de upload, reconciliação e remoção de mídia personalizada continua pendente.

## Validação

Foram adicionados testes unitários Rust para ordenação, deduplicação, metadados e reunião ausente. A verificação estática `tests/rust-contract.cjs` verifica as novas rotas e funções. `cargo check` e `cargo test` precisam ser executados em ambiente com Rust instalado; não são considerados aprovados nesta etapa.
