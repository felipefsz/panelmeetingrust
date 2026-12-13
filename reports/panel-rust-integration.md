# Auditoria de integração — painel, overlay e Rust

Gerado em: 2026-12-13T00:35:03.401Z

- Endpoints encontrados no código web: **24**
- Rotas encontradas no Rust: **23**
- Sem rota correspondente: **1**
- Arquivos com cliente WebSocket: **1**

| Endpoint | Arquivos consumidores | Rust |
|---|---|---|
| `/api/action` | src/web/panel.js | route-present |
| `/api/catalog/refresh` | src/web/panel.js | route-present |
| `/api/catalog/status` | src/web/panel.js | route-present |
| `/api/health` | src/web/panel.js | route-present |
| `/api/import-playlist` | src/web/panel.js | route-present |
| `/api/import-playlist/commit` | src/web/media-panel.js | route-present |
| `/api/import-playlist/upload` | src/web/media-panel.js | route-present |
| `/api/languages` | src/web/panel.js | route-present |
| `/api/media` | src/web/media-panel.js | route-present |
| `/api/media/upload` | src/web/media-panel.js | route-present |
| `/api/meeting-type` | src/web/panel.js | route-present |
| `/api/notification` | src/web/panel.js | route-present |
| `/api/preflight` | src/web/panel.js | route-present |
| `/api/program` | src/web/panel.js | route-present |
| `/api/refresh` | src/web/panel.js | route-present |
| `/api/settings` | src/web/panel.js | route-present |
| `/api/song-catalog` | src/web/panel.js | route-present |
| `/api/sources/status` | src/web/panel.js | route-present |
| `/api/speaker` | src/web/panel.js | route-present |
| `/api/state` | src/web/panel.js, src/web/overlay.js | route-present |
| `/api/timer` | src/web/panel.js | route-present |
| `/api/video` | src/web/panel.js, src/web/overlay.js | route-present |
| `/api/video/state` | src/web/panel.js, src/web/overlay.js | route-present |
| `/api/weekend-opening-song` | src/web/panel.js | route-missing |

## WebSocket

- Clientes: src/web/overlay.js
- Rota Rust /api/ws: presente

## Limitações

- Auditoria estática: não executa painel, overlay, servidor nem OBS.
- Detecção por strings não resolve URLs construídas dinamicamente.
- Rota presente não garante contrato compatível nem resposta correta.
