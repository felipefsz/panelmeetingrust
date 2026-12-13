# Etapa 31 — integração protegida e cache por tipo

- O fluxo de prévia agora seleciona explicitamente o resolver de meio de semana ou de fim de semana; tipos desconhecidos retornam `400 invalidMeetingType`.
- O cache continua isolado por ano, semana ISO, idioma e tipo, impedindo que uma prévia de meio de semana seja reutilizada como fim de semana.
- A leitura do cache rejeita qualquer envelope que não declare `complete:false` e `canActivate:false`; ambas as prévias permanecem não ativáveis.
- Falhas de atualização preservam a última prévia válida em cache como stale, sem alterar a reunião ativa.
- Nenhum endpoint de ativação foi criado nesta etapa. A migração do ciclo de vida ainda exige paridade funcional, validação Rust em execução e testes de regressão antes de permitir ativação.
