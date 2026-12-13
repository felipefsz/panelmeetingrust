# Etapa 47 — Auditoria classificada Rust × PowerShell

- Comparador valida os dois envelopes de captura antes de comparar os objetos.
- Identidade incompleta agora é divergência; campos ausentes não são tratados como equivalentes.
- Relatório inclui erros de captura, divergências de identidade e contagem por categoria: identidade, estrutura, conteúdo, mídia e outros.
- Arrays continuam sendo comparados em ordem, pois ordem de programa e mídia é semanticamente relevante.
- Campos voláteis continuam excluídos da comparação.
- `activationAllowed` permanece sempre `false`, mesmo quando as capturas são equivalentes.
