# Etapa 51 — Relatório e bloqueio de ativação

- Divergências JSON recebem severidade `critical`, `major` ou `minor`.
- Erros de captura e divergências de identidade entram na contagem crítica; divergências semânticas entram na contagem major.
- Adicionado `scripts/meeting-parity-report.cjs` para produzir resumo Markdown a partir do JSON de comparação.
- O relatório mostra equivalência estrita, identidade, divergências, auditoria semântica e limitações.
- `activationAllowed` permanece sempre `false`, independentemente do resultado.
- Nenhuma captura real foi produzida nesta etapa; o processo depende de exportação PowerShell e servidor Rust em execução.
