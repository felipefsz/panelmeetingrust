# Etapa 65 — Importação JW Library protegida

As rotas `/api/import-playlist`, `/api/import-playlist/upload` e `/api/import-playlist/commit` agora respondem explicitamente HTTP 501 com mensagem de não implementação. A leitura equivalente do pacote `.jwlplaylist`, SQLite, staging, revisão e commit seletivo ainda não foi migrada. O servidor não simula sucesso nem altera a biblioteca.
