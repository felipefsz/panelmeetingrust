# Etapa 14 — Fila de download em segundo plano

## Implementado

- `POST /api/media/download` valida lote de 1 a 100 itens, HTTPS, host oficial `jw-cdn.org` e extensão de vídeo suportada.
- A requisição inicia um worker Tokio e responde imediatamente com `jobId`, `status` e quantidade de arquivos.
- `GET /api/media/download` retorna o objeto `download` com status, percentual, índice/quantidade e falhas.
- O estado `mediaDownload` é persistido pelo `AppState` e publicado pelo WebSocket, alimentando o componente de notificação já existente no painel.
- Bloqueia filas concorrentes com HTTP 409; os arquivos são baixados sequencialmente, validados e publicados no cache compartilhado, reutilizando cópias válidas.

## Limitações explícitas

- O progresso é calculado por arquivos concluídos, não por bytes. Velocidade e ETA detalhados ainda não estão disponíveis.
- Esta etapa fornece a fila e o contrato de progresso, mas não aciona automaticamente a fila ao carregar uma reunião; essa integração de ciclo de vida fica para a próxima etapa.
- O endpoint recebe a lista de mídias no corpo; a seleção automática de vídeos elegíveis da biblioteca oficial ainda precisa ser conectada.
- Não foi possível executar `cargo check`/`cargo test` neste ambiente; os contratos estáticos Node não substituem compilação e testes Rust.
