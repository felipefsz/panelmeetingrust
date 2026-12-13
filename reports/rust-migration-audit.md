# Auditoria de cobertura de rotas — PowerShell × Rust

Gerado em: 2026-12-13T00:35:03.355Z

- Rotas/métodos detectados no legado: **34**
- Correspondências exatas no roteador Rust: **25**
- Sem correspondência exata: **9**
- Rotas Rust detectadas: **34**

> Correspondência de rota não comprova equivalência de payload, efeitos colaterais, persistência, erros ou comportamento. Rotas dinâmicas e arquivos estáticos exigem revisão separada.

## Rotas legadas

| Método | Caminho | Resultado |
|---|---|---|
| GET | `/` | Rota Rust encontrada |
| HEAD | `/` | Não encontrada no roteador Rust |
| POST | `/api/action` | Rota Rust encontrada |
| POST | `/api/catalog/refresh` | Rota Rust encontrada |
| GET | `/api/catalog/status` | Rota Rust encontrada |
| GET | `/api/health` | Rota Rust encontrada |
| HEAD | `/api/health` | Não encontrada no roteador Rust |
| POST | `/api/import-playlist` | Rota Rust encontrada |
| POST | `/api/import-playlist/commit` | Rota Rust encontrada |
| POST | `/api/import-playlist/upload` | Rota Rust encontrada |
| GET | `/api/languages` | Rota Rust encontrada |
| POST | `/api/media` | Rota Rust encontrada |
| POST | `/api/media/upload` | Rota Rust encontrada |
| POST | `/api/meeting-type` | Rota Rust encontrada |
| POST | `/api/notification` | Rota Rust encontrada |
| GET | `/api/preflight` | Rota Rust encontrada |
| POST | `/api/program` | Rota Rust encontrada |
| POST | `/api/refresh` | Rota declarada, mas retorna não implementado |
| POST | `/api/settings` | Rota Rust encontrada |
| POST | `/api/shutdown` | Não encontrada no roteador Rust |
| GET | `/api/song-catalog` | Rota Rust encontrada |
| GET | `/api/sources/status` | Rota Rust encontrada |
| POST | `/api/speaker` | Rota Rust encontrada |
| GET | `/api/state` | Rota Rust encontrada |
| HEAD | `/api/state` | Não encontrada no roteador Rust |
| POST | `/api/state` | Rota Rust encontrada |
| POST | `/api/timer` | Rota Rust encontrada |
| POST | `/api/video` | Rota Rust encontrada |
| GET | `/api/video/state` | Rota Rust encontrada |
| HEAD | `/api/video/state` | Não encontrada no roteador Rust |
| POST | `/api/video/upload` | Rota Rust encontrada |
| POST | `/api/weekend-opening-song` | Não encontrada no roteador Rust |
| GET | `/favicon.ico` | Não encontrada no roteador Rust |
| HEAD | `/favicon.ico` | Não encontrada no roteador Rust |

## Rotas exclusivas do Rust

- GET /api/media/download
- GET /api/media/library
- GET /api/songs/catalog
- GET /api/ws
- POST /api/media/download
- POST /api/media/library
- POST /api/meeting/preview
- POST /api/songs/catalog

## Limitações

Correspondência exata de método e caminho não prova equivalência funcional. Ausência de correspondência não avalia rotas dinâmicas nem serviços estáticos.
