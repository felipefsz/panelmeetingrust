# Etapa 61 — Comandos de vídeo no Rust

Portado o endpoint `POST /api/video` com play por ID de mídia, pause, resume, seek, volume, setTitle e stop. A sessão possui `sessionId` e `commandRevision`; comandos de sessão antiga não substituem a mídia atual. A busca de mídia consulta `mediaItems` e `meeting.mediaLibrary` e prefere URL local/cache.

A equivalência ainda é parcial: a resolução JW `lank`, a integração automática da timeline e o comportamento completo de `Stop-ActiveVideo` não foram portados nesta etapa.
