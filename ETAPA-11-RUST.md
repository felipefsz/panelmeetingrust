# Etapa 11 — Download de mídia oficial em Rust

## Implementado

- `POST /api/media/download` recebe lotes de 1 a 10 mídias.
- Aceita apenas HTTPS em `jw-cdn.org` e subdomínios, inclusive após redirecionamentos.
- Faz streaming para arquivo temporário, sem carregar o vídeo inteiro na memória.
- Limita cada arquivo a 1,5 GiB e aceita extensões MP4, M4V e WebM.
- Valida assinatura MP4 (`ftyp`) ou WebM (EBML) antes de publicar.
- Reutiliza cache válido e grava sidecar JSON com origem, título, ID, tamanho e data.
- Reproduz o padrão de nome legado: SHA-1 dos bytes do caminho URL, primeiros quatro bytes em hexadecimal, seguido pelo nome do arquivo.
- Retorna `localUrl` para cada mídia concluída e erros por item, sem abortar o lote inteiro.

## Limites deliberados

- A rota ainda é síncrona e aceita no máximo 10 itens por chamada.
- Não atualiza automaticamente `meeting.mediaLibrary`, não gerencia progresso em background e não altera a timeline.
- A integração com o fluxo de preparação semanal será feita após validar o contrato de cache e o consumo das URLs locais.
- O PowerShell legado permanece intacto e operacional.

## Validação

Foram adicionados testes unitários Rust para nome de cache, bloqueio de hosts/esquemas não oficiais e assinatura de vídeo. A verificação estática Node cobre a rota e os contratos. `cargo fmt`, `cargo check` e `cargo test` não puderam ser executados neste ambiente porque `cargo` não está instalado.
