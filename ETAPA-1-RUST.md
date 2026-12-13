# Etapa 1 — servidor local Rust + WebSocket (histórico)

Este pacote preserva o backend PowerShell original e adiciona uma implementação Rust paralela. O overlay recebeu integração WebSocket com reconexão e fallback para polling HTTP.

## O que já está no código
- Servidor Rust com Axum, HTTP e WebSocket no mesmo processo/porta.
- `GET /api/health` e `GET /api/state`.
- `POST /api/state` parcial compatível com o contrato legado de overlay (campos reconhecidos; validações de domínio ainda incompletas).
- Leitura/gravação de `storage/state.json`.
- Servir `src/web` e `/cache` pelo mesmo servidor.
- `overlay.js` recebe snapshot e atualizações em tempo real por `/api/ws`.
- Reconexão exponencial e fallback para polling se WebSocket cair ou não estiver disponível.
- Testes Rust para persistência e validação do payload.

## Como executar em paralelo
Na raiz do projeto:

```bash
cargo run --manifest-path rust-server/Cargo.toml
```

Acesse `http://127.0.0.1:3210/`. O servidor antigo não foi alterado e continua sendo a opção de operação até que todas as rotas sejam migradas e testadas.

## Limitação desta etapa
Ainda faltam as rotas de timer, speaker, program, action, refresh, media/video, uploads, catálogo, importação de playlist, fontes, idiomas e demais fluxos descritos em `src/server/Routes.ps1`. Portanto, esta etapa é uma fundação funcional, não a migração completa.

## Validação realizada nesta sessão
- `node --check` passou para os arquivos JavaScript do projeto, incluindo o `overlay.js` modificado.
- Não foi possível executar `cargo check` ou `cargo test`: o ambiente de trabalho não tem `cargo` nem `rustc` instalados. A compilação Rust permanece pendente em uma máquina com toolchain Rust.
