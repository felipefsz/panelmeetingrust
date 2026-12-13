# Etapa 18 — Reconciliação de mídia na inicialização

## Objetivo

Fechar uma lacuna do ciclo de vida identificada na auditoria da Etapa 17: a biblioteca e a fila eram reconciliadas após operações de programa/settings, mas uma reunião restaurada de `storage/state.json` podia iniciar sem revalidar a biblioteca e sem reenfileirar vídeos ausentes.

## Implementação

- Depois que o listener HTTP é vinculado, o servidor verifica se existe uma reunião persistida.
- Se existir, executa o mesmo fluxo `post_media_library_rebuild` usado pela API.
- A reconstrução reaproveita os metadados de cache preservados por `set_official_media_library`.
- Vídeos oficiais ausentes são enviados ao downloader já existente, respeitando `mediaDownloadEnabled`, deduplicação e limite atual por solicitação.
- Falhas de reconciliação são registradas como aviso; não impedem o servidor de iniciar nem apagam a reunião salva.

## Limites conhecidos

- Isto não migra o `/api/refresh` semanal legado. A prévia Rust continua incompleta e não deve substituir o resolvedor integral PowerShell.
- A fila ainda rejeita uma segunda solicitação enquanto outra está ativa; não há fila pendente agregadora.
- Progresso por bytes/velocidade/ETA real ainda não foi implementado.
- A reprodução precisa de validação prática no Chromium embutido do OBS.
- Não foi possível executar `cargo check`/`cargo test` neste ambiente sem Rust instalado.

## Verificação

Foi adicionado contrato estático que verifica a chamada de reconciliação no startup. Essa verificação não substitui compilação nem teste de execução.
