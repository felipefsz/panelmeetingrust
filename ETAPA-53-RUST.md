# Etapa 53 — auditoria de integração painel, overlay e servidor

Foi criado `scripts/audit-panel-integration.cjs`, que inventaria referências explícitas `/api/...` nos arquivos web do painel/overlay e compara os caminhos com o roteador Rust. Também identifica arquivos que criam clientes WebSocket e confere a presença de `/api/ws` no Rust.

A revisão atual encontrou 24 endpoints referenciados no código web; 13 têm caminho correspondente no roteador Rust e 11 não têm correspondência literal. O cliente WebSocket detectado possui rota correspondente. A auditoria não executa o navegador, não resolve URLs construídas dinamicamente e não comprova contratos de request/response.

Comando: `npm run audit:integration`.
