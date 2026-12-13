# Etapa 62 — Telemetria e sincronização de vídeo

Portadas as ações `sync`, `ended` e `error`, com validação de `sessionId` e `commandRevision`. Telemetria não incrementa a revisão nem grava o arquivo a cada segundo; comandos persistidos publicam estado pelo WebSocket. Telemetria atrasada é ignorada.
