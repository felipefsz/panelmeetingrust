# Etapa 59 — Testes de contrato de compatibilidade

Adicionado `tests/rust-compatibility.cjs` cobrindo rotas HEAD, estado de vídeo, alias do catálogo, preferência de tipo e bloqueio explícito da atualização não portada.

O teste é estático: não comprova compilação Rust, códigos HTTP reais, persistência em disco nem WebSocket em execução.
