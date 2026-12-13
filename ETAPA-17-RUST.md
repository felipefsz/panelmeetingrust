# Etapa 17 — Consolidação do ciclo de vida da biblioteca de mídia

## Objetivo

Consolidar a integração entre a biblioteca oficial, o cache local e a fila de downloads, reduzindo perda de metadados e condições de corrida durante reconstruções da biblioteca.

## Implementado

- `POST /api/program` continua reconstruindo a biblioteca após inclusão, edição ou exclusão de partes.
- `POST /api/settings` detecta a transição de `settings.mediaDownloadEnabled` de desativado para ativado e reconcilia a biblioteca já carregada, sem exigir uma edição manual do programa.
- A seleção automática remove URLs repetidas antes de formar o lote e respeita o limite de 100 itens por fila.
- `AppState::set_official_media_library` preserva `localPath`, `localUrl`, `playbackUrl`, `cacheStatus`, `cachedBytes` e `cachedAt` quando a biblioteca é reconstruída e a mídia continua identificável pela URL/canonicalUrl.
- O worker aplica o resultado do download diretamente à biblioteca atual por `apply_media_cache_result`, sob o lock do estado. Isso evita capturar uma biblioteca antiga, alterá-la fora do lock e substituir uma reconstrução mais recente.
- A URL oficial em `url` permanece preservada como fallback; os campos locais continuam separados.
- Foram adicionados testes unitários Rust para preservação dos metadados locais e aplicação atômica do resultado do cache, além de testes estáticos Node para o contrato de ciclo de vida.

## Auditoria dos caminhos de carregamento

- Alterações de partes pelo endpoint Rust `POST /api/program` acionam a reconstrução da biblioteca.
- Reativar downloads automáticos por `POST /api/settings` aciona a reconciliação da biblioteca existente.
- `POST /api/media/library` continua sendo o caminho explícito de reconstrução.
- **Limitação importante:** o carregamento completo de semana continua no fluxo legado `/api/refresh`, que não foi migrado para este servidor Rust. Portanto, esta etapa não comprova que uma troca de semana executada pelo backend PowerShell dispare automaticamente o worker Rust. O fluxo de refresh precisa ser migrado ou integrado por um contrato explícito antes de afirmar cobertura de todos os caminhos de carregamento.
- A fila continua exclusiva. Se outra reconstrução ocorrer enquanto um lote está em execução, a nova solicitação pode receber conflito; não há ainda uma fila pendente/coalescida para acrescentar novos itens ao job ativo.
- O progresso continua sendo por quantidade de arquivos, sem velocidade/ETA confiáveis por bytes.

## Validação

Foram executados testes estáticos Node para contratos Rust, ciclo de vida de mídia, reprodução do overlay, codificação, i18n, motion, estrutura do repositório e sincronização de `config/app.json`. `node --check` foi executado nos arquivos JS/CJS.

Não foi possível executar `cargo fmt`, `cargo check` ou `cargo test`, pois `cargo` e `rustc` não estão instalados neste ambiente. Não foi executado OBS real nem integração com o refresh PowerShell. Os testes unitários Rust foram adicionados, mas permanecem não executados.
