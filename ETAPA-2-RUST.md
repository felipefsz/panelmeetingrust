# Etapa 2 — domínio básico e comandos locais em Rust

## Implementado nesta etapa

- `POST /api/timer`: start, pause, reset, displayMode, setDuration, adjust e autoCover.
- Tick do temporizador no próprio servidor (1 segundo), com atualização de estado e publicação via WebSocket.
- Finalização do countdown e retorno automático à capa respeitando `settings.autoCoverDelaySeconds` e `timer.autoCover`.
- `POST /api/action`: cover, part, timer, qr, speaker e hide, com validação de parte e URL de QR quando fornecida.
- `POST /api/notification`: inclusão persistente de notificações, com limite de 100 entradas.
- `GET /api/preflight`: relatório inicial de reunião, mídias, fonte, oradores, servidor e OBS.
- `GET /api/health` passa a ler `version`, `apiVersion`, `id` e `displayName` de `config/app.json`.
- Estado publicado em WebSocket após comandos e ticks do temporizador.
- Modos `video` e `image` aceitos no endpoint de sincronização parcial `/api/state`, sem alterar a renderização do overlay.
- Testes unitários adicionais para temporizador, apresentação, notificações e persistência.

## Limites deliberados

Esta etapa ainda não substitui o servidor PowerShell para operação real. Permanecem pendentes, entre outros, carregamento/preparação de reunião, playlists, catálogos JW/WOL, downloads e uploads, biblioteca de mídia, comandos de vídeo, configurações completas, timeline operacional e diagnósticos reais de fontes. O endpoint `/api/preflight` é uma primeira aproximação e não detecta a conexão com o OBS.

O tick do temporizador não implementa ainda os efeitos de timeline do legado (iniciar/pausar/concluir segmentos e preparar automaticamente a próxima parte). Esses efeitos serão migrados junto do domínio de operação, para não simular compatibilidade incompleta.

## Validação

- A validação de sintaxe JavaScript da etapa anterior continua aplicável; o overlay não teve sua lógica visual alterada nesta etapa.
- Este ambiente não possui `cargo` nem `rustc`; portanto `cargo fmt`, `cargo check` e `cargo test` não puderam ser executados. Os testes foram adicionados, mas ainda precisam ser executados em uma máquina com Rust instalado.
- Não usar o servidor Rust como substituto do legado em reunião real até concluir a migração dos endpoints e validar com OBS.
